/** Tracks cleared planets & liberated universes so once enemies are defeated, none respawn there. */
const STORE = 'lastark-conquest';

interface ConquestState {
  clearedPlanets: Record<string, string[]>;
  clearedUniverses: number[];
  universeWaveCount: Record<string, number>;
}

let cache: ConquestState | null = null;

function load(): ConquestState {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (raw) {
      cache = {
        clearedPlanets: raw.clearedPlanets && typeof raw.clearedPlanets === 'object' ? raw.clearedPlanets : {},
        clearedUniverses: Array.isArray(raw.clearedUniverses) ? raw.clearedUniverses : [],
        universeWaveCount: raw.universeWaveCount && typeof raw.universeWaveCount === 'object' ? raw.universeWaveCount : {},
      };
      return cache;
    }
  } catch {
    /* ignore storage errors */
  }
  cache = { clearedPlanets: {}, clearedUniverses: [], universeWaveCount: {} };
  return cache;
}

function save(s: ConquestState): void {
  cache = s;
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    /* ignore storage errors */
  }
}

export function isUniverseCleared(galaxySeed: number): boolean {
  return load().clearedUniverses.includes(galaxySeed);
}

export function markUniverseCleared(galaxySeed: number): void {
  const s = load();
  if (!s.clearedUniverses.includes(galaxySeed)) {
    s.clearedUniverses.push(galaxySeed);
    save(s);
  }
}

export function isPlanetCleared(galaxySeed: number, planetId: string): boolean {
  const s = load();
  if (s.clearedUniverses.includes(galaxySeed)) return true;
  const list = s.clearedPlanets[String(galaxySeed)];
  return Array.isArray(list) && list.includes(planetId);
}

export function markPlanetCleared(galaxySeed: number, planetId: string): boolean {
  const s = load();
  const key = String(galaxySeed);
  const list = (s.clearedPlanets[key] ??= []);
  if (list.includes(planetId)) return false;
  list.push(planetId);
  save(s);
  return true;
}

export function getUniverseWavesSpawned(galaxySeed: number): number {
  return load().universeWaveCount[String(galaxySeed)] ?? 0;
}

export function incUniverseWavesSpawned(galaxySeed: number): number {
  const s = load();
  const key = String(galaxySeed);
  const next = (s.universeWaveCount[key] ?? 0) + 1;
  s.universeWaveCount[key] = next;
  save(s);
  return next;
}

export function getClearedPlanetCount(galaxySeed: number): number {
  return (load().clearedPlanets[String(galaxySeed)] ?? []).length;
}
