export type GameMode = 'TITLE' | 'SHIP' | 'SPACE' | 'PLANET' | 'LANDING' | 'TAKEOFF';

export type ActiveModal =
  | null
  | 'STAR_MAP'
  | 'ROOM_MAP'
  | 'WORKSHOP'
  | 'HYDROPONICS'
  | 'MEDBAY'
  | 'CARGO_CODEX'
  | 'ENGINE_REPAIR'
  | 'EVENTS_QUESTS'
  | 'GAME_OVER_DOCKED'
  | 'VICTORY';

export type RoomId =
  | 'bridge'
  | 'ai_core'
  | 'medbay'
  | 'hydroponics'
  | 'workshop'
  | 'cargo'
  | 'engine';

export type BiomeType =
  | 'Oceanic'
  | 'Fungal'
  | 'Crystalline'
  | 'Ash'
  | 'Amber Jungle'
  | 'Frozen';

export type ResourceKind = 'ore' | 'crystal' | 'shard' | 'seeds';

export interface Resources {
  ore: number;
  crystal: number;
  shard: number;
  seeds: number;
}

export interface RoomDefinition {
  id: RoomId;
  name: string;
  shortName: string;
  powerDraw: number;
  starter: boolean;
  buildCost: Partial<Resources>;
  description: string;
  interactionLabel: string;
  accent: string;
}

export interface RoomInstance {
  id: RoomId;
  col: number;
  row: number;
  unlocked: boolean;
  powered: boolean;
  hull: number; // 0-100
}

export type CatAIState = 'WANDER' | 'SLEEP' | 'FOLLOW' | 'ALERT' | 'UNRESPONSIVE';

export interface CatState {
  name: string;
  x: number;
  y: number;
  vx: number;
  roomId: RoomId;
  targetRoomId: RoomId | null;
  targetX: number;
  state: CatAIState;
  happiness: number; // 0-100
  unresponsiveTimer: number; // seconds
  timer: number;
  facing: 1 | -1;
  walkPhase: number;
  purrEnabled: boolean;
  petCooldown: number;
}

export interface HydroPlot {
  id: number;
  planted: boolean;
  speciesName: string;
  stage: 0 | 1 | 2 | 3; // 0 empty, 1 seed, 2 sprout, 3 mature
  progress: number; // 0..1 within current growth
  watered: boolean;
}

export interface PlanetParameters {
  id: string;
  sector: 1 | 2 | 3;
  name: string;
  biome: BiomeType;
  seed: number;
  mapX: number; // 0..100 normalized
  mapY: number; // 0..100 normalized
  gravity: number; // e.g. 0.7 - 1.4
  oxygenLevel: 'Breathable' | 'Thin' | 'Low Oxygen' | 'Toxic';
  hazardLevel: 1 | 2 | 3 | 4 | 5;
  hazardNote: string;
  dominantFlora: string;
  alienDisposition: 'Passive' | 'Curious' | 'Territorial';
  richResource: ResourceKind;
  fuelCost: number;
  scanned: boolean;
  visited: boolean;
  speciesId: string;
}

export interface ResourceNode {
  id: string;
  kind: 'ore' | 'crystal' | 'shard';
  x: number;
  charges: number;
  maxCharges: number;
  harvestedThisVisit: number;
}

export interface FloraNode {
  id: string;
  name: string;
  x: number;
  charges: number;
  color: string;
  height: number;
}

export type AlienBehavior = 'grazer' | 'scout' | 'territorial';

export interface AlienEntity {
  id: string;
  speciesId: string;
  name: string;
  behavior: AlienBehavior;
  x: number;
  homeX: number;
  vx: number;
  facing: 1 | -1;
  size: number;
  color: string;
  accent: string;
  state: 'IDLE' | 'ROAM' | 'FLEE' | 'INSPECT' | 'WINDUP' | 'CHASE';
  stateTimer: number;
  scanned: boolean;
  scanProgress: number; // 0..1
  attackCooldown: number;
  hp: number;
  walkPhase: number;
}

export interface BeaconOutpost {
  id: string;
  planetId: string;
  x: number;
  tier: 1 | 2;
  pulsePhase: number;
  fireCooldown: number;
}

export interface PlanetSurfaceState {
  planet: PlanetParameters;
  width: number;
  groundY: number;
  shipX: number;
  nodes: ResourceNode[];
  flora: FloraNode[];
  aliens: AlienEntity[];
  beacons: BeaconOutpost[];
  heights: number[];
  ambientStars: { x: number; y: number; r: number; a: number }[];
  collectedThisVisit: Resources;
}

export interface Upgrades {
  oxygenSuit: number; // level 1..3
  hullPlating: number; // level 1..3
  thrusterEfficiency: number; // level 1..3
  scannerAmp: number; // level 1..2
  engineCapacity: number; // extra power
}

export interface CodexState {
  planetsVisited: string[];
  speciesScanned: string[];
  floraCataloged: string[];
  blueprintsUnlocked: string[];
  logsUnlocked: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'aether';
  text: string;
  timestamp: number;
}

export interface CraftRecipe {
  id: string;
  name: string;
  category: 'room' | 'upgrade' | 'utility';
  description: string;
  cost: Partial<Resources>;
  roomId?: RoomId;
  upgradeKey?: keyof Upgrades;
  utilityEffect?: 'repair_hull' | 'refuel' | 'oxygen_patch' | 'cat_treat';
}

export interface SpeciesEntry {
  id: string;
  name: string;
  biome: BiomeType;
  behavior: AlienBehavior;
  summary: string;
  threatNote: string;
}

export type SpaceEventKind = 'anomaly' | 'distress';

export interface EventRewardEffect {
  ore?: number;
  crystal?: number;
  shard?: number;
  seeds?: number;
  fuel?: number;
  hull?: number;
  oxygen?: number;
  maxOxygen?: number;
  catHappiness?: number;
  unlockQuestId?: string;
  unlockLogText?: string;
}

export interface SpaceEventChoice {
  id: string;
  label: string;
  hint: string;
  cost?: {
    fuel?: number;
    ore?: number;
    crystal?: number;
    shard?: number;
    hull?: number;
  };
  outcomeText: string;
  effect: EventRewardEffect;
}

export interface SpaceEvent {
  id: string;
  kind: SpaceEventKind;
  title: string;
  sourceName: string;
  sectorMin: 1 | 2 | 3;
  summary: string;
  choices: SpaceEventChoice[];
}

export type QuestObjectiveType =
  | 'scan_planet'
  | 'land_planet'
  | 'harvest_ore'
  | 'harvest_crystal'
  | 'harvest_shard'
  | 'harvest_flora'
  | 'scan_species'
  | 'deploy_beacon'
  | 'build_room'
  | 'reach_sector'
  | 'plant_seed'
  | 'resolve_event';

export interface QuestStage {
  id: string;
  title: string;
  description: string;
  objectiveType: QuestObjectiveType;
  target: number;
  progress: number;
}

export interface QuestReward {
  ore?: number;
  crystal?: number;
  shard?: number;
  seeds?: number;
  fuel?: number;
  hull?: number;
  catHappiness?: number;
  unlockLogText?: string;
}

export interface QuestState {
  id: string;
  title: string;
  giver: string;
  category: 'story' | 'distress' | 'survey';
  summary: string;
  stages: QuestStage[];
  currentStageIndex: number;
  status: 'active' | 'ready_to_claim' | 'completed';
  reward: QuestReward;
}

export interface EventState {
  activeEvent: SpaceEvent | null;
  pendingCount: number;
  resolvedIds: string[];
  eventHistory: { id: string; title: string; kind: SpaceEventKind; outcome: string; timestamp: number }[];
  quests: QuestState[];
  warpSinceLastEvent: number;
}

export interface SaveDataV1 {
  saveVersion: 1;
  galaxySeed: number;
  savedAt: number;
  sectorUnlocked: 1 | 2 | 3;
  currentPlanetId: string;
  oxygen: number;
  maxOxygen: number;
  hull: number;
  maxHull: number;
  fuel: number;
  maxFuel: number;
  powerAllocation: number;
  resources: Resources;
  rooms: RoomInstance[];
  plots: HydroPlot[];
  upgrades: Upgrades;
  cat: {
    name: string;
    happiness: number;
    purrEnabled: boolean;
  };
  codex: CodexState;
  planets: PlanetParameters[];
  beaconsByPlanet: Record<string, { id: string; x: number; tier: 1 | 2 }[]>;
  events?: EventState;
  muted: boolean;
  playTimeSec: number;
  victoryDismissed: boolean;
}

export interface InteractPrompt {
  label: string;
  sublabel?: string;
  hold?: boolean;
  progress?: number;
}

export interface SpaceAsteroid {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  spin: number;
  hp: number;
  maxHp: number;
  kind: 'ore' | 'crystal' | 'shard' | 'rock';
  vertices: number[];
  hitFlash: number;
}

export interface SpaceRaider {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  angle: number;
  hp: number;
  maxHp: number;
  fireCooldown: number;
  windup: number;
  hitFlash: number;
  state: 'patrol' | 'chase' | 'windup';
  variant?: 'scout' | 'raider' | 'gunship' | 'prism';
}

export interface SpaceBlackHole {
  x: number;
  y: number;
  coreRadius: number;
  diskRadius: number;
  pullRadius: number;
  rotation: number;
}

export interface SpaceProjectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  fromPlayer: boolean;
  kind: 'laser' | 'plasma' | 'enemy';
  damage: number;
  life: number;
  maxLife: number;
}

export interface SpacePickup {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'ore' | 'crystal' | 'shard' | 'fuel';
  amount: number;
  life: number;
  bobPhase: number;
}

export interface SpacePlanetBody {
  planetId: string;
  name: string;
  biome: BiomeType;
  x: number;
  y: number;
  radius: number;
  hasRings: boolean;
  ringTilt: number;
  colorCore: string;
  colorRim: string;
  colorBand: string;
}

export interface SpaceAnomalyBuoy {
  id: string;
  x: number;
  y: number;
  label: string;
  pulsePhase: number;
  active: boolean;
}

export interface SpaceNebulaCloud {
  x: number;
  y: number;
  r: number;
  color: string;
  alpha: number;
}

export interface SpaceWorldState {
  sector: 1 | 2 | 3;
  worldRadius: number;
  shipX: number;
  shipY: number;
  shipVx: number;
  shipVy: number;
  shipAngle: number;
  shield: number;
  maxShield: number;
  shieldRegenDelay: number;
  weaponEnergy: number;
  maxWeaponEnergy: number;
  boostEnergy: number;
  boosting: boolean;
  fireCooldown: number;
  plasmaCooldown: number;
  shipHitFlash: number;
  asteroids: SpaceAsteroid[];
  raiders: SpaceRaider[];
  projectiles: SpaceProjectile[];
  pickups: SpacePickup[];
  planets: SpacePlanetBody[];
  buoys: SpaceAnomalyBuoy[];
  nebulae: SpaceNebulaCloud[];
  bgStars: { x: number; y: number; r: number; a: number; layer: 0 | 1 | 2; tint: string }[];
  scoreKills: number;
  asteroidsMined: number;
  nearestPlanetId: string | null;
}

export interface GameSnapshot {
  mode: GameMode;
  activeModal: ActiveModal;
  oxygen: number;
  maxOxygen: number;
  hull: number;
  maxHull: number;
  fuel: number;
  maxFuel: number;
  shield: number;
  maxShield: number;
  weaponEnergy: number;
  boostEnergy: number;
  spaceKills: number;
  spaceMined: number;
  landedOnPlanet: boolean;
  transitionProgress: number;
  powerUsed: number;
  powerMax: number;
  powerOverdraw: boolean;
  catName: string;
  catHappiness: number;
  catState: CatAIState;
  catStatusLabel: 'Happy' | 'Neutral' | 'Upset' | 'Alert';
  catPurr: boolean;
  currentRoomId: RoomId;
  currentPlanet: PlanetParameters;
  sectorUnlocked: 1 | 2 | 3;
  planets: PlanetParameters[];
  resources: Resources;
  rooms: RoomInstance[];
  plots: HydroPlot[];
  upgrades: Upgrades;
  codex: CodexState;
  beacons: BeaconOutpost[];
  interactPrompt: InteractPrompt | null;
  muted: boolean;
  showFps: boolean;
  fps: number;
  toast: string | null;
  chatMessages: ChatMessage[];
  inSafeZone: boolean;
  onPlanetCollected: Resources;
  saveExists: boolean;
  lastSavedText: string | null;
  eventState: EventState;
  milestones: {
    planetsVisited: number;
    speciesScanned: number;
    roomsBuilt: number;
    sectorReached: number;
    allComplete: boolean;
  };
}
