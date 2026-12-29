/** Named Universes / Galaxies with distinct cosmic palettes and war flavors. */

export interface UniverseTheme {
  number: number;
  name: string;
  tagline: string;
  bgInner: string;
  bgMid: string;
  bgOuter: string;
  nebulaTint: string;
  accent: string;
  enemyPrefix: string;
}

const UNIVERSE_THEMES: Omit<UniverseTheme, 'number'>[] = [
  {
    name: 'Helios Prime',
    tagline: 'Frontier sectors of the Last Ark',
    bgInner: '#0f2347',
    bgMid: '#081229',
    bgOuter: '#040814',
    nebulaTint: '#38bdf8',
    accent: '#60a5fa',
    enemyPrefix: 'Corsair',
  },
  {
    name: 'Crimson Veil',
    tagline: 'Blood-nebula war zone ruled by Dreadnoughts',
    bgInner: '#3b101e',
    bgMid: '#1c0914',
    bgOuter: '#090309',
    nebulaTint: '#f43f5e',
    accent: '#fb7185',
    enemyPrefix: 'Bloodfang',
  },
  {
    name: 'Emerald Rift',
    tagline: 'Bioluminescent void teeming with alien life',
    bgInner: '#0d362d',
    bgMid: '#071c19',
    bgOuter: '#030b0a',
    nebulaTint: '#10b981',
    accent: '#34d399',
    enemyPrefix: 'Viper',
  },
  {
    name: 'Obsidian Abyss',
    tagline: 'Dark matter expanse with relentless raiders',
    bgInner: '#1e1633',
    bgMid: '#0f0b1d',
    bgOuter: '#040308',
    nebulaTint: '#a855f7',
    accent: '#c084fc',
    enemyPrefix: 'Reaper',
  },
  {
    name: 'Solaris Halo',
    tagline: 'Gilded supergiant dust clouds & rich crystals',
    bgInner: '#3b280e',
    bgMid: '#1d1407',
    bgOuter: '#0a0602',
    nebulaTint: '#f59e0b',
    accent: '#fbbf24',
    enemyPrefix: 'Sunburn',
  },
  {
    name: 'Aether Crown',
    tagline: 'Ancient beacon network of lost civilizations',
    bgInner: '#102e44',
    bgMid: '#091826',
    bgOuter: '#03080e',
    nebulaTint: '#22d3ee',
    accent: '#67e8f9',
    enemyPrefix: 'Specter',
  },
  {
    name: 'Void Tempest',
    tagline: 'Plasma stormfront of endless fleet wars',
    bgInner: '#2e143b',
    bgMid: '#14091f',
    bgOuter: '#06020b',
    nebulaTint: '#ec4899',
    accent: '#f472b6',
    enemyPrefix: 'Stormclaw',
  },
  {
    name: 'Azure Bastion',
    tagline: 'Fortified allied frontier under siege',
    bgInner: '#112a52',
    bgMid: '#0a1630',
    bgOuter: '#030712',
    nebulaTint: '#3b82f6',
    accent: '#93c5fd',
    enemyPrefix: 'Ironclad',
  },
  {
    name: 'Gilded Nebula',
    tagline: 'Precious ore graveyards & outlaw warlords',
    bgInner: '#382210',
    bgMid: '#1b1108',
    bgOuter: '#090502',
    nebulaTint: '#fb923c',
    accent: '#fdba74',
    enemyPrefix: 'Dusk',
  },
  {
    name: 'Omega Expanse',
    tagline: 'Outer edge of charted space',
    bgInner: '#1d2738',
    bgMid: '#0e1420',
    bgOuter: '#04060b',
    nebulaTint: '#e2e8f0',
    accent: '#cbd5e1',
    enemyPrefix: 'Omega',
  },
];

export function getUniverseTheme(galaxySeed: number): UniverseTheme {
  const num = Math.max(1, Math.floor((galaxySeed - 74209) / 1000) + 1);
  const idx = (num - 1) % UNIVERSE_THEMES.length;
  const base = UNIVERSE_THEMES[idx];
  return {
    ...base,
    number: num,
    name: num <= UNIVERSE_THEMES.length ? base.name : `${base.name} ${Math.ceil(num / UNIVERSE_THEMES.length)}`,
  };
}
