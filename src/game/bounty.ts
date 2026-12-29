/** v1.0.7: expanded endless missions, raider waves, warlord bosses, fleet wars, and captain ranks. */
import type { ExpansionHost } from './expansion';
import { galaxyNumber } from './expansion';
import { getUniverseTheme } from './universe';
import { getWarsWon } from './warCalls';
import {
  getUniverseWavesSpawned,
  incUniverseWavesSpawned,
  isUniverseCleared,
  markUniverseCleared,
} from './conquest';
import type { SpaceRaider, SpaceWorldState } from './types';

const MAX_WAVES_PER_UNIVERSE = 2;

type Kind = 'raiders' | 'planets' | 'species' | 'asteroids' | 'wars' | 'beacons' | 'galaxies';
interface Progress { rank: number; base: number; kills: number; mined: number; wave: number }

const STORE = 'lastark-bounty';
const KINDS: Kind[] = ['raiders', 'planets', 'asteroids', 'species', 'wars', 'beacons', 'raiders', 'galaxies'];
let progress: Progress | null = null;
let seen: SpaceWorldState | null = null;
let lastKills = 0;
let lastMined = 0;
let warlordId: string | null = null;
let waveIn = 10;
const boosted = new WeakMap<SpaceWorldState, number>();

function load(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (saved) {
      return {
        rank: saved.rank ?? 0,
        base: saved.base ?? 0,
        kills: saved.kills ?? 0,
        mined: saved.mined ?? 0,
        wave: saved.wave ?? 0,
      };
    }
  } catch {
    /* storage unavailable */
  }
  return { rank: 0, base: 0, kills: 0, mined: 0, wave: 0 };
}

function save(p: Progress): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

const beaconCount = (h: ExpansionHost) =>
  Object.values(h.beaconsByPlanet).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);

const count = (h: ExpansionHost, p: Progress, kind: Kind) =>
  kind === 'raiders'
    ? p.kills
    : kind === 'planets'
    ? h.codex.planetsVisited.length
    : kind === 'species'
    ? h.codex.speciesScanned.length
    : kind === 'asteroids'
    ? p.mined
    : kind === 'wars'
    ? getWarsWon()
    : kind === 'beacons'
    ? beaconCount(h)
    : galaxyNumber(h.galaxySeed);

function goal(p: Progress) {
  const kind = KINDS[p.rank % KINDS.length];
  const need =
    kind === 'raiders'
      ? 3 + Math.floor(p.rank / 2)
      : kind === 'asteroids'
      ? 4 + Math.floor(p.rank / 3)
      : kind === 'wars' || kind === 'galaxies' || kind === 'beacons'
      ? 1
      : 2;
  return { kind, need };
}

function spawnWave(h: ExpansionHost, s: SpaceWorldState, p: Progress): void {
  p.wave += 1;
  const uWave = incUniverseWavesSpawned(h.galaxySeed);
  const boss = uWave >= MAX_WAVES_PER_UNIVERSE;
  const total = boss ? 5 : 6;
  const theme = getUniverseTheme(h.galaxySeed);
  for (let i = 0; i < total; i++) {
    const a = (Math.PI * 2 * i) / total + Math.random() * 0.25;
    const x = s.shipX + Math.cos(a) * 520;
    const y = s.shipY + Math.sin(a) * 520;
    const isBoss = boss && i === 0;
    const hp = isBoss ? 260 + p.wave * 20 : 52 + p.wave * 5;
    const variants: SpaceRaider['variant'][] = ['raider', 'scout', 'prism', 'gunship'];
    const variant = isBoss ? 'gunship' : variants[(p.wave + i) % variants.length];
    const raider: SpaceRaider = {
      id: `${isBoss ? 'warlord' : 'wave'}-${p.wave}-${i}-${Date.now()}`,
      x, y, vx: 0, vy: 0, homeX: s.shipX, homeY: s.shipY, angle: a + Math.PI,
      variant,
      hp, maxHp: hp, fireCooldown: 1.4, windup: 0, hitFlash: 0, state: 'chase',
    };
    s.raiders.push(raider);
  }
  h.showToast(
    boss
      ? `FINAL ${theme.enemyPrefix.toUpperCase()} ARMADA & WARLORD! Defeat them to liberate this universe!`
      : `${theme.enemyPrefix} raider wave ${uWave}/${MAX_WAVES_PER_UNIVERSE} incoming!`
  );
  save(p);
}

export function updateBounty(h: ExpansionHost, dt: number): void {
  const p = (progress ??= load());
  const s = h.space;

  if (h.mode === 'SPACE' && s) {
    if (seen !== s) {
      seen = s;
      lastKills = s.scoreKills;
      lastMined = s.asteroidsMined;
      warlordId = null;
    }
    if (s.scoreKills > lastKills) p.kills += s.scoreKills - lastKills;
    if (s.asteroidsMined > lastMined) p.mined += s.asteroidsMined - lastMined;
    lastKills = s.scoreKills;
    lastMined = s.asteroidsMined;

    if (boosted.get(s) !== p.rank) {
      const extra = (p.rank - (boosted.get(s) ?? 0)) * 10;
      s.maxShield += extra;
      s.maxWeaponEnergy += extra;
      boosted.set(s, p.rank);
    }

    const warlord = s.raiders.find((r) => r.id.startsWith('warlord'));
    if (warlordId && !warlord) {
      h.resources.crystal += 25;
      h.resources.shard += 8;
      h.showToast('Warlord destroyed: +25 crystal · +8 shard');
    }
    warlordId = warlord?.id ?? null;

    const cleared = isUniverseCleared(h.galaxySeed);
    const wavesDone = getUniverseWavesSpawned(h.galaxySeed) >= MAX_WAVES_PER_UNIVERSE;

    if (!cleared) {
      waveIn -= dt;
      if (s.raiders.length === 0 && wavesDone) {
        markUniverseCleared(h.galaxySeed);
        h.resources.crystal += 60;
        h.resources.shard += 25;
        h.showToast(
          `UNIVERSE LIBERATED! No enemies remain on any planet or in space. Enter a Black Hole for a new universe!`
        );
        h.saveNow();
        h.emitSnapshot();
      } else if (waveIn <= 0 && !wavesDone && s.raiders.filter((r) => r.state !== 'patrol').length === 0) {
        spawnWave(h, s, p);
        waveIn = 28;
      }
    }
  }

  const g = goal(p);
  if (count(h, p, g.kind) < p.base) p.base = count(h, p, g.kind);
  if (count(h, p, g.kind) - p.base >= g.need) {
    p.rank += 1;
    h.resources.crystal += 14;
    h.resources.shard += 10;
    h.resources.ore += 10;
    p.base = count(h, p, goal(p).kind);
    h.showToast(`Mission complete! Rank ${p.rank} · +14 Cry +10 Shard +10 Ore`);
    save(p);
    h.saveNow();
    h.emitSnapshot();
  }
}

export function drawBounty(h: ExpansionHost): void {
  const p = progress;
  if (!p || h.activeModal || !['SHIP', 'PLANET', 'SPACE'].includes(h.mode)) return;
  const g = goal(p);
  const what: Record<Kind, string> = {
    raiders: 'Destroy raiders',
    planets: 'Visit new planets',
    species: 'Scan new species',
    asteroids: 'Mine asteroids',
    wars: 'Win Ally War battle',
    beacons: 'Deploy planet beacon',
    galaxies: 'Jump via Black Hole',
  };
  const done = Math.max(0, count(h, p, g.kind) - p.base);
  const theme = getUniverseTheme(h.galaxySeed);
  const liberated = isUniverseCleared(h.galaxySeed);
  const text = liberated
    ? `${theme.name}  •  LIBERATED ✓  •  Rank ${p.rank}  •  ${what[g.kind]} ${done}/${g.need}`
    : `${theme.name}  •  Rank ${p.rank}  •  ${what[g.kind]} ${done}/${g.need}`;
  const c = h.ctx;
  c.save();
  c.font = 'bold 11px "IBM Plex Mono", monospace';
  const tw = c.measureText(text).width + 18;
  c.fillStyle = 'rgba(7,16,31,.82)';
  c.strokeStyle = 'rgba(96,165,250,.35)';
  c.lineWidth = 1;
  c.fillRect(10, 62, tw, 22);
  c.strokeRect(10, 62, tw, 22);
  c.fillStyle = '#f5c35a';
  c.fillText(text, 19, 77);
  c.restore();
}
