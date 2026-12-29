import { BIOME_PALETTES } from '../../data/species';
import { isUniverseCleared } from '../conquest';
import { hashString, mulberry32 } from '../rng';
import {
  PlanetParameters,
  SpaceAnomalyBuoy,
  SpaceAsteroid,
  SpaceNebulaCloud,
  SpacePlanetBody,
  SpaceRaider,
  SpaceWorldState,
} from '../types';

export function createSpaceWorld(
  sector: 1 | 2 | 3,
  sectorPlanets: PlanetParameters[],
  currentPlanetId: string,
  maxShield: number,
  galaxySeed: number
): SpaceWorldState {
  const rand = mulberry32(hashString(`space-${galaxySeed}-s${sector}`));
  const worldRadius = 2600;

  // Lush volumetric nebula clouds themed by sector
  const nebulaPalettes: Record<1 | 2 | 3, string[]> = {
    1: ['#1d4ed8', '#312e81', '#0e7490', '#4f46e5', '#0f766e'],
    2: ['#6d28d9', '#1e3a8a', '#be185d', '#3730a3', '#0e7490'],
    3: ['#b45309', '#1e3a8a', '#7c3aed', '#0f766e', '#9a3412'],
  };
  const nebColors = nebulaPalettes[sector];
  const nebulae: SpaceNebulaCloud[] = [];
  for (let i = 0; i < 20; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = rand() * worldRadius * 0.9;
    nebulae.push({
      x: Math.cos(ang) * dist,
      y: Math.sin(ang) * dist,
      r: 320 + rand() * 520,
      color: nebColors[i % nebColors.length],
      alpha: 0.14 + rand() * 0.14,
    });
  }

  // Three parallax star layers
  const tints = ['#eef4fc', '#93c5fd', '#fcd34d', '#c4b5fd', '#67e8f9'];
  const bgStars: SpaceWorldState['bgStars'] = [];
  for (let i = 0; i < 340; i++) {
    const layer = (i % 3) as 0 | 1 | 2;
    bgStars.push({
      x: rand() * 2400 - 1200,
      y: rand() * 2400 - 1200,
      r: layer === 2 ? 2.1 : layer === 1 ? 1.4 : 0.9,
      a: 0.25 + rand() * 0.72,
      layer,
      tint: tints[Math.floor(rand() * tints.length)],
    });
  }

  // Arrange sector planets around the flight field
  const planets: SpacePlanetBody[] = sectorPlanets.map((p, idx) => {
    const angle = (idx / Math.max(1, sectorPlanets.length)) * Math.PI * 2 + 0.4;
    const dist = p.id === currentPlanetId ? 520 : 950 + rand() * 980;
    const pal = BIOME_PALETTES[p.biome];
    return {
      planetId: p.id,
      name: p.name,
      biome: p.biome,
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      radius: 68 + rand() * 44,
      hasRings: idx % 2 === 1,
      ringTilt: -0.3 + rand() * 0.6,
      colorCore: pal.skyBottom,
      colorRim: pal.horizon,
      colorBand: pal.floraColor,
    };
  });

  // Asteroid belts & mineral veins
  const asteroids: SpaceAsteroid[] = [];
  for (let i = 0; i < 42; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 260 + rand() * (worldRadius - 420);
    const kindRoll = rand();
    const kind: SpaceAsteroid['kind'] =
      kindRoll < 0.34
        ? 'ore'
        : kindRoll < 0.62
        ? 'crystal'
        : kindRoll < 0.8
        ? 'shard'
        : 'rock';
    const radius = 16 + rand() * 26;
    const verts: number[] = [];
    const vc = 7 + Math.floor(rand() * 4);
    for (let v = 0; v < vc; v++) {
      verts.push(0.72 + rand() * 0.38);
    }
    const maxHp = Math.round(radius * (kind === 'rock' ? 1.1 : 1.45));
    asteroids.push({
      id: `ast-s${sector}-${i}`,
      x: Math.cos(ang) * dist,
      y: Math.sin(ang) * dist,
      vx: (rand() - 0.5) * 26,
      vy: (rand() - 0.5) * 26,
      radius,
      angle: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 0.9,
      hp: maxHp,
      maxHp,
      kind,
      vertices: verts,
      hitFlash: 0,
    });
  }

  // Hostile Raider Interceptors
  const raiders: SpaceRaider[] = [];
  const raiderCount = isUniverseCleared(galaxySeed) ? 0 : 10 + sector * 3;
  for (let i = 0; i < raiderCount; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 540 + rand() * 1450;
    const hx = Math.cos(ang) * dist;
    const hy = Math.sin(ang) * dist;
    const variant: SpaceRaider['variant'] =
      i % 4 === 0 ? 'gunship' : i % 4 === 1 ? 'prism' : i % 4 === 2 ? 'scout' : 'raider';
    const hp =
      variant === 'gunship'
        ? 95 + sector * 20
        : variant === 'prism'
        ? 62 + sector * 14
        : variant === 'scout'
        ? 30 + sector * 10
        : 48 + sector * 14;
    raiders.push({
      id: `raider-s${sector}-${i}`,
      x: hx,
      y: hy,
      vx: 0,
      vy: 0,
      homeX: hx,
      homeY: hy,
      angle: rand() * Math.PI * 2,
      variant,
      hp,
      maxHp: hp,
      fireCooldown: 1 + rand() * 1.5,
      windup: 0,
      hitFlash: 0,
      state: 'patrol',
    });
  }

  // Floating Anomaly / Distress Buoys
  const buoys: SpaceAnomalyBuoy[] = [];
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 1.1;
    const dist = 780 + rand() * 760;
    buoys.push({
      id: `buoy-s${sector}-${i}`,
      x: Math.cos(ang) * dist,
      y: Math.sin(ang) * dist,
      label: i === 0 ? 'Distress Signal' : 'Anomaly Buoy',
      pulsePhase: rand() * Math.PI * 2,
      active: true,
    });
  }

  return {
    sector,
    worldRadius,
    shipX: 0,
    shipY: 0,
    shipVx: 0,
    shipVy: 0,
    shipAngle: -Math.PI / 2,
    shield: maxShield,
    maxShield,
    shieldRegenDelay: 0,
    weaponEnergy: 100,
    maxWeaponEnergy: 100,
    boostEnergy: 100,
    boosting: false,
    fireCooldown: 0,
    plasmaCooldown: 0,
    shipHitFlash: 0,
    asteroids,
    raiders,
    projectiles: [],
    pickups: [],
    planets,
    buoys,
    nebulae,
    bgStars,
    scoreKills: 0,
    asteroidsMined: 0,
    nearestPlanetId: currentPlanetId,
  };
}
