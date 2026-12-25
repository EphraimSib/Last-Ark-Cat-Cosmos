/** v1.0.4: raider waves, warlord bosses, endless bounties and captain ranks. */
import type { ExpansionHost } from './expansion';
import type { SpaceRaider, SpaceWorldState } from './types';

type Kind = 'raiders' | 'planets' | 'species';
interface Progress { rank: number; base: number; kills: number; wave: number }

const STORE = 'lastark-bounty';
const KINDS: Kind[] = ['raiders', 'planets', 'raiders', 'species'];
let progress: Progress | null = null;
let seen: SpaceWorldState | null = null;
let lastKills = 0;
let warlordId: string | null = null;
let waveIn = 8;
const boosted = new WeakMap<SpaceWorldState, number>();

function load(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (saved) return saved;
  } catch {
    /* storage unavailable */
  }
  return { rank: 0, base: 0, kills: 0, wave: 0 };
}

function save(p: Progress): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

const count = (h: ExpansionHost, p: Progress, kind: Kind) =>
  kind === 'raiders' ? p.kills
    : kind === 'planets' ? h.codex.planetsVisited.length
    : h.codex.speciesScanned.length;

function goal(p: Progress) {
  const kind = KINDS[p.rank % KINDS.length];
  const need = kind === 'raiders' ? 3 + Math.floor(p.rank / 2) : 2;
  return { kind, need };
}

function spawnWave(h: ExpansionHost, s: SpaceWorldState, p: Progress): void {
  p.wave += 1;
  const boss = p.wave % 3 === 0;
  const total = boss ? 1 : Math.min(5, 2 + Math.floor(p.wave / 3));
  for (let i = 0; i < total; i++) {
    const a = Math.random() * Math.PI * 2;
    const x = s.shipX + Math.cos(a) * 520;
    const y = s.shipY + Math.sin(a) * 520;
    const hp = boss ? 260 + p.wave * 20 : 50 + p.wave * 4;
    const raider: SpaceRaider = {
      id: `${boss ? 'warlord' : 'wave'}-${p.wave}-${i}-${Date.now()}`,
      x, y, vx: 0, vy: 0, homeX: s.shipX, homeY: s.shipY, angle: a + Math.PI,
      hp, maxHp: hp, fireCooldown: 1.5, windup: 0, hitFlash: 0, state: 'chase',
    };
    s.raiders.push(raider);
  }
  h.showToast(boss ? 'WARLORD incoming! Destroy it for a big reward.' : `Raider wave ${p.wave} incoming!`);
  save(p);
}

export function updateBounty(h: ExpansionHost, dt: number): void {
  const p = (progress ??= load());
  const s = h.space;

  if (h.mode === 'SPACE' && s) {
    if (seen !== s) {
      // new or reloaded space: don't count old kills or a vanished warlord
      seen = s;
      lastKills = s.scoreKills;
      warlordId = null;
    }
    if (s.scoreKills > lastKills) p.kills += s.scoreKills - lastKills;
    lastKills = s.scoreKills;

    if (boosted.get(s) !== p.rank) {
      const extra = (p.rank - (boosted.get(s) ?? 0)) * 10;
      s.maxShield += extra;
      s.maxWeaponEnergy += extra;
      boosted.set(s, p.rank);
    }

    const warlord = s.raiders.find((r) => r.id.startsWith('warlord'));
    if (warlordId && !warlord) {
      h.resources.crystal += 20;
      h.showToast('Warlord destroyed: +20 crystal');
    }
    warlordId = warlord?.id ?? null;

    waveIn -= dt;
    if (waveIn <= 0 && s.raiders.filter((r) => r.state !== 'patrol').length === 0) {
      spawnWave(h, s, p);
      waveIn = 40;
    }
  }

  const g = goal(p);
  if (count(h, p, g.kind) < p.base) p.base = count(h, p, g.kind);
  if (count(h, p, g.kind) - p.base >= g.need) {
    p.rank += 1;
    h.resources.crystal += 10;
    h.resources.shard += 10;
    p.base = count(h, p, goal(p).kind);
    h.showToast(`Bounty complete! Captain rank ${p.rank}: stronger shields and weapons.`);
    save(p);
    h.saveNow();
    h.emitSnapshot();
  }
}

export function drawBounty(h: ExpansionHost): void {
  const p = progress;
  if (!p || h.activeModal || !['SHIP', 'PLANET', 'SPACE'].includes(h.mode)) return;
  const g = goal(p);
  const what = { raiders: 'Destroy raiders', planets: 'Visit new planets', species: 'Scan new species' }[g.kind];
  const done = Math.max(0, count(h, p, g.kind) - p.base);
  const text = `Rank ${p.rank}  •  ${what} ${done}/${g.need}`;
  const c = h.ctx;
  c.save();
  c.font = 'bold 12px sans-serif';
  c.fillStyle = 'rgba(7,16,31,.8)';
  c.fillRect(10, 62, c.measureText(text).width + 16, 22);
  c.fillStyle = '#f5c35a';
  c.fillText(text, 18, 77);
  c.restore();
}
