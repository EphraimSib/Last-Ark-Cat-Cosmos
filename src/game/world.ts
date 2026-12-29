import { drawCitySkyline } from '../scenes/CitySkyline';
import { BladeMech, RiotGuard, SpiderMech, TentacleMech } from '../entities/mechs';
import { drawArenaObelisk3D, drawDerelictPod3D } from './render/entities3d';
import { drawAetherDrone3D } from './render/aetherDrone';
import { isOnlineAiConfigured } from './ai/online';
import { ARMOR_VISUALS } from './render/player3d';
import { getWeaponById, type WeaponId, WEAPONS } from './weapons';
/** Planet archetypes (empty, wildlife, arena, town, city), outfits, weapons, AETHER companion, forge. */
import type { ExpansionHost } from './expansion';
import { stageHeight, stageWidth } from './viewport';
import { getGroundYAt } from './render/renderer';
import { isPlanetCleared, isUniverseCleared, markPlanetCleared } from './conquest';
import type { PlanetSurfaceState } from './types';

export type PlanetArchetype = 'empty' | 'wildlife' | 'arena' | 'town' | 'city';

export const OUTFITS = ARMOR_VISUALS.map((a, i) => ({
  name: a.name,
  cost: i === 0 ? 0 : i * 30,
  color: a.swatch,
  accent: a.accent,
  tagline: a.tagline,
  cape: a.key === 'nomad',
}));

export interface Gear {
  power: number;
  outfit: number;
  owned: number[];
  locked: boolean;
  weapon: WeaponId;
  ownedWeapons: WeaponId[];
}

export function gear(): Gear {
  try {
    const g = JSON.parse(localStorage.getItem('lastark-gear') || 'null');
    if (g) {
      return {
        power: typeof g.power === 'number' ? g.power : 1,
        outfit: typeof g.outfit === 'number' ? g.outfit : 0,
        owned: Array.isArray(g.owned) ? g.owned : [0],
        locked: Boolean(g.locked),
        weapon: g.weapon || 'pulse',
        ownedWeapons: Array.isArray(g.ownedWeapons) && g.ownedWeapons.length > 0 ? g.ownedWeapons : ['pulse'],
      };
    }
  } catch {
    /* storage unavailable */
  }
  return { power: 1, outfit: 0, owned: [0], locked: false, weapon: 'pulse', ownedWeapons: ['pulse'] };
}

export const saveGear = (g: Gear) => {
  try {
    localStorage.setItem('lastark-gear', JSON.stringify(g));
  } catch {
    /* ignore */
  }
};

export function cycleEquippedWeapon(): WeaponId {
  const g = gear();
  const list = g.ownedWeapons.length > 0 ? g.ownedWeapons : (['pulse'] as WeaponId[]);
  const idx = list.indexOf(g.weapon);
  const next = list[(idx + 1) % list.length];
  saveGear({ ...g, weapon: next });
  return next;
}

// Weapon firing visual state shared by renderer/expansion
let weaponRecoil = 0;
let muzzleFlash = 0;
export const triggerWeaponFx = () => {
  weaponRecoil = 1;
  muzzleFlash = 1;
};
export const getWeaponRecoil = () => weaponRecoil;
export const getMuzzleFlash = () => muzzleFlash;

const hash = (s: string) => [...s].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);

export function getPlanetArchetype(planetId: string): PlanetArchetype {
  // Starter planet stays welcoming wildlife
  if (planetId === 's1-p1') return 'wildlife';
  const r = hash(planetId) % 10;
  if (r === 0 || r === 5) return 'empty';
  if (r === 1 || r === 6) return 'arena';
  if (r === 2 || r === 7) return 'wildlife';
  if (r === 3 || r === 8) return 'town';
  return 'city';
}

export function getArchetypeLabel(a: PlanetArchetype): string {
  switch (a) {
    case 'empty':
      return 'EMPTY MOON';
    case 'wildlife':
      return 'WILDLIFE';
    case 'arena':
      return 'ARENA';
    case 'town':
      return 'OUTPOST';
    case 'city':
      return 'CITY';
  }
}

type Kind = 'tentacle' | 'sentinel' | 'gunner' | 'police';
interface Foe {
  kind: Kind;
  x: number;
  home: number;
  hp: number;
  maxHp: number;
  wait: number;
}
interface SalvagePod {
  x: number;
  opened: boolean;
}

const STATS: Record<Kind, { hp: number; speed: number; range: number; hit: number; color: string }> = {
  tentacle: { hp: 4.5, speed: 38, range: 58, hit: 4, color: '#6b7280' },
  sentinel: { hp: 9, speed: 44, range: 38, hit: 9, color: '#9ca3af' },
  gunner: { hp: 3.2, speed: 28, range: 230, hit: 4, color: '#57534e' },
  police: { hp: 6.5, speed: 78, range: 32, hit: 6, color: '#111827' },
};

let surface: PlanetSurfaceState | null = null;
let archetype: PlanetArchetype = 'wildlife';
let foes: Foe[] = [];
let pods: SalvagePod[] = [];
let arenaX = 1650;
let arenaActive = false;
let arenaCleared = false;
let arenaWave = 0;
let wanted = false;
let zap = 0;
let buddyX = 0;
let buddyY = 0;
let droneOpen = 0;
let droneMode: 'patrol' | 'attack' | 'scan' = 'patrol';
let droneScanTarget: { x: number; y: number; progress: number; name: string } | null = null;
let droneAttackTarget: { x: number; y: number } | null = null;
let droneSpeech = '';
let droneSpeechTimer = 0;

export function setAetherDroneSpeech(text: string): void {
  droneSpeech = text.length > 52 ? `${text.slice(0, 49)}…` : text;
  droneSpeechTimer = 5.5;
}

function spawnArenaWave(wave: number, s: PlanetSurfaceState): void {
  const seed = hash(s.planet.id);
  const count = 4 + wave * 2;
  const pool: Kind[] = ['tentacle', 'gunner', 'sentinel'];
  for (let i = 0; i < count; i++) {
    const kind = wave === 3 && i === 0 ? 'sentinel' : pool[(seed + wave + i) % pool.length];
    const side = i % 2 === 0 ? -1 : 1;
    const x = Math.max(460, Math.min(s.width - 200, arenaX + side * (160 + i * 52)));
    const hp = STATS[kind].hp + (wave - 1) * 1.5;
    foes.push({ kind, x, home: arenaX, hp, maxHp: hp, wait: 0.9 });
  }
}

function populate(h: ExpansionHost, s: PlanetSurfaceState): void {
  surface = s;
  wanted = false;
  arenaActive = false;
  arenaCleared = false;
  arenaWave = 0;
  buddyX = h.playerX;
  const seed = hash(h.currentPlanetId);
  archetype = getPlanetArchetype(h.currentPlanetId);
  arenaX = 1520 + (seed % 340);
  foes = [];
  pods = [];

  if (archetype === 'empty') {
    for (let i = 0; i < 6; i++) {
      pods.push({ x: 640 + i * 880 + (seed % 180), opened: false });
    }
    h.showToast('Quiet barren world. No hostiles detected — salvage pods ahead.');
    return;
  }

  // If this universe OR this planet is already cleared, keep it peaceful (0 enemies!)
  if (isUniverseCleared(h.galaxySeed) || isPlanetCleared(h.galaxySeed, h.currentPlanetId)) {
    arenaCleared = true;
    pods.push({ x: 960 + (seed % 260), opened: false });
    h.showToast(
      isUniverseCleared(h.galaxySeed)
        ? 'Liberated universe — this planet is completely peaceful.'
        : 'Planet secured! All hostiles here have been defeated.'
    );
    return;
  }

  if (archetype === 'wildlife') {
    for (let i = 0; i < 6; i++) {
      const kind: Kind = i % 3 === 2 ? 'sentinel' : i % 2 === 0 ? 'tentacle' : 'gunner';
      const x = 1000 + ((seed % 300) + i * 740) % (s.width - 1200);
      foes.push({ kind, x, home: x, hp: STATS[kind].hp, maxHp: STATS[kind].hp, wait: 1 });
    }
    pods.push({ x: 960 + (seed % 260), opened: false });
    h.showToast('Rich wildlife ecosystem detected! Watch out for 6 roaming mechs.');
    return;
  }

  if (archetype === 'arena') {
    for (let i = 0; i < 4; i++) {
      const x = 860 + i * 210;
      foes.push({ kind: i % 2 === 0 ? 'gunner' : 'tentacle', x, home: x, hp: STATS.gunner.hp, maxHp: STATS.gunner.hp, wait: 1 });
    }
    h.showToast('Combat Arena signal ahead! Enter the obelisk ring to fight waves.');
    return;
  }

  // Town or City (increased enemy presence)
  const wild: Kind[] = ['tentacle', 'gunner', 'sentinel'];
  for (let i = 0; i < 12; i++) {
    const kind = archetype === 'city' ? 'police' : i % 4 === 3 ? 'sentinel' : wild[(seed + i) % 2];
    const x = 760 + ((seed % 300) + i * 480) % (s.width - 960);
    foes.push({ kind, x, home: x, hp: STATS[kind].hp, maxHp: STATS[kind].hp, wait: 1 });
  }
  pods.push({ x: 1120, opened: false });
  h.showToast(
    archetype === 'city'
      ? 'Neon city ahead. 12 patrols on duty — keep your weapon down.'
      : 'Frontier outpost ahead. 12 hostiles spotted past town.'
  );
}

/** Triggers salvage pod looting or Arena wave start when interacting or shooting nearby. */
export function tryInteractWorldObject(h: ExpansionHost): boolean {
  if (h.mode !== 'PLANET' || !surface) return false;

  // Check salvage pods
  for (const pod of pods) {
    if (!pod.opened && Math.abs(h.playerX - pod.x) < 70) {
      pod.opened = true;
      h.resources.crystal += 14;
      h.resources.ore += 12;
      h.resources.shard += 2;
      h.spawnParticles(pod.x, h.playerY - 22, '#38bdf8', 16);
      h.spawnText(pod.x, h.playerY - 56, '+14 Crystal · +12 Ore · +2 Shard', '#7dd3fc');
      h.saveNow();
      return true;
    }
  }

  // Start Combat Arena if standing near obelisk
  if (archetype === 'arena' && !arenaActive && !arenaCleared && Math.abs(h.playerX - arenaX) < 120) {
    arenaActive = true;
    arenaWave = 1;
    spawnArenaWave(1, surface);
    h.triggerShake(7, 0.35);
    h.showToast('ARENA WAVE 1/3 — Defeat all challengers!');
    return true;
  }

  return false;
}

/** Laser/weapon hit on planet foes. Returns struck X coordinates and kills count. */
export function shootFoesWithWeapon(
  h: ExpansionHost,
  dir: number,
  weaponId: WeaponId
): { hitXs: number[]; endX: number } {
  const def = getWeaponById(weaponId);
  const g = gear();
  const powerScale = def.damage * (1 + (g.power - 1) * 0.45);

  if (archetype === 'city' && !wanted) {
    wanted = true;
    h.showToast('Shots fired in the city! Police are after you.');
  }

  // Also let shooting near the Arena obelisk start the arena
  if (archetype === 'arena' && !arenaActive && !arenaCleared && Math.abs(h.playerX - arenaX) < 260) {
    arenaActive = true;
    arenaWave = 1;
    if (surface) spawnArenaWave(1, surface);
    h.triggerShake(7, 0.35);
    h.showToast('ARENA WAVE 1/3 — Defeat all challengers!');
  }

  const candidates = foes
    .filter((f) => (f.x - h.playerX) * dir >= -16 && Math.abs(f.x - h.playerX) <= def.range)
    .sort((a, b) => Math.abs(a.x - h.playerX) - Math.abs(b.x - h.playerX));

  if (candidates.length === 0) {
    return { hitXs: [], endX: h.playerX + dir * def.range };
  }

  const struck: Foe[] =
    def.kind === 'pierce' || def.kind === 'slash'
      ? candidates
      : def.kind === 'chain'
      ? candidates.slice(0, 3)
      : def.kind === 'spread'
      ? candidates.slice(0, 2)
      : [candidates[0]];

  const hitXs: number[] = [];
  for (const hit of struck) {
    hitXs.push(hit.x);
    hit.hp -= powerScale;
    h.spawnParticles(hit.x, h.playerY - 26, def.color, 10);
    if (hit.hp <= 0) {
      foes = foes.filter((f) => f !== hit);
      const cryst = hit.kind === 'sentinel' ? 10 : 3;
      h.resources.crystal += cryst;
      h.resources.ore += 4;
      h.spawnText(hit.x, h.playerY - 62, `+${cryst} Cry · +4 Ore`, '#7cf5c4');
    }
  }

  const furthest = hitXs.reduce(
    (best, x) => (Math.abs(x - h.playerX) > Math.abs(best - h.playerX) ? x : best),
    hitXs[0]
  );
  return { hitXs, endX: def.kind === 'pierce' ? h.playerX + dir * def.range : furthest };
}

export function updateWorld(h: ExpansionHost, dt: number): void {
  weaponRecoil = Math.max(0, weaponRecoil - dt * 5.5);
  muzzleFlash = Math.max(0, muzzleFlash - dt * 8.5);
  droneSpeechTimer = Math.max(0, droneSpeechTimer - dt);

  const s = h.surface;
  if (h.mode !== 'PLANET' || !s) {
    droneMode = 'patrol';
    droneScanTarget = null;
    droneAttackTarget = null;
    droneOpen = Math.max(0, droneOpen - dt * 4);
    return;
  }
  if (s !== surface) populate(h, s);

  zap -= dt;

  // Autonomous AETHER drone target selection:
  // 1) Defend player in Attacking Form if a hostile foe is nearby
  // 2) Otherwise automatically fly out and scan any unscanned alien species!
  const nearHostile = foes.find((f) => (f.kind !== 'police' || wanted) && Math.abs(f.x - h.playerX) < 230);
  const nearUnscanned = !nearHostile
    ? s.aliens.find((a) => !a.scanned && Math.abs(a.x - h.playerX) < 270)
    : undefined;

  let desiredX = h.playerX - h.playerFacing * 56;
  let desiredY = h.playerY - 62;

  if (nearHostile) {
    droneMode = 'attack';
    droneScanTarget = null;
    droneAttackTarget = { x: nearHostile.x, y: getGroundYAt(s, nearHostile.x) - 34 };
    droneOpen = Math.min(1, droneOpen + dt * 5.5);
    desiredX = h.playerX + Math.sign(nearHostile.x - h.playerX) * 68;
    desiredY = h.playerY - 76;
  } else if (nearUnscanned) {
    droneMode = 'scan';
    droneAttackTarget = null;
    droneOpen = Math.max(0, droneOpen - dt * 4);
    const ay = getGroundYAt(s, nearUnscanned.x);
    desiredX = nearUnscanned.x - h.playerFacing * 32;
    desiredY = ay - 78;
    // Automatically scan the creature all by itself!
    nearUnscanned.scanProgress = Math.min(1, nearUnscanned.scanProgress + dt * 0.65);
    droneScanTarget = {
      x: nearUnscanned.x,
      y: ay,
      progress: nearUnscanned.scanProgress,
      name: nearUnscanned.name,
    };
    if (nearUnscanned.scanProgress >= 1) {
      nearUnscanned.scanned = true;
      if (!h.codex.speciesScanned.includes(nearUnscanned.speciesId)) {
        h.codex.speciesScanned.push(nearUnscanned.speciesId);
      }
      h.resources.crystal += 12;
      h.resources.ore += 5;
      h.spawnParticles(nearUnscanned.x, ay - 24, '#38bdf8', 16);
      h.spawnText(nearUnscanned.x, ay - 62, `AETHER SCANNED ${nearUnscanned.name}! +12 Cry`, '#67e8f9');
      h.showToast(`AETHER automatically scanned ${nearUnscanned.name}! +12 Crystal`);
      setAetherDroneSpeech(`Scanned ${nearUnscanned.name} — logged to Codex.`);
      h.saveNow();
      h.emitSnapshot();
      droneScanTarget = null;
    }
  } else {
    droneMode = 'patrol';
    droneScanTarget = null;
    droneAttackTarget = null;
    droneOpen = Math.max(0, droneOpen - dt * 4);
  }

  buddyX += (desiredX - buddyX) * Math.min(1, dt * 4.5);
  buddyY += (desiredY - buddyY) * Math.min(1, dt * 4.5);

  // Auto-open salvage pod if walking right up to it
  for (const pod of pods) {
    if (!pod.opened && Math.abs(h.playerX - pod.x) < 42) {
      pod.opened = true;
      h.resources.crystal += 14;
      h.resources.ore += 12;
      h.resources.shard += 2;
      h.spawnParticles(pod.x, h.playerY - 22, '#38bdf8', 16);
      h.spawnText(pod.x, h.playerY - 56, 'Salvage! +14 Cry +12 Ore', '#7dd3fc');
      h.saveNow();
    }
  }

  // Arena auto-trigger on entering obelisk ring + wave progression
  if (archetype === 'arena' && !arenaCleared) {
    if (!arenaActive && Math.abs(h.playerX - arenaX) < 110) {
      arenaActive = true;
      arenaWave = 1;
      spawnArenaWave(1, s);
      h.triggerShake(7, 0.35);
      h.showToast('ARENA WAVE 1/3 — Defeat all challengers!');
    } else if (arenaActive && foes.length === 0) {
      if (arenaWave < 3) {
        arenaWave += 1;
        spawnArenaWave(arenaWave, s);
        h.triggerShake(8, 0.4);
        h.showToast(`ARENA WAVE ${arenaWave}/3 — Incoming!`);
      } else {
        arenaActive = false;
        arenaCleared = true;
        h.resources.crystal += 45;
        h.resources.ore += 30;
        h.resources.shard += 6;
        h.spawnParticles(arenaX, h.playerY - 50, '#34d399', 26);
        h.spawnText(arenaX, h.playerY - 95, 'ARENA VICTORY! +45 Cry +6 Shard', '#34d399');
        h.showToast('Arena conquered & planet secured! Huge reward deposited to cargo.');
        markPlanetCleared(h.galaxySeed, h.currentPlanetId);
        h.saveNow();
      }
    }
  }

  // Non-arena planets: mark secured once all enemies on the surface are defeated
  if (
    archetype !== 'empty' &&
    archetype !== 'arena' &&
    foes.length === 0 &&
    !isPlanetCleared(h.galaxySeed, h.currentPlanetId)
  ) {
    if (markPlanetCleared(h.galaxySeed, h.currentPlanetId)) {
      h.resources.crystal += 20;
      h.showToast('Planet secured! No enemies remain here (+20 Crystal).');
      h.saveNow();
    }
  }

  for (const f of foes) {
    const st = STATS[f.kind];
    const gap = h.playerX - f.x;
    const angry = arenaActive || ((f.kind !== 'police' || wanted) && Math.abs(gap) < 380);
    f.wait -= dt;
    if (angry) {
      if (Math.abs(gap) > st.range) f.x += Math.sign(gap) * st.speed * dt;
      else if (f.wait <= 0) {
        f.wait = 1.9;
        h.hull = Math.max(1, h.hull - st.hit);
        h.triggerShake(5, 0.2);
        h.spawnText(h.playerX, h.playerY - 58, `-${st.hit} hull`, '#ff5470');
      }
    } else {
      f.x = f.home + Math.sin(performance.now() / 1500 + f.home) * 60;
    }
  }

  // Companion AETHER drone auto-zap support
  const near = foes.find((f) => (f.kind !== 'police' || wanted) && Math.abs(f.x - buddyX) < 190);
  if (near && zap <= 0) {
    zap = 2.6;
    near.hp -= 1.2;
    h.spawnParticles(near.x, h.playerY - 30, '#34d399', 8);
    foes = foes.filter((f) => f.hp > 0);
  }

  // Unlocked ship left far behind can be raided (except on peaceful empty worlds)
  if (archetype !== 'empty' && !gear().locked && Math.abs(h.playerX - s.shipX) > 1400 && !raided.has(s)) {
    raided.add(s);
    const lost = Math.min(8, h.resources.ore);
    h.resources.ore -= lost;
    h.showToast(`Scavengers raided your unlocked ship: -${lost} ore. Lock it next time.`);
  }
}
const raided = new WeakSet<PlanetSurfaceState>();

/** Drawn behind the terrain, in world coordinates. */
export function drawScenery(c: CanvasRenderingContext2D, s: PlanetSurfaceState, camX: number): void {
  if (s !== surface) return;
  if (archetype === 'city') {
    drawCitySkyline(c, camX, (x) => getGroundYAt(s, x), s.shipX);
    return;
  }
  if (archetype !== 'town') return;
  const step = 210;
  for (let x = Math.floor((camX - 700) / step) * step; x < camX + 700; x += step) {
    if (x < 500 || Math.abs(x - s.shipX) < 200) continue;
    const n = hash(`b${x}`);
    const y = getGroundYAt(s, x) + 30;
    const hi = 72 + (n % 44);
    const wide = 104;
    const g = c.createLinearGradient(x, y - hi, x + wide, y);
    g.addColorStop(0, '#524039');
    g.addColorStop(0.5, '#3b2f2a');
    g.addColorStop(1, '#1d1714');
    c.fillStyle = g;
    c.fillRect(x, y - hi, wide, hi);
    c.fillStyle = '#94a3b8';
    c.fillRect(x - 3, y - hi - 4, wide + 6, 5);
    c.fillStyle = n % 2 ? '#fbbf24' : '#67e8f9';
    for (let wy = y - hi + 14; wy < y - 40; wy += 22)
      for (let wx = x + 12; wx < x + wide - 12; wx += 18)
        if ((wx + wy + n) % 3) c.fillRect(wx, wy, 7, 9);
  }
}

export function drawWorld(h: ExpansionHost): void {
  const s = h.surface;
  if (h.mode !== 'SHIP' && h.mode !== 'PLANET') return;
  const c = h.ctx;
  const t = performance.now() / 1000;
  const g = gear();
  c.save();
  c.translate(stageWidth() / 2, stageHeight() / 2);
  c.scale(h.zoom, h.zoom);
  c.translate(-h.camX, -h.camY);

  // Upgraded 3D AETHER Security Flying Drone (Patrolling / Attacking / Auto-Scanning forms)
  const bx = h.mode === 'PLANET' ? buddyX : h.playerX - h.playerFacing * 46;
  const baseBy = h.mode === 'PLANET' ? (buddyY || h.playerY - 62) : h.playerY - 60;
  const by = baseBy + Math.sin(t * 3.1) * 4.5;
  drawAetherDrone3D(c, bx, by, {
    mode: h.mode === 'PLANET' ? droneMode : 'patrol',
    time: t,
    attackOpen: h.mode === 'PLANET' ? droneOpen : 0,
    aiConnected: isOnlineAiConfigured(),
    scanTarget: h.mode === 'PLANET' ? droneScanTarget : null,
    attackTarget: h.mode === 'PLANET' ? droneAttackTarget : null,
    facing: h.playerFacing,
  });

  if (droneSpeechTimer > 0 && droneSpeech) {
    c.save();
    c.font = '600 10px "IBM Plex Mono", monospace';
    c.textAlign = 'center';
    c.fillStyle = '#a5f3fc';
    c.fillText(`AETHER: ${droneSpeech}`, bx, by - 32);
    c.restore();
  }

  if (h.mode === 'PLANET' && s) {
    c.textAlign = 'center';
    c.font = 'bold 11px "IBM Plex Mono", monospace';
    c.fillStyle = g.locked ? '#34d399' : '#fbbf24';
    c.fillText(g.locked ? 'SHIP LOCKED' : 'SHIP UNLOCKED', s.shipX, getGroundYAt(s, s.shipX) - 252);

    // Salvage pods
    for (const pod of pods) {
      drawDerelictPod3D(c, pod.x, getGroundYAt(s, pod.x), pod.opened, t);
    }

    // Combat Arena Obelisk
    if (archetype === 'arena') {
      drawArenaObelisk3D(
        c,
        arenaX,
        getGroundYAt(s, arenaX),
        arenaActive,
        arenaCleared,
        arenaWave,
        t,
        s.planet.biome
      );
    }

    for (const f of foes) drawFoe(c, f, getGroundYAt(s, f.x), t);
    if (archetype === 'town' || archetype === 'city') drawPeople(c, s, h.playerX, t);

    const lines =
      archetype === 'empty'
        ? EMPTY_LINES
        : archetype === 'arena'
        ? ARENA_LINES
        : archetype === 'city'
        ? CITY_LINES
        : WILD_LINES;
    if (t % 14 < 4) {
      c.fillStyle = '#a7f3d0';
      c.font = '600 10px "IBM Plex Mono", monospace';
      c.fillText(`AETHER: ${lines[Math.floor(t / 14) % lines.length]}`, bx, by - 22);
    }
  }
  c.restore();
}

const CITY_LINES = ['Keep your weapon down here.', 'Look at those towers!', 'Police are watching.'];
const WILD_LINES = ['Stay close, Captain.', 'New species nearby to scan.', 'Remember to lock the ship.'];
const EMPTY_LINES = ['Eerily quiet here…', 'Scanning for salvage pods.', 'Great place to harvest.'];
const ARENA_LINES = ['Arena obelisk ahead!', 'Switch weapons to adapt!', 'Fight all 3 waves for crystals.'];
const TALK = ['Welcome, traveller!', 'Nice cat!', 'Trade is good today.', 'Heard about the Arena world?'];

/** Townspeople stroll around and greet you when you walk up. */
function drawPeople(c: CanvasRenderingContext2D, s: PlanetSurfaceState, playerX: number, t: number): void {
  for (let i = 0; i < 8; i++) {
    const x = 650 + i * ((s.width - 900) / 8) + Math.sin(t / 3 + i) * 70;
    const y = getGroundYAt(s, x);
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath();
    c.ellipse(x, y + 2, 9, 3, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = ['#0ea5e9', '#f59e0b', '#a855f7', '#22c55e'][i % 4];
    c.beginPath();
    c.roundRect(x - 6, y - 30, 12, 20, 3);
    c.fill();
    c.fillStyle = '#1e293b';
    c.fillRect(x - 5, y - 10, 3.5, 10);
    c.fillRect(x + 1.5, y - 10, 3.5, 10);
    c.fillStyle = '#fcd9b6';
    c.beginPath();
    c.arc(x, y - 37, 6, 0, Math.PI * 2);
    c.fill();
    if (Math.abs(x - playerX) < 75) {
      c.fillStyle = '#f8fafc';
      c.font = '600 10px "IBM Plex Mono", monospace';
      c.fillText(TALK[i % TALK.length], x, y - 50);
    }
  }
}

const MECHS = { tentacle: TentacleMech, sentinel: BladeMech, gunner: SpiderMech, police: RiotGuard };

function drawFoe(c: CanvasRenderingContext2D, f: Foe, y: number, t: number): void {
  MECHS[f.kind](c, f.x, y, t);
  const ratio = Math.max(0, Math.min(1, f.hp / f.maxHp));
  c.fillStyle = 'rgba(15,23,42,0.85)';
  c.fillRect(f.x - 17, y - 96, 34, 5);
  c.fillStyle = '#ff1f45';
  c.fillRect(f.x - 16, y - 95, 32 * ratio, 3);
}

export { WEAPONS };
