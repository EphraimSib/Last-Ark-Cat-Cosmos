/** RiotGuard, SpiderMech, TentacleMech, ScytheMech and BladeMech. (x, y) is the feet. */
import { glow } from '../systems/PostFX';

type Draw = (c: CanvasRenderingContext2D, x: number, y: number, t: number) => void;
const RED = '#ff1f45';

function limb(c: CanvasRenderingContext2D, x: number, y: number, p: number[], w = 4): void {
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x + p[0], y + p[1]);
  c.quadraticCurveTo(x + p[2], y + p[3], x + p[4], y + p[5]);
  c.stroke();
}
const body = (c: CanvasRenderingContext2D, color: string) => (c.fillStyle = c.strokeStyle = color);
const humanoid = (c: CanvasRenderingContext2D, x: number, y: number) => {
  c.fillRect(x - 11, y - 48, 22, 26);
  c.fillRect(x - 7, y - 61, 14, 12);
  limb(c, x, y, [-6, -22, -13, -12, -8, 0], 6);
  limb(c, x, y, [6, -22, 13, -12, 8, 0], 6);
};

export const SpiderMech: Draw = (c, x, y, t) => {
  body(c, '#4b5563');
  c.fillRect(x - 17, y - 34, 34, 16);
  for (const d of [-1, 1]) {
    limb(c, x, y, [d * 10, -24, d * 34, -38, d * 32, 0]);
    limb(c, x, y, [d * 6, -20, d * 20, -26, d * 17, 0]);
    c.fillRect(x + d * 8 - 3, y - 46, 6, 12);
    c.fillRect(x + d * 8 - (d < 0 ? 18 : -0), y - 46, 18, 5);
  }
  glow(c, RED, () => c.fillRect(x - 6, y - 29, 12, 4 + Math.sin(t * 6)));
};

export const TentacleMech: Draw = (c, x, y, t) => {
  body(c, '#cbd5e1');
  c.beginPath();
  c.ellipse(x, y - 46, 12, 15, 0, 0, Math.PI * 2);
  c.fill();
  [-28, -16, -5, 7, 18, 30].forEach((d, i) => {
    body(c, i % 2 ? '#1f2937' : '#9ca3af');
    limb(c, x, y, [0, -36, d * 1.6, -26 + Math.sin(t * 3 + i) * 12, d, 0], 3);
  });
  glow(c, RED, () => c.fillRect(x - 6, y - 49, 12, 3));
};

export const ScytheMech: Draw = (c, x, y, t) => {
  body(c, '#1e3a8a');
  c.fillRect(x - 18, y - 30, 36, 16);
  limb(c, x, y, [-12, -16, -26, -14, -18, 0], 6);
  limb(c, x, y, [12, -16, 26, -14, 20, 0], 6);
  const sway = Math.sin(t * 3) * 4;
  limb(c, x, y, [-16, -26, -52, -76 + sway, -8, -74 + sway], 5);
  glow(c, RED, () => {
    limb(c, x, y, [-8, -74 + sway, 30, -88 + sway, 36, -42], 8);
    c.fillRect(x + 8, y - 26, 8, 3);
  });
};

export const BladeMech: Draw = (c, x, y, t) => {
  body(c, '#6b7280');
  humanoid(c, x, y);
  glow(c, RED, () => {
    for (const d of [-1, 1]) limb(c, x, y, [d * 14, -34, d * 24, -18, d * 36, -2 + Math.sin(t * 5) * 2], 3);
    c.fillRect(x - 5, y - 57, 10, 3);
  });
};

export const RiotGuard: Draw = (c, x, y) => {
  body(c, '#111827');
  humanoid(c, x, y);
  c.fillStyle = 'rgba(148,163,184,.55)';
  c.fillRect(x + 12, y - 50, 10, 48);
  body(c, '#374151');
  limb(c, x, y, [-12, -34, -20, -24, -26, -8], 3);
  glow(c, '#60a5fa', () => c.fillRect(x - 5, y - 57, 10, 3));
};
