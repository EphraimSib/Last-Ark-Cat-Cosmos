import type { WeaponId } from '../weapons';
import { getWeaponById } from '../weapons';

export interface ArmorVisual {
  name: string;
  key: 'vanguard' | 'manta' | 'lunar' | 'nomad' | 'recon';
  swatch: string;
  accent: string;
  tagline: string;
}

export const ARMOR_VISUALS: ArmorVisual[] = [
  {
    name: 'Vanguard 00',
    key: 'vanguard',
    swatch: '#d7dce3',
    accent: '#f59e0b',
    tagline: 'Heavy white mech armor · Red cyclops optic',
  },
  {
    name: 'Manta Bio-Suit',
    key: 'manta',
    swatch: '#cfc9e8',
    accent: '#d946ef',
    tagline: 'Sculpted lavender crest · Magenta optics',
  },
  {
    name: 'Lunar Chrome',
    key: 'lunar',
    swatch: '#1f2329',
    accent: '#f8fafc',
    tagline: 'Obsidian & chrome · Crescent energy rings',
  },
  {
    name: 'Shadow Nomad',
    key: 'nomad',
    swatch: '#3b3736',
    accent: '#ef4444',
    tagline: 'Hooded tactical cloak · Ribbed war mask',
  },
  {
    name: 'Recon Cyborg',
    key: 'recon',
    swatch: '#b8bec7',
    accent: '#e2e8f0',
    tagline: 'Carbon-hex undersuit · Matte silver plates',
  },
];

function drawWeapon3D(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  x: number,
  y: number,
  recoil = 0,
  flash = 0,
  time = 0
): void {
  const def = getWeaponById(weaponId);
  ctx.save();
  ctx.translate(x - recoil * 6, y);

  // Subtle weapon glow
  ctx.shadowColor = def.color;
  ctx.shadowBlur = flash > 0 ? 14 : 4;

  if (weaponId === 'blade') {
    // Hilt
    const hiltGrad = ctx.createLinearGradient(0, -4, 0, 5);
    hiltGrad.addColorStop(0, '#475569');
    hiltGrad.addColorStop(0.5, '#e2e8f0');
    hiltGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = hiltGrad;
    ctx.beginPath();
    ctx.roundRect(-8, -3, 14, 6, 2);
    ctx.fill();

    // Glowing plasma crescent blade
    const bladeGrad = ctx.createLinearGradient(4, 0, 34, 0);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.35, def.glow);
    bladeGrad.addColorStop(1, def.color);
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(5, -2.5);
    ctx.quadraticCurveTo(22, -6 - Math.sin(time * 8) * 1.5, 36, 0);
    ctx.quadraticCurveTo(20, 4, 5, 2.5);
    ctx.closePath();
    ctx.fill();
  } else if (weaponId === 'shotgun') {
    // Bulky amber plasma scatter cannon
    const bodyGrad = ctx.createLinearGradient(0, -6, 0, 6);
    bodyGrad.addColorStop(0, '#64748b');
    bodyGrad.addColorStop(0.45, '#e2e8f0');
    bodyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-7, -5, 23, 10, 2);
    ctx.fill();
    // Dual flared barrel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(14, -4.5, 9, 9);
    ctx.fillStyle = def.color;
    ctx.fillRect(4, -3, 9, 2.5);
    ctx.fillRect(16, -2.5, 5, 5);
  } else if (weaponId === 'rail') {
    // Long split magnetic rail lance
    const bodyGrad = ctx.createLinearGradient(0, -5, 0, 5);
    bodyGrad.addColorStop(0, '#475569');
    bodyGrad.addColorStop(0.4, '#cbd5e1');
    bodyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-8, -4.5, 16, 9, 2);
    ctx.fill();
    // Top & bottom rails
    ctx.fillStyle = '#334155';
    ctx.fillRect(7, -4.5, 24, 2.5);
    ctx.fillRect(7, 2, 24, 2.5);
    // Glowing violet rail core
    ctx.fillStyle = def.glow;
    ctx.fillRect(7, -1.6, 22, 3.2);
    // Floating coil rings
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(12, -5.2, 2, 10.4);
    ctx.fillRect(21, -5.2, 2, 10.4);
  } else if (weaponId === 'arc') {
    // Twin-prong Tesla carbine
    const bodyGrad = ctx.createLinearGradient(0, -5, 0, 5);
    bodyGrad.addColorStop(0, '#334155');
    bodyGrad.addColorStop(0.45, '#d1fae5');
    bodyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-7, -4, 18, 8, 2);
    ctx.fill();
    // Energy coil orb
    ctx.fillStyle = def.glow;
    ctx.beginPath();
    ctx.arc(14, 0, 3.8 + Math.sin(time * 16) * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Prongs
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, -3.5);
    ctx.lineTo(25, -5.5);
    ctx.moveTo(11, 3.5);
    ctx.lineTo(25, 5.5);
    ctx.stroke();
  } else {
    // Sleek white/slate Pulse Rifle
    const bodyGrad = ctx.createLinearGradient(0, -4, 0, 5);
    bodyGrad.addColorStop(0, '#f8fafc');
    bodyGrad.addColorStop(0.5, '#94a3b8');
    bodyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-7, -4, 24, 7.5, 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(15, -2.5, 9, 4.5);
    ctx.fillStyle = def.color;
    ctx.fillRect(4, -2.5, 10, 2);
  }

  // Muzzle flash bloom
  if (flash > 0.05) {
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = Math.min(1, flash);
    const fx = weaponId === 'rail' ? 31 : weaponId === 'blade' ? 34 : 25;
    ctx.beginPath();
    ctx.arc(fx, 0, 5 + flash * 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(fx, 0, 9 + flash * 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export interface Player3DOptions {
  outfitIndex: number;
  weaponId: WeaponId;
  facing: 1 | -1;
  walkPhase: number;
  hitFlash?: number;
  headlamp?: boolean;
  recoil?: number;
  muzzleFlash?: number;
  time?: number;
  scale?: number;
  yawOffset?: number;
}

/**
 * Draws a high-detail volumetric 3D-shaded pilot in one of the 5 user-supplied armor suits.
 * Origin (x, y) is centered at the player's feet.
 */
export function drawPlayer3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: Player3DOptions
): void {
  const idx = Math.max(0, Math.min(ARMOR_VISUALS.length - 1, opts.outfitIndex | 0));
  const armor = ARMOR_VISUALS[idx].key;
  const time = opts.time ?? performance.now() * 0.001;
  const scale = opts.scale ?? 1;
  const walking = Math.abs(Math.sin(opts.walkPhase)) > 0.04;
  const bob = walking ? Math.abs(Math.sin(opts.walkPhase)) * 2.8 : Math.sin(time * 2.6) * 0.9;
  const legSwing = Math.sin(opts.walkPhase) * 6.5;
  const armSwing = Math.sin(opts.walkPhase + Math.PI) * 3;
  const hit = (opts.hitFlash ?? 0) > 0;
  const yaw = opts.yawOffset ?? 0;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  // Soft volumetric ground contact shadow
  const shadowGrad = ctx.createRadialGradient(0, 2, 2, 0, 2, 18);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.52)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const flipScale = opts.facing * (Math.abs(Math.cos(yaw)) < 0.16 ? 0.16 : Math.cos(yaw));
  ctx.scale(flipScale, 1);

  // Headlamp volumetric cone (subtle)
  if (opts.headlamp) {
    const grad = ctx.createLinearGradient(8, -42 - bob, 165, -22);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
    grad.addColorStop(0.6, 'rgba(186, 230, 253, 0.06)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(8, -46 - bob);
    ctx.lineTo(165, -80);
    ctx.lineTo(165, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Palette per armor suit
  const pal =
    armor === 'vanguard'
      ? {
          mainLight: '#f1f5f9',
          mainMid: '#cbd5e1',
          mainDark: '#64748b',
          under: '#1e242c',
          trim: '#f59e0b',
          optic: '#ef4444',
          cable: '#dc2626',
        }
      : armor === 'manta'
      ? {
          mainLight: '#f0ecff',
          mainMid: '#c4b8e6',
          mainDark: '#6d5e99',
          under: '#3f2e6e',
          trim: '#a855f7',
          optic: '#ec4899',
          cable: '#9333ea',
        }
      : armor === 'lunar'
      ? {
          mainLight: '#f8fafc',
          mainMid: '#9aa3ad',
          mainDark: '#3f4752',
          under: '#0d0f13',
          trim: '#f8fafc',
          optic: '#f8fafc',
          cable: '#cbd5e1',
        }
      : armor === 'nomad'
      ? {
          mainLight: '#9f988f',
          mainMid: '#59534e',
          mainDark: '#23201e',
          under: '#181617',
          trim: '#b4a58d',
          optic: '#ef4444',
          cable: '#dc2626',
        }
      : {
          mainLight: '#e2e8f0',
          mainMid: '#9ca3af',
          mainDark: '#4b5563',
          under: '#1f2329',
          trim: '#cbd5e1',
          optic: '#f8fafc',
          cable: '#374151',
        };

  const shade = (l: string, m: string, d: string, x0: number, x1: number) => {
    if (hit) return '#fca5a5';
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, d);
    g.addColorStop(0.35, l);
    g.addColorStop(0.75, m);
    g.addColorStop(1, d);
    return g;
  };

  // Back cape / cloak for Shadow Nomad
  if (armor === 'nomad') {
    const sway = Math.sin(time * 4.5 + opts.walkPhase * 0.5) * 4 + (walking ? 6 : 2);
    const capeGrad = ctx.createLinearGradient(-24, -46, 8, -4);
    capeGrad.addColorStop(0, '#4c4645');
    capeGrad.addColorStop(0.5, '#2b2726');
    capeGrad.addColorStop(1, '#121010');
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(-4, -50 - bob);
    ctx.quadraticCurveTo(-20 - sway * 0.5, -28 - bob * 0.5, -22 - sway, -2);
    ctx.lineTo(-4 - sway * 0.4, -7);
    ctx.lineTo(7, -14);
    ctx.lineTo(9, -36 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Helper to draw a sculpted 3D armored leg
  const drawLeg = (hipX: number, swing: number, isFront: boolean) => {
    const footX = hipX + swing;
    const kneeX = (hipX + footX) * 0.5 + (isFront ? 2 : 0.5);
    const kneeY = -14 - bob * 0.35;

    // Dark undersuit thigh/joint
    ctx.strokeStyle = hit ? '#ef4444' : pal.under;
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, -24 - bob);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, -3);
    ctx.stroke();

    // Red hydraulic cable accents (Vanguard 00 / Nomad)
    if (armor === 'vanguard' || armor === 'nomad') {
      ctx.strokeStyle = pal.cable;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hipX - 2, -24 - bob);
      ctx.lineTo(kneeX - 2.5, kneeY + 1);
      ctx.stroke();
    }

    // Thigh armor plate
    ctx.fillStyle = shade(pal.mainLight, pal.mainMid, pal.mainDark, hipX - 5, hipX + 5);
    ctx.beginPath();
    ctx.moveTo(hipX - 4.5, -24 - bob);
    ctx.lineTo(hipX + 5, -23 - bob);
    ctx.lineTo(kneeX + 4, kneeY - 1);
    ctx.lineTo(kneeX - 4, kneeY - 1);
    ctx.closePath();
    ctx.fill();

    // Shin armor plate
    ctx.fillStyle = shade(pal.mainLight, pal.mainMid, pal.mainDark, kneeX - 5, footX + 5);
    ctx.beginPath();
    ctx.moveTo(kneeX - 3.8, kneeY);
    ctx.lineTo(kneeX + 4.2, kneeY);
    ctx.lineTo(footX + 3.8, -4);
    ctx.lineTo(footX - 3.5, -4);
    ctx.closePath();
    ctx.fill();

    // Knee glow / trim accent
    if (armor === 'vanguard') {
      ctx.fillStyle = pal.trim;
      ctx.fillRect(kneeX - 2.5, kneeY + 4, 6, 2.5);
    } else if (armor === 'lunar') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#e0f2fe';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(kneeX + 1, kneeY + 2, 3, -0.6, Math.PI * 1.1);
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (armor === 'nomad') {
      ctx.fillStyle = pal.optic;
      ctx.fillRect(kneeX + 1, kneeY - 2, 2, 5);
    } else if (armor === 'manta') {
      ctx.fillStyle = pal.trim;
      ctx.fillRect(kneeX - 1.5, kneeY + 1, 3.5, 4);
    }

    // Boot
    ctx.fillStyle = armor === 'lunar' ? '#cbd5e1' : pal.mainDark;
    ctx.beginPath();
    ctx.roundRect(footX - 4, -5.5, 11, 5.5, [2, 3, 1, 1]);
    ctx.fill();
  };

  // Back leg
  drawLeg(-3.5, -legSwing * 0.85, false);

  // Back arm subtle
  ctx.fillStyle = hit ? '#ef4444' : pal.under;
  ctx.beginPath();
  ctx.roundRect(-8, -38 - bob + armSwing * 0.3, 6, 15, 3);
  ctx.fill();

  // Front leg
  drawLeg(2.5, legSwing * 0.85, true);

  // Torso undersuit waist
  ctx.fillStyle = hit ? '#ef4444' : pal.under;
  ctx.beginPath();
  ctx.roundRect(-7, -30 - bob, 14, 10, 2);
  ctx.fill();

  // Sculpted 3D torso armor chestplate
  if (armor === 'lunar') {
    // Broad black V-taper torso with chrome side panels & glowing chest slit
    ctx.fillStyle = hit ? '#fca5a5' : '#111418';
    ctx.beginPath();
    ctx.moveTo(-10, -44 - bob);
    ctx.lineTo(10, -44 - bob);
    ctx.lineTo(7, -25 - bob);
    ctx.lineTo(-7, -25 - bob);
    ctx.closePath();
    ctx.fill();
    // Chrome ribs
    ctx.fillStyle = shade('#ffffff', '#9aa3ad', '#475569', -10, 10);
    ctx.beginPath();
    ctx.moveTo(-10, -44 - bob);
    ctx.lineTo(-4, -44 - bob);
    ctx.lineTo(-6, -29 - bob);
    ctx.lineTo(-9, -31 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -44 - bob);
    ctx.lineTo(10, -44 - bob);
    ctx.lineTo(8.5, -31 - bob);
    ctx.lineTo(6, -29 - bob);
    ctx.closePath();
    ctx.fill();
    // Glowing white chest slit
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#bae6fd';
    ctx.shadowBlur = 7;
    ctx.fillRect(1, -41 - bob, 2.5, 6);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = shade(pal.mainLight, pal.mainMid, pal.mainDark, -11, 11);
    ctx.beginPath();
    ctx.moveTo(-10.5, -43 - bob);
    ctx.lineTo(10.5, -43 - bob);
    ctx.lineTo(8, -28 - bob);
    ctx.lineTo(-7.5, -28 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Chest armor bevel highlight
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.beginPath();
    ctx.moveTo(-7, -42 - bob);
    ctx.lineTo(8, -42 - bob);
    ctx.lineTo(6, -36 - bob);
    ctx.lineTo(-5, -36 - bob);
    ctx.closePath();
    ctx.fill();
  }

  // Armor-specific chest trims
  if (armor === 'vanguard') {
    // Amber collar chevrons
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, -42 - bob);
    ctx.lineTo(0, -37 - bob);
    ctx.lineTo(8, -42 - bob);
    ctx.stroke();
    // Iconic "00" chest stencil
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 5.5px "IBM Plex Mono", monospace';
    ctx.fillText('00', 1.5, -34.5 - bob);
    // Amber hip tabs
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-7, -28 - bob, 4, 2);
  } else if (armor === 'manta') {
    ctx.strokeStyle = '#7e22ce';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -36 - bob);
    ctx.lineTo(0, -32 - bob);
    ctx.lineTo(8, -36 - bob);
    ctx.stroke();
  } else if (armor === 'nomad') {
    // Utility belt with armored pouches
    ctx.fillStyle = '#6f6659';
    ctx.fillRect(-8.5, -28.5 - bob, 17, 4.5);
    ctx.fillStyle = '#b4a58d';
    ctx.fillRect(-5, -28 - bob, 4, 3.5);
    ctx.fillRect(2, -28 - bob, 4, 3.5);
    // Draped front cloak mantle
    ctx.fillStyle = '#3f3a39';
    ctx.beginPath();
    ctx.moveTo(-11, -46 - bob);
    ctx.lineTo(10, -45 - bob);
    ctx.lineTo(7, -37 - bob);
    ctx.lineTo(-12, -33 - bob);
    ctx.closePath();
    ctx.fill();
  }

  // Heavy 3D Pauldron / Shoulder Plate
  const shW = armor === 'vanguard' ? 9 : armor === 'manta' ? 7.5 : 7;
  ctx.fillStyle = shade(pal.mainLight, pal.mainMid, pal.mainDark, -9, 3);
  ctx.beginPath();
  ctx.roundRect(-8, -45 - bob, shW + 3, 9, [4, 4, 2, 2]);
  ctx.fill();
  if (armor === 'vanguard') {
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-7, -37.5 - bob, 9, 2);
  } else if (armor === 'lunar') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#e0f2fe';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.arc(-2.5, -40 - bob, 3.6, 0.3, Math.PI * 1.45);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Head / Helmet
  const hy = -51 - bob;
  if (armor === 'vanguard') {
    // Rounded white mech helmet with glowing red cyclops eye
    ctx.fillStyle = shade(pal.mainLight, pal.mainMid, pal.mainDark, -9, 9);
    ctx.beginPath();
    ctx.arc(0.5, hy, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e242c';
    ctx.beginPath();
    ctx.roundRect(1, hy - 4, 7.5, 8.5, 3);
    ctx.fill();
    ctx.fillStyle = '#ff1f45';
    ctx.shadowColor = '#ff1f45';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(5, hy - 0.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (armor === 'manta') {
    // Signature wide manta-ray crest helmet + magenta eyes
    ctx.fillStyle = shade('#f5f3ff', '#c4b8e6', '#5b4b8a', -13, 13);
    ctx.beginPath();
    ctx.moveTo(-12, hy - 4);
    ctx.quadraticCurveTo(0, hy - 14, 13, hy - 4);
    ctx.lineTo(7, hy + 8);
    ctx.lineTo(-4, hy + 8);
    ctx.closePath();
    ctx.fill();
    // Violet face mask
    ctx.fillStyle = '#7e22ce';
    ctx.beginPath();
    ctx.moveTo(0, hy - 2);
    ctx.lineTo(10, hy - 2);
    ctx.lineTo(6.5, hy + 7.5);
    ctx.lineTo(0, hy + 6);
    ctx.closePath();
    ctx.fill();
    // Glowing magenta eyes
    ctx.fillStyle = '#f0abfc';
    ctx.shadowColor = '#e879f9';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.ellipse(5.8, hy - 1.5, 3.2, 1.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (armor === 'lunar') {
    // Unhelmeted pilot head: dark skin, short white hair, glowing white eyes
    ctx.fillStyle = '#4a3326';
    ctx.beginPath();
    ctx.arc(1, hy + 0.5, 8.2, 0, Math.PI * 2);
    ctx.fill();
    // White cropped hair
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.arc(0, hy - 2.2, 8.1, Math.PI * 0.95, Math.PI * 2.08);
    ctx.fill();
    // Glowing white eye
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#e0f2fe';
    ctx.shadowBlur = 7;
    ctx.fillRect(3.8, hy - 1, 3.6, 1.8);
    ctx.shadowBlur = 0;
    // High chrome collar
    ctx.fillStyle = shade('#ffffff', '#9aa3ad', '#475569', -7, 8);
    ctx.fillRect(-5, hy + 6, 11, 4);
  } else if (armor === 'nomad') {
    // Dark tactical hood + ribbed war mask
    ctx.fillStyle = '#332f2e';
    ctx.beginPath();
    ctx.arc(0, hy - 1, 10.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#121010';
    ctx.beginPath();
    ctx.arc(2.5, hy, 7.6, 0, Math.PI * 2);
    ctx.fill();
    // Ribbed mask face
    ctx.fillStyle = '#524e4b';
    ctx.beginPath();
    ctx.roundRect(1, hy - 2, 7.5, 8, 2);
    ctx.fill();
    ctx.fillStyle = '#1f1c1b';
    ctx.fillRect(3.5, hy + 1, 1.2, 4);
    ctx.fillRect(5.8, hy + 1, 1.2, 4);
    // Faint optic slit
    ctx.fillStyle = '#f87171';
    ctx.fillRect(4.5, hy - 1, 3, 1);
  } else {
    // Recon Cyborg: sleek sculpted silver visor helmet
    ctx.fillStyle = shade('#f8fafc', '#9ca3af', '#374151', -9, 9);
    ctx.beginPath();
    ctx.ellipse(1, hy, 8.6, 9.6, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(0, hy - 3.5);
    ctx.lineTo(9.5, hy - 1);
    ctx.lineTo(7, hy + 5.5);
    ctx.lineTo(1, hy + 4.5);
    ctx.closePath();
    ctx.fill();
    // Narrow white glowing eye
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = '#bae6fd';
    ctx.shadowBlur = 5;
    ctx.fillRect(4.5, hy - 1.5, 3.8, 1.5);
    ctx.shadowBlur = 0;
  }

  // Front armored weapon arm + held 3D weapon
  const armY = -33 - bob;
  ctx.fillStyle = shade(pal.mainLight, pal.mainMid, pal.mainDark, -6, 8);
  ctx.beginPath();
  ctx.roundRect(-2, armY - 3, 11, 6, 3);
  ctx.fill();

  if (armor === 'lunar') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.shadowColor = '#bae6fd';
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(4, armY, 2.4, 0.4, Math.PI * 1.5);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Draw equipped 3D weapon in front hand
  drawWeapon3D(
    ctx,
    opts.weaponId,
    12,
    armY + 0.5,
    opts.recoil ?? 0,
    opts.muzzleFlash ?? 0,
    time
  );

  ctx.restore();
}

/**
 * Interactive 3D showroom preview for the Workshop Forge & Outfits panel.
 */
export function drawPlayerTurntable3D(
  ctx: CanvasRenderingContext2D,
  outfitIndex: number,
  weaponId: WeaponId,
  width: number,
  height: number,
  time: number,
  yawOffset: number
): void {
  ctx.clearRect(0, 0, width, height);

  // Subtle hangar radial backdrop
  const bg = ctx.createRadialGradient(width * 0.5, height * 0.45, 8, width * 0.5, height * 0.5, width * 0.65);
  bg.addColorStop(0, '#172c54');
  bg.addColorStop(0.6, '#0a1428');
  bg.addColorStop(1, '#040914');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Rotating pedestal rings
  const cx = width * 0.48;
  const cy = height - 22;
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 48, 12, 0, 0, Math.PI * 2);
  ctx.stroke();

  const pedGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 44);
  pedGrad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
  pedGrad.addColorStop(1, 'rgba(15, 23, 42, 0.05)');
  ctx.fillStyle = pedGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 44, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const angle = Math.sin(time * 0.65) * 0.35 + yawOffset;
  drawPlayer3D(ctx, cx, cy - 2, {
    outfitIndex,
    weaponId,
    facing: 1,
    walkPhase: 0,
    time,
    scale: 1.75,
    yawOffset: angle,
    muzzleFlash: 0,
  });

  // Subtle armor name watermark
  const armor = ARMOR_VISUALS[Math.max(0, Math.min(ARMOR_VISUALS.length - 1, outfitIndex))];
  ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
  ctx.font = '600 9px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(armor.name.toUpperCase(), width * 0.5, 14);
  ctx.restore();
}
