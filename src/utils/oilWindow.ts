export type FluidStyle =
  | 'capsule-bar'
  | 'banner-tank'
  | 'porthole'
  | 'eye-lens'
  | 'heart-vial'
  | 'diamond-prism'
  | 'hex-core'
  | 'flask-drop';

export const ALL_FLUID_STYLES: FluidStyle[] = [
  'capsule-bar',
  'banner-tank',
  'porthole',
  'eye-lens',
  'heart-vial',
  'diamond-prism',
  'hex-core',
  'flask-drop',
];

export interface OilWindowBox {
  /** Center X% relative to the vape image box (0..100) */
  left: number;
  /** Center Y% relative to the vape image box (0..100) */
  top: number;
  /** Width% relative to the vape image box */
  width: number;
  /** Height% relative to the vape image box */
  height: number;
  /** Rotation in degrees */
  rotate: number;
  /** CSS border-radius string */
  borderRadius: string;
  /** Whether an existing oil window was detected or a fun custom fluid system was generated */
  source: 'detected' | 'random-top-half';
  /** Visual shape used for generated fluid systems (8 fun shapes) */
  style?: FluidStyle;
  /** Natural image dimensions so SVG preserveAspectRatio="xMidYMid meet" maps accurately */
  imgW?: number;
  imgH?: number;
}

export function getMeetImageRect(
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  natW?: number,
  natH?: number
): { x: number; y: number; w: number; h: number } {
  const safeW = natW && natW > 0 ? natW : 1;
  const safeH = natH && natH > 0 ? natH : 1;
  const scale = Math.min(boxW / safeW, boxH / safeH);
  const w = safeW * scale;
  const h = safeH * scale;
  return {
    x: boxX + (boxW - w) / 2,
    y: boxY + (boxH - h) / 2,
    w,
    h,
  };
}

export const DEFAULT_HAND_OIL_WINDOW: OilWindowBox = {
  left: 55.9,
  top: 49.8,
  width: 5.1,
  height: 9.8,
  rotate: 8.5,
  borderRadius: '3px 3px 6px 6px',
  source: 'detected',
};

const oilWindowCache = new Map<string, OilWindowBox>();
const inflightDetections = new Map<string, Promise<OilWindowBox>>();

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: string): () => number {
  let state = hashString(seed) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s, l];
}

/**
 * Matches orange, amber, honey, gold, yellow, and bright yellow-lime cart fluid pixels
 * (such as the #d4ff3f yellow window on slushy/Turn vapes and #e5a91b orange tanks on 510 carts).
 */
function isOilPixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 180) return false;
  const [h, s, l] = rgbToHsl(r, g, b);
  if (h >= 14 && h <= 82 && s >= 0.3 && l >= 0.2 && l <= 0.84) {
    return true;
  }
  if (h >= 30 && h <= 78 && s >= 0.18 && l >= 0.58 && l <= 0.92) {
    return true;
  }
  return false;
}

function isSkinPixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 160) return false;
  // Standard YCbCr skin-tone cluster (works across a wide range of light-to-deep skin tones)
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return y > 55 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 178;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Detects whether a custom image looks like a portrait/face and returns a round eye-lens
 * box positioned to completely cover one eye if found.
 */
function detectFaceEyeLens(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  opaqueArea: number,
  body: { minX: number; maxX: number; minY: number; maxY: number },
  seedKey: string
): OilWindowBox | null {
  const bodyW = Math.max(16, body.maxX - body.minX + 1);
  const bodyH = Math.max(16, body.maxY - body.minY + 1);

  let skinCount = 0;
  let skinMinX = w;
  let skinMaxX = -1;
  let skinMinY = h;
  let skinMaxY = -1;

  for (let y = body.minY; y <= body.maxY; y++) {
    for (let x = body.minX; x <= body.maxX; x++) {
      const idx = (y * w + x) * 4;
      if (isSkinPixel(data[idx], data[idx + 1], data[idx + 2], data[idx + 3])) {
        skinCount++;
        if (x < skinMinX) skinMinX = x;
        if (x > skinMaxX) skinMaxX = x;
        if (y < skinMinY) skinMinY = y;
        if (y > skinMaxY) skinMaxY = y;
      }
    }
  }

  const skinShare = skinCount / Math.max(1, opaqueArea);
  // Require meaningful skin coverage to avoid triggering on non-face flags/objects
  if (skinShare < 0.16 || skinMaxX <= skinMinX || skinMaxY <= skinMinY) {
    return null;
  }

  const faceW = skinMaxX - skinMinX + 1;
  const faceH = skinMaxY - skinMinY + 1;
  if (faceW < bodyW * 0.25 || faceH < bodyH * 0.25) return null;

  // Scan the upper-middle face region (eye band: 22%..52% down from top of skin box)
  // for dark eye pockets surrounded by skin
  const eyeY0 = Math.max(body.minY, Math.round(skinMinY + faceH * 0.24));
  const eyeY1 = Math.min(body.maxY, Math.round(skinMinY + faceH * 0.5));
  const leftBandX0 = Math.max(body.minX, Math.round(skinMinX + faceW * 0.16));
  const leftBandX1 = Math.min(body.maxX, Math.round(skinMinX + faceW * 0.46));
  const rightBandX0 = Math.max(body.minX, Math.round(skinMinX + faceW * 0.54));
  const rightBandX1 = Math.min(body.maxX, Math.round(skinMinX + faceW * 0.84));

  const findDarkestSpot = (x0: number, x1: number) => {
    let bestScore = -1;
    let bestX = (x0 + x1) * 0.5;
    let bestY = (eyeY0 + eyeY1) * 0.5;
    const win = Math.max(2, Math.round(Math.min(faceW, faceH) * 0.055));
    for (let y = eyeY0; y <= eyeY1; y += 2) {
      for (let x = x0; x <= x1; x += 2) {
        let sumLum = 0;
        let cnt = 0;
        for (let dy = -win; dy <= win; dy += 2) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -win; dx <= win; dx += 2) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) continue;
            const i = (yy * w + xx) * 4;
            if (data[i + 3] < 140) continue;
            sumLum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            cnt++;
          }
        }
        if (cnt === 0) continue;
        const darkness = 255 - sumLum / cnt;
        if (darkness > bestScore) {
          bestScore = darkness;
          bestX = x;
          bestY = y;
        }
      }
    }
    return { x: bestX, y: bestY, darkness: bestScore };
  };

  const leftEye = findDarkestSpot(leftBandX0, leftBandX1);
  const rightEye = findDarkestSpot(rightBandX0, rightBandX1);
  // Pick the eye deterministically (or the higher-contrast eye)
  const rng = createRng(`eye|${seedKey}`);
  const chosen =
    Math.abs(leftEye.darkness - rightEye.darkness) > 22
      ? leftEye.darkness >= rightEye.darkness
        ? leftEye
        : rightEye
      : rng() < 0.5
        ? leftEye
        : rightEye;

  // Verify the chosen eye band actually looks like a dark eye (not a uniform blank peach box)
  if (chosen.darkness < 95) return null;

  // Generous round lens covering one eye completely
  const lensSizePx = clamp(Math.min(faceW * 0.34, faceH * 0.3), 18, Math.min(w, h) * 0.44);
  return {
    left: Number(((chosen.x / w) * 100).toFixed(2)),
    top: Number(((chosen.y / h) * 100).toFixed(2)),
    width: Number(clamp((lensSizePx / w) * 100, 18, 46).toFixed(2)),
    height: Number(clamp((lensSizePx / h) * 100, 18, 46).toFixed(2)),
    rotate: 0,
    borderRadius: '50%',
    source: 'random-top-half',
    style: 'eye-lens',
    imgW: w,
    imgH: h,
  };
}

/**
 * Extracts exact fluid window <rect> coordinates from inline toon vape SVGs
 * (e.g. yellow pill #d4ff3f on slushy/Turn, orange tank #e5a91b on 510/stick/pod, #d9a414 on magnetic).
 */
function detectInlineSvgOilWindow(src: string): OilWindowBox | null {
  if (!src.startsWith('data:image/svg+xml')) return null;
  const commaIdx = src.indexOf(',');
  if (commaIdx === -1) return null;
  let svg = '';
  try {
    svg = decodeURIComponent(src.slice(commaIdx + 1));
  } catch {
    return null;
  }

  const vbMatch = /viewBox=["']\s*([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)\s*["']/i.exec(svg);
  const vbW = vbMatch ? parseFloat(vbMatch[3]) : 60;
  const vbH = vbMatch ? parseFloat(vbMatch[4]) : 100;
  if (!(vbW > 0 && vbH > 0)) return null;

  const oilHexPattern = /^(#d4ff3f|#e5a91b|#d9a414|#f59e0b|#eab308|#facc15|#d97706|#f5b041|#ffb347)$/i;
  const rectRegex = /<rect\b([^>]*)\/?>/gi;

  let best: { area: number; x: number; y: number; w: number; h: number; rx: number } | null = null;
  let match: RegExpExecArray | null;
  while ((match = rectRegex.exec(svg)) !== null) {
    const attrs = match[1];
    const fillMatch = /\bfill=["']([^"']+)["']/i.exec(attrs);
    if (!fillMatch || !oilHexPattern.test(fillMatch[1].trim())) continue;

    const getAttr = (name: string, fallback = 0) => {
      const m = new RegExp(`\\b${name}=["']([\\d.]+)["']`, 'i').exec(attrs);
      return m ? parseFloat(m[1]) : fallback;
    };

    const x = getAttr('x');
    const y = getAttr('y');
    const w = getAttr('width');
    const h = getAttr('height');
    const rx = getAttr('rx', 0);
    if (w <= 0 || h <= 0) continue;

    const area = w * h;
    if (!best || area > best.area) {
      best = { area, x, y, w, h, rx };
    }
  }

  if (!best) return null;

  const isPill = best.rx >= Math.min(best.w, best.h) * 0.35;
  return {
    left: Number((((best.x + best.w * 0.5) / vbW) * 100).toFixed(2)),
    top: Number((((best.y + best.h * 0.5) / vbH) * 100).toFixed(2)),
    width: Number(((best.w / vbW) * 100).toFixed(2)),
    height: Number(((best.h / vbH) * 100).toFixed(2)),
    rotate: 0,
    borderRadius: isPill ? '999px' : '4px',
    source: 'detected',
    imgW: vbW,
    imgH: vbH,
  };
}

function getBorderRadiusForStyle(style: FluidStyle): string {
  switch (style) {
    case 'porthole':
    case 'eye-lens':
      return '50%';
    case 'capsule-bar':
      return '999px';
    case 'banner-tank':
      return '12px';
    default:
      return '0px';
  }
}

/**
 * Generates a medium, fun, clearly readable fluid gauge (choosing among 8 unique shapes)
 * scaled generously for custom imports like flags, banners, artwork, and non-oil vapes.
 */
function makeFunFluidSystem(
  seedKey: string,
  w: number,
  h: number,
  alphaData: Uint8ClampedArray | null,
  body: { minX: number; maxX: number; minY: number; maxY: number }
): OilWindowBox {
  const rng = createRng(seedKey);
  const bodyW = Math.max(16, body.maxX - body.minX + 1);
  const bodyH = Math.max(16, body.maxY - body.minY + 1);
  const bodyAspect = bodyW / Math.max(1, bodyH);
  const isWideCustom = bodyAspect >= 1.05;

  // Choose from the fun shape roster (reserve eye-lens primarily for faces, still allow all 8 across custom imports!)
  const pool: FluidStyle[] = isWideCustom
    ? ['banner-tank', 'porthole', 'heart-vial', 'hex-core', 'diamond-prism', 'flask-drop', 'capsule-bar']
    : ALL_FLUID_STYLES;
  const style = pool[Math.floor(rng() * pool.length)];
  const isRoundish =
    style === 'porthole' ||
    style === 'eye-lens' ||
    style === 'heart-vial' ||
    style === 'diamond-prism' ||
    style === 'hex-core';

  // Generous MEDIUM-sized fluid gauge (way bigger than tiny slivers — especially on flags/wide custom imports!)
  let gaugeW: number;
  let gaugeH: number;
  if (isWideCustom) {
    // Wide banner / flag (e.g. trans flag): bold medium tank centered prominently
    if (isRoundish) {
      const dim = clamp(Math.min(bodyW * (0.34 + rng() * 0.1), bodyH * (0.52 + rng() * 0.14)), 24, Math.min(w, h) * 0.68);
      gaugeW = dim;
      gaugeH = dim;
    } else {
      gaugeW = clamp(bodyW * (0.22 + rng() * 0.1), 16, w * 0.44);
      gaugeH = clamp(bodyH * (0.54 + rng() * 0.16), 24, h * 0.72);
    }
  } else {
    // Portrait / vertical vape body: clearly visible medium vertical chamber in upper-to-mid half
    if (isRoundish) {
      const dim = clamp(Math.min(bodyW * (0.48 + rng() * 0.14), bodyH * (0.3 + rng() * 0.08)), 20, Math.min(w, h) * 0.56);
      gaugeW = dim;
      gaugeH = dim;
    } else {
      gaugeW = clamp(bodyW * (0.3 + rng() * 0.14), 14, w * 0.46);
      gaugeH = clamp(bodyH * (0.34 + rng() * 0.14), 22, h * 0.54);
    }
  }

  // Balanced placement: keep wide custom imports near center/upper-center; tall vapes in upper 58%
  const minCY = body.minY + gaugeH * 0.5 + bodyH * 0.06;
  const maxCY = isWideCustom
    ? body.maxY - gaugeH * 0.5 - bodyH * 0.06
    : Math.max(minCY, body.minY + bodyH * 0.56 - gaugeH * 0.2);
  const centerY = minCY + rng() * Math.max(0, maxCY - minCY);

  // Measure horizontal opaque span at centerY so gauge stays safely inside the custom object
  let spanLeft = body.minX + bodyW * 0.08;
  let spanRight = body.maxX - bodyW * 0.08;
  if (alphaData) {
    const sampleY = clamp(Math.round(centerY), 0, h - 1);
    let foundL = -1;
    let foundR = -1;
    for (let x = Math.max(0, body.minX); x <= Math.min(w - 1, body.maxX); x++) {
      if (alphaData[(sampleY * w + x) * 4 + 3] > 140) {
        if (foundL === -1) foundL = x;
        foundR = x;
      }
    }
    if (foundL !== -1 && foundR - foundL >= gaugeW + 4) {
      const inset = Math.max(2, (foundR - foundL) * 0.06);
      spanLeft = foundL + inset;
      spanRight = foundR - inset;
    }
  }

  const minCX = spanLeft + gaugeW * 0.5;
  const maxCX = Math.max(minCX, spanRight - gaugeW * 0.5);
  const xBias = isWideCustom ? 0.3 + rng() * 0.4 : 0.16 + rng() * 0.68;
  const centerX = minCX + (maxCX - minCX) * xBias;

  return {
    left: Number(((centerX / w) * 100).toFixed(2)),
    top: Number(((centerY / h) * 100).toFixed(2)),
    width: Number(clamp((gaugeW / w) * 100, 14, 58).toFixed(2)),
    height: Number(clamp((gaugeH / h) * 100, 18, 72).toFixed(2)),
    rotate: 0,
    borderRadius: getBorderRadiusForStyle(style),
    source: 'random-top-half',
    style,
    imgW: w,
    imgH: h,
  };
}

function fallbackBox(seedKey: string): OilWindowBox {
  return makeFunFluidSystem(seedKey, 100, 100, null, {
    minX: 16,
    maxX: 84,
    minY: 12,
    maxY: 88,
  });
}

function analyzeImageForOilWindow(img: HTMLImageElement, seedKey: string): OilWindowBox {
  const maxDim = 160;
  const nw = img.naturalWidth || 100;
  const nh = img.naturalHeight || 100;
  const scale = Math.min(1, maxDim / Math.max(nw, nh));
  const w = Math.max(16, Math.round(nw * scale));
  const h = Math.max(16, Math.round(nh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return fallbackBox(seedKey);

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  // 1) Find opaque bounding box of the vape/custom image
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let opaqueArea = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 120) {
        opaqueArea++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY || opaqueArea < 80) {
    minX = Math.round(w * 0.14);
    maxX = Math.round(w * 0.86);
    minY = Math.round(h * 0.08);
    maxY = Math.round(h * 0.92);
    opaqueArea = (maxX - minX) * (maxY - minY);
  }

  const body = { minX, maxX, minY, maxY };
  const bodyW = maxX - minX + 1;
  const bodyH = maxY - minY + 1;

  // 2) First check for an existing orange / amber / gold / yellow / lime-yellow oil window
  const mask = new Uint8Array(w * h);
  const yStart = Math.max(minY, Math.round(minY + bodyH * 0.06));
  const yEnd = Math.min(maxY, Math.round(minY + bodyH * 0.78));

  for (let y = yStart; y <= yEnd; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = (y * w + x) * 4;
      if (isOilPixel(data[idx], data[idx + 1], data[idx + 2], data[idx + 3])) {
        mask[y * w + x] = 1;
      }
    }
  }

  const bridged = new Uint8Array(w * h);
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = minX; x <= maxX; x++) {
      const p = y * w + x;
      if (
        mask[p] ||
        (x > minX && mask[p - 1] && x < maxX && mask[p + 1]) ||
        (y > yStart && mask[p - w] && y < yEnd && mask[p + w])
      ) {
        bridged[p] = 1;
      }
    }
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);

  let bestScore = 0;
  let bestBox: { x0: number; y0: number; x1: number; y1: number; aspect: number } | null = null;

  for (let y = yStart; y <= yEnd; y++) {
    for (let x = minX; x <= maxX; x++) {
      const start = y * w + x;
      if (!bridged[start] || visited[start]) continue;

      let head = 0;
      let tail = 0;
      queue[tail++] = start;
      visited[start] = 1;

      let x0 = x;
      let y0 = y;
      let x1 = x;
      let y1 = y;
      let oilCount = 0;
      let bridgedCount = 0;

      while (head < tail) {
        const pos = queue[head++];
        const px = pos % w;
        const py = (pos - px) / w;
        bridgedCount++;
        if (mask[pos]) oilCount++;
        if (px < x0) x0 = px;
        if (px > x1) x1 = px;
        if (py < y0) y0 = py;
        if (py > y1) y1 = py;

        if (px > minX && bridged[pos - 1] && !visited[pos - 1]) {
          visited[pos - 1] = 1;
          queue[tail++] = pos - 1;
        }
        if (px < maxX && bridged[pos + 1] && !visited[pos + 1]) {
          visited[pos + 1] = 1;
          queue[tail++] = pos + 1;
        }
        if (py > yStart && bridged[pos - w] && !visited[pos - w]) {
          visited[pos - w] = 1;
          queue[tail++] = pos - w;
        }
        if (py < yEnd && bridged[pos + w] && !visited[pos + w]) {
          visited[pos + w] = 1;
          queue[tail++] = pos + w;
        }
      }

      const bw = x1 - x0 + 1;
      const bh = y1 - y0 + 1;
      const boxArea = bw * bh;
      const areaShare = oilCount / Math.max(1, opaqueArea);
      const fillRatio = bridgedCount / Math.max(1, boxArea);
      const aspect = bw / Math.max(1, bh);

      if (areaShare < 0.014 || areaShare > 0.62) continue;
      if (fillRatio < 0.34) continue;
      if (bw > bodyW * 0.88 || bh < bodyH * 0.045) continue;
      if (aspect < 0.14 || aspect > 4.2) continue;

      const relCenterY = ((y0 + y1) * 0.5 - minY) / bodyH;
      const positionBonus = relCenterY >= 0.12 && relCenterY <= 0.62 ? 1.25 : 0.85;
      const score = oilCount * fillRatio * positionBonus;

      if (score > bestScore) {
        bestScore = score;
        bestBox = { x0, y0, x1, y1, aspect };
      }
    }
  }

  const minRequiredScore = opaqueArea * 0.012;
  if (bestBox && bestScore >= minRequiredScore) {
    const bw = bestBox.x1 - bestBox.x0 + 1;
    const bh = bestBox.y1 - bestBox.y0 + 1;
    const cx = (bestBox.x0 + bestBox.x1 + 1) * 0.5;
    const cy = (bestBox.y0 + bestBox.y1 + 1) * 0.5;

    return {
      left: Number(((cx / w) * 100).toFixed(2)),
      top: Number(((cy / h) * 100).toFixed(2)),
      width: Number(clamp((bw / w) * 100, 4.5, 58).toFixed(2)),
      height: Number(clamp((bh / h) * 100, 5.5, 58).toFixed(2)),
      rotate: 0,
      borderRadius: bestBox.aspect > 1.8 ? '999px' : '4px 4px 6px 6px',
      source: 'detected',
      imgW: w,
      imgH: h,
    };
  }

  // 3) If custom image looks like a face, place a cool round fluid lens covering ONE eye completely!
  const eyeLens = detectFaceEyeLens(data, w, h, opaqueArea, body, seedKey);
  if (eyeLens) {
    return eyeLens;
  }

  // 4) Otherwise, generate a generous medium-sized fun fluid gauge (8 shapes!)
  return makeFunFluidSystem(seedKey, w, h, data, body);
}

/**
 * Inspects a cart/vape/custom image for an existing oil window (orange/amber/yellow/lime-yellow).
 * If none is found: detects faces for a round eye-covering fluid lens, or generates a medium-sized
 * fun fluid gauge chosen from 8 unique shapes.
 */
export function detectOilWindow(src: string, seedKey: string): Promise<OilWindowBox> {
  if (!src) return Promise.resolve(fallbackBox(seedKey));
  const cacheKey = `${seedKey}|${hashString(src)}`;
  const cached = oilWindowCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const svgBox = detectInlineSvgOilWindow(src);
  if (svgBox) {
    oilWindowCache.set(cacheKey, svgBox);
    return Promise.resolve(svgBox);
  }

  const pending = inflightDetections.get(cacheKey);
  if (pending) return pending;

  const job = new Promise<OilWindowBox>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let result: OilWindowBox;
      try {
        result = analyzeImageForOilWindow(img, cacheKey);
      } catch {
        result = fallbackBox(cacheKey);
      }
      oilWindowCache.set(cacheKey, result);
      inflightDetections.delete(cacheKey);
      resolve(result);
    };
    img.onerror = () => {
      const result = fallbackBox(cacheKey);
      oilWindowCache.set(cacheKey, result);
      inflightDetections.delete(cacheKey);
      resolve(result);
    };
    img.src = src;
  });

  inflightDetections.set(cacheKey, job);
  return job;
}

export interface VapeGripPlacement {
  /** Center X% inside the 848x1184 hand art box */
  cxPct: number;
  /** Center Y% inside the 848x1184 hand art box */
  cyPct: number;
  /** Box width% inside the 848x1184 hand art box */
  widthPct: number;
  /** Box height% inside the 848x1184 hand art box */
  heightPct: number;
  /** Rotation in degrees matching the natural hand cradle */
  rotateDeg: number;
}

/**
 * Computes a generously sized, unique grip placement tied to a specific vape model,
 * category, and cutout aspect ratio so every vape (including wide custom imports like flags)
 * fills the hand clearly and realistically.
 */
export function getVapeGripPlacement(
  seedKey: string,
  category = '',
  imgW?: number,
  imgH?: number,
  isInlineSvg = false
): VapeGripPlacement {
  const rng = createRng(`grip|${seedKey}`);
  const cat = category.toLowerCase();
  const aspect =
    imgW && imgH && imgH > 0 ? clamp(imgW / imgH, 0.24, 1.85) : 0.52;
  const isWideCustom = !isInlineSvg && aspect >= 0.95;

  let targetH = isInlineSvg ? 26.8 : 23.8;
  let maxW = isInlineSvg ? 23.0 : isWideCustom ? 22.8 : 16.4;
  let cyBias = 0;

  if (isWideCustom) {
    // Wide custom imports (e.g., trans flag, square faces, custom art) expand nicely across the fingers
    targetH = 19.8 + rng() * 3.0;
    maxW = 21.8 + rng() * 2.2;
    cyBias = -0.3;
  } else if (cat.includes('510') || cat.includes('thca') || cat.includes('delta 8')) {
    targetH = (isInlineSvg ? 27.6 : 24.8) + rng() * 2.2;
    maxW = isInlineSvg ? 22.8 : 14.8;
    cyBias = -0.6;
  } else if (cat.includes('nicotine') || cat.includes('slushy') || cat.includes('light-up')) {
    targetH = (isInlineSvg ? 25.4 : 22.6) + rng() * 2.0;
    maxW = isInlineSvg ? 22.0 : 16.4;
    cyBias = 0;
  } else if (cat.includes('pod') || cat.includes('magnetic')) {
    targetH = (isInlineSvg ? 26.0 : 23.4) + rng() * 2.0;
    maxW = isInlineSvg ? 22.2 : 15.6;
    cyBias = 0.2;
  } else {
    targetH = (isInlineSvg ? 26.4 : 23.6) + rng() * 2.2;
    maxW = isInlineSvg ? 22.6 : 16.2;
    cyBias = 0;
  }

  const artAspect = 848 / 1184;
  const heightPct = clamp(targetH, isWideCustom ? 15.5 : 20.0, isInlineSvg ? 30.5 : 27.5);
  const naturalWidthPct = (heightPct * aspect) / artAspect;
  const widthPct = clamp(naturalWidthPct, isInlineSvg ? 14.0 : 11.2, maxW);

  const cxPct = clamp(
    51.9 + (rng() - 0.5) * 1.1,
    50.8,
    53.0
  );
  const cyPct = clamp(
    52.4 + cyBias - (heightPct - 24) * 0.22 + (rng() - 0.5) * 1.0,
    49.8,
    54.2
  );
  const rotateDeg = Number((isWideCustom ? 3.5 + rng() * 3.5 : 6.6 + rng() * 4.2).toFixed(2));

  return {
    cxPct: Number(cxPct.toFixed(2)),
    cyPct: Number(cyPct.toFixed(2)),
    widthPct: Number(widthPct.toFixed(2)),
    heightPct: Number(heightPct.toFixed(2)),
    rotateDeg,
  };
}
