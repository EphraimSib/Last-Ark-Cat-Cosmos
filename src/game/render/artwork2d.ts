import type { SpaceBlackHole, SpaceRaider, SpaceWorldState } from '../types';
import {
  drawDockingStation3D,
  drawEnemyShip3D,
  drawShip3D,
} from './ships3d';

export interface ShipPalette {
  hull: string;
  hullDark: string;
  trim: string;
  accent: string;
  cockpit: string;
  glow: string;
  boosters: number;
  label: string;
}

export function getV106ShipPalette(shipId: string): ShipPalette {
  switch (shipId) {
    case 'kestrel':
      return {
        hull: '#f1f5f9',
        hullDark: '#1e293b',
        trim: '#b91c1c',
        accent: '#ef4444',
        cockpit: '#f59e0b',
        glow: '#f97316',
        boosters: 2,
        label: 'KESTREL',
      };
    case 'bulwark':
      return {
        hull: '#7b8c52',
        hullDark: '#3f4a28',
        trim: '#1f2912',
        accent: '#a3b86c',
        cockpit: '#60a5fa',
        glow: '#fbbf24',
        boosters: 4,
        label: 'BULWARK',
      };
    case 'sunlance':
      return {
        hull: '#eab308',
        hullDark: '#854d0e',
        trim: '#18181b',
        accent: '#fef08a',
        cockpit: '#18181b',
        glow: '#facc15',
        boosters: 2,
        label: '07',
      };
    case 'aurora':
      return {
        hull: '#94a3b8',
        hullDark: '#334155',
        trim: '#0f172a',
        accent: '#fb923c',
        cockpit: '#d97706',
        glow: '#fb923c',
        boosters: 4,
        label: 'AURORA',
      };
    case 'nightwing':
    default:
      return {
        hull: '#edf1f5',
        hullDark: '#333a45',
        trim: '#1e293b',
        accent: '#38bdf8',
        cockpit: '#0ea5e9',
        glow: '#38bdf8',
        boosters: 2,
        label: 'ARK-7',
      };
  }
}

function drawHazardBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 2);
  ctx.clip();
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0f172a';
  for (let i = -h; i < w + h; i += 8) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + 4, y);
    ctx.lineTo(x + i + 4 - h, y + h);
    ctx.lineTo(x + i - h, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 3D-shaded spacecraft renderer for all 5 player ships (delegates to ships3d.ts).
 * Oriented along +X axis, centered at (0, 0).
 */
export function drawShipTopDown2D(
  ctx: CanvasRenderingContext2D,
  shipId: string,
  thrust: number,
  time: number,
  hitFlash: boolean,
  boosting: boolean
): void {
  drawShip3D(ctx, shipId, thrust, time, hitFlash, boosting, false);
}

/**
 * Detailed vertical starship lander matching the user's ceramic-white, gunmetal & ice-blue
 * delta starship (Ark-7) — adapts hull palette automatically for all 5 fleet ships.
 * Shows swept delta wings, forward gun/sensor pylons, twin ribbed main engine bells,
 * outer vernier nozzles, central dark spine with glowing blue reactor vents, multi-frame
 * glass canopy, folding landing struts, airlock hatch/ramp, and animated exhaust plumes.
 */
export function drawVerticalLander2D(
  ctx: CanvasRenderingContext2D,
  shipId: string,
  x: number,
  y: number,
  time: number,
  thrust: number,
  legDeploy: number,
  rampDeploy: number,
  entryHeat = 0
): void {
  const pal = getV106ShipPalette(shipId);
  const isArk = shipId === 'nightwing' || !shipId;
  const wingLight = isArk ? '#f1f5f9' : pal.hull;
  const wingMid = isArk ? '#cbd5e1' : pal.hullDark;
  const darkMetal = isArk ? '#1f2937' : pal.trim;
  const ventGlow = isArk ? '#38bdf8' : pal.glow;

  ctx.save();
  ctx.translate(x, y);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(3, 7, 18, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 72 * legDeploy + 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Re-entry plasma cone during upper landing descent
  if (entryHeat > 0.04) {
    const hg = ctx.createRadialGradient(0, 8, 18, 0, 14, 134);
    hg.addColorStop(0, `rgba(254, 240, 138, ${0.78 * entryHeat})`);
    hg.addColorStop(0.42, `rgba(249, 115, 22, ${0.46 * entryHeat})`);
    hg.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(0, 6, 118, 44, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ice-blue / ship-themed thruster exhaust plumes
  if (thrust > 0.02) {
    const drawPlume = (fx: number, fy: number, w: number, h: number, cMid: string) => {
      const flick = 0.86 + Math.sin(time * 42 + fx) * 0.18;
      const len = h * thrust * flick;
      const fg = ctx.createLinearGradient(fx, fy, fx, fy + len);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.2, '#e0f2fe');
      fg.addColorStop(0.5, cMid);
      fg.addColorStop(1, 'rgba(14,165,233,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(fx - w, fy);
      ctx.lineTo(fx, fy + len);
      ctx.lineTo(fx + w, fy);
      ctx.closePath();
      ctx.fill();
    };
    drawPlume(-35, -14, 14, 112, ventGlow);
    drawPlume(35, -14, 14, 112, ventGlow);
    drawPlume(-62, -26, 7, 68, ventGlow);
    drawPlume(62, -26, 7, 68, ventGlow);
    drawPlume(0, -18, 9, 82, '#38bdf8');
  }

  // Folding hydraulic landing struts + foot pads
  const legSpread = 34 + legDeploy * 36;
  const legDrop = -24 + legDeploy * 24;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 34, -44);
    ctx.lineTo(side * legSpread, legDrop);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 22, -32);
    ctx.lineTo(side * (legSpread * 0.8), legDrop - 6);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(side * legSpread - 13, legDrop - 3, 26, 6, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Swept outer ceramic-white delta wings (left & right)
  for (const s of [-1, 1]) {
    const wg = ctx.createLinearGradient(0, -120, s * 116, -42);
    wg.addColorStop(0, wingLight);
    wg.addColorStop(0.65, wingLight);
    wg.addColorStop(1, wingMid);
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(s * 22, -138);
    ctx.lineTo(s * 106, -68);
    ctx.lineTo(s * 106, -46);
    ctx.lineTo(s * 42, -46);
    ctx.lineTo(s * 22, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark gunmetal angled leading edge armor
    ctx.fillStyle = darkMetal;
    ctx.beginPath();
    ctx.moveTo(s * 24, -134);
    ctx.lineTo(s * 104, -68);
    ctx.lineTo(s * 100, -61);
    ctx.lineTo(s * 24, -124);
    ctx.closePath();
    ctx.fill();

    // Squared wingtip cap
    ctx.fillStyle = '#334155';
    ctx.fillRect(s > 0 ? 99 : -106, -69, 7, 23);

    // Trailing-edge glowing ice-blue wing strip
    ctx.fillStyle = ventGlow;
    ctx.fillRect(s > 0 ? 64 : -94, -50, 30, 3.5);

    // Wing vent louvres
    ctx.fillStyle = '#334155';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(s * (78 + i * 3) - 1, -60 + i * 3, 2.5, 4);
    }

    // Forward-pointing wing gun/booster pylon flanking fuselage
    ctx.fillStyle = wingLight;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(s * 62 - 9, -118, 18, 86, 3);
    ctx.fill();
    ctx.stroke();
    // Pylon dark tip spearhead
    ctx.fillStyle = darkMetal;
    ctx.beginPath();
    ctx.moveTo(s * 62 - 6, -118);
    ctx.lineTo(s * 62, -142);
    ctx.lineTo(s * 62 + 6, -118);
    ctx.closePath();
    ctx.fill();
    // Small outer vernier nozzle bell
    ctx.fillStyle = '#1e242e';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(s * 62 - 6, -32);
    ctx.lineTo(s * 62 - 8, -22);
    ctx.lineTo(s * 62 + 8, -22);
    ctx.lineTo(s * 62 + 6, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thick inner rear engine fairing housing
    const fGrad = ctx.createLinearGradient(s * 35 - 16, 0, s * 35 + 16, 0);
    fGrad.addColorStop(0, wingMid);
    fGrad.addColorStop(0.5, wingLight);
    fGrad.addColorStop(1, wingMid);
    ctx.fillStyle = fGrad;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(s * 35 - 17, -110, 34, 80, 5);
    ctx.fill();
    ctx.stroke();
    // Recessed vent bay with blue reactor light
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(s * 35 - 5, -78, 10, 18);
    ctx.fillStyle = ventGlow;
    ctx.fillRect(s * 35 - 2.5, -74, 5, 10);

    // Massive ribbed gunmetal main engine thruster bell
    const nGrad = ctx.createLinearGradient(s * 35 - 14, 0, s * 35 + 14, 0);
    nGrad.addColorStop(0, '#0f172a');
    nGrad.addColorStop(0.42, '#64748b');
    nGrad.addColorStop(0.72, '#1e242e');
    nGrad.addColorStop(1, '#020617');
    ctx.fillStyle = nGrad;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(s * 35 - 11, -30);
    ctx.lineTo(s * 35 - 15, -12);
    ctx.lineTo(s * 35 + 15, -12);
    ctx.lineTo(s * 35 + 11, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Horizontal ribbed rings on thruster bell
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    for (const ry of [-24, -19, -15]) {
      ctx.beginPath();
      ctx.moveTo(s * 35 - 13, ry);
      ctx.lineTo(s * 35 + 13, ry);
      ctx.stroke();
    }
    // Blue thruster collar glow
    ctx.fillStyle = ventGlow;
    ctx.fillRect(s * 35 - 8, -32, 16, 3);
  }

  // Main vertical ceramic-white spearhead fuselage core
  const bodyGrad = ctx.createLinearGradient(-28, 0, 28, 0);
  bodyGrad.addColorStop(0, wingMid);
  bodyGrad.addColorStop(0.35, wingLight);
  bodyGrad.addColorStop(0.65, wingLight);
  bodyGrad.addColorStop(1, wingMid);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -238);
  ctx.quadraticCurveTo(18, -206, 26, -152);
  ctx.lineTo(27, -38);
  ctx.lineTo(14, -22);
  ctx.lineTo(-14, -22);
  ctx.lineTo(-27, -38);
  ctx.lineTo(-26, -152);
  ctx.quadraticCurveTo(-18, -206, 0, -238);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark gunmetal armored nose tip & blue sensor slit
  ctx.fillStyle = darkMetal;
  ctx.beginPath();
  ctx.moveTo(0, -238);
  ctx.lineTo(9, -214);
  ctx.lineTo(-9, -214);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ventGlow;
  ctx.fillRect(-3, -226, 6, 3.5);
  // Subtle blinking mast strobe
  ctx.fillStyle = Math.sin(time * 5) > 0 ? '#38bdf8' : '#0284c7';
  ctx.beginPath();
  ctx.arc(0, -240, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Elongated multi-frame cerulean-teal cockpit canopy
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(0, -162, 13.5, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  const cg = ctx.createRadialGradient(-4, -172, 3, 0, -162, 28);
  cg.addColorStop(0, '#bae6fd');
  cg.addColorStop(0.38, pal.cockpit);
  cg.addColorStop(1, '#082f49');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.ellipse(0, -162, 11, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  // Canopy armor framing ribs
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-11, -174);
  ctx.lineTo(11, -174);
  ctx.moveTo(-11, -154);
  ctx.lineTo(11, -154);
  ctx.moveTo(0, -191);
  ctx.lineTo(0, -133);
  ctx.stroke();

  // Recessed dark charcoal central spine panel below canopy
  ctx.fillStyle = darkMetal;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-12, -118, 24, 92, 4);
  ctx.fill();
  ctx.stroke();

  // Glowing ice-blue spine reactor vents
  ctx.fillStyle = ventGlow;
  ctx.fillRect(-4, -112, 8, 6);
  ctx.fillRect(-6, -96, 12, 8);

  // Subtle horizontal panel seams
  ctx.strokeStyle = 'rgba(30,41,59,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-22, -132);
  ctx.lineTo(22, -132);
  ctx.moveTo(-26, -86);
  ctx.lineTo(26, -86);
  ctx.stroke();

  // Airlock crew hatch & unfolding ramp
  ctx.fillStyle = '#0a1426';
  ctx.strokeStyle = ventGlow;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-10, -76, 20, 42, 3);
  ctx.fill();
  ctx.stroke();
  if (rampDeploy > 0.05) {
    const rDrop = -34 + rampDeploy * 36;
    const rSpread = 10 + rampDeploy * 12;
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9, -34);
    ctx.lineTo(9, -34);
    ctx.lineTo(rSpread, rDrop);
    ctx.lineTo(-rSpread, rDrop);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Lower blue thruster glow bar
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(-8, -26, 16, 3);

  // Ship stencil badge
  ctx.fillStyle = isArk ? '#0f172a' : pal.accent;
  ctx.font = '700 8px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(pal.label, 0, -121);

  // Subtle floodlight cone downward onto landing pad when landed
  if (legDeploy > 0.7 && thrust < 0.1) {
    const lg = ctx.createLinearGradient(0, -34, 0, 2);
    lg.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
    lg.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(-12, -34);
    ctx.lineTo(12, -34);
    ctx.lineTo(38, 2);
    ctx.lineTo(-38, 2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Distinct 3D-shaded artwork for all 5 enemy spacecraft variants (`scout`, `raider`, `gunship`, `prism`, `warlord`).
 */
export function drawEnemyShip2D(
  ctx: CanvasRenderingContext2D,
  r: SpaceRaider,
  time: number
): void {
  drawEnemyShip3D(ctx, r, time);
}

/**
 * Rich 2D Black Hole inspired by the user's reference art:
 * obsidian event horizon, golden/amber/magenta/violet accretion disk wrapping
 * behind and in front, gravitational lensing halo, wisps, and twin cyan polar jets.
 */
export function drawBlackHole2D(
  ctx: CanvasRenderingContext2D,
  bh: SpaceBlackHole,
  x: number,
  y: number,
  scale: number,
  time: number
): void {
  const core = bh.coreRadius * scale;
  const disk = bh.diskRadius * scale;

  ctx.save();
  ctx.translate(x, y);

  // Deep cosmic ambient glow
  const outer = ctx.createRadialGradient(0, 0, core * 0.8, 0, 0, disk * 1.9);
  outer.addColorStop(0, 'rgba(249, 115, 22, 0.5)');
  outer.addColorStop(0.35, 'rgba(168, 85, 247, 0.32)');
  outer.addColorStop(0.7, 'rgba(59, 7, 100, 0.14)');
  outer.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, disk * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Twin relativistic cyan polar jets
  ctx.save();
  ctx.rotate(-0.22);
  for (const dir of [-1, 1]) {
    const jetLen = disk * (1.75 + Math.sin(time * 7 + dir) * 0.15);
    const jg = ctx.createLinearGradient(0, 0, 0, dir * jetLen);
    jg.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
    jg.addColorStop(0.28, 'rgba(56, 189, 248, 0.52)');
    jg.addColorStop(0.72, 'rgba(168, 85, 247, 0.18)');
    jg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.moveTo(-core * 0.28, 0);
    ctx.lineTo(-core * 0.08, dir * jetLen);
    ctx.lineTo(core * 0.08, dir * jetLen);
    ctx.lineTo(core * 0.28, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Gravitational lensing halo behind top/bottom of event horizon
  ctx.save();
  ctx.rotate(-0.22);
  const lensGrad = ctx.createRadialGradient(0, -core * 0.1, core * 0.88, 0, 0, core * 1.9);
  lensGrad.addColorStop(0, 'rgba(255, 247, 205, 0.92)');
  lensGrad.addColorStop(0.26, 'rgba(249, 115, 22, 0.65)');
  lensGrad.addColorStop(0.58, 'rgba(168, 85, 247, 0.35)');
  lensGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lensGrad;
  ctx.beginPath();
  ctx.arc(0, 0, core * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Back half of tilted accretion disk
  const drawDiskArc = (front: boolean) => {
    const start = front ? 0 : Math.PI;
    const end = front ? Math.PI : Math.PI * 2;
    const bands = [
      { r: disk * 1.32, y: disk * 0.34, w: Math.max(2, 11 * scale), c: 'rgba(139, 92, 246, 0.45)' },
      { r: disk * 1.12, y: disk * 0.28, w: Math.max(2, 10 * scale), c: 'rgba(236, 72, 153, 0.58)' },
      { r: disk * 0.94, y: disk * 0.23, w: Math.max(2, 9 * scale), c: 'rgba(249, 115, 22, 0.78)' },
      { r: disk * 0.78, y: disk * 0.19, w: Math.max(1.5, 6 * scale), c: 'rgba(254, 240, 138, 0.92)' },
    ];
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      ctx.strokeStyle = b.c;
      ctx.lineWidth = b.w;
      ctx.beginPath();
      ctx.ellipse(0, 0, b.r, b.y, 0, start, end);
      ctx.stroke();
    }
    // Animated swirling plasma wisps
    ctx.lineCap = 'round';
    for (let w = 0; w < 6; w++) {
      const phase = (time * (0.9 + (w % 3) * 0.25) + w * 1.1) % (Math.PI * 2);
      if (front ? phase > Math.PI : phase < Math.PI) continue;
      ctx.strokeStyle = w % 2 === 0 ? 'rgba(255, 251, 235, 0.72)' : 'rgba(192, 132, 252, 0.65)';
      ctx.lineWidth = Math.max(1.5, 3 * scale);
      ctx.beginPath();
      ctx.ellipse(0, 0, disk * (0.8 + (w % 3) * 0.22), disk * (0.2 + (w % 3) * 0.055), 0, phase, phase + 0.42);
      ctx.stroke();
    }
  };

  drawDiskArc(false);

  // Obsidian event horizon sphere
  ctx.fillStyle = '#02040a';
  ctx.beginPath();
  ctx.arc(0, 0, core, 0, Math.PI * 2);
  ctx.fill();

  // Razor-thin bright photon ring
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.95)';
  ctx.lineWidth = Math.max(1.5, 2.5 * scale);
  ctx.beginPath();
  ctx.arc(0, 0, core + 1.5, 0, Math.PI * 2);
  ctx.stroke();

  // Front half of accretion disk wrapping across the horizon
  drawDiskArc(true);

  ctx.restore();
  ctx.restore();
}

export function drawStation2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time: number,
  variant = 0
): void {
  drawDockingStation3D(ctx, x, y, r, time, variant);
}

/**
 * Full PC-98 cobalt starship interior cockpit view modeled after the game logo GIF:
 * armored canopy frame, diagonal hazard stripes, left gloved pilot hand on flight stick,
 * central blue CRT monitor (shield/hull bars, energy dial, green radar grid), keypad,
 * LEDs, right green console rail, throttle lever, and forward-projected 2D space scene.
 */
export function drawFirstPersonCockpit2D(params: {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  time: number;
  space: SpaceWorldState;
  shipId: string;
  steerX: number;
  steerY: number;
  hullRatio: number;
  muzzleFlash: number;
  stations: { x: number; y: number }[];
  blackHole: SpaceBlackHole;
}): void {
  const { ctx, w, h, time, space, shipId, steerX, steerY, hullRatio, muzzleFlash, stations, blackHole } = params;
  const pal = getV106ShipPalette(shipId);
  const cos = Math.cos(space.shipAngle);
  const sin = Math.sin(space.shipAngle);

  const project = (wx: number, wy: number) => {
    const dx = wx - space.shipX;
    const dy = wy - space.shipY;
    return {
      fwd: dx * cos + dy * sin,
      right: -dx * sin + dy * cos,
      dist: Math.hypot(dx, dy),
    };
  };

  // Deep cobalt forward space backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  bg.addColorStop(0, '#07142e');
  bg.addColorStop(0.55, '#0b1e44');
  bg.addColorStop(1, '#040a18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Parallax nebula streaks
  for (const neb of space.nebulae) {
    const pr = project(neb.x * 2.2, neb.y * 2.2);
    if (pr.fwd <= 40) continue;
    const sx = w / 2 + (pr.right / pr.fwd) * w * 0.6;
    const sr = Math.min(w * 0.4, (neb.r * 520) / pr.fwd);
    const ng = ctx.createRadialGradient(sx, h * 0.34, sr * 0.1, sx, h * 0.34, sr);
    ng.addColorStop(0, neb.color + '42');
    ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(sx, h * 0.34, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Forward starfield
  for (let i = 0; i < 110; i++) {
    const sx = (((i * 173 - space.shipAngle * w * 0.9) % w) + w) % w;
    const sy = ((i * 97) % Math.max(10, Math.round(h * 0.64)));
    ctx.fillStyle = i % 5 === 0 ? '#bae6fd' : '#e2e8f0';
    ctx.globalAlpha = 0.4 + 0.55 * Math.abs(Math.sin(time * 2 + i));
    ctx.fillRect(sx, sy, i % 9 === 0 ? 2.5 : 1.5, i % 9 === 0 ? 2.5 : 1.5);
  }
  ctx.globalAlpha = 1;

  // Forward-projected 2D black hole
  const bhP = project(blackHole.x, blackHole.y);
  if (bhP.fwd > 50) {
    const sx = w / 2 + (bhP.right / bhP.fwd) * w * 0.68;
    const sc = Math.min(1.6, Math.max(0.18, 520 / bhP.fwd));
    if (sx > -260 && sx < w + 260) {
      drawBlackHole2D(ctx, blackHole, sx, h * 0.36, sc * 0.72, time);
      ctx.fillStyle = '#e9d5ff';
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SINGULARITY ${Math.round(bhP.dist)}m`, sx, h * 0.36 + blackHole.diskRadius * sc * 0.38 + 14);
    }
  }

  // Forward-projected planets, stations, asteroids, and 2D enemies
  const drawables: { dist: number; draw: () => void }[] = [];

  for (const pl of space.planets) {
    const pr = project(pl.x, pl.y);
    if (pr.fwd <= 40) continue;
    const sx = w / 2 + (pr.right / pr.fwd) * w * 0.68;
    const rad = Math.min(h * 0.25, Math.max(8, (pl.radius * 440) / pr.fwd));
    drawables.push({
      dist: pr.dist,
      draw: () => {
        const g = ctx.createRadialGradient(sx - rad * 0.3, h * 0.37 - rad * 0.3, rad * 0.1, sx, h * 0.37, rad);
        g.addColorStop(0, pl.colorRim);
        g.addColorStop(0.6, pl.colorCore);
        g.addColorStop(1, '#040914');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, h * 0.37, rad, 0, Math.PI * 2);
        ctx.fill();
        if (pl.hasRings) {
          ctx.strokeStyle = pl.colorRim + '88';
          ctx.lineWidth = Math.max(2, rad * 0.12);
          ctx.beginPath();
          ctx.ellipse(sx, h * 0.37, rad * 1.7, rad * 0.32, pl.ringTilt, 0, Math.PI);
          ctx.stroke();
        }
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${pl.name} ${Math.round(pr.dist)}m`, sx, h * 0.37 + rad + 13);
      },
    });
  }

  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    const pr = project(st.x, st.y);
    if (pr.fwd <= 40) continue;
    const sx = w / 2 + (pr.right / pr.fwd) * w * 0.68;
    const rad = Math.min(62, Math.max(12, (42 * 420) / pr.fwd));
    const variant = (space.sector + i) % 2;
    drawables.push({
      dist: pr.dist,
      draw: () => {
        drawStation2D(ctx, sx, h * 0.37, rad, time, variant);
        ctx.fillStyle = variant === 1 ? '#bae6fd' : '#fcd34d';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${variant === 1 ? 'ORBITAL HUB' : 'CITADEL'} ${Math.round(pr.dist)}m`,
          sx,
          h * 0.37 + rad + 16
        );
      },
    });
  }

  for (const rd of space.raiders) {
    const pr = project(rd.x, rd.y);
    if (pr.fwd <= 30) continue;
    const sx = w / 2 + (pr.right / pr.fwd) * w * 0.68;
    const sc = Math.min(2.1, Math.max(0.45, 360 / pr.fwd));
    drawables.push({
      dist: pr.dist,
      draw: () => {
        ctx.save();
        ctx.translate(sx, h * 0.38);
        ctx.scale(sc, sc);
        drawEnemyShip2D(ctx, { ...rd, x: 0, y: 0, angle: -Math.PI / 2 }, time);
        ctx.restore();
        ctx.fillStyle = '#fca5a5';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`HOSTILE ${Math.round(pr.dist)}m`, sx, h * 0.38 + 26 * sc);
      },
    });
  }

  drawables.sort((a, b) => b.dist - a.dist);
  for (const d of drawables) d.draw();

  // Converging twin laser fire beams in cockpit view
  if (muzzleFlash > 0.08) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(1, muzzleFlash)})`;
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + side * w * 0.24, h * 0.66);
      ctx.lineTo(w / 2 + side * 6, h * 0.38);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, muzzleFlash * 0.9)})`;
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + side * w * 0.24, h * 0.66);
      ctx.lineTo(w / 2 + side * 6, h * 0.38);
      ctx.stroke();
    }
  }

  // Forward targeting reticle
  const rx = w / 2;
  const ry = h * 0.38;
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(rx - 14, ry - 14, 28, 28);
  ctx.beginPath();
  ctx.moveTo(rx - 22, ry);
  ctx.lineTo(rx - 10, ry);
  ctx.moveTo(rx + 10, ry);
  ctx.lineTo(rx + 22, ry);
  ctx.moveTo(rx, ry - 22);
  ctx.lineTo(rx, ry - 10);
  ctx.moveTo(rx, ry + 10);
  ctx.lineTo(rx, ry + 22);
  ctx.stroke();

  // --- PC-98 RETRO COBALT COCKPIT FRAME (modeled on user's GIF logo) ---
  // Top side armored struts
  ctx.fillStyle = '#364463';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  for (const [edge, inner] of [[0, w * 0.14], [w, w * 0.86]]) {
    ctx.beginPath();
    ctx.moveTo(edge, 0);
    ctx.lineTo(inner, 0);
    ctx.lineTo(edge, h * 0.64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Lower dashboard bulkhead chassis
  const consoleTop = h * 0.56;
  const panelW = Math.min(480, w * 0.62);
  const px = w / 2 - panelW / 2;
  const py = consoleTop;
  const ph = h - consoleTop;

  // Dark recessed under-dash fill
  ctx.fillStyle = '#1b2438';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.68);
  ctx.lineTo(px, py + 32);
  ctx.lineTo(px + panelW * 0.14, py);
  ctx.lineTo(px + panelW * 0.86, py);
  ctx.lineTo(px + panelW, py + 32);
  ctx.lineTo(w, h * 0.68);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Armored bezel plates
  ctx.fillStyle = '#5a6b87';
  ctx.beginPath();
  ctx.roundRect(px + 10, py + 6, panelW - 20, ph * 0.62, 12);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Signature yellow/black diagonal hazard stripes flanking the main CRT
  drawHazardBar(ctx, px + 24, py + 12, 42, 18);
  drawHazardBar(ctx, px + panelW - 66, py + 12, 42, 18);

  // Central blue CRT HUD screen
  const sx = px + panelW * 0.2;
  const sw = panelW * 0.6;
  const sy = py + 14;
  const sh = Math.max(76, ph * 0.38);
  ctx.fillStyle = '#072a9e';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 6);
  ctx.fill();
  ctx.stroke();

  // CRT grid & pitch ladder
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + sw * 0.28, sy + 8, sw * 0.44, sh * 0.32);
  for (let gx = 1; gx < 5; gx++) {
    ctx.beginPath();
    ctx.moveTo(sx + sw * 0.28 + (sw * 0.44 * gx) / 5, sy + 8);
    ctx.lineTo(sx + sw * 0.28 + (sw * 0.44 * gx) / 5, sy + 8 + sh * 0.32);
    ctx.stroke();
  }
  for (let gy = 1; gy < 3; gy++) {
    ctx.beginPath();
    ctx.moveTo(sx + sw * 0.28, sy + 8 + (sh * 0.32 * gy) / 3);
    ctx.lineTo(sx + sw * 0.72, sy + 8 + (sh * 0.32 * gy) / 3);
    ctx.stroke();
  }

  // CRT Shield & Hull horizontal bar
  const shdRatio = Math.max(0, Math.min(1, space.shield / Math.max(1, space.maxShield)));
  ctx.fillStyle = '#0b172e';
  ctx.fillRect(sx + 10, sy + sh - 22, sw * 0.34, 9);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(sx + 10, sy + sh - 22, sw * 0.34 * shdRatio, 9);
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(sx + 10, sy + sh - 10, sw * 0.34 * Math.max(0, Math.min(1, hullRatio)), 5);

  // CRT amber energy ring dial
  const dxDial = sx + sw * 0.56;
  const dyDial = sy + sh - 16;
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(dxDial, dyDial, 10, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * space.weaponEnergy) / Math.max(1, space.maxWeaponEnergy));
  ctx.stroke();

  // CRT crisp mini crosshair radar
  const crx = sx + sw - 26;
  const cry = sy + sh * 0.52;
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(crx, cry, 16, 0, Math.PI * 2);
  ctx.moveTo(crx - 16, cry);
  ctx.lineTo(crx + 16, cry);
  ctx.moveTo(crx, cry - 16);
  ctx.lineTo(crx, cry + 16);
  ctx.stroke();
  ctx.fillStyle = '#34d399';
  for (const pl of space.planets) {
    const p2 = project(pl.x, pl.y);
    const rx2 = Math.max(-13, Math.min(13, (p2.right / 1600) * 14));
    const ry2 = Math.max(-13, Math.min(13, (-p2.fwd / 1600) * 14));
    ctx.fillRect(crx + rx2 - 1.5, cry + ry2 - 1.5, 3, 3);
  }
  ctx.fillStyle = '#ef4444';
  for (const rd of space.raiders) {
    const p2 = project(rd.x, rd.y);
    const rx2 = Math.max(-13, Math.min(13, (p2.right / 1600) * 14));
    const ry2 = Math.max(-13, Math.min(13, (-p2.fwd / 1600) * 14));
    ctx.fillRect(crx + rx2 - 1.5, cry + ry2 - 1.5, 3, 3);
  }

  // Green grid auxiliary radar below main CRT
  const gx = w / 2 - 22;
  const gy = sy + sh + 8;
  ctx.fillStyle = '#14532d';
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 1.5;
  ctx.fillRect(gx - 28, gy, 42, 34);
  ctx.strokeRect(gx - 28, gy, 42, 34);
  ctx.strokeStyle = 'rgba(134, 239, 172, 0.5)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(gx - 28 + i * 10.5, gy);
    ctx.lineTo(gx - 28 + i * 10.5, gy + 34);
    ctx.moveTo(gx - 28, gy + i * 8.5);
    ctx.lineTo(gx + 14, gy + i * 8.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#fde047';
  ctx.fillRect(gx - 9 + steerX * 8, gy + 15 + steerY * 8, 4, 4);

  // Numeric keypad + LED buttons
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#e2e8f0' : '#94a3b8';
      ctx.fillRect(gx + 24 + c * 9, gy + 4 + r * 9, 7, 7);
    }
  }
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(px + 28, py + 48, 5, 0, Math.PI * 2);
  ctx.arc(px + 28, py + 64, 5, 0, Math.PI * 2);
  ctx.fill();

  // Right signature green side console rail (from PC-98 GIF)
  ctx.fillStyle = '#15803d';
  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + panelW - 10, py + ph * 0.42);
  ctx.lineTo(w, h * 0.7);
  ctx.lineTo(w, h * 0.82);
  ctx.lineTo(px + panelW - 20, py + ph * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left pilot armored glove gripping animated flight stick
  const stickX = Math.max(82, px - 26) + steerX * 16;
  const stickY = h * 0.78 + steerY * 12;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(stickX, h * 0.94);
  ctx.lineTo(stickX, stickY);
  ctx.stroke();
  // White gloved sleeve & hand
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(stickX - 18, stickY - 12, 34, 24, 9);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.84);
  ctx.lineTo(stickX - 6, stickY + 6);
  ctx.lineTo(stickX + 8, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Central glowing throttle lever
  const thY = h - 38 - Math.min(1, Math.hypot(space.shipVx, space.shipVy) / 380) * 18;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(w / 2 - 22, h - 68, 44, 62);
  ctx.fillStyle = '#f5a623';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 12, thY, 24, 18, 4);
  ctx.fill();
  ctx.stroke();

  // Compact HUD readout inside cockpit
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${pal.label} · SHD ${Math.round(space.shield)}/${Math.round(space.maxShield)} · EN ${Math.round(space.weaponEnergy)}%`,
    w / 2,
    sy - 3
  );
  ctx.textAlign = 'left';
}
