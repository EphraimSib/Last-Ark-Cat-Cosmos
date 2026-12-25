/** Ships, docking stations and the first-person cockpit. */
import type { ExpansionHost } from './expansion';
import type { SpaceWorldState } from './types';

export interface Ship {
  id: string; name: string; cost: number; shield: number; speed: number;
  hull: string; trim: string; wing: number;
}
export const SHIPS: Ship[] = [
  { id: 'nightwing', name: 'Nightwing Stealth', cost: 0, shield: 0, speed: 0, hull: '#15171c', trim: '#e0b34a', wing: 34 },
  { id: 'kestrel', name: 'Kestrel Scout', cost: 60, shield: 0, speed: 0.35, hull: '#e8eef7', trim: '#38bdf8', wing: 20 },
  { id: 'bulwark', name: 'Bulwark Gunship', cost: 140, shield: 80, speed: 0, hull: '#59636f', trim: '#ef4444', wing: 26 },
  { id: 'sunlance', name: 'Sunlance 07 Starfighter', cost: 400, shield: 60, speed: 0.45, hull: '#f8fafc', trim: '#f97316', wing: 30 },
  { id: 'aurora', name: 'Aurora Explorer', cost: 260, shield: 50, speed: 0.25, hull: '#2b1d4a', trim: '#34d399', wing: 40 },
];

export function fleet(): { owned: string[]; current: string } {
  try {
    const f = JSON.parse(localStorage.getItem('lastark-fleet') || 'null');
    if (f) return f;
  } catch {
    /* storage unavailable */
  }
  return { owned: ['nightwing'], current: 'nightwing' };
}
export const saveFleet = (f: ReturnType<typeof fleet>) =>
  localStorage.setItem('lastark-fleet', JSON.stringify(f));
const current = () => SHIPS.find((s) => s.id === fleet().current) ?? SHIPS[0];

export const view = { first: false };
let docked = false;
const applied = new WeakMap<SpaceWorldState, number>();
const stations = (s: SpaceWorldState) => [
  { x: -s.worldRadius * 0.12, y: s.worldRadius * 0.1 },
  { x: s.worldRadius * 0.3, y: s.worldRadius * 0.45 },
];

export function updateFleet(h: ExpansionHost, dt: number): void {
  const s = h.space;
  if (h.mode !== 'SPACE' || !s) return;
  const ship = current();
  const had = applied.get(s) ?? 0;
  if (had !== ship.shield) {
    s.maxShield += ship.shield - had;
    s.shield = Math.min(s.shield, s.maxShield);
    applied.set(s, ship.shield);
  }
  s.shipX += s.shipVx * ship.speed * dt;
  s.shipY += s.shipVy * ship.speed * dt;
  const near = stations(s).some((p) => Math.hypot(p.x - s.shipX, p.y - s.shipY) < 70);
  if (near && !docked) {
    s.shipVx = s.shipVy = 0;
    window.dispatchEvent(new Event('ark-dock'));
  }
  docked = near;
}

/** Ship pointing along +x, drawn at the origin. */
export function drawHull(c: CanvasRenderingContext2D, hit: boolean): void {
  const s = current();
  c.fillStyle = hit ? '#fecaca' : s.hull;
  c.strokeStyle = s.trim;
  c.lineWidth = 1.5;
  c.beginPath();
  [[30, 0], [4, -8], [-22, -s.wing], [-16, -12], [-24, -6], [-18, 0], [-24, 6], [-16, 12], [-22, s.wing], [4, 8]]
    .forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = s.trim;
  c.fillRect(-4, -2, 14, 4);
  if (s.id === 'sunlance') {
    c.font = 'bold 8px sans-serif';
    c.fillText('07', -17, -13);
  }
}

export function drawFleet(h: ExpansionHost): void {
  const s = h.space;
  if (h.mode !== 'SPACE' || !s) return;
  const c = h.ctx;
  const w = window.innerWidth;
  const ht = window.innerHeight;
  c.save();
  if (!view.first) {
    c.font = 'bold 12px sans-serif';
    c.textAlign = 'center';
    for (const p of stations(s)) {
      const x = p.x - h.camX + w / 2;
      const y = p.y - h.camY + ht / 2;
      drawStation(c, x, y, 34);
      c.fillText('DOCKING STATION', x, y + 58);
    }
    c.restore();
    return;
  }
  c.fillStyle = '#03060d';
  c.fillRect(0, 0, w, ht);
  c.fillStyle = '#cbd5e1';
  for (let i = 0; i < 90; i++) {
    const x = (((i * 137 - s.shipAngle * w) % w) + w) % w;
    c.fillRect(x, (i * 71) % ht, 1.5, 1.5);
  }
  const seen = [
    ...s.planets.map((p) => ({ x: p.x, y: p.y, r: p.radius, color: p.colorRim, kind: 'planet', label: p.name })),
    ...stations(s).map((p) => ({ x: p.x, y: p.y, r: 40, color: '#f5c35a', kind: 'station', label: 'Station' })),
    ...s.raiders.map((p) => ({ x: p.x, y: p.y, r: 22, color: '#ef4444', kind: 'raider', label: 'Raider' })),
  ]
    .map((o) => {
      const d = Math.hypot(o.x - s.shipX, o.y - s.shipY);
      const a = Math.atan2(o.y - s.shipY, o.x - s.shipX) - s.shipAngle;
      return { ...o, d, a: Math.atan2(Math.sin(a), Math.cos(a)) };
    })
    .filter((o) => Math.abs(o.a) < 1.1)
    .sort((a, b) => b.d - a.d);
  c.font = '12px sans-serif';
  c.textAlign = 'center';
  for (const o of seen) {
    const x = w / 2 + Math.tan(o.a) * w * 0.42;
    const y = ht * 0.42;
    const r = Math.min(ht * 0.3, Math.max(3, (o.r * 320) / Math.max(o.d, 60)));
    c.fillStyle = o.color;
    if (o.kind === 'station') drawStation(c, x, y, r);
    else {
      c.beginPath();
      if (o.kind === 'planet') c.arc(x, y, r, 0, Math.PI * 2);
      else {
        c.moveTo(x, y + r / 2);
        c.lineTo(x - r * 1.6, y - r / 2);
        c.lineTo(x + r * 1.6, y - r / 2);
      }
      c.fill();
    }
    c.fillStyle = '#e2e8f0';
    c.fillText(`${o.label} ${Math.round(o.d)}m`, x, y + r + 16);
  }
  // cockpit frame, crosshair and dashboard
  c.fillStyle = '#0b0e14';
  c.strokeStyle = '#e0b34a';
  c.lineWidth = 2;
  for (const [edge, inner] of [[0, w * 0.13], [w, w * 0.87]]) {
    c.beginPath();
    c.moveTo(edge, 0);
    c.lineTo(inner, 0);
    c.lineTo(edge, ht * 0.75);
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.moveTo(0, ht);
  c.lineTo(0, ht * 0.8);
  c.lineTo(w * 0.3, ht * 0.68);
  c.lineTo(w * 0.7, ht * 0.68);
  c.lineTo(w, ht * 0.8);
  c.lineTo(w, ht);
  c.fill();
  c.stroke();
  c.strokeStyle = '#34d399';
  c.strokeRect(w / 2 - 12, ht * 0.42 - 12, 24, 24);
  c.fillStyle = '#34d399';
  c.fillText(`SHIELD ${Math.round(s.shield)}   ENERGY ${Math.round(s.weaponEnergy)}`, w / 2, ht * 0.75);
  c.restore();
}

function drawStation(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.save();
  c.translate(x, y);
  c.strokeStyle = c.fillStyle = '#f5c35a';
  c.lineWidth = Math.max(2, r / 7);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.stroke();
  c.rotate(performance.now() / 3000);
  c.fillRect(-r, -r / 12, r * 2, r / 6);
  c.fillRect(-r / 12, -r, r / 6, r * 2);
  c.restore();
}
