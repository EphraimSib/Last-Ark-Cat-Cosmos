/** Dusk megacity: brutalist towers, pillar platforms, hovercars and fog. World coordinates. */
import { fog, glow } from '../systems/PostFX';

export function drawCitySkyline(
  c: CanvasRenderingContext2D, camX: number, groundAt: (x: number) => number, shipX: number,
): void {
  const t = performance.now() / 1000;
  const base = groundAt(camX) + 40;
  const sky = c.createLinearGradient(0, base - 420, 0, base);
  sky.addColorStop(0, 'rgba(31,42,68,0)');
  sky.addColorStop(1, 'rgba(255,110,140,.45)');
  c.fillStyle = sky;
  c.fillRect(camX - 800, base - 420, 1600, 420);

  for (let i = Math.floor((camX - 800) / 120); i * 120 < camX + 800; i++) {
    const n = Math.abs((i * 7919) % 997);
    const x = i * 120;
    if (Math.abs(x - shipX) < 180) continue;
    const top = base - 170 - (n % 200);
    c.fillStyle = n % 2 ? '#1f2a44' : '#2b3450';
    if (n % 5 === 0) {
      c.fillRect(x + 28, top, 26, base - top);
      c.beginPath();
      c.ellipse(x + 41, top, 62, 13, 0, 0, Math.PI * 2);
      c.fill();
    } else c.fillRect(x, top, 78, base - top);
    c.fillStyle = n % 3 ? '#fbbf24' : '#67e8f9';
    for (let y = top + 24; y < base - 30; y += 24)
      for (let k = 0; k < 4; k++) if ((y + k * 7 + n) % 5 < 2) c.fillRect(x + 30 + (k % 2) * 14, y + (k > 1 ? 10 : 0), 4, 5);
    if (n % 7 === 0) glow(c, '#ff1f45', () => c.fillRect(x + 8, top + 40, 6, 46));
  }
  fog(c, camX - 800, base - 200, 1600, 200);

  for (let i = 0; i < 4; i++) {
    const dir = i % 2 ? 1 : -1;
    const x = camX + dir * (((t * (70 + i * 25) + i * 400) % 1600) - 800);
    const y = base - 220 - i * 36;
    c.fillStyle = '#4b5563';
    c.beginPath();
    c.ellipse(x, y, 30, 9, 0, 0, Math.PI * 2);
    c.fill();
    glow(c, '#ff1f45', () => c.fillRect(x - dir * 32, y - 2, 8, 4));
  }
}
