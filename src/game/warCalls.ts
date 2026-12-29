/** Allied War Calls & Fleet Battles: receive distress calls from allies and destroy invading enemy fleets! */
import type { ExpansionHost } from './expansion';
import { getUniverseTheme } from './universe';
import { drawShip3D } from './render/ships3d';
import { isUniverseCleared } from './conquest';
import type { SpaceRaider, SpaceWorldState } from './types';

export interface AllyShip {
  id: string;
  callsign: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  fireCooldown: number;
}

export interface ActiveWarCall {
  id: string;
  caller: string;
  title: string;
  enemyCount: number;
  wave: number;
  maxWaves: number;
  rewardCrystal: number;
  rewardShard: number;
  rewardOre: number;
  accepted: boolean;
}

export interface WarStateSnapshot {
  incomingCall: ActiveWarCall | null;
  activeWar: ActiveWarCall | null;
  alliesAlive: number;
  enemiesRemaining: number;
  warsWon: number;
}

const CALLERS = [
  { caller: 'Cmdr. Vega · Vanguard-4', title: 'Fleet Ambush at Sector Relay' },
  { caller: 'Capt. Kael · Nova Wing', title: 'Protect the Supply Convoy' },
  { caller: 'Lt. Sora · Aegis Flight', title: 'Dreadnought Siege Incoming' },
  { caller: 'Admiral Orin · Starfleet', title: 'All-Out Sector Counterattack' },
  { caller: 'Pilot Nyx · Ghost Squadron', title: 'Raider Armada Crossing Rift' },
];

let allies: AllyShip[] = [];
let incomingCall: ActiveWarCall | null = null;
let activeWar: ActiveWarCall | null = null;
let warEnemyIds = new Set<string>();
let nextCallTimer = 18;
let warsWon = 0;
let listeners = new Set<() => void>();

export function subscribeWarState(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify(): void {
  listeners.forEach((fn) => fn());
}

export function getWarStateSnapshot(): WarStateSnapshot {
  return {
    incomingCall,
    activeWar,
    alliesAlive: allies.length,
    enemiesRemaining: warEnemyIds.size,
    warsWon,
  };
}

export function getWarsWon(): number {
  return warsWon;
}

function createWarCall(galaxySeed: number): ActiveWarCall {
  const theme = getUniverseTheme(galaxySeed);
  const pick = CALLERS[Math.floor(Math.random() * CALLERS.length)];
  const enemyCount = 7 + Math.min(5, Math.floor(warsWon / 2));
  return {
    id: `war-${Date.now()}`,
    caller: pick.caller,
    title: `${theme.enemyPrefix} ${pick.title}`,
    enemyCount,
    wave: 1,
    maxWaves: 2,
    rewardCrystal: 45 + warsWon * 8,
    rewardShard: 16 + warsWon * 3,
    rewardOre: 35 + warsWon * 6,
    accepted: false,
  };
}

function spawnAllies(s: SpaceWorldState): void {
  const roster = [
    { id: 'ally-1', callsign: 'WING-1', ox: -90, oy: -95, hp: 160 },
    { id: 'ally-2', callsign: 'WING-2', ox: -90, oy: 95, hp: 160 },
    { id: 'ally-3', callsign: 'AEGIS', ox: -140, oy: -42, hp: 210 },
    { id: 'ally-4', callsign: 'NOVA-1', ox: -140, oy: 42, hp: 185 },
    { id: 'ally-5', callsign: 'NOVA-2', ox: -195, oy: -85, hp: 175 },
    { id: 'ally-6', callsign: 'TITAN', ox: -195, oy: 85, hp: 220 },
  ];
  allies = roster.map((r, i) => ({
    id: r.id,
    callsign: r.callsign,
    x: s.shipX + r.ox,
    y: s.shipY + r.oy,
    vx: 0,
    vy: 0,
    angle: s.shipAngle,
    hp: r.hp,
    maxHp: r.hp,
    fireCooldown: 0.4 + (i % 3) * 0.2,
  }));
}

function spawnWarWave(s: SpaceWorldState, war: ActiveWarCall): void {
  const count = war.wave === war.maxWaves ? war.enemyCount + 1 : war.enemyCount;
  const variants: SpaceRaider['variant'][] = ['raider', 'scout', 'prism', 'gunship'];
  for (let i = 0; i < count; i++) {
    const isBoss = war.wave === war.maxWaves && i === 0;
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const dist = 560 + Math.random() * 140;
    const id = `${isBoss ? 'warlord' : 'warship'}-${war.id}-w${war.wave}-${i}`;
    const hp = isBoss ? 220 + warsWon * 25 : 46 + warsWon * 6;
    s.raiders.push({
      id,
      x: s.shipX + Math.cos(ang) * dist,
      y: s.shipY + Math.sin(ang) * dist,
      vx: 0,
      vy: 0,
      homeX: s.shipX,
      homeY: s.shipY,
      angle: ang + Math.PI,
      variant: isBoss ? 'gunship' : variants[i % variants.length],
      hp,
      maxHp: hp,
      fireCooldown: 1.2 + Math.random() * 0.8,
      windup: 0,
      hitFlash: 0,
      state: 'chase',
    });
    warEnemyIds.add(id);
  }
}

export function triggerIncomingWarCall(h: ExpansionHost): void {
  if (isUniverseCleared(h.galaxySeed)) {
    h.showToast('This universe is already liberated! Jump via Black Hole for new wars.');
    return;
  }
  if (activeWar) {
    h.showToast('War battle already in progress!');
    return;
  }
  incomingCall = createWarCall(h.galaxySeed);
  h.showToast(`ALLY CALL: ${incomingCall.caller} — Tap ANSWER to join the war!`);
  notify();
}

export function acceptWarCall(h: ExpansionHost): void {
  if (isUniverseCleared(h.galaxySeed)) {
    incomingCall = null;
    notify();
    h.showToast('Universe is liberated — no hostile fleets remain here!');
    return;
  }
  if (!incomingCall) {
    incomingCall = createWarCall(h.galaxySeed);
  }
  const s = h.ensureSpaceWorld(h.planets.find((p) => p.id === h.currentPlanetId)?.sector ?? 1);
  activeWar = { ...incomingCall, accepted: true, wave: 1 };
  incomingCall = null;
  warEnemyIds.clear();
  spawnAllies(s);
  spawnWarWave(s, activeWar);
  h.showToast(`WAR JOINED! 6 Allied Wingmen deployed — Destroy all enemy ships!`);
  h.triggerShake(6, 0.25);
  notify();
}

export function declineWarCall(): void {
  incomingCall = null;
  nextCallTimer = 30;
  notify();
}

export function updateWarCalls(h: ExpansionHost, dt: number): void {
  const s = h.space;
  if (h.mode !== 'SPACE' || !s) return;

  // Periodic incoming distress calls while flying in space (only in unconquered universes)
  if (!incomingCall && !activeWar && !isUniverseCleared(h.galaxySeed)) {
    nextCallTimer -= dt;
    if (nextCallTimer <= 0) {
      incomingCall = createWarCall(h.galaxySeed);
      h.showToast(`INCOMING ALLY CALL: ${incomingCall.caller}!`);
      nextCallTimer = 55;
      notify();
    }
  }

  // Track active war enemy deaths & wave progression
  if (activeWar) {
    const aliveIds = new Set(s.raiders.map((r) => r.id));
    for (const id of [...warEnemyIds]) {
      if (!aliveIds.has(id)) warEnemyIds.delete(id);
    }

    // Update allied wingmen AI: follow player, chase enemies, fire lasers!
    for (let i = allies.length - 1; i >= 0; i--) {
      const a = allies[i];
      a.fireCooldown = Math.max(0, a.fireCooldown - dt);

      // Nearest enemy
      let target: SpaceRaider | null = null;
      let bestDist = 720;
      for (const r of s.raiders) {
        const d = Math.hypot(r.x - a.x, r.y - a.y);
        if (d < bestDist) {
          bestDist = d;
          target = r;
        }
      }

      if (target) {
        const dx = target.x - a.x;
        const dy = target.y - a.y;
        a.angle = Math.atan2(dy, dx);
        const desired = bestDist > 210 ? 220 : -60;
        a.vx += Math.cos(a.angle) * desired * dt * 2;
        a.vy += Math.sin(a.angle) * desired * dt * 2;
        if (a.fireCooldown <= 0 && bestDist < 480) {
          a.fireCooldown = 0.72 + Math.random() * 0.35;
          const spd = 760;
          s.projectiles.push({
            id: `ally-ls-${Date.now()}-${i}-${Math.random()}`,
            x: a.x + Math.cos(a.angle) * 20,
            y: a.y + Math.sin(a.angle) * 20,
            vx: Math.cos(a.angle) * spd,
            vy: Math.sin(a.angle) * spd,
            angle: a.angle,
            fromPlayer: true,
            kind: 'laser',
            damage: 11,
            life: 0.9,
            maxLife: 0.9,
          });
        }
      } else {
        // Escort formation near player
        const fx = s.shipX - Math.cos(s.shipAngle) * 110 + (i - 1) * 70;
        const fy = s.shipY - Math.sin(s.shipAngle) * 110 + (i - 1) * 45;
        const dx = fx - a.x;
        const dy = fy - a.y;
        a.angle = Math.atan2(dy, dx);
        a.vx += dx * dt * 1.4;
        a.vy += dy * dt * 1.4;
      }

      a.vx *= Math.exp(-dt * 2.2);
      a.vy *= Math.exp(-dt * 2.2);
      const spd = Math.hypot(a.vx, a.vy);
      if (spd > 280) {
        a.vx = (a.vx / spd) * 280;
        a.vy = (a.vy / spd) * 280;
      }
      a.x += a.vx * dt;
      a.y += a.vy * dt;
    }

    if (warEnemyIds.size === 0) {
      if (activeWar.wave < activeWar.maxWaves) {
        activeWar.wave += 1;
        spawnWarWave(s, activeWar);
        h.showToast(`WAR WAVE ${activeWar.wave}/${activeWar.maxWaves} — Enemy Dreadnought incoming!`);
        h.triggerShake(7, 0.35);
      } else {
        warsWon += 1;
        h.resources.crystal += activeWar.rewardCrystal;
        h.resources.shard += activeWar.rewardShard;
        h.resources.ore += activeWar.rewardOre;
        h.hull = Math.min(100, h.hull + 25);
        h.showToast(
          `WAR VICTORY! +${activeWar.rewardCrystal} Cry · +${activeWar.rewardShard} Shard · +${activeWar.rewardOre} Ore · +25% Hull`
        );
        activeWar = null;
        allies = [];
        nextCallTimer = 38;
        h.saveNow();
        h.emitSnapshot();
      }
    }
    notify();
  }
}

export function drawAllies(ctx: CanvasRenderingContext2D, time: number): void {
  for (const a of allies) {
    ctx.save();
    ctx.translate(a.x, a.y);

    // Friendly green/cyan halo ring
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(a.angle);
    ctx.scale(0.9, 0.9);
    drawShip3D(ctx, 'aurora', 0.95, time, false, false);
    ctx.restore();

    ctx.save();
    ctx.font = '700 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#34d399';
    ctx.fillText(`ALLY · ${a.callsign}`, a.x, a.y - 30);
    ctx.restore();
  }
}
