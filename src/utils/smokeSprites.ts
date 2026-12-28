/**
 * Pre-renders comic 7-lobe smoke clouds with inner spirals once per tint color
 * onto small offscreen canvases so animation loops can blit via drawImage instead
 * of rebuilding ~43 path commands + strokes per cloud every frame.
 */

const SPRITE_SIZE = 160;
const HALF = SPRITE_SIZE / 2;
const BASE_RADIUS = 56;
const OUTLINE_COLOR = '#1a0b22';
const OUTLINE_WIDTH = 5;

const spriteCache = new Map<string, HTMLCanvasElement>();

function getCloudSprite(color: string): HTMLCanvasElement | null {
  const cached = spriteCache.get(color);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.translate(HALF, HALF);
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = OUTLINE_WIDTH;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  for (let k = 0; k < 7; k++) {
    const a = k * 0.898;
    ctx.arc(
      Math.cos(a) * BASE_RADIUS * 0.62,
      Math.sin(a) * BASE_RADIUS * 0.62,
      BASE_RADIUS * 0.45,
      a - 1.3,
      a + 1.3
    );
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  for (let t = 0; t < 36; t++) {
    const a = t * 0.33;
    const d = (BASE_RADIUS * 0.6 * t) / 36;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.stroke();

  spriteCache.set(color, canvas);
  return canvas;
}

export function drawCachedCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  spin: number,
  color: string
) {
  const sprite = getCloudSprite(color);
  if (!sprite || r <= 0.5) return;

  const scale = r / BASE_RADIUS;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.scale(scale, scale);
  ctx.drawImage(sprite, -HALF, -HALF);
  ctx.restore();
}
