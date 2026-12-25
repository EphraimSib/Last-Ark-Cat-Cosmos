/** v1.0.5: planet creatures, towns, cities, police, traffic, ship lock, outfits, AETHER bot, forge. */
import type { ExpansionHost } from './expansion';
import { getGroundYAt } from './render/renderer';
import type { PlanetSurfaceState } from './types';

export const OUTFITS = [
  { name: 'Flight suit', cost: 0, color: '', cape: false },
  { name: 'Crimson cape', cost: 30, color: '#b91c1c', cape: true },
  { name: 'Shadow armour', cost: 60, color: '#1f2937', cape: false },
  { name: 'Royal explorer', cost: 90, color: '#6d28d9', cape: true },
];
export interface Gear { power: number; outfit: number; owned: number[]; locked: boolean }
export function gear(): Gear {
  try {
    const g = JSON.parse(localStorage.getItem('lastark-gear') || 'null');
    if (g) return g;
  } catch {
    /* storage unavailable */
  }
  return { power: 1, outfit: 0, owned: [0], locked: false };
}
export const saveGear = (g: Gear) => localStorage.setItem('lastark-gear', JSON.stringify(g));

type Kind = 'scorpion' | 'tentacle' | 'sentinel' | 'gunner' | 'police';
interface Foe { kind: Kind; x: number; home: number; hp: number; wait: number }
const STATS: Record<Kind, { hp: number; speed: number; range: number; hit: number; color: string }> = {
  scorpion: { hp: 3, speed: 60, range: 30, hit: 5, color: '#1e3a8a' },
  tentacle: { hp: 4, speed: 35, range: 55, hit: 4, color: '#6b7280' },
  sentinel: { hp: 8, speed: 40, range: 36, hit: 9, color: '#9ca3af' },
  gunner: { hp: 3, speed: 25, range: 220, hit: 4, color: '#57534e' },
  police: { hp: 6, speed: 75, range: 30, hit: 6, color: '#111827' },
};

let surface: PlanetSurfaceState | null = null;
let foes: Foe[] = [];
let place = 0; // 0 wild, 1 town, 2 city
let wanted = false;
let zap = 0;
let buddyX = 0;

const hash = (s: string) => [...s].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);

function populate(h: ExpansionHost, s: PlanetSurfaceState): void {
  surface = s;
  wanted = false;
  buddyX = h.playerX;
  const seed = hash(h.currentPlanetId);
  place = seed % 3;
  const wild: Kind[] = ['scorpion', 'tentacle', 'gunner', 'sentinel'];
  foes = [];
  for (let i = 0; i < 9; i++) {
    const kind = place === 2 ? 'police' : i === 8 ? 'sentinel' : wild[(seed + (i % 2)) % 3];
    const x = 800 + ((seed % 300) + i * 720) % (s.width - 1000);
    foes.push({ kind, x, home: x, hp: STATS[kind].hp, wait: 1 });
  }
  if (place) h.showToast(place === 2 ? 'Big city ahead. Police patrol here: no shooting.' : 'A small town is nearby.');
}

/** Laser hit on creatures or police. Returns where the beam stops, or null. */
export function shootFoe(h: ExpansionHost, dir: number): number | null {
  if (place === 2 && !wanted) {
    wanted = true;
    h.showToast('Shots fired in the city! Police are after you.');
  }
  const hit = foes
    .filter((f) => (f.x - h.playerX) * dir > 0 && Math.abs(f.x - h.playerX) < 340)
    .sort((a, b) => Math.abs(a.x - h.playerX) - Math.abs(b.x - h.playerX))[0];
  if (!hit) return null;
  const x = hit.x;
  hit.hp -= gear().power;
  h.spawnParticles(x, h.playerY - 22, '#ff5470', 8);
  if (hit.hp <= 0) {
    foes = foes.filter((f) => f !== hit);
    h.resources.crystal += hit.kind === 'sentinel' ? 8 : 2;
    h.resources.ore += 3;
    h.spawnText(x, h.playerY - 60, 'Defeated! loot collected', '#7cf5c4');
  }
  return x;
}

export function updateWorld(h: ExpansionHost, dt: number): void {
  const s = h.surface;
  if (h.mode !== 'PLANET' || !s) return;
  if (s !== surface) populate(h, s);
  buddyX += (h.playerX - h.playerFacing * 55 - buddyX) * Math.min(1, dt * 4);
  zap -= dt;
  for (const f of foes) {
    const st = STATS[f.kind];
    const gap = h.playerX - f.x;
    const angry = (f.kind !== 'police' || wanted) && Math.abs(gap) < 360;
    f.wait -= dt;
    if (angry) {
      if (Math.abs(gap) > st.range) f.x += Math.sign(gap) * st.speed * dt;
      else if (f.wait <= 0) {
        f.wait = 2;
        h.hull = Math.max(1, h.hull - st.hit);
        h.triggerShake(5, 0.2);
        h.spawnText(h.playerX, h.playerY - 55, `-${st.hit} hull`, '#ff5470');
      }
    } else f.x = f.home + Math.sin(performance.now() / 1500 + f.home) * 60;
  }
  const near = foes.find((f) => (f.kind !== 'police' || wanted) && Math.abs(f.x - buddyX) < 180);
  if (near && zap <= 0) {
    zap = 3;
    near.hp -= 1;
    h.spawnParticles(near.x, h.playerY - 30, '#34d399', 8);
    foes = foes.filter((f) => f.hp > 0);
  }
  // an unlocked ship left far behind can be raided
  if (!gear().locked && Math.abs(h.playerX - s.shipX) > 1400 && !raided.has(s)) {
    raided.add(s);
    const lost = Math.min(8, h.resources.ore);
    h.resources.ore -= lost;
    h.showToast(`Scavengers raided your unlocked ship: -${lost} ore. Lock it next time.`);
  }
}
const raided = new WeakSet<PlanetSurfaceState>();

/** Drawn behind the terrain, in world coordinates. */
export function drawScenery(c: CanvasRenderingContext2D, s: PlanetSurfaceState, camX: number): void {
  if (s !== surface || !place) return;
  const t = performance.now() / 1000;
  const step = place === 2 ? 130 : 210;
  for (let x = Math.floor((camX - 700) / step) * step; x < camX + 700; x += step) {
    if (x < 500 || Math.abs(x - s.shipX) < 200) continue;
    const n = hash(`b${x}`);
    const y = getGroundYAt(s, x) + 30;
    const hi = place === 2 ? 190 + (n % 170) : 70 + (n % 40);
    const wide = place === 2 ? 76 : 100;
    c.fillStyle = place === 2 ? '#141a2e' : '#3b2f2a';
    c.fillRect(x, y - hi, wide, hi);
    if (place === 2 && n % 4 === 0) c.fillRect(x - 22, y - hi - 12, wide + 44, 16);
    c.fillStyle = n % 2 ? '#fbbf24' : '#67e8f9';
    for (let wy = y - hi + 12; wy < y - 40; wy += 22)
      for (let wx = x + 10; wx < x + wide - 10; wx += 18) if ((wx + wy + n) % 3) c.fillRect(wx, wy, 6, 8);
  }
  if (place === 2)
    for (let i = 0; i < 4; i++) {
      const dir = i % 2 ? 1 : -1;
      const x = camX + dir * (((t * (70 + i * 25) + i * 400) % 1600) - 800);
      const y = getGroundYAt(s, camX) - 180 - i * 38;
      c.fillStyle = i % 2 ? '#b91c1c' : '#334155';
      c.beginPath();
      c.ellipse(x, y, 30, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fde68a';
      c.fillRect(x + dir * 26, y - 2, 6, 4);
    }
}

export function drawWorld(h: ExpansionHost): void {
  const s = h.surface;
  if (h.mode !== 'SHIP' && h.mode !== 'PLANET') return;
  const c = h.ctx;
  const t = performance.now() / 1000;
  const g = gear();
  const outfit = OUTFITS[g.outfit];
  c.save();
  c.translate(window.innerWidth / 2, window.innerHeight / 2);
  c.scale(h.zoom, h.zoom);
  c.translate(-h.camX, -h.camY);
  if (outfit.color) {
    const x = h.playerX;
    const y = h.playerY;
    c.fillStyle = outfit.color;
    if (outfit.cape) {
      c.beginPath();
      c.moveTo(x - h.playerFacing * 6, y - 32);
      c.lineTo(x - h.playerFacing * (22 + Math.sin(t * 6) * 3), y - 4);
      c.lineTo(x - h.playerFacing * 6, y - 8);
      c.fill();
    }
    c.fillRect(x - 8, y - 30, 16, 14);
  }
  const bx = h.mode === 'PLANET' ? buddyX : h.playerX - h.playerFacing * 40;
  const by = h.playerY - 48 + Math.sin(t * 3) * 4;
  c.fillStyle = '#e2e8f0';
  c.beginPath();
  c.arc(bx, by, 9, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#34d399';
  c.fillRect(bx - 5, by - 2, 10, 4);
  if (h.mode === 'PLANET' && s) {
    c.textAlign = 'center';
    c.font = 'bold 11px sans-serif';
    c.fillStyle = g.locked ? '#34d399' : '#fbbf24';
    c.fillText(g.locked ? 'SHIP LOCKED' : 'SHIP UNLOCKED', s.shipX, getGroundYAt(s, s.shipX) - 90);
    for (const f of foes) drawFoe(c, f, getGroundYAt(s, f.x), t);
    if (place) drawPeople(c, s, h.playerX, t);
    const lines = place === 2 ? CITY_LINES : WILD_LINES;
    if (t % 14 < 4) {
      c.fillStyle = '#a7f3d0';
      c.fillText(`AETHER: ${lines[Math.floor(t / 14) % lines.length]}`, bx, by - 30);
    }
  }
  c.restore();
}

const CITY_LINES = ['Keep your weapon down here.', 'Look at those towers!', 'Police are watching.'];
const WILD_LINES = ['Stay close, Captain.', 'I am scanning for movement.', 'Remember to lock the ship.'];
const TALK = ['Welcome, traveller!', 'Nice cat!', 'Trade is good today.', 'Beware the wild beasts.'];

/** Townspeople stroll around and greet you when you walk up. */
function drawPeople(c: CanvasRenderingContext2D, s: PlanetSurfaceState, playerX: number, t: number): void {
  for (let i = 0; i < 8; i++) {
    const x = 650 + i * ((s.width - 900) / 8) + Math.sin(t / 3 + i) * 70;
    const y = getGroundYAt(s, x);
    c.fillStyle = ['#0ea5e9', '#f59e0b', '#a855f7', '#22c55e'][i % 4];
    c.fillRect(x - 6, y - 30, 12, 20);
    c.fillRect(x - 5, y - 10, 3, 10);
    c.fillRect(x + 2, y - 10, 3, 10);
    c.fillStyle = '#fcd9b6';
    c.beginPath();
    c.arc(x, y - 37, 6, 0, Math.PI * 2);
    c.fill();
    if (Math.abs(x - playerX) < 70) {
      c.fillStyle = '#fff';
      c.fillText(TALK[i % TALK.length], x, y - 52);
    }
  }
}

function drawFoe(c: CanvasRenderingContext2D, f: Foe, y: number, t: number): void {
  const { color, hp } = STATS[f.kind];
  const x = f.x;
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = 4;
  const line = (...p: number[]) => {
    c.beginPath();
    c.moveTo(x + p[0], y + p[1]);
    c.quadraticCurveTo(x + p[2], y + p[3], x + p[4], y + p[5]);
    c.stroke();
  };
  if (f.kind === 'scorpion') {
    c.fillRect(x - 18, y - 22, 36, 14);
    for (const d of [-16, -5, 6, 16]) line(d, -10, d * 1.5, -8, d * 1.4, 0);
    line(-16, -20, -46, -66, -4, -62);
    c.strokeStyle = '#dc2626';
    line(-4, -62, 14, -62, 18, -42);
  } else if (f.kind === 'tentacle') {
    c.beginPath();
    c.arc(x, y - 40, 13, 0, Math.PI * 2);
    c.fill();
    for (const d of [-20, -8, 8, 20]) line(0, -32, d * 2, -20 + Math.sin(t * 3 + d) * 9, d, 0);
  } else {
    // humanoid robots and officers
    c.fillRect(x - 10, y - 46, 20, 24);
    c.fillRect(x - 7, y - 60, 14, 12);
    line(-6, -22, -12, -12, -8, 0);
    line(6, -22, 12, -12, 8, 0);
    if (f.kind === 'sentinel') {
      c.strokeStyle = '#ef4444';
      for (const d of [-1, 1]) line(d * 12, -34, d * 20, -18, d * 30, -4);
    } else if (f.kind === 'gunner') {
      c.fillRect(x - 24, y - 38, 30, 5);
    } else {
      c.fillStyle = 'rgba(148,163,184,.6)';
      c.fillRect(x + 12, y - 48, 9, 46);
    }
  }
  c.fillStyle = f.kind === 'police' ? '#60a5fa' : '#ef4444';
  c.fillRect(x - 4, y - (f.kind === 'scorpion' ? 19 : 56), 8, 3);
  c.fillRect(x - 15, y - 72, (30 * f.hp) / hp, 3);
}
