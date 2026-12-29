/** Ships (15 distinct classes), docking stations, ship upgrades, and PC-98 first-person cockpit. */
import { blackHoleForSpace, type ExpansionHost } from './expansion';
import { drawFirstPersonCockpit2D, drawShipTopDown2D, drawStation2D } from './render/artwork2d';
import { getShipUpgradeBonuses } from './shipUpgrades';
import type { SpaceWorldState } from './types';
import { stageHeight, stageWidth } from './viewport';

export interface Ship {
  id: string;
  name: string;
  role: string;
  cost: number;
  shield: number;
  speed: number;
  fireBonus: number;
  hull: string;
  trim: string;
  wing: number;
}

export const SHIPS: Ship[] = [
  { id: 'nightwing', name: 'Ark-7 Nightwing', role: 'Delta Fighter', cost: 0, shield: 0, speed: 0, fireBonus: 0, hull: '#e5e9ef', trim: '#38bdf8', wing: 34 },
  { id: 'kestrel', name: 'Kestrel Scout', role: 'Interceptor', cost: 60, shield: 15, speed: 0.3, fireBonus: 0.05, hull: '#f8fafc', trim: '#dc2626', wing: 28 },
  { id: 'viper', name: 'Viper Fang', role: 'Twin Striker', cost: 95, shield: 25, speed: 0.25, fireBonus: 0.15, hull: '#15803d', trim: '#4ade80', wing: 28 },
  { id: 'bulwark', name: 'Bulwark Gunship', role: 'Heavy Gunship', cost: 140, shield: 80, speed: 0.05, fireBonus: 0.2, hull: '#59636f', trim: '#ef4444', wing: 32 },
  { id: 'phantom', name: 'Phantom Wraith', role: 'Stealth Wing', cost: 185, shield: 55, speed: 0.4, fireBonus: 0.2, hull: '#1e1b4b', trim: '#a78bfa', wing: 38 },
  { id: 'aurora', name: 'Aurora Explorer', role: 'Ring Explorer', cost: 260, shield: 70, speed: 0.28, fireBonus: 0.15, hull: '#64748b', trim: '#fb923c', wing: 40 },
  { id: 'valkyrie', name: 'Valkyrie Lance', role: 'Forward-Swept', cost: 310, shield: 65, speed: 0.42, fireBonus: 0.25, hull: '#dbeafe', trim: '#2563eb', wing: 33 },
  { id: 'titan', name: 'Titan Hauler', role: 'Armored Corvette', cost: 355, shield: 120, speed: 0.12, fireBonus: 0.22, hull: '#475569', trim: '#f97316', wing: 36 },
  { id: 'sunlance', name: 'Sunlance 07', role: 'Needle Ace', cost: 400, shield: 80, speed: 0.46, fireBonus: 0.35, hull: '#eab308', trim: '#fef08a', wing: 32 },
  { id: 'corsair', name: 'Crimson Corsair', role: 'Raider Fighter', cost: 460, shield: 90, speed: 0.38, fireBonus: 0.4, hull: '#b91c1c', trim: '#fbbf24', wing: 30 },
  { id: 'tempest', name: 'Tempest Frigate', role: 'Escort Frigate', cost: 540, shield: 140, speed: 0.26, fireBonus: 0.42, hull: '#64748b', trim: '#06b6d4', wing: 38 },
  { id: 'aegis', name: 'Aegis Bastion', role: 'Shield Cruiser', cost: 640, shield: 210, speed: 0.18, fireBonus: 0.32, hull: '#93c5fd', trim: '#38bdf8', wing: 36 },
  { id: 'nebula', name: 'Nebula Nova', role: 'Plasma Bomber', cost: 760, shield: 135, speed: 0.32, fireBonus: 0.55, hull: '#7e22ce', trim: '#f0abfc', wing: 34 },
  { id: 'sovereign', name: 'Sovereign Dread', role: 'Dreadnought', cost: 920, shield: 240, speed: 0.2, fireBonus: 0.6, hull: '#1e293b', trim: '#eab308', wing: 42 },
  { id: 'celestial', name: 'Celestial Crown', role: 'Apex Flagship', cost: 1200, shield: 300, speed: 0.48, fireBonus: 0.75, hull: '#f8fafc', trim: '#facc15', wing: 44 },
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
export const currentShip = () => SHIPS.find((s) => s.id === fleet().current) ?? SHIPS[0];

export const view = { first: false };
let docked = false;
const applied = new WeakMap<SpaceWorldState, number>();
export const stations = (s: SpaceWorldState) => [
  { x: -s.worldRadius * 0.12, y: s.worldRadius * 0.1 },
  { x: s.worldRadius * 0.3, y: s.worldRadius * 0.45 },
];

export function updateFleet(h: ExpansionHost, dt: number): void {
  const s = h.space;
  if (h.mode !== 'SPACE' || !s) return;
  const ship = currentShip();
  const bonus = getShipUpgradeBonuses();
  const desiredShieldBonus = ship.shield + bonus.shieldBonus;
  const had = applied.get(s) ?? 0;
  if (had !== desiredShieldBonus) {
    s.maxShield += desiredShieldBonus - had;
    if (desiredShieldBonus > had) s.shield += desiredShieldBonus - had;
    s.shield = Math.min(s.shield, s.maxShield);
    applied.set(s, desiredShieldBonus);
  }
  const totalSpeed = ship.speed + bonus.speedBonus;
  s.shipX += s.shipVx * totalSpeed * dt;
  s.shipY += s.shipVy * totalSpeed * dt;
  const near = stations(s).some((p) => Math.hypot(p.x - s.shipX, p.y - s.shipY) < 70);
  if (near && !docked) {
    s.shipVx = s.shipVy = 0;
    window.dispatchEvent(new Event('ark-dock'));
  }
  docked = near;
}

/** Rich 2D ship pointing along +x, drawn at the origin. */
export function drawHull(c: CanvasRenderingContext2D, hit: boolean, boosting = false): void {
  const s = currentShip();
  drawShipTopDown2D(c, s.id, boosting ? 1.2 : 0.75, performance.now() / 1000, hit, boosting);
}

export function drawFleet(h: ExpansionHost): void {
  const s = h.space;
  if (h.mode !== 'SPACE' || !s) return;
  const c = h.ctx;
  const w = stageWidth();
  const ht = stageHeight();
  const t = performance.now() / 1000;
  c.save();

  if (!view.first) {
    c.font = '700 10px "IBM Plex Mono", monospace';
    c.textAlign = 'center';
    const list = stations(s);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const x = p.x - h.camX + w / 2;
      const y = p.y - h.camY + ht / 2;
      const variant = (s.sector + i) % 2;
      drawStation2D(c, x, y, 42, t, variant);
      c.fillStyle = variant === 1 ? '#bae6fd' : '#fcd34d';
      c.fillText(variant === 1 ? 'ORBITAL HUB' : 'CITADEL STATION', x, y + 66);
    }
    c.restore();
    return;
  }

  const steerX = Math.max(-1, Math.min(1, s.shipVx / 260));
  const steerY = Math.max(-1, Math.min(1, s.shipVy / 260));
  const muzzleFlash = s.fireCooldown > 0.06 ? 1 : s.plasmaCooldown > 0.35 ? 1.3 : 0;

  drawFirstPersonCockpit2D({
    ctx: c,
    w,
    h: ht,
    time: t,
    space: s,
    shipId: currentShip().id,
    steerX,
    steerY,
    hullRatio: h.hull / 100,
    muzzleFlash,
    stations: stations(s),
    blackHole: blackHoleForSpace(s),
  });
  c.restore();
}
