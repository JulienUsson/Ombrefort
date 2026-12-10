export type Ctx = CanvasRenderingContext2D;
export type Fill = string | CanvasGradient;

const TAU = Math.PI * 2;

export function circ(c: Ctx, x: number, y: number, r: number, f: Fill): void {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fillStyle = f;
  c.fill();
}

export function ell(c: Ctx, x: number, y: number, rx: number, ry: number, f: Fill): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = f;
  c.fill();
}

export function line(c: Ctx, x1: number, y1: number, x2: number, y2: number, col: string, w: number): void {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.stroke();
}

export function poly(c: Ctx, pts: ReadonlyArray<readonly [number, number]>, f: Fill): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = f;
  c.fill();
}

export function shade(c: Ctx, x: number, y: number, r: number): void {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,.3)');
  g.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,.3)');
  circ(c, x, y, r, g);
}

export function outlinedText(c: Ctx, text: string, x: number, y: number, size: number, fill: string, stroke: string): void {
  c.font = `${size}px "Lilita One", sans-serif`;
  c.textAlign = 'center';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.16;
  c.strokeStyle = stroke;
  c.strokeText(text, x, y);
  c.fillStyle = fill;
  c.fillText(text, x, y);
}
