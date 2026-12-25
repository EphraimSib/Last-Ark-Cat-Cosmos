import { drawScenery } from '../world';
import { ROOM_DEFINITIONS } from '../../data/blueprints';
import { BIOME_PALETTES } from '../../data/species';
import { getRoomRect, ROOM_H, ROOM_W } from '../ship/layout';
import {
  AlienEntity,
  BeaconOutpost,
  CatState,
  HydroPlot,
  PlanetSurfaceState,
  RoomInstance,
} from '../types';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

export interface ShipRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  camX: number;
  camY: number;
  zoom: number;
  shakeX: number;
  shakeY: number;
  rooms: RoomInstance[];
  plots: HydroPlot[];
  powerOverdraw: boolean;
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  playerWalkPhase: number;
  cat: CatState;
  doorOpenMap: Record<string, number>;
  particles: Particle[];
  floatingTexts: FloatingText[];
  spaceStars: { x: number; y: number; r: number; a: number }[];
  hasActiveEvent: boolean;
}

export interface PlanetRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  camX: number;
  camY: number;
  zoom: number;
  shakeX: number;
  shakeY: number;
  surface: PlanetSurfaceState;
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  playerWalkPhase: number;
  playerHitFlash: number;
  cat: CatState;
  inSafeZone: boolean;
  scanTarget: AlienEntity | null;
  particles: Particle[];
  floatingTexts: FloatingText[];
}

function drawHazardStripe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#111827';
  for (let i = -h; i < w + h; i += 10) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + 5, y);
    ctx.lineTo(x + i + 5 - h, y + h);
    ctx.lineTo(x + i - h, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawAstronaut(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  walkPhase: number,
  hitFlash = 0,
  headlamp = false
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = Math.abs(Math.sin(walkPhase)) * 3;
  const legSwing = Math.sin(walkPhase) * 5;

  ctx.scale(facing, 1);

  if (headlamp) {
    const grad = ctx.createLinearGradient(8, -32, 145, -18);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(10, -34);
    ctx.lineTo(148, -68);
    ctx.lineTo(148, 8);
    ctx.closePath();
    ctx.fill();
  }

  // Backpack oxygen tank
  ctx.fillStyle = '#3b5d99';
  ctx.fillRect(-14, -34 - bob, 8, 20);
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(-13, -32 - bob, 6, 4);

  // Legs
  ctx.fillStyle = hitFlash > 0 ? '#ef4444' : '#cbd5e1';
  ctx.fillRect(-6 + legSwing * 0.6, -15, 6, 14);
  ctx.fillRect(1 - legSwing * 0.6, -15, 6, 14);
  // Boots
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-7 + legSwing * 0.6, -4, 9, 5);
  ctx.fillRect(0 - legSwing * 0.6, -4, 9, 5);

  // Torso suit
  ctx.fillStyle = hitFlash > 0 ? '#fca5a5' : '#eef4fc';
  ctx.fillRect(-9, -35 - bob, 18, 22);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(-9, -24 - bob, 18, 4);
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(-4, -32 - bob, 7, 5);

  // Helmet
  ctx.fillStyle = hitFlash > 0 ? '#fee2e2' : '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, -43 - bob, 11, 0, Math.PI * 2);
  ctx.fill();
  // Visor
  ctx.fillStyle = '#0f2b5c';
  ctx.beginPath();
  ctx.roundRect(-2, -49 - bob, 12, 11, 4);
  ctx.fill();
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(2, -47 - bob, 5, 3);

  // Tiny antenna
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -52 - bob);
  ctx.lineTo(-9, -60 - bob);
  ctx.stroke();
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(-9, -60 - bob, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCat(
  ctx: CanvasRenderingContext2D,
  cat: CatState,
  time: number,
  x: number,
  y: number
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 10, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(cat.facing, 1);

  if (cat.state === 'SLEEP' || cat.state === 'UNRESPONSIVE') {
    const breath = Math.sin(time * 2.2) * 1;
    // Curled cream & ginger calico cat
    ctx.fillStyle = cat.state === 'UNRESPONSIVE' ? '#94a3b8' : '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(0, -6 + breath * 0.5, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(-4, -8, 4, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(5, -10);
    ctx.lineTo(7, -15);
    ctx.lineTo(9, -10);
    ctx.fill();
    if (cat.state === 'SLEEP') {
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 10px "IBM Plex Mono", monospace';
      ctx.scale(cat.facing, 1);
      ctx.fillText('z', 8, -16 - ((time * 12) % 8));
    }
    ctx.restore();
    return;
  }

  const walk = Math.abs(cat.vx) > 4 ? Math.sin(cat.walkPhase) * 2.2 : 0;
  const tailWag = Math.sin(time * 5.2) * 4;

  // Tail
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.quadraticCurveTo(-15, -14 + tailWag * 0.5, -12, -20 + tailWag);
  ctx.stroke();

  // Legs
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(-6 + walk, -6, 3, 6);
  ctx.fillRect(3 - walk, -6, 3, 6);

  // Body
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.roundRect(-9, -14, 18, 9, 4);
  ctx.fill();
  // Ginger patch
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(-2, -11, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Collar + brass bell
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(4, -14, 4, 8);
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(8, -9, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(9, -15, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Ears
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(5, -19);
  ctx.lineTo(6.5, -25);
  ctx.lineTo(9.5, -20);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(9.5, -20);
  ctx.lineTo(12.5, -25);
  ctx.lineTo(14, -19);
  ctx.fill();
  // Eye
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(11, -17, 2, 2);

  if (cat.state === 'ALERT') {
    ctx.scale(cat.facing, 1);
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 13px "IBM Plex Mono", monospace';
    ctx.fillText('!', -3, -29 - Math.abs(Math.sin(time * 9)) * 3);
  }

  ctx.restore();
}

function drawRoomProps(
  ctx: CanvasRenderingContext2D,
  room: RoomInstance,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  floorY: number,
  time: number,
  plots: HydroPlot[],
  powerOverdraw: boolean,
  hasActiveEvent: boolean
): void {
  const def = ROOM_DEFINITIONS[room.id];
  const dim = !room.powered || powerOverdraw;

  // Blueprint wall paneling
  ctx.fillStyle = dim ? '#101b30' : '#182b4f';
  ctx.fillRect(rx + 6, ry + 6, rw - 12, rh - 12);

  // Subtle vertical hull ribs
  ctx.strokeStyle = 'rgba(148, 197, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = rx + 40; gx < rx + rw - 20; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, ry + 10);
    ctx.lineTo(gx, floorY);
    ctx.stroke();
  }

  // Ceiling strip lamp
  const flicker =
    room.hull < 30
      ? Math.sin(time * 28 + rx) > 0.15
        ? 0.2
        : 0.9
      : dim
      ? 0.3 + Math.sin(time * 6) * 0.12
      : 1;
  ctx.fillStyle = dim ? `rgba(245, 166, 35, ${0.45 * flicker})` : `rgba(186, 230, 253, ${0.82 * flicker})`;
  ctx.fillRect(rx + 70, ry + 10, rw - 140, 5);

  // Room label on bulkhead
  ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.fillText(def.shortName.toUpperCase(), rx + 16, ry + 24);
  ctx.fillStyle = room.powered ? 'rgba(96, 165, 250, 0.7)' : 'rgba(239, 68, 68, 0.75)';
  ctx.fillText(`${def.powerDraw} PWR`, rx + rw - 52, ry + 24);

  // Floor deck grating
  ctx.fillStyle = '#0f1c33';
  ctx.fillRect(rx + 4, floorY, rw - 8, 18);
  ctx.fillStyle = '#2d4b80';
  ctx.fillRect(rx + 4, floorY, rw - 8, 3);
  for (let fx = rx + 14; fx < rx + rw - 18; fx += 24) {
    ctx.fillStyle = '#1b3159';
    ctx.fillRect(fx, floorY + 7, 14, 4);
  }

  switch (room.id) {
    case 'bridge': {
      // Wide cobalt star viewport
      ctx.fillStyle = '#071121';
      ctx.fillRect(rx + 36, ry + 34, rw - 72, 66);
      ctx.strokeStyle = '#3b5d99';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 36, ry + 34, rw - 72, 66);
      // Viewport stars
      for (let i = 0; i < 14; i++) {
        const sx = rx + 46 + ((i * 37 + Math.floor(time * 3)) % (rw - 92));
        const sy = ry + 44 + ((i * 23) % 44);
        ctx.fillStyle = i % 3 === 0 ? '#7dd3fc' : '#e2e8f0';
        ctx.fillRect(sx, sy, 2, 2);
      }
      // Helm console with radar sweep
      ctx.fillStyle = '#223659';
      ctx.fillRect(rx + 74, floorY - 36, 132, 36);
      drawHazardStripe(ctx, rx + 76, floorY - 34, 24, 6);
      drawHazardStripe(ctx, rx + 180, floorY - 34, 24, 6);
      // Screen
      ctx.fillStyle = dim ? '#1e293b' : '#0f3f7a';
      ctx.fillRect(rx + 102, floorY - 31, 76, 20);
      // Blinking radar
      ctx.strokeStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(rx + 158, floorY - 21, 7, 0, Math.PI * 2);
      ctx.stroke();
      const ang = time * 2.4;
      ctx.beginPath();
      ctx.moveTo(rx + 158, floorY - 21);
      ctx.lineTo(rx + 158 + Math.cos(ang) * 7, floorY - 21 + Math.sin(ang) * 7);
      ctx.stroke();
      // Amber alert lamp when space event active
      if (hasActiveEvent) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 8);
        ctx.fillStyle = `rgba(245, 166, 35, ${pulse})`;
        ctx.beginPath();
        ctx.arc(rx + rw - 24, ry + 44, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'ai_core': {
      // Tall pulsing AETHER monolith
      const pulse = 0.65 + 0.35 * Math.sin(time * 3.1);
      ctx.fillStyle = '#142442';
      ctx.fillRect(rx + 96, ry + 42, 88, floorY - ry - 42);
      ctx.strokeStyle = '#2d4b80';
      ctx.strokeRect(rx + 96, ry + 42, 88, floorY - ry - 42);
      // Crystal core glow
      const cx = rx + rw / 2;
      const cy = ry + 94;
      ctx.fillStyle = dim
        ? 'rgba(245, 166, 35, 0.35)'
        : `rgba(52, 211, 153, ${0.22 * pulse})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dim ? '#f5a623' : '#34d399';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx + 15, cy);
      ctx.lineTo(cx, cy + 22);
      ctx.lineTo(cx - 15, cy);
      ctx.closePath();
      ctx.fill();
      // Terminal desk
      ctx.fillStyle = '#223659';
      ctx.fillRect(rx + 104, floorY - 22, 72, 22);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(rx + 114, floorY - 17, 26, 4);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(rx + 146, floorY - 17, 18, 4);
      break;
    }

    case 'medbay': {
      // Earth postcard on wall
      ctx.fillStyle = '#0f274a';
      ctx.fillRect(rx + 36, ry + 48, 44, 30);
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(rx + 58, ry + 63, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#34d399';
      ctx.fillRect(rx + 53, ry + 59, 6, 4);
      // Bunk bed (Mochi's favorite)
      ctx.fillStyle = '#2c4166';
      ctx.fillRect(rx + 28, floorY - 26, 78, 26);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx + 32, floorY - 30, 68, 8);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(rx + 34, floorY - 32, 16, 6);
      // Med-pod
      ctx.fillStyle = '#1d345c';
      ctx.fillRect(rx + 148, ry + 58, 92, floorY - ry - 58);
      ctx.fillStyle = dim ? '#1e293b' : '#2563eb';
      ctx.fillRect(rx + 158, ry + 68, 72, 34);
      ctx.fillStyle = '#eef4fc';
      ctx.fillRect(rx + 188, ry + 78, 12, 4);
      ctx.fillRect(rx + 192, ry + 74, 4, 12);
      break;
    }

    case 'hydroponics': {
      // Grow light bar
      ctx.fillStyle = dim ? 'rgba(245, 166, 35, 0.25)' : 'rgba(52, 211, 153, 0.28)';
      ctx.fillRect(rx + 28, ry + 40, rw - 56, 20);
      ctx.fillStyle = dim ? '#b45309' : '#34d399';
      ctx.fillRect(rx + 34, ry + 42, rw - 68, 5);
      // 4 plant pots
      plots.forEach((plot, idx) => {
        const px = rx + 36 + idx * 54;
        ctx.fillStyle = '#3d4c66';
        ctx.fillRect(px, floorY - 22, 42, 22);
        ctx.fillStyle = '#4f3a2e';
        ctx.fillRect(px + 3, floorY - 24, 36, 5);
        if (plot.planted) {
          if (plot.stage === 1) {
            ctx.fillStyle = '#a3e635';
            ctx.fillRect(px + 18, floorY - 28, 6, 4);
          } else if (plot.stage === 2) {
            ctx.fillStyle = '#34d399';
            ctx.fillRect(px + 19, floorY - 38, 4, 14);
            ctx.beginPath();
            ctx.ellipse(px + 15, floorY - 36, 6, 3, -0.4, 0, Math.PI * 2);
            ctx.ellipse(px + 27, floorY - 36, 6, 3, 0.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.stage === 3) {
            ctx.fillStyle = '#10b981';
            ctx.fillRect(px + 18, floorY - 52, 6, 28);
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(px + 21, floorY - 54, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#34d399';
            ctx.beginPath();
            ctx.ellipse(px + 12, floorY - 40, 8, 4, -0.4, 0, Math.PI * 2);
            ctx.ellipse(px + 30, floorY - 40, 8, 4, 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
      if (powerOverdraw) {
        ctx.fillStyle = '#f5a623';
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.fillText('PAUSED: LOW POWER', rx + 82, ry + 78);
      }
      break;
    }

    case 'workshop': {
      // Tool pegboard
      ctx.fillStyle = '#1e2f4f';
      ctx.fillRect(rx + 26, ry + 44, 110, 52);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(rx + 36, ry + 54, 24, 5);
      ctx.fillRect(rx + 72, ry + 54, 18, 22);
      drawHazardStripe(ctx, rx + 26, floorY - 12, 108, 12);
      // Animated robotic fabricator arm
      const armSwing = dim ? 0 : Math.sin(time * 2.2) * 18;
      ctx.strokeStyle = '#f5a623';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(rx + 186, ry + 34);
      ctx.lineTo(rx + 186 + armSwing * 0.5, ry + 84);
      ctx.lineTo(rx + 150 + armSwing, floorY - 36);
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx + 132, floorY - 32, 92, 32);
      // Welding spark
      if (!dim && Math.sin(time * 9) > 0.7) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(rx + 150 + armSwing, floorY - 34, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cargo': {
      // Specimen tanks
      for (let i = 0; i < 3; i++) {
        const tx = rx + 34 + i * 50;
        ctx.fillStyle = '#12294a';
        ctx.fillRect(tx, ry + 50, 34, 78);
        ctx.strokeStyle = '#60a5fa';
        ctx.strokeRect(tx, ry + 50, 34, 78);
        ctx.fillStyle = i === 1 ? 'rgba(52,211,153,0.4)' : 'rgba(165,180,252,0.4)';
        ctx.fillRect(tx + 3, ry + 64, 28, 60);
        // Floating specimen silhouette
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(tx + 17, ry + 92 + Math.sin(time * 2 + i) * 5, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Cargo crates
      ctx.fillStyle = '#475569';
      ctx.fillRect(rx + 194, floorY - 40, 56, 40);
      ctx.strokeStyle = '#f5a623';
      ctx.strokeRect(rx + 198, floorY - 36, 48, 32);
      break;
    }

    case 'engine': {
      // Pipes & moving pistons
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx + 26, ry + 48, rw - 52, 12);
      for (let i = 0; i < 3; i++) {
        const px = rx + 42 + i * 54;
        const offset = dim ? 0 : Math.sin(time * 5.4 + i * 1.4) * 14;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(px, ry + 60, 30, floorY - ry - 60);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(px + 5, floorY - 52 + offset, 20, 26);
      }
      // Power gauge panel
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx + 206, ry + 66, 46, 70);
      const level = dim ? 0.35 : 0.72 + Math.sin(time * 3) * 0.1;
      ctx.fillStyle = dim ? '#f5a623' : '#34d399';
      ctx.fillRect(rx + 216, ry + 126 - level * 46, 26, level * 46);
      break;
    }
  }

  // Damage flicker/warning if room hull < 30%
  if (room.hull < 30) {
    ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + Math.sin(time * 12) * 0.08})`;
    ctx.fillRect(rx + 6, ry + 6, rw - 12, rh - 12);
  }
}

export function renderShipScene(p: ShipRenderParams): void {
  const { ctx, width, height, time } = p;

  // Deep cobalt outer space backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#060c18');
  bgGrad.addColorStop(0.55, '#0b1730');
  bgGrad.addColorStop(1, '#081121');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle parallax starfield
  for (const s of p.spaceStars) {
    const sx = ((s.x - p.camX * 0.06) % width + width) % width;
    const sy = ((s.y - p.camY * 0.06) % height + height) % height;
    const twinkle = s.a * (0.7 + 0.3 * Math.sin(time * 2 + s.x));
    ctx.fillStyle = `rgba(220, 236, 255, ${twinkle})`;
    ctx.fillRect(sx, sy, s.r, s.r);
  }

  ctx.save();
  ctx.translate(width / 2 + p.shakeX, height / 2 + p.shakeY);
  ctx.scale(p.zoom, p.zoom);
  ctx.translate(-p.camX, -p.camY);

  // Ship outer hull frame
  ctx.fillStyle = '#091224';
  ctx.strokeStyle = '#315087';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(36, 46, 1216, 444, 18);
  ctx.fill();
  ctx.stroke();

  // Render rooms
  for (const room of p.rooms) {
    const r = getRoomRect(room);
    if (!room.unlocked) {
      // Unbuilt expansion bay silhouette
      ctx.save();
      ctx.fillStyle = 'rgba(13, 26, 51, 0.55)';
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.25)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`BAY: ${ROOM_DEFINITIONS[room.id].shortName.toUpperCase()}`, r.centerX, r.y + r.h / 2 - 4);
      ctx.font = '400 10px "DM Sans", sans-serif';
      ctx.fillText('Build in Workshop', r.centerX, r.y + r.h / 2 + 14);
      ctx.textAlign = 'left';
      ctx.restore();
      continue;
    }

    drawRoomProps(
      ctx,
      room,
      r.x,
      r.y,
      r.w,
      r.h,
      r.floorY,
      time,
      p.plots,
      p.powerOverdraw,
      p.hasActiveEvent
    );

    ctx.strokeStyle = room.hull < 30 ? '#ef4444' : '#3b5d99';
    ctx.lineWidth = 3;
    ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
  }

  // Draw hatches & ladders between adjacent unlocked rooms
  const unlocked = p.rooms.filter((r) => r.unlocked);
  for (let i = 0; i < unlocked.length; i++) {
    for (let j = i + 1; j < unlocked.length; j++) {
      const a = unlocked[i];
      const b = unlocked[j];
      const ra = getRoomRect(a);
      const rb = getRoomRect(b);
      if (a.row === b.row && Math.abs(a.col - b.col) === 1) {
        const left = a.col < b.col ? ra : rb;
        const doorKey = `${Math.min(a.col, b.col)}-${a.row}-h`;
        const openAmt = p.doorOpenMap[doorKey] || 0;
        const dx = left.x + left.w;
        const dy = left.floorY - 68;
        ctx.fillStyle = '#071121';
        ctx.fillRect(dx - 6, dy, 28, 68);
        // Sliding door leaf
        ctx.fillStyle = '#4769a3';
        const leafH = 68 * (1 - openAmt);
        ctx.fillRect(dx + 2, dy, 12, leafH);
        drawHazardStripe(ctx, dx + 2, dy - 6, 12, 6);
      } else if (a.col === b.col && Math.abs(a.row - b.row) === 1) {
        const top = a.row < b.row ? ra : rb;
        const lx = top.centerX - 18;
        const lyTop = top.floorY;
        const lyBot = (a.row < b.row ? rb : ra).floorY;
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lx + 4, lyTop - 6);
        ctx.lineTo(lx + 4, lyBot);
        ctx.moveTo(lx + 32, lyTop - 6);
        ctx.lineTo(lx + 32, lyBot);
        ctx.stroke();
        for (let ry = lyTop + 8; ry < lyBot; ry += 18) {
          ctx.beginPath();
          ctx.moveTo(lx + 4, ry);
          ctx.lineTo(lx + 32, ry);
          ctx.stroke();
        }
      }
    }
  }

  // Draw cat & player
  drawCat(ctx, p.cat, time, p.cat.x, p.cat.y);
  drawAstronaut(ctx, p.playerX, p.playerY, p.playerFacing, p.playerWalkPhase);

  // Particles
  for (const pt of p.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Floating text
  ctx.font = '600 12px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (const ft of p.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  ctx.restore();
}

function getGroundYAt(surface: PlanetSurfaceState, x: number): number {
  const step = 40;
  const idx = Math.max(0, Math.min(surface.heights.length - 2, Math.floor(x / step)));
  const frac = (x - idx * step) / step;
  const h =
    surface.heights[idx] * (1 - frac) + surface.heights[idx + 1] * frac;
  return surface.groundY + h;
}

function drawAlien(
  ctx: CanvasRenderingContext2D,
  alien: AlienEntity,
  y: number,
  time: number
): void {
  ctx.save();
  ctx.translate(Math.round(alien.x), Math.round(y));

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, alien.size * 0.65, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = Math.abs(Math.sin(alien.walkPhase)) * 4;
  ctx.scale(alien.facing, 1);

  if (alien.state === 'WINDUP') {
    // Telegraph warning glow
    ctx.fillStyle = `rgba(239, 68, 68, ${0.4 + Math.sin(time * 24) * 0.3})`;
    ctx.beginPath();
    ctx.arc(0, -alien.size * 0.6, alien.size * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = alien.state === 'WINDUP' ? '#fca5a5' : alien.color;
  if (alien.behavior === 'grazer') {
    ctx.beginPath();
    ctx.ellipse(0, -16 - bob, alien.size * 0.62, alien.size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -10, 4, 10);
    ctx.fillRect(6, -10, 4, 10);
    ctx.fillStyle = alien.accent;
    ctx.beginPath();
    ctx.arc(10, -20 - bob, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (alien.behavior === 'scout') {
    const hover = Math.sin(time * 4 + alien.homeX) * 6;
    ctx.beginPath();
    ctx.arc(0, -34 + hover, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = alien.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -22 + hover);
    ctx.lineTo(-10, -10 + hover * 0.4);
    ctx.moveTo(6, -22 + hover);
    ctx.lineTo(10, -10 + hover * 0.4);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, -37 + hover, 5, 4);
  } else {
    // Territorial armored silhouette
    ctx.beginPath();
    ctx.moveTo(-alien.size * 0.6, -4);
    ctx.lineTo(-alien.size * 0.3, -alien.size * 0.9 - bob);
    ctx.lineTo(alien.size * 0.55, -alien.size * 0.65 - bob);
    ctx.lineTo(alien.size * 0.65, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(6, -alien.size * 0.62 - bob, 6, 4);
  }

  ctx.restore();

  if (alien.scanned) {
    ctx.fillStyle = '#34d399';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CODEX ✓', alien.x, y - alien.size - 20);
    ctx.textAlign = 'left';
  } else if (alien.scanProgress > 0) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(alien.x - 20, y - alien.size - 22, 40, 5);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(alien.x - 20, y - alien.size - 22, 40 * alien.scanProgress, 5);
  }
}

function drawBeacon(
  ctx: CanvasRenderingContext2D,
  beacon: BeaconOutpost,
  y: number,
  time: number
): void {
  const radius = beacon.tier === 2 ? 190 : 125;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3 + beacon.pulsePhase);

  // Oxygen safe-zone dome
  ctx.fillStyle =
    beacon.tier === 2
      ? `rgba(52, 211, 153, ${0.08 + pulse * 0.04})`
      : `rgba(96, 165, 250, ${0.07 + pulse * 0.04})`;
  ctx.beginPath();
  ctx.arc(beacon.x, y, radius, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle =
    beacon.tier === 2 ? 'rgba(52, 211, 153, 0.35)' : 'rgba(96, 165, 250, 0.32)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(beacon.x, y, radius, Math.PI, 0);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pylon
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(beacon.x - 5, y - 46, 10, 46);
  ctx.fillStyle = '#334155';
  ctx.fillRect(beacon.x - 14, y - 8, 28, 8);
  ctx.fillStyle = beacon.tier === 2 ? '#34d399' : '#60a5fa';
  ctx.beginPath();
  ctx.arc(beacon.x, y - 50, 7 + pulse * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eef4fc';
  ctx.font = '600 9px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`O2 T${beacon.tier}`, beacon.x, y - 64);
  ctx.textAlign = 'left';
}

export function renderPlanetScene(p: PlanetRenderParams): void {
  const { ctx, width, height, surface, time } = p;
  const pal = BIOME_PALETTES[surface.planet.biome];

  // Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(0.68, pal.skyBottom);
  skyGrad.addColorStop(1, pal.horizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Stars & distant planet moon
  for (const s of surface.ambientStars) {
    const sx = ((s.x - p.camX * 0.08) % width + width) % width;
    ctx.fillStyle = `rgba(240,248,255,${s.a * 0.8})`;
    ctx.fillRect(sx, s.y, s.r, s.r);
  }
  const moonX = width * 0.76 - p.camX * 0.04;
  ctx.fillStyle = pal.horizon;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(moonX, 118, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Far parallax hills
  ctx.fillStyle = pal.farHill;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 40; x += 40) {
    const wx = x + p.camX * 0.22;
    ctx.lineTo(x, height * 0.56 + Math.sin(wx * 0.004) * 42 + Math.cos(wx * 0.011) * 18);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Near parallax ridge
  ctx.fillStyle = pal.nearHill;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 40; x += 40) {
    const wx = x + p.camX * 0.48;
    ctx.lineTo(x, height * 0.68 + Math.sin(wx * 0.006 + 1.2) * 32);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(width / 2 + p.shakeX, height / 2 + p.shakeY);
  ctx.scale(p.zoom, p.zoom);
  ctx.translate(-p.camX, -p.camY);

  drawScenery(ctx, surface, p.camX);

  // Terrain polygon
  ctx.fillStyle = pal.groundBody;
  ctx.beginPath();
  ctx.moveTo(0, surface.groundY + 300);
  for (let i = 0; i < surface.heights.length; i++) {
    ctx.lineTo(i * 40, surface.groundY + surface.heights[i]);
  }
  ctx.lineTo(surface.width, surface.groundY + 300);
  ctx.closePath();
  ctx.fill();

  // Ground top crust
  ctx.strokeStyle = pal.groundTop;
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (let i = 0; i < surface.heights.length; i++) {
    const gx = i * 40;
    const gy = surface.groundY + surface.heights[i];
    if (i === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  }
  ctx.stroke();

  // Landed Ark-7 ship backdrop
  const sy = getGroundYAt(surface, surface.shipX);
  ctx.save();
  ctx.translate(surface.shipX, sy);
  ctx.fillStyle = '#1e355e';
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2;
  // Landing struts
  ctx.fillRect(-74, -22, 16, 26);
  ctx.fillRect(58, -22, 16, 26);
  // Main fuselage
  ctx.beginPath();
  ctx.roundRect(-92, -110, 184, 88, 18);
  ctx.fill();
  ctx.stroke();
  // Cockpit window
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(36, -94, 42, 26);
  // Hazard airlock door
  ctx.fillStyle = '#0f1c33';
  ctx.fillRect(-18, -68, 36, 48);
  drawHazardStripe(ctx, -20, -76, 40, 8);
  // Ramp
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(-16, -20);
  ctx.lineTo(16, -20);
  ctx.lineTo(30, 4);
  ctx.lineTo(-30, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eef4fc';
  ctx.font = '700 12px "Archivo", sans-serif';
  ctx.fillText('ARK-7', -74, -76);
  ctx.restore();

  // Beacons
  for (const b of surface.beacons) {
    drawBeacon(ctx, b, getGroundYAt(surface, b.x), time);
  }

  // Flora
  for (const fl of surface.flora) {
    if (fl.charges <= 0) continue;
    const fy = getGroundYAt(surface, fl.x);
    const sway = Math.sin(time * 2 + fl.x * 0.05) * 4;
    ctx.strokeStyle = fl.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fl.x, fy);
    ctx.quadraticCurveTo(fl.x + sway, fy - fl.height * 0.5, fl.x + sway * 1.4, fy - fl.height);
    ctx.stroke();
    ctx.fillStyle = fl.color;
    ctx.beginPath();
    ctx.arc(fl.x + sway * 1.4, fy - fl.height, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Resource nodes
  for (const n of surface.nodes) {
    if (n.charges <= 0) continue;
    const ny = getGroundYAt(surface, n.x);
    ctx.fillStyle =
      n.kind === 'ore' ? '#94a3b8' : n.kind === 'crystal' ? '#60a5fa' : '#f5a623';
    ctx.beginPath();
    ctx.moveTo(n.x - 16, ny + 2);
    ctx.lineTo(n.x - 8, ny - 28);
    ctx.lineTo(n.x + 2, ny - 36);
    ctx.lineTo(n.x + 15, ny - 20);
    ctx.lineTo(n.x + 18, ny + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#eef4fc';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${n.kind.toUpperCase()} ${n.charges}`, n.x, ny - 44);
    ctx.textAlign = 'left';
  }

  // Aliens
  for (const a of surface.aliens) {
    drawAlien(ctx, a, getGroundYAt(surface, a.x), time);
  }

  // Scan beam if actively scanning
  if (p.scanTarget) {
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.playerX, p.playerY - 34);
    ctx.lineTo(p.scanTarget.x, getGroundYAt(surface, p.scanTarget.x) - 18);
    ctx.stroke();
  }

  // Player astronaut
  drawAstronaut(
    ctx,
    p.playerX,
    p.playerY,
    p.playerFacing,
    p.playerWalkPhase,
    p.playerHitFlash,
    true
  );

  // Subtle particles
  for (const pt of p.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Floating text
  ctx.font = '600 12px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (const ft of p.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  ctx.restore();

  // Atmospheric biome mist
  ctx.fillStyle = pal.fogColor;
  ctx.fillRect(0, height * 0.72, width, height * 0.28);

  if (p.inSafeZone) {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.85)';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SAFE ZONE · OXYGEN REFILLING', width / 2, height - 18);
    ctx.textAlign = 'left';
  }
}

export { getGroundYAt };
