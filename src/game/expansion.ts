import { sfx } from './music';
import { shootFoe } from './world';
/** v1.1: black hole galaxy jumps, laser gun, ship intruders, discovery-locked rooms. */
import { generateGalaxy } from './planet/generator';
import { getRoomRect } from './ship/layout';
import { getGroundYAt } from './render/renderer';
import type {
  ActiveModal, GameMode, PlanetParameters, PlanetSurfaceState, Resources,
  RoomId, RoomInstance, SpaceWorldState,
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

interface Intruder { x: number; y: number; row: number; hp: number; bite: number }
let intruders: Intruder[] = [];
let spawnIn = 30;
let cooldown = 0;
let beam: { x: number; y: number; to: number; t: number; mode: GameMode } | null = null;

export const galaxyNumber = (seed: number) => Math.floor((seed - 74209) / 1000) + 1;
const holeAt = (s: SpaceWorldState) => ({ x: s.worldRadius * 0.45, y: -s.worldRadius * 0.4 });

/** Rooms open as you find things: [room, planets visited, species scanned] */
const ROOM_GOALS: [RoomId, number, number][] = [
  ['hydroponics', 2, 1], ['workshop', 3, 2], ['cargo', 4, 3], ['engine', 6, 4],
];

export function fireLaser(h: ExpansionHost): void {
  if (cooldown > 0 || h.activeModal || (h.mode !== 'SHIP' && h.mode !== 'PLANET')) return;
  cooldown = 0.3;
  if (!h.sound.isMuted()) sfx(1400, 180, 0.18);
  const dir = h.playerFacing;
  const inRange = (x: number) => (x - h.playerX) * dir > 0 && Math.abs(x - h.playerX) < 340;
  const y = h.playerY - 22;
  let end = h.playerX + dir * 340;

  if (h.mode === 'SHIP') {
    const row = h.rooms.find((r) => r.id === h.currentRoomId)?.row;
    const hit = intruders
      .filter((i) => i.row === row && inRange(i.x))
      .sort((a, b) => Math.abs(a.x - h.playerX) - Math.abs(b.x - h.playerX))[0];
    if (hit) {
      end = hit.x;
      h.spawnParticles(hit.x, y, '#ff5470', 10);
      if (--hit.hp <= 0) {
        intruders = intruders.filter((i) => i !== hit);
        h.resources.shard += 2;
        h.spawnText(hit.x, y - 24, 'Intruder down +2 shard', '#7cf5c4');
      }
    }
  } else if (h.surface) {
    const foeX = shootFoe(h, dir);
    if (foeX !== null) end = foeX;
    const s = h.surface;
    const hit = s.aliens
      .filter((a) => a.behavior === 'territorial' && a.hp > 0 && inRange(a.x))
      .sort((a, b) => Math.abs(a.x - h.playerX) - Math.abs(b.x - h.playerX))[0];
    if (hit && foeX === null) {
      end = hit.x;
      h.spawnParticles(hit.x, y, '#ff5470', 10);
      if (--hit.hp <= 0) {
        s.aliens = s.aliens.filter((a) => a !== hit);
        h.resources.ore += 4;
        h.spawnText(hit.x, getGroundYAt(s, hit.x) - 50, 'Defeated +4 ore', '#7cf5c4');
      }
    }
  }
  beam = { x: h.playerX + dir * 14, y, to: end, t: 0.1, mode: h.mode };
}

function enterBlackHole(h: ExpansionHost): void {
  h.galaxySeed += 1000;
  const n = galaxyNumber(h.galaxySeed);
  h.planets = generateGalaxy(h.galaxySeed);
  h.currentPlanetId = h.planets[0].id;
  h.sectorUnlocked = 1;
  h.beaconsByPlanet = {};
  h.space = null;
  const s = h.ensureSpaceWorld(1);
  h.camX = s.shipX;
  h.camY = s.shipY;
  h.triggerShake(14, 0.8);
  h.showToast(`Through the black hole. Welcome to Galaxy ${n}: new worlds to explore.`);
  h.saveNow();
  h.emitSnapshot();
}

export function updateExpansion(h: ExpansionHost, dt: number): void {
  cooldown = Math.max(0, cooldown - dt);
  if (beam && (beam.t -= dt) <= 0) beam = null;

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
    const hole = holeAt(h.space);
    const dx = hole.x - h.space.shipX;
    const dy = hole.y - h.space.shipY;
    const d = Math.hypot(dx, dy);
    if (d < 70) enterBlackHole(h);
    else if (d < 450) {
      h.space.shipVx += (dx / d) * 90 * dt;
      h.space.shipVy += (dy / d) * 90 * dt;
    }
  }

  if (h.mode !== 'SHIP') return;
  const room = h.rooms.find((r) => r.id === h.currentRoomId);
  if (!room) return;
  spawnIn -= dt;
  if (spawnIn <= 0 && intruders.length < 3) {
    spawnIn = 35 + Math.random() * 30;
    const rect = getRoomRect(room);
    const x = h.playerX < rect.centerX ? rect.x + rect.w - 30 : rect.x + 30;
    intruders.push({ x, y: rect.floorY, row: room.row, hp: 3, bite: 1.5 });
    h.showToast('Intruder aboard! Use the laser (FIRE or G).');
  }
  for (const i of intruders) {
    i.bite -= dt;
    if (i.row !== room.row) continue;
    const gap = h.playerX - i.x;
    if (Math.abs(gap) > 22) i.x += Math.sign(gap) * 48 * dt;
    else if (i.bite <= 0) {
      i.bite = 1.5;
      h.hull = Math.max(1, h.hull - 4);
      h.triggerShake(6, 0.2);
      h.spawnText(h.playerX, h.playerY - 50, '-4 hull', '#ff5470');
    }
  }
}

export function drawExpansion(h: ExpansionHost): void {
  const c = h.ctx;
  const w = window.innerWidth;
  const ht = window.innerHeight;
  const t = performance.now() / 1000;
  c.save();

  if (h.mode === 'SPACE' && h.space) {
    const hole = holeAt(h.space);
    const x = hole.x - h.camX + w / 2;
    const y = hole.y - h.camY + ht / 2;
    if (x > -120 && x < w + 120 && y > -120 && y < ht + 120) {
      c.translate(x, y);
      c.lineWidth = 5;
      ['#ffb347', '#ff5470', '#8a5cff'].forEach((color, i) => {
        c.strokeStyle = color;
        c.beginPath();
        c.ellipse(0, 0, 70 + i * 16, 30 + i * 9, t * (1.2 - i * 0.3), 0, Math.PI * 1.7);
        c.stroke();
      });
      c.fillStyle = '#000';
      c.beginPath();
      c.arc(0, 0, 46, 0, Math.PI * 2);
      c.fill();
    } else {
      const a = Math.atan2(y - ht / 2, x - w / 2);
      c.fillStyle = '#c9a6ff';
      c.font = 'bold 13px sans-serif';
      c.textAlign = 'center';
      c.fillText('● Black hole', w / 2 + Math.cos(a) * w * 0.34, ht / 2 + Math.sin(a) * ht * 0.3);
    }
  } else if (h.mode === 'SHIP' || h.mode === 'PLANET') {
    c.translate(w / 2, ht / 2);
    c.scale(h.zoom, h.zoom);
    c.translate(-h.camX, -h.camY);
    // gun in the cat captain's paw
    c.fillStyle = '#9fb3c8';
    c.fillRect(h.playerX + (h.playerFacing > 0 ? 6 : -22), h.playerY - 25, 16, 5);
    if (h.mode === 'SHIP') {
      for (const i of intruders) {
        c.fillStyle = '#7b2ff7';
        c.beginPath();
        c.ellipse(i.x, i.y - 18, 14, 18 + Math.sin(t * 8) * 2, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#d7ff3f';
        c.fillRect(i.x - 7, i.y - 26, 4, 4);
        c.fillRect(i.x + 3, i.y - 26, 4, 4);
        c.fillRect(i.x - 12, i.y - 44, i.hp * 8, 3);
      }
    }
    if (beam && beam.mode === h.mode) {
      c.strokeStyle = '#ff2e63';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(beam.x, beam.y);
      c.lineTo(beam.to, beam.y);
      c.stroke();
    }
  }
  c.restore();
}
