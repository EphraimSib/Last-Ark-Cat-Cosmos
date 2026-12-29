/** Upgraded 3D-shaded enemy mechs: RiotGuard, SpiderMech, TentacleMech, BladeMech. (x, y) is the feet. */
import { glow } from '../systems/PostFX';

type Draw = (c: CanvasRenderingContext2D, x: number, y: number, t: number) => void;
const RED = '#ff1f45';

function drawShadow(c: CanvasRenderingContext2D, x: number, y: number, r = 24): void {
  const g = c.createRadialGradient(x, y + 2, 3, x, y + 2, r);
  g.addColorStop(0, 'rgba(0,0,0,0.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, y + 2, r, 6.5, 0, 0, Math.PI * 2);
  c.fill();
}

function limb(c: CanvasRenderingContext2D, x: number, y: number, p: number[], w = 4): void {
  c.lineWidth = w;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x + p[0], y + p[1]);
  c.quadraticCurveTo(x + p[2], y + p[3], x + p[4], y + p[5]);
  c.stroke();
}

function metal(c: CanvasRenderingContext2D, x: number, w: number, light: string, mid: string, dark: string) {
  const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, dark);
  g.addColorStop(0.35, light);
  g.addColorStop(0.75, mid);
  g.addColorStop(1, dark);
  return g;
}

const humanoid3D = (
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  light: string,
  mid: string,
  dark: string
) => {
  // Legs with metallic shading
  c.strokeStyle = dark;
  limb(c, x, y, [-7, -24, -14, -12, -9, -1], 8);
  limb(c, x, y, [7, -24, 14, -12, 9, -1], 8);
  c.strokeStyle = mid;
  limb(c, x, y, [-7, -24, -13, -12, -9, -1], 4);
  limb(c, x, y, [7, -24, 13, -12, 9, -1], 4);

  // Armored torso
  c.fillStyle = metal(c, x, 26, light, mid, dark);
  c.beginPath();
  c.moveTo(x - 14, y - 50);
  c.lineTo(x + 14, y - 50);
  c.lineTo(x + 10, y - 22);
  c.lineTo(x - 10, y - 22);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.22)';
  c.lineWidth = 1;
  c.stroke();

  // Pauldrons
  c.fillStyle = metal(c, x - 14, 10, light, mid, dark);
  c.beginPath();
  c.roundRect(x - 19, y - 51, 10, 11, 4);
  c.fill();
  c.fillStyle = metal(c, x + 14, 10, light, mid, dark);
  c.beginPath();
  c.roundRect(x + 9, y - 51, 10, 11, 4);
  c.fill();

  // Sculpted helmet
  c.fillStyle = metal(c, x, 16, light, mid, dark);
  c.beginPath();
  c.roundRect(x - 8, y - 65, 16, 14, 5);
  c.fill();
};

export const SpiderMech: Draw = (c, x, y, t) => {
  drawShadow(c, x, y, 34);
  const bob = Math.sin(t * 5) * 1.5;
  c.strokeStyle = '#334155';
  for (const d of [-1, 1]) {
    limb(c, x, y, [d * 11, -24 + bob, d * 36, -42 + bob, d * 33, 0], 5);
    limb(c, x, y, [d * 7, -20 + bob, d * 22, -28 + bob, d * 18, 0], 4);
    c.strokeStyle = '#94a3b8';
    limb(c, x, y, [d * 11, -24 + bob, d * 34, -40 + bob, d * 32, -2], 1.6);
    c.strokeStyle = '#334155';
    // Twin shoulder cannons
    c.fillStyle = metal(c, x + d * 11, 10, '#cbd5e1', '#64748b', '#1e293b');
    c.fillRect(x + d * 11 - 4, y - 48 + bob, 8, 15);
    c.fillRect(x + d * 11 - (d < 0 ? 18 : 0), y - 48 + bob, 18, 5.5);
  }
  c.fillStyle = metal(c, x, 38, '#94a3b8', '#475569', '#0f172a');
  c.beginPath();
  c.roundRect(x - 19, y - 36 + bob, 38, 18, 6);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.22)';
  c.lineWidth = 1;
  c.stroke();
  glow(c, RED, () => {
    c.fillRect(x - 7, y - 29 + bob, 14, 4 + Math.sin(t * 6) * 0.6);
  });
};

export const TentacleMech: Draw = (c, x, y, t) => {
  drawShadow(c, x, y, 28);
  const bob = Math.sin(t * 3) * 3;
  [-28, -16, -5, 7, 18, 30].forEach((d, i) => {
    c.strokeStyle = i % 2 ? '#1f2937' : '#64748b';
    limb(c, x, y, [0, -38 + bob, d * 1.6, -26 + Math.sin(t * 3 + i) * 12, d, 0], 4);
    c.strokeStyle = '#cbd5e1';
    limb(c, x, y, [0, -38 + bob, d * 1.5, -26 + Math.sin(t * 3 + i) * 12, d, -2], 1.2);
  });
  const head = c.createRadialGradient(x - 5, y - 53 + bob, 2, x, y - 48 + bob, 18);
  head.addColorStop(0, '#f8fafc');
  head.addColorStop(0.55, '#94a3b8');
  head.addColorStop(1, '#1e293b');
  c.fillStyle = head;
  c.beginPath();
  c.ellipse(x, y - 48 + bob, 15, 17, 0, 0, Math.PI * 2);
  c.fill();
  glow(c, '#d946ef', () => c.fillRect(x - 8, y - 51 + bob, 16, 4));
};

export const BladeMech: Draw = (c, x, y, t) => {
  drawShadow(c, x, y, 24);
  humanoid3D(c, x, y, '#e2e8f0', '#64748b', '#1e293b');
  glow(c, RED, () => {
    for (const d of [-1, 1]) {
      limb(c, x, y, [d * 14, -36, d * 26, -18, d * 39, -2 + Math.sin(t * 5) * 3], 4);
    }
    c.fillRect(x - 6, y - 60, 12, 3.5);
  });
};

export const RiotGuard: Draw = (c, x, y) => {
  drawShadow(c, x, y, 22);
  humanoid3D(c, x, y, '#475569', '#1e293b', '#090d16');
  // 3D ballistic riot shield
  const sg = c.createLinearGradient(x + 11, y - 54, x + 24, y - 2);
  sg.addColorStop(0, 'rgba(226, 232, 240, 0.78)');
  sg.addColorStop(0.5, 'rgba(100, 116, 139, 0.65)');
  sg.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
  c.fillStyle = sg;
  c.beginPath();
  c.roundRect(x + 12, y - 52, 11, 50, 3);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.45)';
  c.lineWidth = 1;
  c.stroke();
  c.strokeStyle = '#475569';
  limb(c, x, y, [-13, -36, -21, -24, -27, -8], 4);
  glow(c, '#38bdf8', () => c.fillRect(x - 6, y - 60, 12, 3.5));
};
