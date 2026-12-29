export type WeaponId = 'pulse' | 'shotgun' | 'rail' | 'arc' | 'blade';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  cost: number;
  damage: number;
  cooldown: number;
  range: number;
  color: string;
  glow: string;
  description: string;
  kind: 'beam' | 'spread' | 'pierce' | 'chain' | 'slash';
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'pulse',
    name: 'Pulse Rifle',
    shortName: 'PULSE',
    cost: 0,
    damage: 1.2,
    cooldown: 0.24,
    range: 360,
    color: '#38bdf8',
    glow: '#7dd3fc',
    description: 'Rapid balanced energy bolts with crisp accuracy.',
    kind: 'beam',
  },
  {
    id: 'shotgun',
    name: 'Plasma Scatter',
    shortName: 'PLASMA',
    cost: 35,
    damage: 2.2,
    cooldown: 0.44,
    range: 250,
    color: '#f59e0b',
    glow: '#fde68a',
    description: 'Wide 3-bolt plasma blast that shreds close targets.',
    kind: 'spread',
  },
  {
    id: 'rail',
    name: 'Rail Lance',
    shortName: 'RAIL',
    cost: 70,
    damage: 3.4,
    cooldown: 0.62,
    range: 520,
    color: '#a855f7',
    glow: '#e9d5ff',
    description: 'High-velocity piercing beam that hits every foe in line.',
    kind: 'pierce',
  },
  {
    id: 'arc',
    name: 'Arc Tesla',
    shortName: 'ARC',
    cost: 100,
    damage: 1.8,
    cooldown: 0.36,
    range: 340,
    color: '#2dd4bf',
    glow: '#99f6e4',
    description: 'Chain lightning that jumps across nearby enemies.',
    kind: 'chain',
  },
  {
    id: 'blade',
    name: 'Nova Blade',
    shortName: 'NOVA',
    cost: 130,
    damage: 4.0,
    cooldown: 0.34,
    range: 185,
    color: '#fb7185',
    glow: '#fecdd3',
    description: 'Sweeping crimson energy glaive with shockwave slash.',
    kind: 'slash',
  },
];

export const getWeaponById = (id: WeaponId | string | undefined): WeaponDef =>
  WEAPONS.find((w) => w.id === id) || WEAPONS[0];
