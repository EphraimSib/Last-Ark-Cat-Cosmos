/** Upgradable starship weapons and systems purchased at Docking Stations. */
const STORE = 'lastark-ship-upgrades';

export type ShipUpgradeId = 'laser' | 'plasma' | 'shield' | 'thruster' | 'hull' | 'cargo';

export interface ShipUpgrades {
  laser: number;
  plasma: number;
  shield: number;
  thruster: number;
  hull: number;
  cargo: number;
}

export interface ShipUpgradeDef {
  id: ShipUpgradeId;
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  stepCost: number;
  statLabel: (level: number) => string;
}

export const SHIP_UPGRADE_DEFS: ShipUpgradeDef[] = [
  {
    id: 'laser',
    name: 'Pulse Lasers',
    desc: 'Boosts twin laser damage & fire rate',
    maxLevel: 6,
    baseCost: 35,
    stepCost: 35,
    statLabel: (l) => `DMG +${(l - 1) * 35}% · RoF +${(l - 1) * 10}%`,
  },
  {
    id: 'plasma',
    name: 'Plasma Cannon',
    desc: 'Heavy blast damage & lower energy drain',
    maxLevel: 6,
    baseCost: 45,
    stepCost: 40,
    statLabel: (l) => `DMG ${42 + (l - 1) * 16} · Drain -${(l - 1) * 2}`,
  },
  {
    id: 'shield',
    name: 'Shield Matrix',
    desc: 'Expands max shields & faster recharge',
    maxLevel: 6,
    baseCost: 40,
    stepCost: 38,
    statLabel: (l) => `SHD +${(l - 1) * 35} · Regen +${(l - 1) * 3}/s`,
  },
  {
    id: 'thruster',
    name: 'Ion Thrusters',
    desc: 'Higher cruise/boost speed & quick boost regen',
    maxLevel: 6,
    baseCost: 30,
    stepCost: 30,
    statLabel: (l) => `SPD +${(l - 1) * 10}% · Boost +${(l - 1) * 5}/s`,
  },
  {
    id: 'hull',
    name: 'Titanium Hull',
    desc: 'Reduces incoming space damage & armor rating',
    maxLevel: 6,
    baseCost: 40,
    stepCost: 35,
    statLabel: (l) => `Armor -${(l - 1) * 10}% DMG`,
  },
  {
    id: 'cargo',
    name: 'Tractor Magnet',
    desc: 'Wider pickup radius & bonus crystal loot',
    maxLevel: 6,
    baseCost: 25,
    stepCost: 28,
    statLabel: (l) => `Range ${85 + (l - 1) * 35}m · Loot +${l - 1}`,
  },
];

const DEFAULT_UPGRADES: ShipUpgrades = {
  laser: 1,
  plasma: 1,
  shield: 1,
  thruster: 1,
  hull: 1,
  cargo: 1,
};

let cache: ShipUpgrades | null = null;

export function loadShipUpgrades(): ShipUpgrades {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (raw) {
      cache = {
        laser: clampLvl(raw.laser),
        plasma: clampLvl(raw.plasma),
        shield: clampLvl(raw.shield),
        thruster: clampLvl(raw.thruster),
        hull: clampLvl(raw.hull),
        cargo: clampLvl(raw.cargo),
      };
      return cache;
    }
  } catch {
    /* ignore */
  }
  cache = { ...DEFAULT_UPGRADES };
  return cache;
}

function clampLvl(v: unknown): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : 1;
  return Math.max(1, Math.min(6, n));
}

export function saveShipUpgrades(u: ShipUpgrades): void {
  cache = { ...u };
  try {
    localStorage.setItem(STORE, JSON.stringify(cache));
  } catch {
    /* ignore */
  }
}

export function getShipUpgradeCost(def: ShipUpgradeDef, level: number): number {
  return def.baseCost + (level - 1) * def.stepCost;
}

export function getShipUpgradeBonuses() {
  const u = loadShipUpgrades();
  return {
    laserDmgMult: 1 + (u.laser - 1) * 0.35,
    laserFireRateMult: Math.max(0.5, 1 - (u.laser - 1) * 0.1),
    plasmaDmgBonus: (u.plasma - 1) * 16,
    plasmaCost: Math.max(14, 26 - (u.plasma - 1) * 2),
    shieldBonus: (u.shield - 1) * 35,
    shieldRegenBonus: (u.shield - 1) * 3,
    speedBonus: (u.thruster - 1) * 0.1,
    boostRegenBonus: (u.thruster - 1) * 5,
    hullDmgTakenMult: Math.max(0.5, 1 - (u.hull - 1) * 0.1),
    pickupRange: 85 + (u.cargo - 1) * 35,
    lootBonus: u.cargo - 1,
  };
}
