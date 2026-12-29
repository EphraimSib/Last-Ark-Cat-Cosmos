import { sfx } from './music';
import { gear, shootFoesWithWeapon, triggerWeaponFx } from './world';
import { getWeaponById, type WeaponId } from './weapons';
/** Black hole galaxy jumps, 5-weapon surface combat, discovery-locked rooms. (No intruders inside ship!) */
import { generateGalaxy } from './planet/generator';
import { getUniverseTheme } from './universe';
import { drawBlackHole2D } from './render/artwork2d';
import { stageHeight, stageWidth } from './viewport';
import { getGroundYAt } from './render/renderer';
import type {
  ActiveModal, GameMode, PlanetParameters, PlanetSurfaceState, Resources,
  RoomId, RoomInstance, SpaceBlackHole, SpaceWorldState,
} from './types';

export interface ExpansionHost {
  ctx: CanvasRenderingContext2D;
  mode: GameMode; activeModal: ActiveModal;
  playerX: number; playerY: number; playerFacing: 1 | -1;
  camX: number; camY: number; zoom: number;
  currentRoomId: RoomId; rooms: RoomInstance[];
  surface: PlanetSurfaceState | null; space: SpaceWorldState | null;
  galaxySeed: number; planets: PlanetParameters[]; currentPlanetId: string;
  sectorUnlocked: 1 | 2 | 3; hull: number;
  beaconsByPlanet: Record<string, unknown[]>;
  resources: Resources;
  codex: { planetsVisited: string[]; speciesScanned: string[] };
  ensureSpaceWorld(sector: 1 | 2 | 3): SpaceWorldState;
  showToast(m: string): void; saveNow(): void; emitSnapshot(): void;
  spawnText(x: number, y: number, t: string, c?: string): void;
  spawnParticles(x: number, y: number, c: string, n?: number): void;
  triggerShake(i?: number, d?: number): void;
  sound: { isMuted(): boolean };
}

interface WeaponEffect {
  x: number;
  y: number;
  to: number;
  hitXs: number[];
  dir: 1 | -1;
  t: number;
  maxT: number;
  mode: GameMode;
  weaponId: WeaponId;
}

let cooldown = 0;
let effect: WeaponEffect | null = null;

export const galaxyNumber = (seed: number) => Math.floor((seed - 74209) / 1000) + 1;

export const blackHoleForSpace = (s: SpaceWorldState): SpaceBlackHole => ({
  x: s.worldRadius * 0.45,
  y: -s.worldRadius * 0.4,
  coreRadius: 48,
  diskRadius: 118,
  pullRadius: 460,
  rotation: 0,
});

/** Rooms open as you find things: [room, planets visited, species scanned] */
const ROOM_GOALS: [RoomId, number, number][] = [
  ['hydroponics', 2, 1], ['workshop', 3, 2], ['cargo', 4, 3], ['engine', 6, 4],
];

export function fireLaser(h: ExpansionHost): void {
  if (cooldown > 0 || h.activeModal || (h.mode !== 'SHIP' && h.mode !== 'PLANET')) return;
  const g = gear();
  const def = getWeaponById(g.weapon);
  cooldown = def.cooldown;
  triggerWeaponFx();

  if (!h.sound.isMuted()) {
    if (def.id === 'shotgun') sfx(420, 90, 0.22);
    else if (def.id === 'rail') sfx(1800, 120, 0.28);
    else if (def.id === 'arc') sfx(1100, 620, 0.16);
    else if (def.id === 'blade') sfx(680, 220, 0.14);
    else sfx(1400, 220, 0.16);
  }

  const dir = h.playerFacing;
  const y = h.playerY - 33;
  let end = h.playerX + dir * def.range;
  let hitXs: number[] = [];

  if (h.mode === 'PLANET' && h.surface) {
    const foeResult = shootFoesWithWeapon(h, dir, def.id);
    hitXs = foeResult.hitXs;
    if (hitXs.length > 0) end = foeResult.endX;

    if (def.id === 'rail' || def.id === 'blade') {
      h.triggerShake(def.id === 'rail' ? 4 : 3, 0.1);
    }
  }

  effect = {
    x: h.playerX + dir * 24,
    y,
    to: end,
    hitXs,
    dir,
    t: def.id === 'rail' ? 0.22 : def.id === 'blade' ? 0.2 : 0.14,
    maxT: def.id === 'rail' ? 0.22 : def.id === 'blade' ? 0.2 : 0.14,
    mode: h.mode,
    weaponId: def.id,
  };
}

function enterBlackHole(h: ExpansionHost): void {
  h.galaxySeed += 1000;
  const theme = getUniverseTheme(h.galaxySeed);
  h.planets = generateGalaxy(h.galaxySeed);
  h.currentPlanetId = h.planets[0].id;
  h.sectorUnlocked = 1;
  h.beaconsByPlanet = {};
  h.space = null;
  const s = h.ensureSpaceWorld(1);
  h.camX = s.shipX;
  h.camY = s.shipY;
  h.triggerShake(14, 0.8);
  h.showToast(`Entered Universe ${theme.number}: ${theme.name} — ${theme.tagline}`);
  h.saveNow();
  h.emitSnapshot();
}

export function updateExpansion(h: ExpansionHost, dt: number): void {
  cooldown = Math.max(0, cooldown - dt);
  if (effect && (effect.t -= dt) <= 0) effect = null;

  for (const [id, planets, species] of ROOM_GOALS) {
    const room = h.rooms.find((r) => r.id === id);
    if (room && !room.unlocked && h.codex.planetsVisited.length >= planets &&
        h.codex.speciesScanned.length >= species) {
      room.unlocked = true;
      room.powered = true;
      h.showToast(`New room open: ${id.replace('_', ' ')}`);
      h.saveNow();
      h.emitSnapshot();
    }
  }

  if (h.mode === 'SPACE' && h.space) {
    const bh = blackHoleForSpace(h.space);
    const dx = bh.x - h.space.shipX;
    const dy = bh.y - h.space.shipY;
    const d = Math.hypot(dx, dy);
    if (d < 72) enterBlackHole(h);
    else if (d < bh.pullRadius) {
      const pull = (1 - d / bh.pullRadius) * 180;
      h.space.shipVx += (dx / d) * pull * dt;
      h.space.shipVy += (dy / d) * pull * dt;
    }
  }
  // Ship interior stays completely free of enemies!
}

export function drawExpansion(h: ExpansionHost): void {
  const c = h.ctx;
  const w = stageWidth();
  const ht = stageHeight();
  const t = performance.now() / 1000;
  c.save();

  if (h.mode === 'SPACE' && h.space) {
    const bh = blackHoleForSpace(h.space);
    const x = bh.x - h.camX + w / 2;
    const y = bh.y - h.camY + ht / 2;
    if (x > -280 && x < w + 280 && y > -280 && y < ht + 280) {
      drawBlackHole2D(c, bh, x, y, 1, t);
      c.fillStyle = '#e9d5ff';
      c.font = '700 10px "IBM Plex Mono", monospace';
      c.textAlign = 'center';
      c.fillText('BLACK HOLE · NEW GALAXY', x, y + bh.diskRadius * 0.52 + 24);
    } else {
      const a = Math.atan2(y - ht / 2, x - w / 2);
      c.fillStyle = '#d8b4fe';
      c.font = '700 11px "IBM Plex Mono", monospace';
      c.textAlign = 'center';
      c.fillText('◉ BLACK HOLE', w / 2 + Math.cos(a) * w * 0.34, ht / 2 + Math.sin(a) * ht * 0.3);
    }
  } else if ((h.mode === 'SHIP' || h.mode === 'PLANET') && effect && effect.mode === h.mode) {
    c.translate(w / 2, ht / 2);
    c.scale(h.zoom, h.zoom);
    c.translate(-h.camX, -h.camY);

    const def = getWeaponById(effect.weaponId);
    const alpha = Math.max(0, effect.t / effect.maxT);
    c.save();
    c.globalAlpha = alpha;
    c.shadowColor = def.color;
    c.shadowBlur = 16;

    if (effect.weaponId === 'shotgun') {
      // 3-bolt plasma spread cone
      for (const dy of [-18, 0, 18]) {
        c.strokeStyle = def.color;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(effect.x, effect.y);
        c.lineTo(effect.to, effect.y + dy);
        c.stroke();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.6;
        c.stroke();
      }
    } else if (effect.weaponId === 'rail') {
      // Thick piercing violet rail beam + shockwave rings
      c.strokeStyle = def.color;
      c.lineWidth = 9 * alpha + 2;
      c.beginPath();
      c.moveTo(effect.x, effect.y);
      c.lineTo(effect.to, effect.y);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3 * alpha;
      c.stroke();
      for (let i = 1; i <= 4; i++) {
        const rx = effect.x + (effect.to - effect.x) * (i / 5);
        c.strokeStyle = def.glow;
        c.lineWidth = 1.5;
        c.beginPath();
        c.ellipse(rx, effect.y, 4, 14 * (1 - alpha * 0.4), 0, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (effect.weaponId === 'arc') {
      // Jagged chain lightning bolt
      c.strokeStyle = def.color;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(effect.x, effect.y);
      const segs = 10;
      for (let i = 1; i <= segs; i++) {
        const px = effect.x + ((effect.to - effect.x) * i) / segs;
        const py = i === segs ? effect.y : effect.y + (Math.sin(t * 90 + i * 7) * 14);
        c.lineTo(px, py);
      }
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.5;
      c.stroke();
    } else if (effect.weaponId === 'blade') {
      // Sweeping crimson crescent energy slash arc
      const cx = h.playerX + effect.dir * 32;
      const r = 64 + (1 - alpha) * 85;
      c.strokeStyle = def.color;
      c.lineWidth = 12 * alpha + 2;
      c.beginPath();
      if (effect.dir > 0) c.arc(cx, effect.y, r, -0.75, 0.75);
      else c.arc(cx, effect.y, r, Math.PI - 0.75, Math.PI + 0.75);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 4 * alpha;
      c.stroke();
    } else {
      // Crisp cobalt-cyan Pulse Rifle beam
      c.strokeStyle = def.color;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(effect.x, effect.y);
      c.lineTo(effect.to, effect.y);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2;
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}
