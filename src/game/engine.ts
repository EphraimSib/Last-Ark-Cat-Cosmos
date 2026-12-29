import {
  BEACON_COST,
  BEACON_UPGRADE_COST,
  CRAFT_RECIPES,
  ROOM_DEFINITIONS,
} from '../data/blueprints';
import { aether, AetherQuickAction } from './ai/aether';
import {
  addOptionalQuest,
  advanceQuestProgress,
  createInitialEventState,
  pickRandomEvent,
} from './events/eventManager';
import { SoundEngine } from './audio/sound';
import { generateGalaxy, generatePlanetSurface } from './planet/generator';
import {
  FloatingText,
  getGroundYAt,
  Particle,
  renderPlanetScene,
  renderShipScene,
} from './render/renderer';
import { renderSpaceScene } from './render/spaceRenderer';
import { createSpaceWorld } from './space/spaceWorld';
import { getShipUpgradeBonuses } from './shipUpgrades';
import { clamp, lerp, mulberry32 } from './rng';
import {
  clearGameData,
  loadGameData,
  loadMutePreference,
  saveGameData,
  saveMutePreference,
} from './save/storage';
import {
  calculatePowerUsage,
  createStarterRooms,
  findRoomPath,
  getRoomRect,
} from './ship/layout';
import {
  ActiveModal,
  AlienEntity,
  CatState,
  ChatMessage,
  CodexState,
  EventState,
  GameMode,
  GameSnapshot,
  HydroPlot,
  InteractPrompt,
  PlanetParameters,
  PlanetSurfaceState,
  Resources,
  RoomId,
  RoomInstance,
  SaveDataV1,
  SpaceWorldState,
  Upgrades,
} from './types';
import { drawWorld, gear, getArchetypeLabel, getPlanetArchetype, OUTFITS, setAetherDroneSpeech, updateWorld } from './world';
import { getWeaponById } from './weapons';
import { getUniverseTheme } from './universe';
import { sfx } from './music';
import { currentShip, drawFleet, updateFleet } from './fleet';
import { drawBounty, updateBounty } from './bounty';
import { acceptWarCall, declineWarCall, getWarStateSnapshot, triggerIncomingWarCall, updateWarCalls } from './warCalls';
import { speak } from './ai/online';
import { drawExpansion, ExpansionHost, fireLaser, updateExpansion } from './expansion';
import { stageHeight, stageWidth, toStagePoint } from './viewport';

export class LastArkEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: GameSnapshot) => void;
  private sound = new SoundEngine();

  private rafId: number | null = null;
  private lastFrameTs = 0;
  private elapsedTime = 0;
  private snapshotAccum = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private fps = 60;
  private playTimeSec = 0;

  private mode: GameMode = 'TITLE';
  private activeModal: ActiveModal = null;
  private showFps = false;
  private toast: string | null = null;
  private toastTimer = 0;

  // Save/world state
  private galaxySeed = 74209;
  private saveExists = false;
  private lastSavedAt: number | null = null;
  private sectorUnlocked: 1 | 2 | 3 = 1;
  private planets: PlanetParameters[] = [];
  private currentPlanetId = '';
  private beaconsByPlanet: Record<string, { id: string; x: number; tier: 1 | 2 }[]> = {};
  private rooms: RoomInstance[] = [];
  private plots: HydroPlot[] = [];
  private upgrades: Upgrades = {
    oxygenSuit: 1,
    hullPlating: 1,
    thrusterEfficiency: 1,
    scannerAmp: 1,
    engineCapacity: 0,
  };
  private resources: Resources = { ore: 20, crystal: 12, shard: 6, seeds: 3 };
  private codex: CodexState = {
    planetsVisited: [],
    speciesScanned: [],
    floraCataloged: [],
    blueprintsUnlocked: [],
    logsUnlocked: [],
  };
  private eventState: EventState = createInitialEventState();
  private victoryDismissed = false;

  // Vitals
  private oxygen = 100;
  private maxOxygen = 100;
  private hull = 100;
  private maxHull = 100;
  private fuel = 80;
  private maxFuel = 120;
  private powerAllocation = 12;

  // Entities
  private playerX = 760;
  private playerY = 238;
  private playerFacing: 1 | -1 = 1;
  private playerWalkPhase = 0;
  private playerHitFlash = 0;
  private currentRoomId: RoomId = 'bridge';

  private cat: CatState = {
    name: 'Mochi',
    x: 520,
    y: 238,
    vx: 0,
    roomId: 'medbay',
    targetRoomId: null,
    targetX: 520,
    state: 'WANDER',
    happiness: 85,
    unresponsiveTimer: 0,
    timer: 3,
    facing: 1,
    walkPhase: 0,
    purrEnabled: true,
    petCooldown: 0,
  };
  private catPath: RoomId[] = [];

  // Surface state
  private surface: PlanetSurfaceState | null = null;
  private inSafeZone = false;
  private activeScanTarget: AlienEntity | null = null;

  // Space flight & combat state
  private space: SpaceWorldState | null = null;
  private landedOnPlanet = false;
  private transitionTimer = 0;
  private transitionProgress = 0;
  private landingDustPlayed = false;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseActive = false;
  private lastTouchTime = 0;
  private pointerFiring = false;
  private fireButtonHeld = false;
  private boostButtonHeld = false;
  private muzzleFlash = 0;

  // Visuals & juice
  private camX = 640;
  private camY = 250;
  private zoom = 1;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private doorOpenMap: Record<string, number> = {};
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private spaceStars: { x: number; y: number; r: number; a: number }[] = [];

  // Input
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private interactHeld = false;
  private lastInteractPress = 0;
  private interactPrompt: InteractPrompt | null = null;
  private onToggleDrawer?: () => void;

  // Chat
  private chatMessages: ChatMessage[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshot: (snap: GameSnapshot) => void,
    onToggleDrawer?: () => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onSnapshot = onSnapshot;
    this.onToggleDrawer = onToggleDrawer;

    const rand = mulberry32(99123);
    for (let i = 0; i < 85; i++) {
      this.spaceStars.push({
        x: rand() * 1920,
        y: rand() * 1080,
        r: 1 + rand() * 1.6,
        a: 0.25 + rand() * 0.7,
      });
    }

    this.sound.setMuted(loadMutePreference());
    this.initFreshState();
    this.bindEvents();
    this.resize();
    void this.checkExistingSave();
    this.startLoop();
  }

  private async checkExistingSave(): Promise<void> {
    const saved = await loadGameData();
    if (saved) {
      this.saveExists = true;
      this.lastSavedAt = saved.savedAt;
      this.emitSnapshot();
    }
  }

  private initFreshState(): void {
    this.galaxySeed = 74209;
    this.planets = generateGalaxy(this.galaxySeed);
    this.currentPlanetId = this.planets[0].id;
    this.sectorUnlocked = 1;
    this.rooms = createStarterRooms();
    this.plots = [
      { id: 0, planted: false, speciesName: '', stage: 0, progress: 0, watered: false },
      { id: 1, planted: false, speciesName: '', stage: 0, progress: 0, watered: false },
      { id: 2, planted: false, speciesName: '', stage: 0, progress: 0, watered: false },
      { id: 3, planted: false, speciesName: '', stage: 0, progress: 0, watered: false },
    ];
    this.upgrades = {
      oxygenSuit: 1,
      hullPlating: 1,
      thrusterEfficiency: 1,
      scannerAmp: 1,
      engineCapacity: 0,
    };
    this.resources = { ore: 20, crystal: 12, shard: 6, seeds: 3 };
    this.beaconsByPlanet = {};
    this.codex = {
      planetsVisited: [this.currentPlanetId],
      speciesScanned: [],
      floraCataloged: [],
      blueprintsUnlocked: [],
      logsUnlocked: ['Ark-7 Boot Log: Starter modules online. Expand from Workshop.'],
    };
    this.eventState = createInitialEventState();
    this.victoryDismissed = false;
    this.oxygen = 100;
    this.maxOxygen = 100;
    this.hull = 100;
    this.maxHull = 100;
    this.fuel = 85;
    this.maxFuel = 120;
    this.powerAllocation = 12;

    const bridge = this.rooms.find((r) => r.id === 'bridge')!;
    const br = getRoomRect(bridge);
    this.currentRoomId = 'bridge';
    this.playerX = br.centerX - 30;
    this.playerY = br.floorY;
    this.camX = br.centerX - 180;
    this.camY = 210;

    const medbay = this.rooms.find((r) => r.id === 'medbay')!;
    const mr = getRoomRect(medbay);
    this.cat = {
      name: 'Mochi',
      x: mr.centerX,
      y: mr.floorY,
      vx: 0,
      roomId: 'medbay',
      targetRoomId: null,
      targetX: mr.centerX,
      state: 'WANDER',
      happiness: 86,
      unresponsiveTimer: 0,
      timer: 2.5,
      facing: 1,
      walkPhase: 0,
      purrEnabled: true,
      petCooldown: 0,
    };
    this.catPath = [];
    this.chatMessages = [
      {
        id: 'init-1',
        sender: 'aether',
        text: aether.getGreeting(),
        timestamp: Date.now(),
      },
    ];
    this.surface = null;
    this.landedOnPlanet = false;
    this.transitionTimer = 0;
    this.transitionProgress = 0;
    this.landingDustPlayed = false;
    this.particles = [];
    this.floatingTexts = [];
    this.activeModal = null;
  }

  public startNewGame(): void {
    this.sound.unlock();
    this.sound.playClick();
    this.initFreshState();
    this.mode = 'SHIP';
    this.saveNow();
    this.showToast('Welcome aboard Ark-7. Check the Bridge to scan Sector 1.');
    this.emitSnapshot();
  }

  public async continueGame(): Promise<void> {
    this.sound.unlock();
    this.sound.playClick();
    const saved = await loadGameData();
    if (!saved) {
      this.startNewGame();
      return;
    }
    try {
      this.galaxySeed = saved.galaxySeed;
      this.planets = saved.planets.length > 0 ? saved.planets : generateGalaxy(this.galaxySeed);
      this.currentPlanetId = saved.currentPlanetId || this.planets[0].id;
      this.sectorUnlocked = saved.sectorUnlocked || 1;
      this.oxygen = saved.oxygen;
      this.maxOxygen = saved.maxOxygen;
      this.hull = saved.hull;
      this.maxHull = saved.maxHull;
      this.fuel = saved.fuel;
      this.maxFuel = saved.maxFuel;
      this.powerAllocation = saved.powerAllocation;
      this.resources = { ...saved.resources };
      this.rooms = saved.rooms;
      this.plots = saved.plots;
      this.upgrades = { ...saved.upgrades };
      this.codex = { ...saved.codex };
      this.beaconsByPlanet = saved.beaconsByPlanet || {};
      this.eventState = saved.events ? saved.events : createInitialEventState();
      this.victoryDismissed = Boolean(saved.victoryDismissed);
      this.playTimeSec = saved.playTimeSec || 0;
      this.sound.setMuted(Boolean(saved.muted));
      this.sound.setPurrEnabled(Boolean(saved.cat?.purrEnabled ?? true));

      this.cat.name = saved.cat?.name || 'Mochi';
      this.cat.happiness = saved.cat?.happiness ?? 80;
      this.cat.purrEnabled = saved.cat?.purrEnabled ?? true;

      const bridge = this.rooms.find((r) => r.id === 'bridge') || this.rooms[0];
      const br = getRoomRect(bridge);
      this.currentRoomId = bridge.id;
      this.playerX = br.centerX - 20;
      this.playerY = br.floorY;
      this.cat.roomId = bridge.id;
      this.cat.x = br.centerX + 35;
      this.cat.y = br.floorY;
      this.mode = 'SHIP';
      this.activeModal = null;
      this.landedOnPlanet = false;
      this.transitionTimer = 0;
      this.transitionProgress = 0;
      this.landingDustPlayed = false;
      this.lastSavedAt = saved.savedAt;
      this.saveExists = true;
      this.showToast(`Save restored. Welcome back, ${this.cat.name} missed you.`);
    } catch (err) {
      console.warn('Failed to hydrate save; starting fresh:', err);
      this.initFreshState();
      this.mode = 'SHIP';
    }
    this.emitSnapshot();
  }

  public async resetSave(): Promise<void> {
    await clearGameData();
    this.saveExists = false;
    this.lastSavedAt = null;
    this.startNewGame();
  }

  public saveNow(): void {
    const data: SaveDataV1 = {
      saveVersion: 1,
      galaxySeed: this.galaxySeed,
      savedAt: Date.now(),
      sectorUnlocked: this.sectorUnlocked,
      currentPlanetId: this.currentPlanetId,
      oxygen: this.oxygen,
      maxOxygen: this.maxOxygen,
      hull: this.hull,
      maxHull: this.maxHull,
      fuel: this.fuel,
      maxFuel: this.maxFuel,
      powerAllocation: this.powerAllocation,
      resources: { ...this.resources },
      rooms: this.rooms.map((r) => ({ ...r })),
      plots: this.plots.map((p) => ({ ...p })),
      upgrades: { ...this.upgrades },
      cat: {
        name: this.cat.name,
        happiness: this.cat.happiness,
        purrEnabled: this.cat.purrEnabled,
      },
      codex: {
        planetsVisited: [...this.codex.planetsVisited],
        speciesScanned: [...this.codex.speciesScanned],
        floraCataloged: [...this.codex.floraCataloged],
        blueprintsUnlocked: [...this.codex.blueprintsUnlocked],
        logsUnlocked: [...this.codex.logsUnlocked],
      },
      planets: this.planets.map((p) => ({ ...p })),
      beaconsByPlanet: { ...this.beaconsByPlanet },
      events: JSON.parse(JSON.stringify(this.eventState)) as EventState,
      muted: this.sound.isMuted(),
      playTimeSec: this.playTimeSec,
      victoryDismissed: this.victoryDismissed,
    };
    this.lastSavedAt = data.savedAt;
    this.saveExists = true;
    void saveGameData(data);
  }

  public setModal(modal: ActiveModal): void {
    this.sound.unlock();
    this.sound.playClick();
    this.activeModal = modal;
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.sound.unlock();
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    saveMutePreference(next);
    this.saveNow();
    this.emitSnapshot();
  }

  public toggleFps(): void {
    this.showFps = !this.showFps;
    this.emitSnapshot();
  }

  public setJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
    this.lastTouchTime = performance.now();
    this.mouseActive = false;
  }

  public answerWarCall(): void {
    acceptWarCall(this.host);
    this.emitSnapshot();
  }

  public declineWarCall(): void {
    declineWarCall();
  }

  public requestWarCall(): void {
    if (this.mode !== 'SPACE') {
      this.launchSpaceFlight();
    }
    triggerIncomingWarCall(this.host);
  }

  public setInteractHeld(held: boolean): void {
    this.interactHeld = held;
    if (held) {
      this.triggerInteract();
    }
  }

  public toggleCatPurr(): void {
    this.cat.purrEnabled = !this.cat.purrEnabled;
    this.sound.setPurrEnabled(this.cat.purrEnabled);
    if (this.cat.purrEnabled) this.sound.playCatPurr();
    this.saveNow();
    this.emitSnapshot();
  }

  public renameCat(name: string): void {
    const clean = name.trim().slice(0, 18);
    if (!clean) return;
    this.cat.name = clean;
    this.sound.playCatMeow();
    this.showToast(`Companion renamed to ${clean}.`);
    this.saveNow();
    this.emitSnapshot();
  }

  public toggleRoomPower(roomId: RoomId): void {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room || !room.unlocked) return;
    room.powered = !room.powered;
    this.sound.playClick();
    this.emitSnapshot();
  }

  public adjustPowerAllocation(delta: number): void {
    const cap = this.getMaxPowerCapacity();
    this.powerAllocation = clamp(this.powerAllocation + delta, 6, cap);
    this.sound.playClick();
    this.emitSnapshot();
  }

  private getMaxPowerCapacity(): number {
    const engineBuilt = this.rooms.find((r) => r.id === 'engine')?.unlocked ? 6 : 0;
    return 14 + engineBuilt + this.upgrades.engineCapacity * 4;
  }

  public getPowerMax(): number {
    return Math.min(this.powerAllocation, this.getMaxPowerCapacity());
  }

  private getCurrentPlanet(): PlanetParameters {
    return this.planets.find((p) => p.id === this.currentPlanetId) || this.planets[0];
  }

  private showToast(msg: string): void {
    this.toast = msg;
    this.toastTimer = 3.4;
  }

  private spawnParticles(x: number, y: number, color: string, count = 8): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 90) this.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color,
        size: 3 + Math.random() * 3,
      });
    }
  }

  private spawnText(x: number, y: number, text: string, color = '#eef4fc'): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -36,
      life: 1.25,
      maxLife: 1.25,
      text,
      color,
    });
  }

  private triggerShake(intensity = 5, duration = 0.16): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private notifyQuest(type: Parameters<typeof advanceQuestProgress>[1], amount = 1): void {
    const res = advanceQuestProgress(this.eventState, type, amount);
    if (res.readyQuestTitle) {
      this.sound.playQuestChime();
      this.showToast(`Quest reward ready: ${res.readyQuestTitle}`);
    } else if (res.completedStageTitle) {
      this.sound.playQuestChime();
      this.showToast(`Stage complete: ${res.completedStageTitle}`);
    }
  }

  private maybeTriggerSpaceEvent(force = false): void {
    if (this.eventState.activeEvent) return;
    this.eventState.warpSinceLastEvent += 1;
    const chance = force ? 1 : this.eventState.warpSinceLastEvent >= 2 ? 0.85 : 0.48;
    if (Math.random() <= chance) {
      const evt = pickRandomEvent(this.sectorUnlocked, this.eventState, Math.random);
      if (evt) {
        this.eventState.activeEvent = evt;
        this.eventState.pendingCount += 1;
        this.eventState.warpSinceLastEvent = 0;
        this.sound.playQuestChime();
        this.showToast(
          evt.kind === 'distress'
            ? `Distress Call Received: ${evt.title}`
            : `Space Anomaly Detected: ${evt.title}`
        );
      }
    }
  }

  public triggerTestAnomaly(): void {
    this.sound.unlock();
    if (this.eventState.activeEvent) {
      this.activeModal = 'EVENTS_QUESTS';
      this.emitSnapshot();
      return;
    }
    this.maybeTriggerSpaceEvent(true);
    this.activeModal = 'EVENTS_QUESTS';
    this.emitSnapshot();
  }

  public resolveActiveEventChoice(choiceId: string): void {
    const evt = this.eventState.activeEvent;
    if (!evt) return;
    const choice = evt.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    // Check costs
    if (choice.cost) {
      if (choice.cost.fuel && this.fuel < choice.cost.fuel) {
        this.showToast('Not enough fuel for this choice.');
        return;
      }
      if (choice.cost.ore && this.resources.ore < choice.cost.ore) {
        this.showToast('Not enough ore for this choice.');
        return;
      }
      if (choice.cost.crystal && this.resources.crystal < choice.cost.crystal) {
        this.showToast('Not enough crystal for this choice.');
        return;
      }
      if (choice.cost.shard && this.resources.shard < choice.cost.shard) {
        this.showToast('Not enough energy shards for this choice.');
        return;
      }
      if (choice.cost.fuel) this.fuel = Math.max(0, this.fuel - choice.cost.fuel);
      if (choice.cost.ore) this.resources.ore -= choice.cost.ore;
      if (choice.cost.crystal) this.resources.crystal -= choice.cost.crystal;
      if (choice.cost.shard) this.resources.shard -= choice.cost.shard;
    }

    const ef = choice.effect;
    if (ef.ore) this.resources.ore += ef.ore;
    if (ef.crystal) this.resources.crystal += ef.crystal;
    if (ef.shard) this.resources.shard += ef.shard;
    if (ef.seeds) this.resources.seeds += ef.seeds;
    if (ef.fuel) this.fuel = clamp(this.fuel + ef.fuel, 0, this.maxFuel);
    if (ef.hull) this.hull = clamp(this.hull + ef.hull, 1, this.maxHull);
    if (ef.maxOxygen) this.maxOxygen += ef.maxOxygen;
    if (ef.oxygen) this.oxygen = clamp(this.oxygen + ef.oxygen, 5, this.maxOxygen);
    if (ef.catHappiness) this.cat.happiness = clamp(this.cat.happiness + ef.catHappiness, 0, 100);
    if (ef.unlockLogText) {
      this.codex.logsUnlocked.unshift(ef.unlockLogText);
    }
    if (ef.unlockQuestId) {
      addOptionalQuest(this.eventState, ef.unlockQuestId);
    }

    this.eventState.resolvedIds.push(evt.id);
    this.eventState.eventHistory.unshift({
      id: evt.id,
      title: evt.title,
      kind: evt.kind,
      outcome: choice.outcomeText,
      timestamp: Date.now(),
    });
    this.eventState.activeEvent = null;
    this.eventState.pendingCount = Math.max(0, this.eventState.pendingCount - 1);

    this.notifyQuest('resolve_event', 1);
    this.sound.playQuestChime();
    this.showToast(choice.outcomeText);
    this.saveNow();
    this.emitSnapshot();
  }

  public claimQuestReward(questId: string): void {
    const quest = this.eventState.quests.find((q) => q.id === questId);
    if (!quest || quest.status !== 'ready_to_claim') return;

    const r = quest.reward;
    if (r.ore) this.resources.ore += r.ore;
    if (r.crystal) this.resources.crystal += r.crystal;
    if (r.shard) this.resources.shard += r.shard;
    if (r.seeds) this.resources.seeds += r.seeds;
    if (r.fuel) this.fuel = clamp(this.fuel + r.fuel, 0, this.maxFuel);
    if (r.hull) this.hull = clamp(this.hull + r.hull, 0, this.maxHull);
    if (r.catHappiness) this.cat.happiness = clamp(this.cat.happiness + r.catHappiness, 0, 100);
    if (r.unlockLogText) this.codex.logsUnlocked.unshift(r.unlockLogText);

    quest.status = 'completed';
    this.sound.playQuestChime();
    this.showToast(`Claimed reward for "${quest.title}"!`);
    this.saveNow();
    this.emitSnapshot();
  }

  public scanPlanet(planetId: string): void {
    const p = this.planets.find((pl) => pl.id === planetId);
    if (!p) return;
    if (!p.scanned) {
      p.scanned = true;
      this.notifyQuest('scan_planet', 1);
    }
    this.sound.playScanChirp();
    this.showToast(`Scan complete: ${p.name} (${p.biome}, Hazard ${p.hazardLevel}/5).`);
    this.emitSnapshot();
  }

  public warpToPlanet(planetId: string): void {
    const target = this.planets.find((p) => p.id === planetId);
    if (!target) return;
    if (this.hull <= 0) {
      this.activeModal = 'GAME_OVER_DOCKED';
      this.emitSnapshot();
      return;
    }
    const efficiency = 1 - (this.upgrades.thrusterEfficiency - 1) * 0.2;
    const cost = Math.max(4, Math.round(target.fuelCost * efficiency));
    if (target.id !== this.currentPlanetId) {
      if (this.fuel < cost) {
        this.showToast(`Need ${cost} fuel to warp. Refine shards in Workshop or Engine Room.`);
        return;
      }
      this.fuel -= cost;
      this.sound.playWarp();
      this.triggerShake(6, 0.3);
      if (target.sector > this.sectorUnlocked) {
        this.sectorUnlocked = target.sector;
        if (target.sector === 3) {
          this.notifyQuest('reach_sector', 1);
        }
      }
      this.currentPlanetId = target.id;
      this.landedOnPlanet = false;
      this.surface = null;
      if (!this.codex.planetsVisited.includes(target.id)) {
        this.codex.planetsVisited.push(target.id);
      }
      target.visited = true;
      // Minor wear on warp in high hazard sectors
      if (target.hazardLevel >= 4) {
        const dmg = Math.max(2, Math.round((target.hazardLevel - 2) * (1 - (this.upgrades.hullPlating - 1) * 0.2)));
        this.hull = Math.max(0, this.hull - dmg);
        const randomRoom = this.rooms.find((r) => r.unlocked && r.id === 'bridge');
        if (randomRoom) randomRoom.hull = Math.max(20, randomRoom.hull - dmg * 1.4);
      }
      this.maybeTriggerSpaceEvent(false);
      // Rebuild space sector map when warping to a new sector
      if (!this.space || this.space.sector !== target.sector) {
        this.ensureSpaceWorld(target.sector);
      } else {
        const destBody = this.space.planets.find((pl) => pl.planetId === target.id);
        if (destBody) {
          this.space.shipX = destBody.x - destBody.radius - 130;
          this.space.shipY = destBody.y;
          this.space.shipVx = 0;
          this.space.shipVy = 0;
          this.camX = this.space.shipX;
          this.camY = this.space.shipY;
        }
      }
      this.saveNow();
      this.checkMilestones();
      this.showToast(`Arrived in orbit around ${target.name} (${target.biome}).`);
      this.emitSnapshot();
    }
  }

  private getMaxShield(): number {
    return 60 + (this.upgrades.hullPlating - 1) * 30 + this.upgrades.engineCapacity * 10;
  }

  private ensureSpaceWorld(sector?: 1 | 2 | 3): SpaceWorldState {
    const targetSector = sector || this.getCurrentPlanet().sector;
    if (!this.space || this.space.sector !== targetSector) {
      const sectorPlanets = this.planets.filter((p) => p.sector === targetSector);
      this.space = createSpaceWorld(
        targetSector,
        sectorPlanets,
        this.currentPlanetId,
        this.getMaxShield(),
        this.galaxySeed
      );
    }
    this.space.maxShield = this.getMaxShield();
    return this.space;
  }

  public launchSpaceFlight(): void {
    this.sound.unlock();
    if (this.hull <= 0) {
      this.activeModal = 'GAME_OVER_DOCKED';
      this.emitSnapshot();
      return;
    }
    const sw = this.ensureSpaceWorld(this.getCurrentPlanet().sector);
    this.mode = 'SPACE';
    this.activeModal = null;
    this.surface = null;
    this.camX = sw.shipX;
    this.camY = sw.shipY;
    this.sound.playWarp();
    this.showToast(
      `Ark-7 launched in Sector ${sw.sector}! Fire lasers (Space/Click), Plasma (Q), Boost (Shift).`
    );
    this.emitSnapshot();
  }

  public setSpaceFireHeld(held: boolean): void {
    this.fireButtonHeld = held;
    if (held) this.sound.unlock();
  }

  public setSpaceBoostHeld(held: boolean): void {
    this.boostButtonHeld = held;
  }

  public firePlasmaCannon(): void {
    if (this.mode !== 'SPACE' || !this.space || this.activeModal) return;
    const sw = this.space;
    const up = getShipUpgradeBonuses();
    const shipMult = 1 + currentShip().fireBonus;
    if (sw.plasmaCooldown > 0 || sw.weaponEnergy < up.plasmaCost) {
      return;
    }
    sw.weaponEnergy -= up.plasmaCost;
    sw.plasmaCooldown = 0.5;
    const spd = 780;
    sw.projectiles.push({
      id: `pl-${Date.now()}-${Math.random()}`,
      x: sw.shipX + Math.cos(sw.shipAngle) * 28,
      y: sw.shipY + Math.sin(sw.shipAngle) * 28,
      vx: Math.cos(sw.shipAngle) * spd + sw.shipVx * 0.25,
      vy: Math.sin(sw.shipAngle) * spd + sw.shipVy * 0.25,
      angle: sw.shipAngle,
      fromPlayer: true,
      kind: 'plasma',
      damage: Math.round((42 + this.upgrades.engineCapacity * 6 + up.plasmaDmgBonus) * shipMult),
      life: 1.5,
      maxLife: 1.5,
    });
    this.muzzleFlash = 1.25;
    this.triggerShake(4, 0.1);
    this.sound.playPlasma();
  }

  private fireTwinLasers(): void {
    if (!this.space) return;
    const sw = this.space;
    const up = getShipUpgradeBonuses();
    const shipMult = 1 + currentShip().fireBonus;
    const fireRate = Math.max(0.065, (0.16 - this.upgrades.engineCapacity * 0.015) * up.laserFireRateMult);
    if (sw.fireCooldown > 0 || sw.weaponEnergy < 3) return;
    sw.fireCooldown = fireRate;
    sw.weaponEnergy = Math.max(0, sw.weaponEnergy - 3.0);
    const spd = 940;
    const perpX = -Math.sin(sw.shipAngle) * 16;
    const perpY = Math.cos(sw.shipAngle) * 16;
    for (const side of [-1, 1]) {
      sw.projectiles.push({
        id: `ls-${Date.now()}-${side}-${Math.random()}`,
        x: sw.shipX + Math.cos(sw.shipAngle) * 18 + perpX * side,
        y: sw.shipY + Math.sin(sw.shipAngle) * 18 + perpY * side,
        vx: Math.cos(sw.shipAngle) * spd + sw.shipVx * 0.22,
        vy: Math.sin(sw.shipAngle) * spd + sw.shipVy * 0.22,
        angle: sw.shipAngle,
        fromPlayer: true,
        kind: 'laser',
        damage: Math.round(14 * up.laserDmgMult * shipMult),
        life: 1.05,
        maxLife: 1.05,
      });
    }
    this.muzzleFlash = 1;
    this.sound.playLaser();
  }

  public landOnCurrentPlanet(): void {
    if (this.hull <= 0) {
      this.activeModal = 'GAME_OVER_DOCKED';
      this.emitSnapshot();
      return;
    }
    const planet = this.getCurrentPlanet();
    planet.visited = true;
    planet.scanned = true;
    if (!this.codex.planetsVisited.includes(planet.id)) {
      this.codex.planetsVisited.push(planet.id);
    }
    const existingBeacons = this.beaconsByPlanet[planet.id] || [];
    this.surface = generatePlanetSurface(planet, existingBeacons);
    this.playerX = this.surface.shipX + 58;
    this.playerY = getGroundYAt(this.surface, this.playerX);
    this.playerFacing = 1;
    this.landedOnPlanet = true;
    this.transitionTimer = 0;
    this.transitionProgress = 0;
    this.landingDustPlayed = false;
    this.camX = this.surface.shipX;
    this.camY = getGroundYAt(this.surface, this.surface.shipX) - 210;
    this.mode = 'LANDING';
    this.activeModal = null;
    this.sound.playWarp();
    this.notifyQuest('land_planet', 1);
    this.saveNow();
    this.checkMilestones();
    this.showToast(`Automatic landing initiated for ${planet.name}...`);
    this.emitSnapshot();
  }

  public startTakeoff(): void {
    this.sound.unlock();
    if (this.hull <= 0) {
      this.activeModal = 'GAME_OVER_DOCKED';
      this.emitSnapshot();
      return;
    }
    const planet = this.getCurrentPlanet();
    if (!this.surface || this.surface.planet.id !== planet.id) {
      const existingBeacons = this.beaconsByPlanet[planet.id] || [];
      this.surface = generatePlanetSurface(planet, existingBeacons);
    }
    this.mode = 'TAKEOFF';
    this.landedOnPlanet = false;
    this.activeModal = null;
    this.transitionTimer = 0;
    this.transitionProgress = 0;
    this.camX = this.surface.shipX;
    this.camY = getGroundYAt(this.surface, this.surface.shipX) - 110;
    this.sound.playAirlockHiss();
    this.sound.playWarp();
    this.triggerShake(5, 0.35);
    this.showToast(`Vertical takeoff sequence engaged from ${planet.name}!`);
    this.emitSnapshot();
  }

  public exitToPlanetSurface(): void {
    if (!this.landedOnPlanet) return;
    this.sound.unlock();
    const planet = this.getCurrentPlanet();
    if (!this.surface || this.surface.planet.id !== planet.id) {
      const existingBeacons = this.beaconsByPlanet[planet.id] || [];
      this.surface = generatePlanetSurface(planet, existingBeacons);
    }
    this.playerX = this.surface.shipX + 58;
    this.playerY = getGroundYAt(this.surface, this.playerX);
    this.playerFacing = 1;
    this.camX = this.playerX;
    this.camY = this.surface.groundY - 120;
    this.mode = 'PLANET';
    this.activeModal = null;
    this.sound.playAirlockHiss();
    this.showToast(`Stepped out onto ${planet.name}.`);
    this.emitSnapshot();
  }

  public returnToShip(): void {
    const cameFromPlanet = this.mode === 'PLANET';
    this.landedOnPlanet = cameFromPlanet;
    this.mode = 'SHIP';
    if (!cameFromPlanet) {
      this.surface = null;
    }
    this.activeScanTarget = null;
    const bridge = this.rooms.find((r) => r.id === 'bridge') || this.rooms[0];
    const br = getRoomRect(bridge);
    this.currentRoomId = bridge.id;
    this.playerX = br.centerX;
    this.playerY = br.floorY;
    this.sound.playAirlockHiss();
    this.saveNow();
    this.checkMilestones();
    this.showToast(
      cameFromPlanet
        ? 'Aboard Bridge (landed). Use the red EXIT button to step outside or Take Off to launch.'
        : 'Returned safely aboard Ark-7.'
    );
    this.emitSnapshot();
  }

  public deployBeacon(): void {
    if (this.mode !== 'PLANET' || !this.surface) return;
    if (
      this.resources.ore < BEACON_COST.ore ||
      this.resources.crystal < BEACON_COST.crystal
    ) {
      this.showToast(`Need ${BEACON_COST.ore} Ore & ${BEACON_COST.crystal} Crystal for a beacon.`);
      return;
    }
    this.resources.ore -= BEACON_COST.ore;
    this.resources.crystal -= BEACON_COST.crystal;
    const beacon = {
      id: `bcn-${Date.now()}`,
      planetId: this.surface.planet.id,
      x: this.playerX,
      tier: 1 as const,
      pulsePhase: 0,
      fireCooldown: 0,
    };
    this.surface.beacons.push(beacon);
    if (!this.beaconsByPlanet[this.surface.planet.id]) {
      this.beaconsByPlanet[this.surface.planet.id] = [];
    }
    this.beaconsByPlanet[this.surface.planet.id].push({
      id: beacon.id,
      x: beacon.x,
      tier: 1,
    });
    this.sound.playScanChirp();
    this.spawnParticles(this.playerX, this.playerY - 24, '#60a5fa', 12);
    this.spawnText(this.playerX, this.playerY - 56, 'BEACON DEPLOYED', '#60a5fa');
    this.notifyQuest('deploy_beacon', 1);
    this.saveNow();
    this.emitSnapshot();
  }

  public upgradeNearbyBeacon(): void {
    if (this.mode !== 'PLANET' || !this.surface) return;
    const nearby = this.surface.beacons.find(
      (b) => Math.abs(b.x - this.playerX) < 90 && b.tier === 1
    );
    if (!nearby) return;
    if (
      this.resources.ore < BEACON_UPGRADE_COST.ore ||
      this.resources.crystal < BEACON_UPGRADE_COST.crystal ||
      this.resources.shard < BEACON_UPGRADE_COST.shard
    ) {
      this.showToast(
        `Need ${BEACON_UPGRADE_COST.ore} Ore, ${BEACON_UPGRADE_COST.crystal} Crystal, ${BEACON_UPGRADE_COST.shard} Shard.`
      );
      return;
    }
    this.resources.ore -= BEACON_UPGRADE_COST.ore;
    this.resources.crystal -= BEACON_UPGRADE_COST.crystal;
    this.resources.shard -= BEACON_UPGRADE_COST.shard;
    nearby.tier = 2;
    const list = this.beaconsByPlanet[this.surface.planet.id];
    const saved = list?.find((b) => b.id === nearby.id);
    if (saved) saved.tier = 2;
    this.sound.playQuestChime();
    this.spawnText(nearby.x, this.playerY - 70, 'TIER 2 DEFENSE', '#34d399');
    this.saveNow();
    this.emitSnapshot();
  }

  public craftRecipe(recipeId: string): void {
    const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;

    if (recipe.roomId) {
      const targetRoom = this.rooms.find((r) => r.id === recipe.roomId);
      if (targetRoom?.unlocked) {
        this.showToast('Room already built.');
        return;
      }
    }

    const c = recipe.cost;
    if (
      (c.ore && this.resources.ore < c.ore) ||
      (c.crystal && this.resources.crystal < c.crystal) ||
      (c.shard && this.resources.shard < c.shard) ||
      (c.seeds && this.resources.seeds < c.seeds)
    ) {
      this.showToast('Not enough resources to craft.');
      return;
    }

    if (c.ore) this.resources.ore -= c.ore;
    if (c.crystal) this.resources.crystal -= c.crystal;
    if (c.shard) this.resources.shard -= c.shard;
    if (c.seeds) this.resources.seeds -= c.seeds;

    if (recipe.roomId) {
      const targetRoom = this.rooms.find((r) => r.id === recipe.roomId);
      if (targetRoom) {
        targetRoom.unlocked = true;
        targetRoom.powered = true;
        targetRoom.hull = 100;
        this.codex.blueprintsUnlocked.push(recipe.name);
        if (recipe.roomId === 'engine') {
          this.powerAllocation = Math.min(this.getMaxPowerCapacity(), this.powerAllocation + 6);
        }
        this.notifyQuest('build_room', 1);
        this.showToast(`Constructed ${ROOM_DEFINITIONS[recipe.roomId].name}!`);
      }
    } else if (recipe.utilityEffect === 'repair_hull') {
      this.hull = Math.min(this.maxHull, this.hull + 40);
      this.rooms.forEach((r) => {
        if (r.unlocked) r.hull = Math.min(100, r.hull + 45);
      });
      this.showToast('Hull patched (+40%).');
    } else if (recipe.utilityEffect === 'refuel') {
      this.fuel = Math.min(this.maxFuel, this.fuel + 35);
      this.showToast('Refined +35 Warp Fuel.');
    } else if (recipe.utilityEffect === 'oxygen_patch') {
      this.oxygen = this.maxOxygen;
      this.showToast('Oxygen tank topped up to 100%.');
    } else if (recipe.utilityEffect === 'cat_treat') {
      this.cat.happiness = Math.min(100, this.cat.happiness + 30);
      this.cat.unresponsiveTimer = 0;
      if (this.cat.state === 'UNRESPONSIVE') this.cat.state = 'WANDER';
      this.sound.playCatMeow();
      this.showToast(`${this.cat.name} loved the tuna-kelp treat!`);
    } else if (recipe.upgradeKey) {
      if (recipe.upgradeKey === 'oxygenSuit') {
        this.upgrades.oxygenSuit += 1;
        this.maxOxygen += 25;
        this.oxygen = this.maxOxygen;
      } else if (recipe.upgradeKey === 'hullPlating') {
        this.upgrades.hullPlating += 1;
        this.maxHull += 25;
        this.hull = this.maxHull;
      } else if (recipe.upgradeKey === 'thrusterEfficiency') {
        this.upgrades.thrusterEfficiency = Math.min(3, this.upgrades.thrusterEfficiency + 1);
      } else if (recipe.upgradeKey === 'engineCapacity') {
        this.upgrades.engineCapacity += 1;
        this.powerAllocation = this.getMaxPowerCapacity();
      }
      this.showToast(`Upgraded ${recipe.name}!`);
    }

    this.sound.playQuestChime();
    this.saveNow();
    this.checkMilestones();
    this.emitSnapshot();
  }

  public plantSeed(plotId: number): void {
    const plot = this.plots.find((p) => p.id === plotId);
    if (!plot || plot.planted) return;
    if (this.resources.seeds < 1) {
      this.showToast('Need 1 seed. Harvest alien flora on a planet surface.');
      return;
    }
    this.resources.seeds -= 1;
    plot.planted = true;
    plot.speciesName = this.getCurrentPlanet().dominantFlora;
    plot.stage = 1;
    plot.progress = 0;
    plot.watered = true;
    this.sound.playHarvest();
    this.notifyQuest('plant_seed', 1);
    this.showToast(`Planted ${plot.speciesName} in Hydroponics Bed ${plotId + 1}.`);
    this.saveNow();
    this.emitSnapshot();
  }

  public waterPlot(plotId: number): void {
    const plot = this.plots.find((p) => p.id === plotId);
    if (!plot || !plot.planted) return;
    plot.watered = true;
    plot.progress = Math.min(1, plot.progress + 0.35);
    this.sound.playClick();
    this.emitSnapshot();
  }

  public harvestPlot(plotId: number): void {
    const plot = this.plots.find((p) => p.id === plotId);
    if (!plot || !plot.planted || plot.stage < 3) return;
    plot.planted = false;
    plot.stage = 0;
    plot.progress = 0;
    this.resources.seeds += 2;
    this.maxOxygen += 5;
    this.oxygen = this.maxOxygen;
    this.sound.playQuestChime();
    this.showToast('Harvested mature plant: +2 Seeds & +5 permanent Max Oxygen!');
    this.saveNow();
    this.emitSnapshot();
  }

  public restInMedbay(): { title: string; text: string } {
    this.oxygen = this.maxOxygen;
    this.cat.happiness = Math.min(100, this.cat.happiness + 20);
    this.cat.unresponsiveTimer = 0;
    const mem = aether.getRandomMemory();
    const entry = `${mem.title}: ${mem.text}`;
    if (!this.codex.logsUnlocked.includes(entry)) {
      this.codex.logsUnlocked.unshift(entry);
    }
    this.sound.playCatPurr();
    this.showToast('Rested in Medbay. Oxygen & morale restored.');
    this.saveNow();
    this.emitSnapshot();
    return mem;
  }

  public completeEngineRepairMiniGame(): void {
    this.hull = Math.min(this.maxHull, this.hull + 35);
    this.fuel = Math.min(this.maxFuel, this.fuel + 15);
    this.rooms.forEach((r) => {
      if (r.unlocked) r.hull = 100;
    });
    this.sound.playQuestChime();
    this.showToast('Conduits aligned! +35 Hull, +15 Fuel, all bulkheads repaired.');
    this.activeModal = null;
    this.saveNow();
    this.emitSnapshot();
  }

  public triggerQuickAction(action: AetherQuickAction): void {
    const resp = aether.runQuickAction(action, this.buildAetherCtx());
    this.pushChat('user', action.replace('_', ' '));
    this.pushChat('aether', resp);
    this.sound.playScanChirp();
    this.emitSnapshot();
  }

  public async sendChatMessage(text: string): Promise<void> {
    const clean = text.trim();
    if (!clean) return;
    this.pushChat('user', clean);
    this.emitSnapshot();
    const reply = await aether.respondToText(clean, this.buildAetherCtx());
    this.pushChat('aether', reply);
    setAetherDroneSpeech(reply);
    speak(reply);
    this.sound.playScanChirp();
    this.emitSnapshot();
  }

  private pushChat(sender: 'user' | 'aether', text: string): void {
    this.chatMessages.push({
      id: `${Date.now()}-${Math.random()}`,
      sender,
      text,
      timestamp: Date.now(),
    });
    if (this.chatMessages.length > 40) {
      this.chatMessages.shift();
    }
  }

  private buildAetherCtx() {
    const p = this.getCurrentPlanet();
    const g = gear();
    const wpn = getWeaponById(g.weapon);
    const suit = OUTFITS[g.outfit] ?? OUTFITS[0];
    const ship = currentShip();
    const theme = getUniverseTheme(this.galaxySeed);
    const war = getWarStateSnapshot();
    const arch = getArchetypeLabel(getPlanetArchetype(p.id));
    const spaceEnemies = this.space ? this.space.raiders.length : 0;
    const unscannedHere = this.surface
      ? this.surface.aliens.filter((a) => !a.scanned).length
      : 0;
    const warInfo = war.activeWar
      ? `Active War Wave ${war.activeWar.wave}/${war.activeWar.maxWaves} (Allies ${war.alliesAlive}, Enemies ${war.enemiesRemaining})`
      : war.incomingCall
      ? `Incoming Ally War Call from ${war.incomingCall.caller}: ${war.incomingCall.title}`
      : `No active war (${war.warsWon} won)`;

    const liveTelemetry = [
      `Mode: ${this.mode}${this.mode === 'SHIP' ? ` (${this.currentRoomId})` : ''}${this.landedOnPlanet ? ' [Landed]' : ''}`,
      `Universe #${theme.number}: ${theme.name} (${theme.tagline})`,
      `Current Planet: ${p.name} (${p.biome}, ${arch}) · ${p.scanned ? 'Scanned' : 'Unscanned'} · ${unscannedHere} unscanned creatures nearby`,
      `Ship: ${ship.name} · Armor: ${suit.name} · Weapon: ${wpn.name} (Core Lv ${g.power})`,
      `Space Hostiles: ${spaceEnemies} · Shield: ${this.space ? `${Math.round(this.space.shield)}/${this.space.maxShield}` : 'N/A'}`,
      `War Status: ${warInfo}`,
      `Codex: ${this.codex.planetsVisited.length} planets visited, ${this.codex.speciesScanned.length} species scanned`,
    ].join(' | ');

    return {
      planet: p,
      oxygen: this.oxygen,
      maxOxygen: this.maxOxygen,
      hull: this.hull,
      maxHull: this.maxHull,
      fuel: this.fuel,
      maxFuel: this.maxFuel,
      powerUsed: calculatePowerUsage(this.rooms),
      powerMax: this.getPowerMax(),
      resources: this.resources,
      rooms: this.rooms,
      cat: this.cat,
      events: this.eventState,
      liveTelemetry,
    };
  }

  public triggerInteract(): void {
    const now = performance.now();
    if (now - this.lastInteractPress < 300) return; // 300ms debounce per spec
    this.lastInteractPress = now;
    this.sound.unlock();

    if (this.mode === 'SPACE' && this.space) {
      // Hail nearby anomaly buoy
      const buoy = this.space.buoys.find(
        (b) => b.active && Math.hypot(b.x - this.space!.shipX, b.y - this.space!.shipY) < 95
      );
      if (buoy) {
        buoy.active = false;
        this.maybeTriggerSpaceEvent(true);
        this.activeModal = 'EVENTS_QUESTS';
        this.emitSnapshot();
        return;
      }
      // Land on nearby planet
      const planetBody = this.space.planets.find(
        (p) => Math.hypot(p.x - this.space!.shipX, p.y - this.space!.shipY) < p.radius + 95
      );
      if (planetBody) {
        this.currentPlanetId = planetBody.planetId;
        this.landOnCurrentPlanet();
        return;
      }
      // Fallback: fire heavy plasma cannon on E in space
      this.firePlasmaCannon();
      return;
    }

    if (this.mode === 'SHIP') {
      // Pet Mochi if close
      if (Math.hypot(this.playerX - this.cat.x, this.playerY - this.cat.y) < 58 && this.cat.petCooldown <= 0) {
        this.cat.happiness = Math.min(100, this.cat.happiness + 12);
        this.cat.petCooldown = 3;
        this.sound.playCatMeow();
        this.spawnText(this.cat.x, this.cat.y - 34, '♥ Purr', '#f5a623');
        this.emitSnapshot();
        return;
      }

      // Open current room station
      switch (this.currentRoomId) {
        case 'bridge':
          this.setModal('STAR_MAP');
          break;
        case 'ai_core':
          this.sound.playScanChirp();
          this.onToggleDrawer?.();
          break;
        case 'medbay':
          this.setModal('MEDBAY');
          break;
        case 'hydroponics':
          this.setModal('HYDROPONICS');
          break;
        case 'workshop':
          this.setModal('WORKSHOP');
          break;
        case 'cargo':
          this.setModal('CARGO_CODEX');
          break;
        case 'engine':
          this.setModal('ENGINE_REPAIR');
          break;
      }
      return;
    }

    if (this.mode === 'PLANET' && this.surface) {
      // Return to ship airlock
      if (Math.abs(this.playerX - this.surface.shipX) < 76) {
        this.returnToShip();
        return;
      }

      // Upgrade nearby beacon
      const nearBeacon = this.surface.beacons.find(
        (b) => Math.abs(b.x - this.playerX) < 72 && b.tier === 1
      );
      if (nearBeacon) {
        this.upgradeNearbyBeacon();
        return;
      }

      // Harvest resource node
      const node = this.surface.nodes.find(
        (n) => n.charges > 0 && Math.abs(n.x - this.playerX) < 62
      );
      if (node) {
        node.charges -= 1;
        this.resources[node.kind] += 2;
        this.surface.collectedThisVisit[node.kind] += 2;
        this.sound.playHarvest();
        this.triggerShake(3, 0.1);
        this.hitstopTimer = 0.035;
        const ny = getGroundYAt(this.surface, node.x);
        const col =
          node.kind === 'ore' ? '#cbd5e1' : node.kind === 'crystal' ? '#60a5fa' : '#f5a623';
        this.spawnParticles(node.x, ny - 18, col, 10);
        this.spawnText(node.x, ny - 46, `+2 ${node.kind.toUpperCase()}`, col);
        if (node.kind === 'ore') this.notifyQuest('harvest_ore', 1);
        if (node.kind === 'crystal') this.notifyQuest('harvest_crystal', 1);
        if (node.kind === 'shard') this.notifyQuest('harvest_shard', 1);
        this.emitSnapshot();
        return;
      }

      // Harvest flora
      const fl = this.surface.flora.find(
        (f) => f.charges > 0 && Math.abs(f.x - this.playerX) < 58
      );
      if (fl) {
        fl.charges -= 1;
        this.resources.seeds += 1;
        this.surface.collectedThisVisit.seeds += 1;
        if (!this.codex.floraCataloged.includes(fl.name)) {
          this.codex.floraCataloged.push(fl.name);
        }
        this.sound.playHarvest();
        const fy = getGroundYAt(this.surface, fl.x);
        this.spawnParticles(fl.x, fy - 24, fl.color, 9);
        this.spawnText(fl.x, fy - 48, '+1 SEED', '#34d399');
        this.notifyQuest('harvest_flora', 1);
        this.emitSnapshot();
        return;
      }

      // If near unscanned alien, nudge scan progress on tap too
      const alien = this.surface.aliens.find(
        (a) => !a.scanned && Math.abs(a.x - this.playerX) < 110
      );
      if (alien) {
        this.advanceAlienScan(alien, 0.35);
      }
    }
  }

  private advanceAlienScan(alien: AlienEntity, amount: number): void {
    alien.scanProgress = Math.min(1, alien.scanProgress + amount);
    this.activeScanTarget = alien;
    if (alien.scanProgress >= 1 && !alien.scanned) {
      alien.scanned = true;
      if (!this.codex.speciesScanned.includes(alien.speciesId)) {
        this.codex.speciesScanned.push(alien.speciesId);
      }
      this.sound.playQuestChime();
      this.spawnText(alien.x, getGroundYAt(this.surface!, alien.x) - 54, `SCANNED: ${alien.name}`, '#34d399');
      this.notifyQuest('scan_species', 1);
      this.showToast(`Codex updated: ${alien.name}`);
      this.checkMilestones();
      this.emitSnapshot();
    }
  }

  private checkMilestones(): void {
    const roomsBuilt = this.rooms.filter((r) => r.unlocked).length;
    const allComplete =
      this.codex.planetsVisited.length >= 8 &&
      this.codex.speciesScanned.length >= 5 &&
      roomsBuilt >= 7 &&
      this.sectorUnlocked >= 3;
    if (allComplete && !this.victoryDismissed && this.activeModal === null) {
      this.activeModal = 'VICTORY';
      this.sound.playQuestChime();
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private handleMouseMove = (e: MouseEvent): void => {
    // Ignore synthetic mouse events on touch devices or right after joystick/touch input
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (performance.now() - this.lastTouchTime < 800) return;
    const pt = toStagePoint(e.clientX, e.clientY);
    this.mouseScreenX = pt.x;
    this.mouseScreenY = pt.y;
    this.mouseActive = true;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.mode !== 'SPACE' || this.activeModal) return;
    this.sound.unlock();
    if (e.button === 0) {
      this.pointerFiring = true;
      this.fireTwinLasers();
    } else if (e.button === 2) {
      this.firePlasmaCannon();
    }
  };

  private handleMouseUp = (): void => {
    this.pointerFiring = false;
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.mode === 'SPACE') e.preventDefault();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = e.key.toLowerCase();
    if (this.mode === 'TITLE' && (k === 'enter' || k === ' ')) {
      e.preventDefault();
      if (this.saveExists) void this.continueGame();
      else this.startNewGame();
      return;
    }

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    this.keys.add(k);

    if (this.mode === 'LANDING' || this.mode === 'TAKEOFF') return;

    if (k === ' ' && this.mode === 'SPACE') {
      this.fireTwinLasers();
    } else if (k === 'q' && this.mode === 'SPACE') {
      this.firePlasmaCannon();
    } else if (k === 'g') {
      this.fireLaser();
    } else if (k === 'f') {
      if (this.mode === 'SHIP') {
        if (this.landedOnPlanet) this.startTakeoff();
        else this.launchSpaceFlight();
      } else if (this.mode === 'SPACE') this.returnToShip();
    } else if (k === 'e' || (k === ' ' && this.mode !== 'SPACE')) {
      this.interactHeld = true;
      this.triggerInteract();
    } else if (k === 'tab') {
      e.preventDefault();
      this.setModal(this.activeModal === 'ROOM_MAP' ? null : 'ROOM_MAP');
    } else if (k === 'enter') {
      this.onToggleDrawer?.();
    } else if (k === 'm') {
      this.setModal(this.activeModal === 'STAR_MAP' ? null : 'STAR_MAP');
    } else if (k === 'j') {
      this.setModal(this.activeModal === 'EVENTS_QUESTS' ? null : 'EVENTS_QUESTS');
    } else if (k === 'b' && this.mode === 'PLANET') {
      this.deployBeacon();
    } else if (k === 'escape' && this.activeModal) {
      this.setModal(null);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    this.keys.delete(k);
    if (k === 'e' || k === ' ') {
      this.interactHeld = false;
      this.activeScanTarget = null;
    }
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.interactHeld = false;
    this.pointerFiring = false;
    this.fireButtonHeld = false;
    this.boostButtonHeld = false;
  };

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = stageWidth();
    const h = stageHeight();
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private startLoop(): void {
    this.lastFrameTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastFrameTs) / 1000;
      this.lastFrameTs = ts;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.fpsAccum += rawDt;
      this.fpsFrames += 1;
      if (this.fpsAccum >= 0.5) {
        this.fps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsAccum = 0;
        this.fpsFrames = 0;
      }

      this.update(dt);
      this.render();

      this.snapshotAccum += dt;
      if (this.snapshotAccum >= 0.14) {
        this.snapshotAccum = 0;
        this.emitSnapshot();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private getMoveInput(): { mx: number; my: number } {
    let mx = this.joyX;
    let my = this.joyY;
    if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) my -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) my += 1;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    return { mx, my };
  }

  private paused = false;

  public dock(): void {
    this.paused = true;
    this.fuel = this.maxFuel;
    this.oxygen = this.maxOxygen;
    this.hull = this.maxHull;
    if (this.space) {
      this.space.shield = this.space.maxShield;
      this.space.weaponEnergy = this.space.maxWeaponEnergy;
    }
    this.saveNow();
    this.emitSnapshot();
  }

  public undock(): void {
    this.paused = false;
  }

  public crystals(): number {
    return this.resources.crystal;
  }

  public spendCrystals(n: number): boolean {
    if (this.resources.crystal < n) return false;
    this.resources.crystal -= n;
    this.saveNow();
    this.emitSnapshot();
    return true;
  }

  public toTitle(): void {
    this.saveNow();
    this.paused = false;
    if (this.activeModal) {
      this.setModal(null);
      return;
    }
    this.mode = 'TITLE';
    this.emitSnapshot();
  }

  private update(dt: number): void {
    if (this.paused) return;
    this.elapsedTime += dt;
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
    }
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.mode === 'TITLE') {
      // Gentle atmospheric ship camera pan on title
      this.camX = 640 + Math.sin(this.elapsedTime * 0.22) * 140;
      this.camY = 230;
      this.updateParticles(dt);
      return;
    }

    this.playTimeSec += dt;
    const powerOverdraw = calculatePowerUsage(this.rooms) > this.getPowerMax();

    // Hydroponics growth (stops on overdraw)
    if (!powerOverdraw) {
      for (const plot of this.plots) {
        if (!plot.planted || plot.stage >= 3) continue;
        const speed = plot.watered ? 0.055 : 0.025;
        plot.progress += dt * speed;
        if (plot.progress >= 1) {
          plot.progress = 0;
          plot.stage = (plot.stage + 1) as 1 | 2 | 3;
          plot.watered = false;
        }
      }
    }

    // Pause movement while modal is open
    if (this.activeModal) {
      this.updateParticles(dt);
      return;
    }

    if (this.mode === 'LANDING') {
      this.updateLanding(dt);
    } else if (this.mode === 'TAKEOFF') {
      this.updateTakeoff(dt);
    } else if (this.mode === 'SHIP') {
      this.updateShip(dt);
    } else if (this.mode === 'SPACE') {
      this.updateSpace(dt);
    } else if (this.mode === 'PLANET') {
      this.updatePlanet(dt);
    }
    updateExpansion(this.host, dt);
    updateBounty(this.host, dt);
    updateWarCalls(this.host, dt);
    updateFleet(this.host, dt);
    updateWorld(this.host, dt);

    this.updateParticles(dt);
  }

  private updateLanding(dt: number): void {
    if (!this.surface) {
      this.mode = 'PLANET';
      return;
    }
    const dur = 3.2;
    this.transitionTimer += dt;
    const p = clamp(this.transitionTimer / dur, 0, 1);
    this.transitionProgress = p;
    const sy = getGroundYAt(this.surface, this.surface.shipX);

    const descendT = clamp(p / 0.78, 0, 1);
    const eased = 1 - Math.pow(1 - descendT, 3);
    const shipOffsetY = lerp(-560, 0, eased);
    this.camX = this.surface.shipX;
    this.camY = lerp(sy - 300, sy - 135, eased);

    if (descendT < 0.99 && Math.random() < 0.75) {
      this.spawnParticles(
        this.surface.shipX + (Math.random() - 0.5) * 44,
        sy + shipOffsetY + 10,
        p < 0.45 ? '#f97316' : '#fef08a',
        2
      );
    }

    if (descendT >= 0.98 && !this.landingDustPlayed) {
      this.landingDustPlayed = true;
      this.triggerShake(7, 0.28);
      this.sound.playExplosion(false);
      this.sound.playAirlockHiss();
      for (let i = 0; i < 24; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        this.particles.push({
          x: this.surface.shipX + dir * (14 + Math.random() * 28),
          y: sy - 4,
          vx: dir * (70 + Math.random() * 140),
          vy: -20 - Math.random() * 65,
          life: 0.7 + Math.random() * 0.4,
          maxLife: 1.1,
          color: '#cbd5e1',
          size: 4 + Math.random() * 6,
        });
      }
    }

    if (p >= 1) {
      this.mode = 'PLANET';
      this.playerX = this.surface.shipX + 58;
      this.playerY = getGroundYAt(this.surface, this.playerX);
      this.showToast(`Touchdown confirmed on ${this.surface.planet.name}!`);
      this.emitSnapshot();
    }
  }

  private updateTakeoff(dt: number): void {
    if (!this.surface) {
      this.launchSpaceFlight();
      return;
    }
    const dur = 2.8;
    this.transitionTimer += dt;
    const p = clamp(this.transitionTimer / dur, 0, 1);
    this.transitionProgress = p;
    const sy = getGroundYAt(this.surface, this.surface.shipX);

    const launchT = clamp((p - 0.16) / 0.84, 0, 1);
    const eased = launchT * launchT * launchT;
    const shipOffsetY = lerp(0, -680, eased);
    this.camX = this.surface.shipX;
    this.camY = sy - 120 + shipOffsetY * 0.55;

    if (p > 0.08) {
      this.triggerShake(p < 0.5 ? 4.5 : 2.5, 0.08);
      if (Math.random() < 0.9) {
        this.spawnParticles(
          this.surface.shipX + (Math.random() - 0.5) * 56,
          sy + shipOffsetY + 12,
          Math.random() < 0.5 ? '#f97316' : '#fef08a',
          2
        );
      }
      if (launchT < 0.45 && Math.random() < 0.9) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        this.particles.push({
          x: this.surface.shipX + dir * (16 + Math.random() * 34),
          y: sy - 2,
          vx: dir * (65 + Math.random() * 140),
          vy: -18 - Math.random() * 55,
          life: 0.9,
          maxLife: 0.9,
          color: '#e2e8f0',
          size: 5 + Math.random() * 8,
        });
      }
    }

    if (p >= 1) {
      const sw = this.ensureSpaceWorld(this.getCurrentPlanet().sector);
      this.mode = 'SPACE';
      this.surface = null;
      this.camX = sw.shipX;
      this.camY = sw.shipY;
      this.sound.playWarp();
      this.showToast(`Liftoff complete — now in orbit in Sector ${sw.sector}!`);
      this.emitSnapshot();
    }
  }

  private updateSpace(dt: number): void {
    const sw = this.ensureSpaceWorld(this.getCurrentPlanet().sector);
    const { mx, my } = this.getMoveInput();

    sw.fireCooldown = Math.max(0, sw.fireCooldown - dt);
    sw.plasmaCooldown = Math.max(0, sw.plasmaCooldown - dt);
    sw.shipHitFlash = Math.max(0, sw.shipHitFlash - dt);
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 10);

    // Recharge weapon & shield capacitors (with Docking Station upgrades)
    const shipUp = getShipUpgradeBonuses();
    sw.weaponEnergy = Math.min(sw.maxWeaponEnergy, sw.weaponEnergy + dt * 28);
    sw.shieldRegenDelay = Math.max(0, sw.shieldRegenDelay - dt);
    if (sw.shieldRegenDelay <= 0) {
      sw.shield = Math.min(sw.maxShield, sw.shield + dt * (9 + shipUp.shieldRegenBonus));
    }

    // Afterburner boost
    const wantBoost =
      (this.keys.has('shift') || this.boostButtonHeld) &&
      (Math.abs(mx) > 0.1 || Math.abs(my) > 0.1) &&
      sw.boostEnergy > 4;
    sw.boosting = wantBoost;
    if (wantBoost) {
      sw.boostEnergy = Math.max(0, sw.boostEnergy - dt * 36);
    } else {
      sw.boostEnergy = Math.min(100, sw.boostEnergy + dt * (24 + shipUp.boostRegenBonus));
    }

    // Flight acceleration & smooth drag
    const speedBonus = 1 + (this.upgrades.thrusterEfficiency - 1) * 0.16;
    const accel = (wantBoost ? 920 : 540) * speedBonus;
    sw.shipVx += mx * accel * dt;
    sw.shipVy += my * accel * dt;
    const drag = Math.exp(-dt * (wantBoost ? 1.8 : 2.5));
    sw.shipVx *= drag;
    sw.shipVy *= drag;
    const maxSpd = (wantBoost ? 580 : 340) * speedBonus;
    const curSpd = Math.hypot(sw.shipVx, sw.shipVy);
    if (curSpd > maxSpd) {
      sw.shipVx = (sw.shipVx / curSpd) * maxSpd;
      sw.shipVy = (sw.shipVy / curSpd) * maxSpd;
    }

    sw.shipX += sw.shipVx * dt;
    sw.shipY += sw.shipVy * dt;

    // Soft world radius containment
    const rDist = Math.hypot(sw.shipX, sw.shipY);
    if (rDist > sw.worldRadius) {
      sw.shipX = (sw.shipX / rDist) * sw.worldRadius;
      sw.shipY = (sw.shipY / rDist) * sw.worldRadius;
      sw.shipVx *= 0.4;
      sw.shipVy *= 0.4;
    }

    // Aiming: steer smoothly toward active joystick/WASD heading; never snap back to stale touch coords
    if (Math.hypot(mx, my) > 0.12) {
      const targetAngle = Math.atan2(my, mx);
      let diff = targetAngle - sw.shipAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      sw.shipAngle += diff * Math.min(1, dt * 14);
    } else if (this.mouseActive && !window.matchMedia('(pointer: coarse)').matches && performance.now() - this.lastTouchTime > 800) {
      const worldMouseX = this.mouseScreenX - stageWidth() / 2 + this.camX;
      const worldMouseY = this.mouseScreenY - stageHeight() / 2 + this.camY;
      sw.shipAngle = Math.atan2(worldMouseY - sw.shipY, worldMouseX - sw.shipX);
    }

    // Weapons fire
    if (this.keys.has(' ') || this.pointerFiring || this.fireButtonHeld) {
      this.fireTwinLasers();
    }

    // Update camera smoothly ahead of velocity
    this.camX = lerp(this.camX, sw.shipX + sw.shipVx * 0.22, Math.min(1, dt * 6));
    this.camY = lerp(this.camY, sw.shipY + sw.shipVy * 0.22, Math.min(1, dt * 6));

    // Update asteroids
    for (let i = sw.asteroids.length - 1; i >= 0; i--) {
      const a = sw.asteroids[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle += a.spin * dt;
      a.hitFlash = Math.max(0, a.hitFlash - dt);
    }

    // Update enemy raiders AI
    for (let i = sw.raiders.length - 1; i >= 0; i--) {
      const r = sw.raiders[i];
      r.hitFlash = Math.max(0, r.hitFlash - dt);
      r.fireCooldown = Math.max(0, r.fireCooldown - dt);
      const dx = sw.shipX - r.x;
      const dy = sw.shipY - r.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 620) {
        r.angle = Math.atan2(dy, dx);
        if (r.state === 'windup') {
          r.windup -= dt;
          r.vx *= 0.94;
          r.vy *= 0.94;
          if (r.windup <= 0) {
            r.state = 'chase';
            r.fireCooldown = 1.9;
            const spd = 460;
            sw.projectiles.push({
              id: `ep-${Date.now()}-${Math.random()}`,
              x: r.x + Math.cos(r.angle) * 20,
              y: r.y + Math.sin(r.angle) * 20,
              vx: Math.cos(r.angle) * spd,
              vy: Math.sin(r.angle) * spd,
              angle: r.angle,
              fromPlayer: false,
              kind: 'enemy',
              damage: 10 + sw.sector * 2,
              life: 1.6,
              maxLife: 1.6,
            });
          }
        } else {
          r.state = 'chase';
          const desired = 210;
          const thrust = dist > desired ? 190 : dist < 130 ? -120 : 0;
          r.vx += Math.cos(r.angle) * thrust * dt;
          r.vy += Math.sin(r.angle) * thrust * dt;
          // gentle strafe
          r.vx += -Math.sin(r.angle) * 65 * dt;
          r.vy += Math.cos(r.angle) * 65 * dt;
          if (r.fireCooldown <= 0 && dist < 500) {
            r.state = 'windup';
            r.windup = 0.48;
          }
        }
      } else {
        r.state = 'patrol';
        const hx = r.homeX - r.x;
        const hy = r.homeY - r.y;
        const hDist = Math.hypot(hx, hy);
        if (hDist > 90) {
          r.angle = Math.atan2(hy, hx);
          r.vx += Math.cos(r.angle) * 90 * dt;
          r.vy += Math.sin(r.angle) * 90 * dt;
        }
      }
      r.vx *= Math.exp(-dt * 1.4);
      r.vy *= Math.exp(-dt * 1.4);
      r.x += r.vx * dt;
      r.y += r.vy * dt;
    }

    // Update projectiles & collisions
    for (let i = sw.projectiles.length - 1; i >= 0; i--) {
      const pr = sw.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.life <= 0) {
        sw.projectiles.splice(i, 1);
        continue;
      }

      if (pr.fromPlayer) {
        let hit = false;
        // Check asteroids
        for (let ai = sw.asteroids.length - 1; ai >= 0; ai--) {
          const a = sw.asteroids[ai];
          if (Math.hypot(pr.x - a.x, pr.y - a.y) < a.radius + 6) {
            a.hp -= pr.damage;
            a.hitFlash = 0.14;
            this.spawnParticles(pr.x, pr.y, pr.kind === 'plasma' ? '#fbbf24' : '#7dd3fc', 5);
            if (a.hp <= 0) {
              this.spawnParticles(a.x, a.y, a.kind === 'crystal' ? '#60a5fa' : a.kind === 'shard' ? '#f5a623' : '#94a3b8', 14);
              this.sound.playExplosion(a.radius > 28);
              this.triggerShake(4, 0.14);
              this.hitstopTimer = 0.025;
              sw.asteroidsMined += 1;
              if (a.kind !== 'rock') {
                const count = a.radius > 28 ? 2 : 1;
                for (let k = 0; k < count; k++) {
                  sw.pickups.push({
                    id: `pk-${Date.now()}-${Math.random()}`,
                    x: a.x + (Math.random() - 0.5) * 18,
                    y: a.y + (Math.random() - 0.5) * 18,
                    vx: (Math.random() - 0.5) * 60,
                    vy: (Math.random() - 0.5) * 60,
                    kind: a.kind,
                    amount: 2,
                    life: 24,
                    bobPhase: Math.random() * 6,
                  });
                }
                if (a.kind === 'ore') this.notifyQuest('harvest_ore', 1);
                if (a.kind === 'crystal') this.notifyQuest('harvest_crystal', 1);
                if (a.kind === 'shard') this.notifyQuest('harvest_shard', 1);
              }
              sw.asteroids.splice(ai, 1);
            }
            hit = true;
            break;
          }
        }
        if (hit && pr.kind !== 'plasma') {
          sw.projectiles.splice(i, 1);
          continue;
        }

        // Check raiders
        for (let ri = sw.raiders.length - 1; ri >= 0; ri--) {
          const rd = sw.raiders[ri];
          if (Math.hypot(pr.x - rd.x, pr.y - rd.y) < 22) {
            rd.hp -= pr.damage;
            rd.hitFlash = 0.16;
            this.spawnParticles(pr.x, pr.y, '#f97316', 6);
            if (rd.hp <= 0) {
              this.spawnParticles(rd.x, rd.y, '#f5a623', 18);
              this.spawnParticles(rd.x, rd.y, '#ef4444', 12);
              this.spawnText(rd.x, rd.y - 20, 'DESTROYED', '#fcd34d');
              this.sound.playExplosion(true);
              this.triggerShake(7, 0.22);
              this.hitstopTimer = 0.04;
              sw.scoreKills += 1;
              sw.pickups.push(
                {
                  id: `pk-f-${Date.now()}-${Math.random()}`,
                  x: rd.x - 10,
                  y: rd.y,
                  vx: -30,
                  vy: 20,
                  kind: 'fuel',
                  amount: 10,
                  life: 24,
                  bobPhase: 0,
                },
                {
                  id: `pk-s-${Date.now()}-${Math.random()}`,
                  x: rd.x + 10,
                  y: rd.y,
                  vx: 30,
                  vy: -20,
                  kind: 'shard',
                  amount: 2,
                  life: 24,
                  bobPhase: 1.5,
                }
              );
              sw.raiders.splice(ri, 1);
            }
            sw.projectiles.splice(i, 1);
            break;
          }
        }
      } else {
        // Enemy bolt vs Ark-7
        if (Math.hypot(pr.x - sw.shipX, pr.y - sw.shipY) < 24) {
          sw.projectiles.splice(i, 1);
          sw.shipHitFlash = 0.35;
          sw.shieldRegenDelay = 3.2;
          const mitigated = Math.max(
            2,
            Math.round(pr.damage * (1 - (this.upgrades.hullPlating - 1) * 0.18) * shipUp.hullDmgTakenMult)
          );
          if (sw.shield >= mitigated) {
            sw.shield -= mitigated;
            this.sound.playShieldHit();
            this.spawnParticles(pr.x, pr.y, '#60a5fa', 8);
          } else {
            const remainder = mitigated - sw.shield;
            sw.shield = 0;
            this.hull = Math.max(0, this.hull - remainder);
            this.sound.playDamage();
            this.triggerShake(6, 0.18);
            this.spawnText(sw.shipX, sw.shipY - 30, `-${Math.round(remainder)} HULL`, '#ef4444');
            if (this.hull <= 0) {
              this.mode = 'SHIP';
              this.activeModal = 'GAME_OVER_DOCKED';
              this.emitSnapshot();
              return;
            }
          }
        }
      }
    }

    // Update magnetic salvage pickups (upgradable tractor range & bonus loot)
    const magnetRange = Math.max(170, shipUp.pickupRange + 85);
    for (let i = sw.pickups.length - 1; i >= 0; i--) {
      const pk = sw.pickups[i];
      pk.life -= dt;
      pk.vx *= Math.exp(-dt * 2);
      pk.vy *= Math.exp(-dt * 2);
      const d = Math.hypot(sw.shipX - pk.x, sw.shipY - pk.y);
      if (d < magnetRange) {
        pk.vx += ((sw.shipX - pk.x) / Math.max(1, d)) * 720 * dt;
        pk.vy += ((sw.shipY - pk.y) / Math.max(1, d)) * 720 * dt;
      }
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      if (d < 34) {
        const amt = pk.amount + (pk.kind === 'fuel' ? 0 : shipUp.lootBonus);
        if (pk.kind === 'fuel') {
          this.fuel = Math.min(this.maxFuel, this.fuel + amt);
          this.spawnText(pk.x, pk.y - 12, `+${amt} FUEL`, '#34d399');
        } else {
          this.resources[pk.kind] += amt;
          this.spawnText(pk.x, pk.y - 12, `+${amt} ${pk.kind.toUpperCase()}`, '#fcd34d');
        }
        this.sound.playPickup();
        sw.pickups.splice(i, 1);
      } else if (pk.life <= 0) {
        sw.pickups.splice(i, 1);
      }
    }

    // Nearest planet & context prompt
    let nearest = sw.planets[0] || null;
    let bestD = Infinity;
    for (const pl of sw.planets) {
      const d = Math.hypot(pl.x - sw.shipX, pl.y - sw.shipY);
      if (d < bestD) {
        bestD = d;
        nearest = pl;
      }
    }
    sw.nearestPlanetId = nearest ? nearest.planetId : null;

    const nearBuoy = sw.buoys.find(
      (b) => b.active && Math.hypot(b.x - sw.shipX, b.y - sw.shipY) < 95
    );
    const landable = nearest && bestD < nearest.radius + 95;
    if (nearBuoy) {
      this.interactPrompt = { label: 'Hail Signal', sublabel: nearBuoy.label };
    } else if (landable && nearest) {
      this.interactPrompt = { label: `Land: ${nearest.name}`, sublabel: nearest.biome };
    } else {
      this.interactPrompt = { label: 'Plasma (Q)', sublabel: `${Math.round(sw.weaponEnergy)}% Energy` };
    }
  }

  private updateShip(dt: number): void {
    const { mx, my } = this.getMoveInput();
    const speed = 225;
    const currentRoom = this.rooms.find((r) => r.id === this.currentRoomId)!;
    const unlocked = this.rooms.filter((r) => r.unlocked);

    // Move horizontally across connected unlocked rooms in same row
    const nextX = this.playerX + mx * speed * dt;
    let movedRoom: RoomInstance | null = null;
    for (const r of unlocked) {
      const rect = getRoomRect(r);
      if (
        r.row === currentRoom.row &&
        nextX >= rect.x + 18 &&
        nextX <= rect.x + rect.w - 18
      ) {
        movedRoom = r;
        break;
      }
    }
    if (movedRoom) {
      this.playerX = nextX;
      if (movedRoom.id !== this.currentRoomId) {
        this.currentRoomId = movedRoom.id;
        this.sound.playAirlockHiss();
      }
    } else {
      // Cross the doorway into whichever side has an unlocked neighbour
      const curRect = getRoomRect(currentRoom);
      for (const n of unlocked) {
        if (n.row !== currentRoom.row || Math.abs(n.col - currentRoom.col) !== 1) continue;
        const rect = getRoomRect(n);
        if (
          nextX >= Math.min(curRect.x, rect.x) + 18 &&
          nextX <= Math.max(curRect.x + curRect.w, rect.x + rect.w) - 18
        ) {
          this.playerX = nextX;
          if (Math.abs(nextX - rect.centerX) < Math.abs(nextX - curRect.centerX)) {
            this.currentRoomId = n.id;
            this.sound.playAirlockHiss();
          }
          break;
        }
      }
    }

    // Ladder transition vertically between aligned unlocked rooms
    if (Math.abs(my) > 0.45) {
      const curRect = getRoomRect(currentRoom);
      if (Math.abs(this.playerX - curRect.centerX) < 42) {
        const targetRow = my < 0 ? currentRoom.row - 1 : currentRoom.row + 1;
        const vertNeighbor = unlocked.find(
          (r) => r.col === currentRoom.col && r.row === targetRow
        );
        if (vertNeighbor) {
          const vRect = getRoomRect(vertNeighbor);
          this.currentRoomId = vertNeighbor.id;
          this.playerY = vRect.floorY;
          this.sound.playAirlockHiss();
          this.keys.delete('w');
          this.keys.delete('s');
          this.keys.delete('arrowup');
          this.keys.delete('arrowdown');
        }
      }
    } else {
      this.playerY = getRoomRect(
        this.rooms.find((r) => r.id === this.currentRoomId)!
      ).floorY;
    }

    if (Math.abs(mx) > 0.1) {
      this.playerFacing = mx >= 0 ? 1 : -1;
      this.playerWalkPhase += dt * 11;
    } else {
      this.playerWalkPhase = 0;
    }

    // Smooth auto-opening horizontal doors near player/cat
    for (const r of unlocked) {
      const rightNeighbor = unlocked.find(
        (n) => n.row === r.row && n.col === r.col + 1
      );
      if (rightNeighbor) {
        const key = `${r.col}-${r.row}-h`;
        const doorX = getRoomRect(r).x + getRoomRect(r).w + 8;
        const nearP = Math.abs(this.playerX - doorX) < 76 && Math.abs(this.playerY - getRoomRect(r).floorY) < 40;
        const nearC = Math.abs(this.cat.x - doorX) < 70 && Math.abs(this.cat.y - getRoomRect(r).floorY) < 40;
        const target = nearP || nearC ? 1 : 0;
        this.doorOpenMap[key] = lerp(this.doorOpenMap[key] || 0, target, Math.min(1, dt * 8));
      }
    }

    // Slight gentle oxygen recovery inside ship
    this.oxygen = Math.min(this.maxOxygen, this.oxygen + dt * 6);

    // Update cat AI
    this.updateCat(dt);

    // Sparks on damaged rooms (<30% hull)
    for (const r of unlocked) {
      if (r.hull < 30 && Math.random() < dt * 4) {
        const rr = getRoomRect(r);
        this.spawnParticles(rr.x + 50 + Math.random() * 160, rr.y + 40, '#fbbf24', 2);
      }
    }

    // Camera follows player smoothly
    this.camX = lerp(this.camX, this.playerX, Math.min(1, dt * 5));
    this.camY = lerp(this.camY, this.playerY - 60, Math.min(1, dt * 5));
    const vw = stageWidth();
    this.zoom = vw < 640 ? 0.72 : vw < 1024 ? 0.88 : 1.04;

    // Context interact label
    const nearCat = Math.hypot(this.playerX - this.cat.x, this.playerY - this.cat.y) < 58;
    const def = ROOM_DEFINITIONS[this.currentRoomId];
    this.interactPrompt = nearCat
      ? { label: `Pet ${this.cat.name}`, sublabel: 'Morale boost' }
      : { label: def.interactionLabel, sublabel: def.shortName };
  }

  private updateCat(dt: number): void {
    this.cat.petCooldown = Math.max(0, this.cat.petCooldown - dt);
    this.cat.timer -= dt;

    if (this.cat.happiness <= 0 && this.cat.state !== 'UNRESPONSIVE') {
      this.cat.state = 'UNRESPONSIVE';
      this.cat.unresponsiveTimer = 60;
    }
    if (this.cat.state === 'UNRESPONSIVE') {
      this.cat.unresponsiveTimer -= dt;
      if (this.cat.unresponsiveTimer <= 0) {
        this.cat.happiness = 35;
        this.cat.state = 'WANDER';
      }
      return;
    }

    // Slow morale drift
    this.cat.happiness = Math.max(0, this.cat.happiness - dt * 0.08);

    const damagedRoom = this.rooms.find((r) => r.unlocked && r.hull < 40);
    if (damagedRoom) {
      if (this.cat.state !== 'ALERT') {
        this.cat.state = 'ALERT';
        const path = findRoomPath(this.rooms, this.cat.roomId, damagedRoom.id);
        this.catPath = path ? path.slice(1) : [];
      }
    } else if (this.cat.timer <= 0) {
      this.cat.timer = 4.5 + Math.random() * 4;
      const roll = Math.random();
      if (roll < 0.28) {
        this.cat.state = 'SLEEP';
        const med = this.rooms.find((r) => r.id === 'medbay' && r.unlocked);
        if (med) {
          const path = findRoomPath(this.rooms, this.cat.roomId, med.id);
          this.catPath = path ? path.slice(1) : [];
        }
      } else if (roll < 0.65 && (this.currentRoomId === 'bridge' || this.currentRoomId === 'ai_core')) {
        this.cat.state = 'FOLLOW';
        const path = findRoomPath(this.rooms, this.cat.roomId, this.currentRoomId);
        this.catPath = path ? path.slice(1) : [];
      } else {
        this.cat.state = 'WANDER';
        const unlocked = this.rooms.filter((r) => r.unlocked);
        const dest = unlocked[Math.floor(Math.random() * unlocked.length)];
        const path = findRoomPath(this.rooms, this.cat.roomId, dest.id);
        this.catPath = path ? path.slice(1) : [];
      }
    }

    if (this.catPath.length > 0) {
      const nextRoomId = this.catPath[0];
      const nextRoom = this.rooms.find((r) => r.id === nextRoomId);
      const curRoom = this.rooms.find((r) => r.id === this.cat.roomId);
      if (nextRoom && curRoom) {
        const nr = getRoomRect(nextRoom);
        if (nextRoom.row !== curRoom.row) {
          this.cat.roomId = nextRoomId;
          this.cat.y = nr.floorY;
          this.catPath.shift();
        } else {
          const dx = nr.centerX - this.cat.x;
          if (Math.abs(dx) < 18) {
            this.cat.roomId = nextRoomId;
            this.cat.y = nr.floorY;
            this.catPath.shift();
          } else {
            this.cat.vx = Math.sign(dx) * 95;
            this.cat.x += this.cat.vx * dt;
            this.cat.facing = dx >= 0 ? 1 : -1;
            this.cat.walkPhase += dt * 11;
          }
        }
      } else {
        this.catPath = [];
      }
    } else if (this.cat.state === 'FOLLOW') {
      const dx = this.playerX - 36 - this.cat.x;
      if (Math.abs(dx) > 22 && this.cat.roomId === this.currentRoomId) {
        this.cat.vx = Math.sign(dx) * 85;
        this.cat.x += this.cat.vx * dt;
        this.cat.facing = dx >= 0 ? 1 : -1;
        this.cat.walkPhase += dt * 10;
      } else {
        this.cat.vx = 0;
      }
    } else {
      this.cat.vx = 0;
    }
  }

  private updatePlanet(dt: number): void {
    const s = this.surface;
    if (!s) return;

    const { mx } = this.getMoveInput();
    const speed = 240;
    this.playerX = clamp(this.playerX + mx * speed * dt, 60, s.width - 60);
    this.playerY = getGroundYAt(s, this.playerX);
    if (Math.abs(mx) > 0.1) {
      this.playerFacing = mx >= 0 ? 1 : -1;
      this.playerWalkPhase += dt * 11;
    } else {
      this.playerWalkPhase = 0;
    }
    this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);

    // Check safe zone (ship or deployed beacon)
    const nearShip = Math.abs(this.playerX - s.shipX) < 130;
    const nearBeacon = s.beacons.some(
      (b) => Math.abs(this.playerX - b.x) < (b.tier === 2 ? 190 : 125)
    );
    this.inSafeZone = nearShip || nearBeacon;

    if (this.inSafeZone) {
      this.oxygen = Math.min(this.maxOxygen, this.oxygen + dt * 18);
    } else {
      const drainBase =
        s.planet.oxygenLevel === 'Breathable'
          ? 0.4
          : s.planet.oxygenLevel === 'Thin'
          ? 1.5
          : s.planet.oxygenLevel === 'Low Oxygen'
          ? 2.4
          : 3.3;
      const suitFactor = 1 - (this.upgrades.oxygenSuit - 1) * 0.22;
      this.oxygen = Math.max(0, this.oxygen - dt * drainBase * suitFactor);
    }

    // Oxygen depletion -> lose 50% surface haul, respawn in Medbay
    if (this.oxygen <= 0) {
      const lostOre = Math.floor(s.collectedThisVisit.ore * 0.5);
      const lostCrystal = Math.floor(s.collectedThisVisit.crystal * 0.5);
      const lostShard = Math.floor(s.collectedThisVisit.shard * 0.5);
      const lostSeeds = Math.floor(s.collectedThisVisit.seeds * 0.5);
      this.resources.ore = Math.max(0, this.resources.ore - lostOre);
      this.resources.crystal = Math.max(0, this.resources.crystal - lostCrystal);
      this.resources.shard = Math.max(0, this.resources.shard - lostShard);
      this.resources.seeds = Math.max(0, this.resources.seeds - lostSeeds);
      this.oxygen = Math.round(this.maxOxygen * 0.65);
      this.mode = 'SHIP';
      this.surface = null;
      const med = this.rooms.find((r) => r.id === 'medbay') || this.rooms[0];
      this.currentRoomId = med.id;
      this.playerX = getRoomRect(med).centerX;
      this.playerY = getRoomRect(med).floorY;
      this.sound.playDamage();
      this.showToast('Oxygen depleted! Respawned in Medbay (-50% surface haul).');
      this.saveNow();
      this.emitSnapshot();
      return;
    }

    // Alien AI state machine
    this.activeScanTarget = null;
    for (const a of s.aliens) {
      a.stateTimer -= dt;
      a.attackCooldown = Math.max(0, a.attackCooldown - dt);
      const dist = Math.abs(this.playerX - a.x);

      if (a.behavior === 'grazer') {
        if (dist < 110 && Math.abs(mx) > 0.5) {
          a.state = 'FLEE';
          a.vx = Math.sign(a.x - this.playerX || 1) * 105;
        } else if (a.stateTimer <= 0) {
          a.stateTimer = 2 + Math.random() * 2;
          a.vx = (Math.random() - 0.5) * 48;
        }
      } else if (a.behavior === 'scout') {
        if (dist < 220 && dist > 64) {
          a.state = 'INSPECT';
          a.vx = Math.sign(this.playerX - a.x) * 65;
        } else if (dist <= 64) {
          a.vx = 0;
        } else if (a.stateTimer <= 0) {
          a.stateTimer = 2.5 + Math.random() * 2;
          a.vx = (Math.random() - 0.5) * 42;
        }
      } else {
        // Non-hostile proximity-detecting species: notices & faces the player when near
        if (dist < 160) {
          a.state = 'INSPECT';
          a.vx = 0;
          a.facing = this.playerX >= a.x ? 1 : -1;
        } else {
          if (a.state === 'INSPECT') {
            a.state = 'ROAM';
            a.stateTimer = 1.4;
          }
          if (a.stateTimer <= 0) {
            a.stateTimer = 2 + Math.random() * 2;
            const backHome = Math.abs(a.x - a.homeX) > 120;
            a.vx = backHome ? Math.sign(a.homeX - a.x) * 55 : (Math.random() - 0.5) * 40;
          }
        }
      }

      a.x = clamp(a.x + a.vx * dt, 100, s.width - 100);
      if (Math.abs(a.vx) > 4) {
        a.facing = a.vx >= 0 ? 1 : -1;
        a.walkPhase += dt * 9;
      }

      // Hold Interact near creature to scan
      if (this.interactHeld && !a.scanned && dist < 110) {
        this.advanceAlienScan(a, dt * 0.85);
      }
    }

    // Camera
    this.camX = lerp(this.camX, this.playerX, Math.min(1, dt * 6));
    this.camY = lerp(this.camY, this.playerY - 120, Math.min(1, dt * 5));
    const vw = stageWidth();
    this.zoom = vw < 640 ? 0.78 : 1;

    // Context interact label
    const nearShipDoor = Math.abs(this.playerX - s.shipX) < 76;
    const upgradableBeacon = s.beacons.find(
      (b) => Math.abs(b.x - this.playerX) < 72 && b.tier === 1
    );
    const nearNode = s.nodes.find(
      (n) => n.charges > 0 && Math.abs(n.x - this.playerX) < 62
    );
    const nearFlora = s.flora.find(
      (f) => f.charges > 0 && Math.abs(f.x - this.playerX) < 58
    );
    const nearAlien = s.aliens.find(
      (a) => !a.scanned && Math.abs(a.x - this.playerX) < 110
    );

    if (nearShipDoor) {
      this.interactPrompt = { label: 'Enter Ship', sublabel: 'Ark-7 Airlock' };
    } else if (upgradableBeacon) {
      this.interactPrompt = { label: 'Upgrade Beacon', sublabel: 'Tier 2 Defense' };
    } else if (nearNode) {
      this.interactPrompt = { label: 'Harvest', sublabel: nearNode.kind.toUpperCase() };
    } else if (nearFlora) {
      this.interactPrompt = { label: 'Harvest Flora', sublabel: '+1 Seed' };
    } else if (nearAlien) {
      this.interactPrompt = {
        label: 'Hold: Scan',
        sublabel: nearAlien.name,
        hold: true,
        progress: nearAlien.scanProgress,
      };
    } else {
      this.interactPrompt = null;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y += f.vy * dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private get host(): ExpansionHost {
    return this as unknown as ExpansionHost;
  }

  public fireLaser(): void {
    this.sound.unlock();
    fireLaser(this.host);
  }

  private jumpAt = 0;

  public jump(): void {
    if (performance.now() - this.jumpAt <= 500) return;
    this.jumpAt = performance.now();
    if (!this.sound.isMuted()) sfx(220, 660, 0.2, 'square');
  }

  private render(): void {
    const p = (performance.now() - this.jumpAt) / 500;
    const lift = p < 1 && (this.mode === 'SHIP' || this.mode === 'PLANET') ? Math.sin(p * Math.PI) * 38 : 0;
    const groundY = this.playerY;
    this.playerY -= lift;
    this.renderScene();
    drawExpansion(this.host);
    drawWorld(this.host);
    drawFleet(this.host);
    drawBounty(this.host);
    this.playerY = groundY;
  }

  private renderScene(): void {
    const w = stageWidth();
    const h = stageHeight();
    const shakeX =
      this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const shakeY =
      this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;

    if (this.mode === 'SPACE' && this.space) {
      renderSpaceScene({
        ctx: this.ctx,
        width: w,
        height: h,
        time: this.elapsedTime,
        camX: this.camX,
        camY: this.camY,
        shakeX,
        shakeY,
        space: this.space,
        particles: this.particles,
        floatingTexts: this.floatingTexts,
        aimAngle: this.space.shipAngle,
        muzzleFlash: this.muzzleFlash,
      });
      return;
    }

    if ((this.mode === 'LANDING' || this.mode === 'TAKEOFF') && this.surface) {
      const p = this.transitionProgress;
      let shipOffsetY = 0;
      let shipThrust = 0;
      let legDeploy = 1;
      let rampDeploy = 0;
      let entryHeat = 0;
      let skyDim = 0;

      if (this.mode === 'LANDING') {
        const descendT = clamp(p / 0.78, 0, 1);
        const eased = 1 - Math.pow(1 - descendT, 3);
        shipOffsetY = lerp(-560, 0, eased);
        shipThrust = descendT < 0.98 ? 1.05 - descendT * 0.35 : 0;
        legDeploy = clamp((descendT - 0.55) / 0.35, 0, 1);
        rampDeploy = clamp((p - 0.8) / 0.2, 0, 1);
        entryHeat = p < 0.48 ? 1 - p / 0.48 : 0;
        skyDim = clamp(1 - p / 0.55, 0, 1) * 0.75;
      } else {
        const launchT = clamp((p - 0.16) / 0.84, 0, 1);
        const eased = launchT * launchT * launchT;
        shipOffsetY = lerp(0, -680, eased);
        shipThrust = p > 0.06 ? Math.min(1.45, 0.55 + p * 1.1) : 0;
        rampDeploy = clamp(1 - p / 0.16, 0, 1);
        legDeploy = clamp(1 - launchT / 0.35, 0, 1);
        skyDim = clamp((p - 0.25) / 0.72, 0, 1);
      }

      renderPlanetScene({
        ctx: this.ctx,
        width: w,
        height: h,
        time: this.elapsedTime,
        camX: this.camX,
        camY: this.camY,
        zoom: this.zoom,
        shakeX,
        shakeY,
        surface: this.surface,
        shipOffsetY,
        shipThrust,
        legDeploy,
        rampDeploy,
        entryHeat,
        hidePlayer: true,
        skyDim,
        playerX: this.playerX,
        playerY: this.playerY,
        playerFacing: this.playerFacing,
        playerWalkPhase: this.playerWalkPhase,
        playerHitFlash: this.playerHitFlash,
        cat: this.cat,
        inSafeZone: false,
        scanTarget: null,
        particles: this.particles,
        floatingTexts: this.floatingTexts,
      });
      return;
    }

    if (this.mode === 'PLANET' && this.surface) {
      renderPlanetScene({
        ctx: this.ctx,
        width: w,
        height: h,
        time: this.elapsedTime,
        camX: this.camX,
        camY: this.camY,
        zoom: this.zoom,
        shakeX,
        shakeY,
        surface: this.surface,
        playerX: this.playerX,
        playerY: this.playerY,
        playerFacing: this.playerFacing,
        playerWalkPhase: this.playerWalkPhase,
        playerHitFlash: this.playerHitFlash,
        cat: this.cat,
        inSafeZone: this.inSafeZone,
        scanTarget: this.activeScanTarget,
        particles: this.particles,
        floatingTexts: this.floatingTexts,
      });
      return;
    }

    renderShipScene({
      ctx: this.ctx,
      width: w,
      height: h,
      time: this.elapsedTime,
      camX: this.camX,
      camY: this.camY,
      zoom: this.zoom,
      shakeX,
      shakeY,
      rooms: this.rooms,
      plots: this.plots,
      powerOverdraw: calculatePowerUsage(this.rooms) > this.getPowerMax(),
      playerX: this.playerX,
      playerY: this.playerY,
      playerFacing: this.playerFacing,
      playerWalkPhase: this.playerWalkPhase,
      cat: this.cat,
      doorOpenMap: this.doorOpenMap,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      spaceStars: this.spaceStars,
      hasActiveEvent: Boolean(this.eventState.activeEvent),
    });
  }

  public emitSnapshot(): void {
    const powerUsed = calculatePowerUsage(this.rooms);
    const powerMax = this.getPowerMax();
    const catStatusLabel: GameSnapshot['catStatusLabel'] =
      this.cat.state === 'ALERT'
        ? 'Alert'
        : this.cat.state === 'UNRESPONSIVE' || this.cat.happiness < 35
        ? 'Upset'
        : this.cat.happiness >= 65
        ? 'Happy'
        : 'Neutral';

    const roomsBuilt = this.rooms.filter((r) => r.unlocked).length;
    const allComplete =
      this.codex.planetsVisited.length >= 8 &&
      this.codex.speciesScanned.length >= 5 &&
      roomsBuilt >= 7 &&
      this.sectorUnlocked >= 3;

    this.onSnapshot({
      mode: this.mode,
      activeModal: this.activeModal,
      oxygen: Math.round(this.oxygen),
      maxOxygen: this.maxOxygen,
      hull: Math.round(this.hull),
      maxHull: this.maxHull,
      fuel: Math.round(this.fuel),
      maxFuel: this.maxFuel,
      shield: Math.round(this.space ? this.space.shield : this.getMaxShield()),
      maxShield: this.getMaxShield(),
      weaponEnergy: Math.round(this.space ? this.space.weaponEnergy : 100),
      boostEnergy: Math.round(this.space ? this.space.boostEnergy : 100),
      spaceKills: this.space ? this.space.scoreKills : 0,
      spaceMined: this.space ? this.space.asteroidsMined : 0,
      landedOnPlanet: this.landedOnPlanet,
      transitionProgress: this.transitionProgress,
      powerUsed,
      powerMax,
      powerOverdraw: powerUsed > powerMax,
      catName: this.cat.name,
      catHappiness: Math.round(this.cat.happiness),
      catState: this.cat.state,
      catStatusLabel,
      catPurr: this.cat.purrEnabled,
      currentRoomId: this.currentRoomId,
      currentPlanet: this.getCurrentPlanet(),
      sectorUnlocked: this.sectorUnlocked,
      planets: this.planets,
      resources: { ...this.resources },
      rooms: this.rooms.map((r) => ({ ...r })),
      plots: this.plots.map((p) => ({ ...p })),
      upgrades: { ...this.upgrades },
      codex: { ...this.codex },
      beacons: this.surface ? [...this.surface.beacons] : [],
      interactPrompt: this.interactPrompt,
      muted: this.sound.isMuted(),
      showFps: this.showFps,
      fps: this.fps,
      toast: this.toast,
      chatMessages: [...this.chatMessages],
      inSafeZone: this.inSafeZone,
      onPlanetCollected: this.surface
        ? { ...this.surface.collectedThisVisit }
        : { ore: 0, crystal: 0, shard: 0, seeds: 0 },
      saveExists: this.saveExists,
      lastSavedText: this.lastSavedAt
        ? new Date(this.lastSavedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })
        : null,
      eventState: {
        ...this.eventState,
        quests: this.eventState.quests.map((q) => ({
          ...q,
          stages: q.stages.map((st) => ({ ...st })),
        })),
        eventHistory: [...this.eventState.eventHistory],
      },
      milestones: {
        planetsVisited: this.codex.planetsVisited.length,
        speciesScanned: this.codex.speciesScanned.length,
        roomsBuilt,
        sectorReached: this.sectorUnlocked,
        allComplete,
      },
    });
  }

  public dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('orientationchange', this.resize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.sound.dispose();
  }
}
