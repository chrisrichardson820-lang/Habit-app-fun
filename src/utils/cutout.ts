const cutoutCache = new Map<string, string>();
const inflightCutouts = new Map<string, Promise<string>>();

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Slightly perceptual weighting
  return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11);
}

function sampleBorderColors(data: Uint8ClampedArray, w: number, h: number) {
  const samples: Array<[number, number, number]> = [];
  let transparentBorder = 0;
  let totalBorder = 0;

  const pushPixel = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    totalBorder++;
    const a = data[idx + 3];
    if (a < 230) {
      transparentBorder++;
    } else {
      samples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  };

  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));
  for (let x = 0; x < w; x += stepX) {
    pushPixel(x, 0);
    pushPixel(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
    pushPixel(0, y);
    pushPixel(w - 1, y);
  }

  return {
    samples,
    alreadyTransparent: totalBorder > 0 && transparentBorder / totalBorder > 0.35,
  };
}

function clusterDominantBg(
  samples: Array<[number, number, number]>
): Array<[number, number, number]> {
  if (samples.length === 0) return [];
  const buckets = new Map<string, { sumR: number; sumG: number; sumB: number; count: number }>();
  for (const [r, g, b] of samples) {
    const key = `${Math.round(r / 18)}-${Math.round(g / 18)}-${Math.round(b / 18)}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.sumR += r;
      existing.sumG += g;
      existing.sumB += b;
      existing.count++;
    } else {
      buckets.set(key, { sumR: r, sumG: g, sumB: b, count: 1 });
    }
  }

  const ranked = [...buckets.values()].sort((a, b) => b.count - a.count);
  const top = ranked[0];
  if (!top) return [];

  // Only treat border as removable background if it's reasonably uniform (or near white/gray)
  const dominant: Array<[number, number, number]> = [];
  for (const bucket of ranked.slice(0, 3)) {
    const r = Math.round(bucket.sumR / bucket.count);
    const g = Math.round(bucket.sumG / bucket.count);
    const b = Math.round(bucket.sumB / bucket.count);
    const share = bucket.count / samples.length;
    const isNearWhite = r > 225 && g > 225 && b > 225;
    if (share >= 0.25 || (isNearWhite && share >= 0.1)) {
      dominant.push([r, g, b]);
    }
  }

  return dominant;
}

function trimCanvasToOpaque(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const w = canvas.width;
  const h = canvas.height;
  const { data } = ctx.getImageData(0, 0, w, h);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // If image became nearly empty, return original safely
  if (maxX <= minX || maxY <= minY) return canvas;
  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  if (cropW < 10 || cropH < 10) return canvas;

  const pad = Math.max(2, Math.round(Math.max(cropW, cropH) * 0.04));
  const out = document.createElement('canvas');
  out.width = cropW + pad * 2;
  out.height = cropH + pad * 2;
  const outCtx = out.getContext('2d');
  outCtx?.drawImage(canvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);
  return out;
}

function removeOuterBackground(img: HTMLImageElement): string {
  const maxDim = 320;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 100) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 100) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img.src;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const { samples, alreadyTransparent } = sampleBorderColors(data, w, h);

  // Also strip faint off-white/light halo fringes on already-transparent images only if border has solid patches
  if (!alreadyTransparent) {
    const bgPalette = clusterDominantBg(samples);
    if (bgPalette.length > 0) {
      const hardThresh = 26;
      const softThresh = 46;

      const isBgMatch = (idx: number): number => {
        const a = data[idx + 3];
        if (a < 20) return 0;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        let best = 999;
        for (const [br, bg, bb] of bgPalette) {
          const d = colorDist(r, g, b, br, bg, bb);
          if (d < best) best = d;
        }
        return best;
      };

      const visited = new Uint8Array(w * h);
      const removed = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const trySeed = (x: number, y: number) => {
        const pos = y * w + x;
        if (visited[pos]) return;
        const dist = isBgMatch(pos * 4);
        if (dist <= hardThresh) {
          visited[pos] = 1;
          removed[pos] = 1;
          queue[tail++] = pos;
        }
      };

      for (let x = 0; x < w; x++) {
        trySeed(x, 0);
        trySeed(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        trySeed(0, y);
        trySeed(w - 1, y);
      }

      // BFS flood-fill from image borders only (preserves white highlights inside the vape)
      while (head < tail) {
        const pos = queue[head++];
        const x = pos % w;
        const y = (pos - x) / w;

        const neighbors = [
          x > 0 ? pos - 1 : -1,
          x < w - 1 ? pos + 1 : -1,
          y > 0 ? pos - w : -1,
          y < h - 1 ? pos + w : -1,
        ];

        for (const n of neighbors) {
          if (n < 0 || visited[n]) continue;
          visited[n] = 1;
          const dist = isBgMatch(n * 4);
          if (dist <= hardThresh) {
            removed[n] = 1;
            queue[tail++] = n;
          } else if (dist <= softThresh) {
            // Feather outer edge slightly for crisp non-jagged cutout
            const ratio = (dist - hardThresh) / (softThresh - hardThresh);
            data[n * 4 + 3] = Math.min(data[n * 4 + 3], Math.round(ratio * 220));
          }
        }
      }

      // Safety check: don't wipe out almost the whole image
      const totalPixels = w * h;
      let removedCount = 0;
      for (let i = 0; i < totalPixels; i++) {
        if (removed[i]) removedCount++;
      }

      if (removedCount > 0 && removedCount < totalPixels * 0.96) {
        for (let i = 0; i < totalPixels; i++) {
          if (removed[i]) {
            data[i * 4 + 3] = 0;
          }
        }
        // Subtle 1px edge cleanup to avoid white fringe on dark/pink buttons
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const pos = y * w + x;
            const idx = pos * 4;
            if (data[idx + 3] === 0) continue;
            const touchesBg =
              removed[pos - 1] || removed[pos + 1] || removed[pos - w] || removed[pos + w];
            if (touchesBg) {
              const d = isBgMatch(idx);
              if (d <= softThresh + 14) {
                data[idx + 3] = Math.round(data[idx + 3] * 0.65);
              }
            }
          }
        }
        ctx.putImageData(imageData, 0, 0);
      }
    }
  }

  const trimmed = trimCanvasToOpaque(canvas);
  return trimmed.toDataURL('image/png');
}

export function getCachedCutoutImage(src: string): string | null {
  if (!src) return '';
  if (src.startsWith('data:image/svg+xml')) return src;
  return cutoutCache.get(src) ?? null;
}

export function getCutoutImage(src: string): Promise<string> {
  if (!src) return Promise.resolve('');
  // Inline SVG vector silhouettes already have transparent backgrounds
  if (src.startsWith('data:image/svg+xml')) {
    return Promise.resolve(src);
  }
  const cached = cutoutCache.get(src);
  if (cached) return Promise.resolve(cached);

  const pending = inflightCutouts.get(src);
  if (pending) return pending;

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const result = removeOuterBackground(img);
        cutoutCache.set(src, result);
        resolve(result);
      } catch {
        cutoutCache.set(src, src);
        resolve(src);
      } finally {
        inflightCutouts.delete(src);
      }
    };
    img.onerror = () => {
      inflightCutouts.delete(src);
      resolve(src);
    };
    img.src = src;
  });

  inflightCutouts.set(src, job);
  return job;
}
