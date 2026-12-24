import {
  EventState,
  QuestObjectiveType,
  QuestState,
  SpaceEvent,
} from '../types';
import { pick } from '../rng';

export const SPACE_EVENTS: SpaceEvent[] = [
  {
    id: 'evt_derelict_pod',
    kind: 'anomaly',
    title: 'Derelict Fuel Pod',
    sourceName: 'Long-Range Radar',
    sectorMin: 1,
    summary:
      'A battered Earth-era supply canister tumbles slowly across your bow. Its pressurized reserve lamp still blinks amber.',
    choices: [
      {
        id: 'dock_siphon',
        label: 'Dock & Siphon Reserves',
        hint: '+24 Fuel, +4 Energy Shards (minor 8% Hull graze risk)',
        outcomeText:
          'You match rotation cleanly and siphon uncontaminated warp fuel plus four intact energy shards. A loose solar panel scratches the hull slightly.',
        effect: { fuel: 24, shard: 4, hull: -8 },
      },
      {
        id: 'salvage_hull',
        label: 'Cut Plating With Laser',
        hint: '+10 Ore, +6 Crystal, safe',
        outcomeText:
          'You trim away the outer shell safely from range, reeling in high-grade ore and prism relay crystals.',
        effect: { ore: 10, crystal: 6 },
      },
    ],
  },
  {
    id: 'evt_ion_drift',
    kind: 'anomaly',
    title: 'Ion Storm Drift',
    sourceName: 'Hull Sensors',
    sectorMin: 1,
    summary:
      'Charged azure filaments crackle ahead of Ark-7. Static dances across the visor glass while Mochi’s tail puffs upright.',
    choices: [
      {
        id: 'harvest_charge',
        label: 'Open Collector Vanes',
        hint: '+8 Energy Shards, -12 Hull',
        outcomeText:
          'The storm sings through the bulkheads, scorching minor rivets but flooding your storage bank with condensed Energy Shards.',
        effect: { shard: 8, hull: -12 },
      },
      {
        id: 'burn_around',
        label: 'Burn Wide Around Front',
        hint: '-10 Fuel, +12 Cat Happiness',
        outcomeText:
          'You steer into calm starlight with a controlled thruster pulse. The hum settles gently and Mochi naps calmly on the console.',
        cost: { fuel: 10 },
        effect: { catHappiness: 12 },
      },
    ],
  },
  {
    id: 'evt_distress_lin',
    kind: 'distress',
    title: 'Distress Call: Dr. Lin Wei',
    sourceName: 'Ark-4 Escape Skiff',
    sectorMin: 1,
    summary:
      'Crackle... "This is Botanist Lin Wei on skiff Willow-2. My cryo-moss pod lost thrusters. If anyone still hears Earth frequencies — please leave seed backups!"',
    choices: [
      {
        id: 'send_fuel',
        label: 'Transmit Fuel & Rescue Tow',
        hint: '-12 Fuel, +5 Seeds, unlocks Botanist Rescue quest',
        cost: { fuel: 12 },
        outcomeText:
          'You fire a micro-tether and transfer starter fuel. Dr. Lin transfers dormant heirloom seeds and logs the "Botanist’s Beacon" recovery mission!',
        effect: {
          seeds: 5,
          catHappiness: 10,
          unlockQuestId: 'q_distress_lin',
          unlockLogText:
            'Distress Log — Dr. Lin Wei: Willow-2 stabilized. Requested additional fungal flora samples and a relay beacon to re-establish contact.',
        },
      },
      {
        id: 'relay_coords',
        label: 'Log Coordinates & Send O2 Pack',
        hint: '+6 Crystal, +10 Max Oxygen upgrade from notes',
        outcomeText:
          'You beam compressed oxygen telemetry to the skiff. Grateful, Dr. Lin shares scrubber optimization formulas that expand your Oxygen cap.',
        effect: { crystal: 6, maxOxygen: 10 },
      },
    ],
  },
  {
    id: 'evt_crystal_choir',
    kind: 'anomaly',
    title: 'Crystal Choir Phenomenon',
    sourceName: 'AI Core Array',
    sectorMin: 1,
    summary:
      'A drifting cloud of translucent mica shards resonates in perfect fifths against the hull. AETHER flags faint biological harmonics.',
    choices: [
      {
        id: 'record_harmonics',
        label: 'Record Harmonic Matrix',
        hint: '+10 Crystal, +10 Cat Happiness',
        outcomeText:
          'The chime echoes softly through the ship like distant glass windbells. Mochi chirps at the viewport while collectors pull in prism dust.',
        effect: { crystal: 10, catHappiness: 10 },
      },
      {
        id: 'scoop_samples',
        label: 'Sweep Dense Core',
        hint: '+14 Crystal, +4 Ore, -6 Fuel',
        cost: { fuel: 6 },
        outcomeText:
          'You dive neatly along the cloud edge and haul a glittering load of crystals and metallic dust into the hold.',
        effect: { crystal: 14, ore: 4 },
      },
    ],
  },
  {
    id: 'evt_distress_kaito',
    kind: 'distress',
    title: 'Distress Call: Engineer Kaito',
    sourceName: 'Relay Buoy 09',
    sectorMin: 1,
    summary:
      '"Ark-7, read me? Kaito Mori here — stranded near the outer drift after an asteroid nicked our reactor. Spare some ore and I’ll beam Ark-Fleet schematics!"',
    choices: [
      {
        id: 'dispatch_drone',
        label: 'Send Patch Ore via Drone',
        hint: '-8 Ore, +10 Energy Shards, unlocks Fleet Relay mission',
        cost: { ore: 8 },
        outcomeText:
          'Your repair drone delivers bulkhead plating. Kaito patches his beacon and uploads the multi-stage "Ark Fleet Relay" mission to your journal!',
        effect: {
          shard: 10,
          unlockQuestId: 'q_distress_kaito',
          unlockLogText:
            'Distress Log — Engineer Kaito: Buoy 09 hull sealed. Uploaded sector relay targets for Ark-7 expansion.',
        },
      },
      {
        id: 'beam_diagnostics',
        label: 'Send Remote Diagnostics Only',
        hint: '+20 Fuel, +8 Ore (salvage tip)',
        outcomeText:
          'Kaito uses AETHER’s patch table to vent a safe escape vector and marks a nearby unmanned fuel cache for you.',
        effect: { fuel: 20, ore: 8 },
      },
    ],
  },
  {
    id: 'evt_ghost_relay',
    kind: 'anomaly',
    title: 'Earth Ghost Relay',
    sourceName: 'Comms Dish',
    sectorMin: 2,
    summary:
      'An ancient repeater replays three seconds of midnight harbor foghorns and a weather report from before the detonation.',
    choices: [
      {
        id: 'decode_archive',
        label: 'Decode Memory Packet',
        hint: '+15 Cat Happiness, +6 Energy Shards, unlocks log',
        outcomeText:
          'AETHER restores an old seaside lullaby fragment. The ship feels warmer as Mochi curls beside your feet.',
        effect: {
          shard: 6,
          catHappiness: 15,
          unlockLogText:
            'Ghost Relay Fragment: "Clear skies over the eastern bay tonight. Ferry lights steady through dawn."',
        },
      },
      {
        id: 'strip_beacon',
        label: 'Harvest Relay Components',
        hint: '+14 Ore, +10 Crystal',
        outcomeText:
          'You salvage the gold-plated dish core cleanly, boosting your structural materials stock.',
        effect: { ore: 14, crystal: 10 },
      },
    ],
  },
  {
    id: 'evt_distress_solen',
    kind: 'distress',
    title: 'Distress Call: Archivist Solen',
    sourceName: 'Pod Archive-7',
    sectorMin: 2,
    summary:
      '"Attention vessel! I’m preserving three extinct bird songs and two dozen soil cultures inside Pod Archive-7. Oxygen scrubbing at 19%!"',
    choices: [
      {
        id: 'share_o2',
        label: 'Divert Oxygen & Share Seeds',
        hint: '-20 Oxygen, +12 Crystal, +6 Seeds, +20 Hull repair tip',
        outcomeText:
          'Solen stabilizes the pod scrubber and transmits rare botanical seed capsules plus reinforcement seal diagrams.',
        effect: {
          oxygen: -20,
          crystal: 12,
          seeds: 6,
          hull: 20,
          unlockLogText:
            'Distress Log — Archivist Solen: "Keep the greenhouse glowing. Something out there remembers green."',
        },
      },
      {
        id: 'tow_beacon',
        label: 'Anchor Beacon & Leave Cache',
        hint: '+16 Fuel, +6 Energy Shards',
        outcomeText:
          'You lock the pod into a safe high orbit and claim an abandoned booster pack from its outer rack.',
        effect: { fuel: 16, shard: 6 },
      },
    ],
  },
  {
    id: 'evt_biolume_cloud',
    kind: 'anomaly',
    title: 'Bioluminescent Spore Wake',
    sourceName: 'Bridge Viewport',
    sectorMin: 1,
    summary:
      'Emerald plankton-like spores swirl across the cockpit glass, drifting harmlessly between star lanes.',
    choices: [
      {
        id: 'filter_spores',
        label: 'Filter Into Hydroponics',
        hint: '+4 Seeds, +15 Oxygen',
        outcomeText:
          'The spores boost air scrubbers immediately and leave four viable alien seed pods inside the intake trap.',
        effect: { seeds: 4, oxygen: 15 },
      },
      {
        id: 'watch_drift',
        label: 'Dim Lights & Watch',
        hint: '+18 Cat Happiness, +6 Fuel (coolant rest)',
        outcomeText:
          'You kill the deck lamps and let emerald dust paint the walls. Mochi paws happily at the drifting specks while thrusters recharge.',
        effect: { catHappiness: 18, fuel: 6 },
      },
    ],
  },
];

export const OPTIONAL_QUESTS: Record<string, QuestState> = {
  q_distress_lin: {
    id: 'q_distress_lin',
    title: 'Botanist’s Beacon',
    giver: 'Dr. Lin Wei',
    category: 'distress',
    summary:
      'Support skiff Willow-2 by gathering wild plant samples, planting a seed in Hydroponics, and deploying a surface beacon.',
    currentStageIndex: 0,
    status: 'active',
    stages: [
      {
        id: 'lin_1',
        title: 'Gather Alien Flora',
        description: 'Harvest 2 wild plants on any planet surface.',
        objectiveType: 'harvest_flora',
        target: 2,
        progress: 0,
      },
      {
        id: 'lin_2',
        title: 'Seed New Growth',
        description: 'Plant 1 seed inside Hydroponics.',
        objectiveType: 'plant_seed',
        target: 1,
        progress: 0,
      },
      {
        id: 'lin_3',
        title: 'Anchor Relay Beacon',
        description: 'Deploy 1 surface beacon on any planet.',
        objectiveType: 'deploy_beacon',
        target: 1,
        progress: 0,
      },
    ],
    reward: {
      seeds: 6,
      crystal: 14,
      fuel: 25,
      catHappiness: 15,
      unlockLogText:
        'Mission Complete — Botanist’s Beacon: Dr. Lin’s cryo-moss pod locked onto your surface relay and confirmed thriving cultures.',
    },
  },
  q_distress_kaito: {
    id: 'q_distress_kaito',
    title: 'Ark Fleet Relay',
    giver: 'Engineer Kaito Mori',
    category: 'distress',
    summary:
      'Collect structural ore and crystal, then construct a new expansion module aboard Ark-7 to boost fleet signal range.',
    currentStageIndex: 0,
    status: 'active',
    stages: [
      {
        id: 'kaito_1',
        title: 'Harvest Raw Ore',
        description: 'Gather 6 Ore charges from planet surfaces.',
        objectiveType: 'harvest_ore',
        target: 6,
        progress: 0,
      },
      {
        id: 'kaito_2',
        title: 'Expand Ark-7',
        description: 'Build any new room module aboard the ship.',
        objectiveType: 'build_room',
        target: 1,
        progress: 0,
      },
    ],
    reward: {
      ore: 18,
      crystal: 12,
      shard: 10,
      hull: 30,
      unlockLogText:
        'Mission Complete — Ark Fleet Relay: Kaito confirmed your expanded bulkhead harmonics cleared Sector drift interference.',
    },
  },
};

export function createInitialEventState(): EventState {
  const starterQuests: QuestState[] = [
    {
      id: 'q_first_horizon',
      title: 'First Horizon Survey',
      giver: 'AETHER Command',
      category: 'story',
      summary:
        'Prepare Ark-7 for deep-space traversal by scanning nearby worlds, landing on a surface, and bringing back core materials.',
      currentStageIndex: 0,
      status: 'active',
      stages: [
        {
          id: 'fh_1',
          title: 'Scan a World',
          description: 'Use the Bridge Star Map to scan 2 planets.',
          objectiveType: 'scan_planet',
          target: 2,
          progress: 0,
        },
        {
          id: 'fh_2',
          title: 'Boots on Foreign Soil',
          description: 'Land on 1 planet surface.',
          objectiveType: 'land_planet',
          target: 1,
          progress: 0,
        },
        {
          id: 'fh_3',
          title: 'Gather Survey Ore',
          description: 'Harvest 4 Ore nodes on a planet surface.',
          objectiveType: 'harvest_ore',
          target: 4,
          progress: 0,
        },
      ],
      reward: {
        ore: 14,
        crystal: 10,
        shard: 5,
        fuel: 20,
        unlockLogText:
          'Survey Complete — First Horizon: Initial telemetry confirmed Ark-7 suits and harvesting tools operate within nominal specs.',
      },
    },
    {
      id: 'q_living_archive',
      title: 'Living Archive',
      giver: 'Xenobiology Protocol',
      category: 'survey',
      summary:
        'Document alien fauna across planets and establish safe-zone beacons so Ark-7 can map a permanent homeworld.',
      currentStageIndex: 0,
      status: 'active',
      stages: [
        {
          id: 'la_1',
          title: 'Catalog Alien Life',
          description: 'Scan 2 alien creatures on planetary surfaces.',
          objectiveType: 'scan_species',
          target: 2,
          progress: 0,
        },
        {
          id: 'la_2',
          title: 'Deploy Safe Beacon',
          description: 'Place 1 outpost beacon on any surface.',
          objectiveType: 'deploy_beacon',
          target: 1,
          progress: 0,
        },
        {
          id: 'la_3',
          title: 'Crystal Harvest',
          description: 'Mine 4 Crystal charges to calibrate sensors.',
          objectiveType: 'harvest_crystal',
          target: 4,
          progress: 0,
        },
      ],
      reward: {
        crystal: 16,
        shard: 8,
        seeds: 4,
        catHappiness: 12,
        unlockLogText:
          'Archive Complete — Living Archive: Xenobiology matrix calibrated for Sector 2 & 3 planetary biomes.',
      },
    },
    {
      id: 'q_signal_beyond',
      title: 'Signal Beyond the Drift',
      giver: 'Bridge Long-Range Array',
      category: 'story',
      summary:
        'Resolve deep-space encounters, expand your ship, and push Ark-7 into Sector 3 where the faintest homeworld echo originates.',
      currentStageIndex: 0,
      status: 'active',
      stages: [
        {
          id: 'sb_1',
          title: 'Answer the Void',
          description: 'Resolve 2 Space Anomalies or Distress Calls.',
          objectiveType: 'resolve_event',
          target: 2,
          progress: 0,
        },
        {
          id: 'sb_2',
          title: 'Expand the Keel',
          description: 'Construct 2 new ship modules.',
          objectiveType: 'build_room',
          target: 2,
          progress: 0,
        },
        {
          id: 'sb_3',
          title: 'Reach Sector 3',
          description: 'Warp to any planet inside Sector 3.',
          objectiveType: 'reach_sector',
          target: 1,
          progress: 0,
        },
      ],
      reward: {
        fuel: 40,
        shard: 14,
        hull: 40,
        unlockLogText:
          'Deep-Space Signal Resolved: Homeworld beacon triangulation unlocked across all Ark-7 modules.',
      },
    },
  ];

  return {
    activeEvent: null,
    pendingCount: 0,
    resolvedIds: [],
    eventHistory: [],
    quests: starterQuests,
    warpSinceLastEvent: 0,
  };
}

export function pickRandomEvent(
  sector: 1 | 2 | 3,
  state: EventState,
  rand: () => number
): SpaceEvent | null {
  const unseen = SPACE_EVENTS.filter(
    (e) => e.sectorMin <= sector && !state.resolvedIds.includes(e.id)
  );
  if (unseen.length > 0) {
    return pick(unseen, rand);
  }
  const pool = SPACE_EVENTS.filter((e) => e.sectorMin <= sector);
  return pool.length > 0 ? pick(pool, rand) : null;
}

export function advanceQuestProgress(
  state: EventState,
  objectiveType: QuestObjectiveType,
  amount = 1
): { completedStageTitle: string | null; readyQuestTitle: string | null } {
  let completedStageTitle: string | null = null;
  let readyQuestTitle: string | null = null;

  for (const quest of state.quests) {
    if (quest.status !== 'active') continue;
    const stage = quest.stages[quest.currentStageIndex];
    if (!stage || stage.objectiveType !== objectiveType) continue;

    stage.progress = Math.min(stage.target, stage.progress + amount);
    if (stage.progress >= stage.target) {
      completedStageTitle = stage.title;
      if (quest.currentStageIndex + 1 < quest.stages.length) {
        quest.currentStageIndex += 1;
      } else {
        quest.status = 'ready_to_claim';
        readyQuestTitle = quest.title;
      }
    }
  }

  return { completedStageTitle, readyQuestTitle };
}

export function addOptionalQuest(state: EventState, questId: string): boolean {
  const template = OPTIONAL_QUESTS[questId];
  if (!template) return false;
  if (state.quests.some((q) => q.id === questId)) return false;
  state.quests.push(JSON.parse(JSON.stringify(template)) as QuestState);
  return true;
}
