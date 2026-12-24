import { BiomeType, SpeciesEntry } from '../game/types';

export const SPECIES_CATALOG: SpeciesEntry[] = [
  {
    id: 'sp-pelagic-ray',
    name: 'Pelagic Ribbon-Ray',
    biome: 'Oceanic',
    behavior: 'grazer',
    summary: 'Translucent coastal glider that filters salt mist along shallow tidal shelves.',
    threatNote: 'Passive. Flees swiftly when footsteps vibrate nearby silt.',
  },
  {
    id: 'sp-tide-lantern',
    name: 'Brine Lantern',
    biome: 'Oceanic',
    behavior: 'scout',
    summary: 'Bioluminescent tripod drifter attracted to helmet headlamps and beacon pings.',
    threatNote: 'Curious. Approaches closely to inspect metallic suits.',
  },
  {
    id: 'sp-spore-stag',
    name: 'Mycelium Grazer',
    biome: 'Fungal',
    behavior: 'grazer',
    summary: 'Quadruped herbivore shedding soft violet pollen as it browses glowing caps.',
    threatNote: 'Passive. Generally docile unless startled by sudden movement.',
  },
  {
    id: 'sp-cap-stalker',
    name: 'Sporeback Crawler',
    biome: 'Fungal',
    behavior: 'territorial',
    summary: 'Armored shelf-dweller guarding subterranean fungal vents.',
    threatNote: 'Territorial. Winds up briefly before lunging within its patrol ring.',
  },
  {
    id: 'sp-prism-moth',
    name: 'Prism Strider',
    biome: 'Crystalline',
    behavior: 'scout',
    summary: 'Faceted silicate insectoid that chimes softly near harmonic ore veins.',
    threatNote: 'Curious. Safe to scan; reflects radar waves efficiently.',
  },
  {
    id: 'sp-shard-hound',
    name: 'Quartz Sentry',
    biome: 'Crystalline',
    behavior: 'territorial',
    summary: 'Crystalline ambush predator fused with conductive basalt shards.',
    threatNote: 'Territorial. Tier-2 beacons automatically repel it with arc pulses.',
  },
  {
    id: 'sp-cinder-beetle',
    name: 'Ember Scarab',
    biome: 'Ash',
    behavior: 'grazer',
    summary: 'Heat-plated scavenger rolling cooling pumice pebbles across ash dunes.',
    threatNote: 'Passive. Unbothered by ashfall and low-oxygen gusts.',
  },
  {
    id: 'sp-slag-stalker',
    name: 'Cinder Stalker',
    biome: 'Ash',
    behavior: 'territorial',
    summary: 'Ash-camouflaged hunter that tracks warm thermal exhaust signatures.',
    threatNote: 'Territorial. Keep near beacon safe zones when scanning.',
  },
  {
    id: 'sp-amber-fox',
    name: 'Resin Hopper',
    biome: 'Amber Jungle',
    behavior: 'scout',
    summary: 'Nimble arboreal omnivore drawn to sweet sap and glowing screens.',
    threatNote: 'Curious. Occasionally mirrors Mochi’s posture during scans.',
  },
  {
    id: 'sp-thorn-drake',
    name: 'Canopy Snapper',
    biome: 'Amber Jungle',
    behavior: 'territorial',
    summary: 'Frilled jungle reptile that defends tall amber root clusters.',
    threatNote: 'Territorial. Retreat toward your lander or upgraded beacon.',
  },
  {
    id: 'sp-frost-hare',
    name: 'Glacier Pika',
    biome: 'Frozen',
    behavior: 'grazer',
    summary: 'Thick-coated tundra mammal that digs lichen pockets under snow crusts.',
    threatNote: 'Passive. Bolts quickly across packed ice ridges.',
  },
  {
    id: 'sp-rime-stalker',
    name: 'Rime Mantis',
    biome: 'Frozen',
    behavior: 'territorial',
    summary: 'Cryo-adapted hunter with translucent serrated forelimbs.',
    threatNote: 'Territorial. Telegraphs its dash with a shimmering frost flash.',
  },
];

export const BIOME_PALETTES: Record<
  BiomeType,
  {
    skyTop: string;
    skyBottom: string;
    horizon: string;
    farHill: string;
    nearHill: string;
    groundTop: string;
    groundBody: string;
    floraColor: string;
    floraName: string;
    hazardNote: string;
    oxygenLevel: 'Breathable' | 'Thin' | 'Low Oxygen' | 'Toxic';
    fogColor: string;
  }
> = {
  Oceanic: {
    skyTop: '#0b1e3b',
    skyBottom: '#1c4d7a',
    horizon: '#4aa3ba',
    farHill: '#123354',
    nearHill: '#1a496e',
    groundTop: '#3e8c9e',
    groundBody: '#132f47',
    floraColor: '#4be3c1',
    floraName: 'tidal kelp-frond',
    hazardNote: 'brine geysers and squall gusts',
    oxygenLevel: 'Thin',
    fogColor: 'rgba(74, 163, 186, 0.14)',
  },
  Fungal: {
    skyTop: '#16112e',
    skyBottom: '#34245c',
    horizon: '#8c69bd',
    farHill: '#241a42',
    nearHill: '#312357',
    groundTop: '#6b4ca3',
    groundBody: '#1e1633',
    floraColor: '#b78bfa',
    floraName: 'glowing mycelium',
    hazardNote: 'spore clouds',
    oxygenLevel: 'Low Oxygen',
    fogColor: 'rgba(183, 139, 250, 0.14)',
  },
  Crystalline: {
    skyTop: '#0a192f',
    skyBottom: '#1c3b66',
    horizon: '#78b7f2',
    farHill: '#13294a',
    nearHill: '#203f6e',
    groundTop: '#5697d1',
    groundBody: '#11223b',
    floraColor: '#7dd3fc',
    floraName: 'quartz fern',
    hazardNote: 'piezo static discharges',
    oxygenLevel: 'Thin',
    fogColor: 'rgba(125, 211, 252, 0.12)',
  },
  Ash: {
    skyTop: '#1f1618',
    skyBottom: '#4a2b25',
    horizon: '#c96f4b',
    farHill: '#2e1d1b',
    nearHill: '#402724',
    groundTop: '#7d5044',
    groundBody: '#241715',
    floraColor: '#f59e0b',
    floraName: 'cinder moss',
    hazardNote: 'thermal vents and soot fallout',
    oxygenLevel: 'Toxic',
    fogColor: 'rgba(201, 111, 75, 0.16)',
  },
  'Amber Jungle': {
    skyTop: '#1b241c',
    skyBottom: '#4a4a24',
    horizon: '#d99e3e',
    farHill: '#263322',
    nearHill: '#3c4524',
    groundTop: '#b08635',
    groundBody: '#292414',
    floraColor: '#fbbf24',
    floraName: 'amber canopy-reed',
    hazardNote: 'pollen swarms and sticky sap pools',
    oxygenLevel: 'Breathable',
    fogColor: 'rgba(217, 158, 62, 0.14)',
  },
  Frozen: {
    skyTop: '#0e1d36',
    skyBottom: '#2d4e78',
    horizon: '#b8dcfa',
    farHill: '#1b3152',
    nearHill: '#2b4973',
    groundTop: '#a8cbe8',
    groundBody: '#1d324d',
    floraColor: '#67e8f9',
    floraName: 'rime lichen',
    hazardNote: 'cryo squalls and thin ice',
    oxygenLevel: 'Low Oxygen',
    fogColor: 'rgba(184, 220, 250, 0.16)',
  },
};

export function getSpeciesForBiome(biome: BiomeType): SpeciesEntry[] {
  return SPECIES_CATALOG.filter((s) => s.biome === biome);
}
