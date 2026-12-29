import { BIOME_PALETTES, getSpeciesForBiome } from '../../data/species';
import { hashString, mulberry32, pick } from '../rng';
import {
  AlienEntity,
  BeaconOutpost,
  BiomeType,
  FloraNode,
  PlanetParameters,
  PlanetSurfaceState,
  ResourceKind,
  ResourceNode,
} from '../types';

const PREFIXES = ['KX', 'VE', 'OR', 'AL', 'NO', 'SY', 'TH', 'ZE', 'LU', 'AR', 'CY', 'ME'];
const BIOMES: BiomeType[] = [
  'Oceanic',
  'Fungal',
  'Crystalline',
  'Ash',
  'Amber Jungle',
  'Frozen',
];

export function generateGalaxy(galaxySeed: number): PlanetParameters[] {
  const planets: PlanetParameters[] = [];
  const sectors: (1 | 2 | 3)[] = [1, 2, 3];

  const galaxy = Math.floor((galaxySeed - 74209) / 1000);

  for (const sector of sectors) {
    const count = 12;
    for (let i = 0; i < count; i++) {
      const id = `${galaxy ? `g${galaxy + 1}-` : ''}s${sector}-p${i + 1}`;
      const seed = hashString(`${galaxySeed}-${id}`);
      const rand = mulberry32(seed);
      const biome = i === 0 && sector === 1 && !galaxy ? 'Fungal' : BIOMES[(i + sector + galaxy) % BIOMES.length];
      const palette = BIOME_PALETTES[biome];
      const speciesList = getSpeciesForBiome(biome);
      const chosenSpecies = pick(speciesList, rand);

      const prefix = pick(PREFIXES, rand);
      const num = 100 + Math.floor(rand() * 880);
      const gravity = Number((0.65 + rand() * 0.75).toFixed(1));
      const baseHazard = Math.min(5, Math.max(1, sector + Math.floor(rand() * 3))) as
        | 1
        | 2
        | 3
        | 4
        | 5;
      const dispositionRoll = rand();
      const alienDisposition: PlanetParameters['alienDisposition'] =
        sector === 1 && i === 0
          ? 'Passive'
          : chosenSpecies.behavior === 'territorial'
          ? 'Territorial'
          : dispositionRoll < 0.45
          ? 'Passive'
          : dispositionRoll < 0.8
          ? 'Curious'
          : 'Territorial';

      const richResources: ResourceKind[] = ['ore', 'crystal', 'shard'];
      const richResource =
        biome === 'Fungal'
          ? 'crystal'
          : biome === 'Ash'
          ? 'ore'
          : biome === 'Crystalline'
          ? 'shard'
          : pick(richResources, rand);

      // Spread neatly across star map sector band
      const bandMin = (sector - 1) * 32 + 8;
      const mapX = bandMin + (i % 4) * 6.4 + rand() * 4;
      const mapY = 18 + ((i * 19 + sector * 11) % 60) + (rand() * 8 - 4);

      planets.push({
        id,
        sector,
        name: `${prefix}-${num}`,
        biome,
        seed,
        mapX,
        mapY: Math.max(16, Math.min(82, mapY)),
        gravity,
        oxygenLevel: palette.oxygenLevel,
        hazardLevel: baseHazard,
        hazardNote: palette.hazardNote,
        dominantFlora: palette.floraName,
        alienDisposition,
        richResource,
        fuelCost: sector === 1 ? 8 : sector === 2 ? 14 : 20,
        scanned: sector === 1 && i === 0,
        visited: sector === 1 && i === 0,
        speciesId: chosenSpecies.id,
      });
    }
  }

  return planets;
}

export function generatePlanetSurface(
  planet: PlanetParameters,
  existingBeacons: { id: string; x: number; tier: 1 | 2 }[] = []
): PlanetSurfaceState {
  const rand = mulberry32(planet.seed);
  const width = 7800;
  const groundY = 470;
  const shipX = 280;
  const palette = BIOME_PALETTES[planet.biome];

  // Smooth terrain height offsets
  const heights: number[] = [];
  const step = 40;
  const count = Math.ceil(width / step) + 2;
  for (let i = 0; i < count; i++) {
    const x = i * step;
    const flatten = Math.abs(x - shipX) < 220 ? 0 : 1;
    const h =
      (Math.sin(i * 0.42 + rand() * 0.2) * 14 +
        Math.sin(i * 0.16) * 20) *
      flatten;
    heights.push(h);
  }

  // Resource nodes (ore, crystal, energy shard)
  const nodes: ResourceNode[] = [];
  const nodeCount = 40;
  for (let i = 0; i < nodeCount; i++) {
    const x = 510 + i * 175 + (rand() * 65 - 32);
    if (x > width - 120) continue;
    let kind: ResourceNode['kind'] = 'ore';
    const r = rand();
    if (i === 0) kind = 'ore';
    else if (r < 0.42) kind = 'ore';
    else if (r < 0.78) kind = 'crystal';
    else kind = 'shard';
    if (planet.richResource === 'crystal' && r > 0.35 && r < 0.85) kind = 'crystal';
    if (planet.richResource === 'shard' && r > 0.55) kind = 'shard';

    const charges = 3 + Math.floor(rand() * 3); // 3..5 charges
    nodes.push({
      id: `node-${planet.id}-${i}`,
      kind,
      x,
      charges,
      maxCharges: charges,
      harvestedThisVisit: 0,
    });
  }

  // Determine archetype: empty moons have 0 creatures and extra crystals; wildlife worlds teem with species
  const idHash = [...planet.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const archetype =
    planet.id === 's1-p1'
      ? 'wildlife'
      : idHash % 10 === 0 || idHash % 10 === 5
      ? 'empty'
      : idHash % 10 === 1 || idHash % 10 === 6
      ? 'arena'
      : idHash % 10 === 2 || idHash % 10 === 7
      ? 'wildlife'
      : idHash % 10 === 3 || idHash % 10 === 8
      ? 'town'
      : 'city';

  // Flora nodes (sparse on empty moons, lush on wildlife worlds)
  const flora: FloraNode[] = [];
  const floraCount = archetype === 'empty' ? 6 : archetype === 'wildlife' ? 34 : 22;
  for (let i = 0; i < floraCount; i++) {
    const x = 440 + i * (archetype === 'empty' ? 1100 : 220) + (rand() * 90 - 45);
    if (x > width - 120) continue;
    flora.push({
      id: `flora-${planet.id}-${i}`,
      name: palette.floraName,
      x,
      charges: 2,
      color: palette.floraColor,
      height: 36 + rand() * 34,
    });
  }

  // Aliens with state machine AI (empty worlds have ZERO species/enemies)
  const speciesPool = getSpeciesForBiome(planet.biome);
  const aliens: AlienEntity[] = [];
  const alienCount =
    archetype === 'empty'
      ? 0
      : archetype === 'wildlife'
      ? 22
      : archetype === 'arena'
      ? 6
      : 12;
  for (let i = 0; i < alienCount; i++) {
    const sp = i === 0 ? speciesPool[0] : speciesPool[Math.floor(rand() * speciesPool.length)];
    const stepX = Math.max(240, Math.floor((width - 900) / Math.max(1, alienCount)));
    const x = 680 + i * stepX + (rand() * 120 - 60);
    if (x > width - 140) continue;
    const isTerritorial = sp.behavior === 'territorial';
    aliens.push({
      id: `alien-${planet.id}-${i}`,
      speciesId: sp.id,
      name: sp.name,
      behavior: sp.behavior,
      x,
      homeX: x,
      vx: 0,
      facing: rand() < 0.5 ? -1 : 1,
      size: isTerritorial ? 34 : sp.behavior === 'scout' ? 24 : 30,
      color: isTerritorial ? '#f97316' : sp.behavior === 'scout' ? '#38bdf8' : palette.floraColor,
      accent: isTerritorial ? '#fef08a' : '#eef4fc',
      state: 'ROAM',
      stateTimer: 1 + rand() * 2,
      scanned: false,
      scanProgress: 0,
      attackCooldown: 0,
      hp: isTerritorial ? 3 : 2,
      walkPhase: rand() * Math.PI * 2,
    });
  }

  const ambientStars = [];
  for (let i = 0; i < 65; i++) {
    ambientStars.push({
      x: rand() * 1600,
      y: rand() * 290,
      r: 0.7 + rand() * 1.8,
      a: 0.3 + rand() * 0.65,
    });
  }

  const beacons: BeaconOutpost[] = existingBeacons.map((b) => ({
    id: b.id,
    planetId: planet.id,
    x: b.x,
    tier: b.tier,
    pulsePhase: rand() * Math.PI * 2,
    fireCooldown: 0,
  }));

  return {
    planet,
    width,
    groundY,
    shipX,
    nodes,
    flora,
    aliens,
    beacons,
    heights,
    ambientStars,
    collectedThisVisit: { ore: 0, crystal: 0, shard: 0, seeds: 0 },
  };
}
