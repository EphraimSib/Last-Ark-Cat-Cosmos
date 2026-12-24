import { FloatingText, Particle } from './renderer';
import {
  SpaceAnomalyBuoy,
  SpaceAsteroid,
  SpacePlanetBody,
  SpaceRaider,
  SpaceWorldState,
} from '../types';

export interface SpaceRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  space: SpaceWorldState;
  particles: Particle[];
  floatingTexts: FloatingText[];
  aimAngle: number;
  muzzleFlash: number;
}

function drawPlanetBody(
  ctx: CanvasRenderingContext2D,
  p: SpacePlanetBody,
  isNearest: boolean,
  time: number,
  shipX: number,
  shipY: number
): void {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Outer atmospheric halo
  const halo = ctx.createRadialGradient(0, 0, p.radius * 0.72, 0, 0, p.radius * 1.48);
  halo.addColorStop(0, p.colorRim + '44');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Back half of ring
  if (p.hasRings) {
    ctx.save();
    ctx.rotate(p.ringTilt);
    ctx.strokeStyle = p.colorRim + '66';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.78, p.radius * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Planet globe clipped
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.clip();

  const bodyGrad = ctx.createRadialGradient(
    -p.radius * 0.35,
    -p.radius * 0.35,
    p.radius * 0.1,
    0,
    0,
    p.radius
  );
  bodyGrad.addColorStop(0, p.colorRim);
  bodyGrad.addColorStop(0.55, p.colorCore);
  bodyGrad.addColorStop(1, '#050b18');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);

  // Atmospheric cloud / biome bands
  ctx.fillStyle = p.colorBand + '33';
  const shift = Math.sin(time * 0.18 + p.x) * 8;
  ctx.fillRect(-p.radius, -p.radius * 0.32 + shift * 0.3, p.radius * 2, p.radius * 0.2);
  ctx.fillRect(-p.radius, p.radius * 0.18 - shift * 0.2, p.radius * 2, p.radius * 0.16);
  ctx.restore();

  // Crisp sunlit rim stroke
  ctx.strokeStyle = p.colorRim + '99';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.stroke();

  // Front half of ring
  if (p.hasRings) {
    ctx.save();
    ctx.rotate(p.ringTilt);
    ctx.strokeStyle = p.colorRim + '99';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.78, p.radius * 0.42, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // Target reticle on nearest planet
  const dist = Math.round(Math.hypot(shipX - p.x, shipY - p.y));
  if (isNearest) {
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 18 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Label
  ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isNearest ? '#34d399' : '#c9d7ee';
  ctx.fillText(`${p.name} · ${p.biome}`, 0, p.radius + 32);
  ctx.fillStyle = '#8fa9d1';
  ctx.font = '500 10px "IBM Plex Mono", monospace';
  ctx.fillText(`${dist}m`, 0, p.radius + 45);
  ctx.textAlign = 'left';

  ctx.restore();
}

function drawAsteroid(ctx: CanvasRenderingContext2D, a: SpaceAsteroid): void {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.angle);

  ctx.beginPath();
  for (let i = 0; i < a.vertices.length; i++) {
    const ang = (i / a.vertices.length) * Math.PI * 2;
    const rad = a.radius * a.vertices[i];
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const baseColor =
    a.hitFlash > 0
      ? '#fef08a'
      : a.kind === 'ore'
      ? '#475569'
      : a.kind === 'crystal'
      ? '#2b4b7e'
      : a.kind === 'shard'
      ? '#5b3f22'
      : '#334155';
  ctx.fillStyle = baseColor;
  ctx.fill();
  ctx.strokeStyle =
    a.kind === 'crystal'
      ? '#60a5fa'
      : a.kind === 'shard'
      ? '#f5a623'
      : a.kind === 'ore'
      ? '#94a3b8'
      : '#1e293b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glowing mineral vein flecks
  if (a.kind !== 'rock' && a.hitFlash <= 0) {
    ctx.fillStyle =
      a.kind === 'crystal' ? '#93c5fd' : a.kind === 'shard' ? '#fbbf24' : '#cbd5e1';
    ctx.fillRect(-a.radius * 0.3, -a.radius * 0.25, 5, 5);
    ctx.fillRect(a.radius * 0.15, a.radius * 0.1, 4, 4);
  }

  ctx.restore();

  // Subtle HP bar when damaged
  if (a.hp < a.maxHp) {
    const bw = a.radius * 1.4;
    ctx.fillStyle = 'rgba(8,16,31,0.75)';
    ctx.fillRect(a.x - bw / 2, a.y - a.radius - 10, bw, 4);
    ctx.fillStyle = '#f5a623';
    ctx.fillRect(a.x - bw / 2, a.y - a.radius - 10, bw * Math.max(0, a.hp / a.maxHp), 4);
  }
}

function drawRaider(ctx: CanvasRenderingContext2D, r: SpaceRaider, time: number): void {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.angle);

  // Engine glow
  ctx.fillStyle = `rgba(249, 115, 22, ${0.65 + Math.sin(time * 20) * 0.25})`;
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.lineTo(-27 - Math.random() * 6, 0);
  ctx.lineTo(-16, 4);
  ctx.closePath();
  ctx.fill();

  // Angular pirate interceptor hull
  ctx.fillStyle = r.hitFlash > 0 ? '#fecaca' : '#2c1f2e';
  ctx.strokeStyle = r.state === 'windup' ? '#fef08a' : '#ef4444';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, -16);
  ctx.lineTo(-17, -9);
  ctx.lineTo(-13, 0);
  ctx.lineTo(-17, 9);
  ctx.lineTo(-10, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cockpit slit
  ctx.fillStyle = r.state === 'windup' ? '#fef08a' : '#f97316';
  ctx.fillRect(0, -3, 9, 6);

  ctx.restore();

  // Windup charge halo
  if (r.state === 'windup') {
    ctx.strokeStyle = `rgba(254, 240, 138, ${0.6 + Math.sin(time * 24) * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Health bar
  const bw = 34;
  ctx.fillStyle = 'rgba(8,16,31,0.8)';
  ctx.fillRect(r.x - bw / 2, r.y - 26, bw, 4);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(r.x - bw / 2, r.y - 26, bw * Math.max(0, r.hp / r.maxHp), 4);
}

function drawBuoy(ctx: CanvasRenderingContext2D, b: SpaceAnomalyBuoy, time: number): void {
  if (!b.active) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.5 + b.pulsePhase);
  ctx.save();
  ctx.translate(b.x, b.y);

  // Expanding radio ping ring
  ctx.strokeStyle = `rgba(245, 166, 35, ${(1 - pulse) * 0.65})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22 + pulse * 36, 0, Math.PI * 2);
  ctx.stroke();

  // Buoy octahedron
  ctx.fillStyle = '#1e3766';
  ctx.strokeStyle = '#f5a623';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 16);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fcd34d';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fcd34d';
  ctx.fillText(b.label.toUpperCase(), 0, -24);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawArkShip(
  ctx: CanvasRenderingContext2D,
  space: SpaceWorldState,
  time: number,
  muzzleFlash: number
): void {
  ctx.save();
  ctx.translate(space.shipX, space.shipY);
  ctx.rotate(space.shipAngle);

  const speed = Math.hypot(space.shipVx, space.shipVy);
  const thrustLen =
    (space.boosting ? 46 : 16 + Math.min(20, speed * 0.06)) +
    Math.sin(time * 32) * 4;

  // Twin cobalt ion thruster plumes
  for (const offsetY of [-9, 9]) {
    const grad = ctx.createLinearGradient(-18, offsetY, -18 - thrustLen, offsetY);
    grad.addColorStop(0, space.boosting ? '#fef08a' : '#7dd3fc');
    grad.addColorStop(0.5, space.boosting ? '#f5a623' : '#3b82f6');
    grad.addColorStop(1, 'rgba(59,130,246,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-17, offsetY - 4);
    ctx.lineTo(-18 - thrustLen, offsetY);
    ctx.lineTo(-17, offsetY + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Swept wings matching Ark-7 cockpit palette
  ctx.fillStyle = '#1e3a6b';
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(8, -8);
  ctx.lineTo(-14, -23);
  ctx.lineTo(-19, -18);
  ctx.lineTo(-14, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.lineTo(-14, 23);
  ctx.lineTo(-19, 18);
  ctx.lineTo(-14, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wingtip laser cannon barrels
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-2, -19, 16, 3);
  ctx.fillRect(-2, 16, 16, 3);

  // Muzzle flashes
  if (muzzleFlash > 0) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(17, -17.5, 6 * muzzleFlash, 0, Math.PI * 2);
    ctx.arc(17, 17.5, 6 * muzzleFlash, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main ivory & cobalt fuselage
  ctx.fillStyle = space.shipHitFlash > 0 ? '#fecaca' : '#eef4fc';
  ctx.strokeStyle = '#254173';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(27, 0);
  ctx.lineTo(10, -10);
  ctx.lineTo(-16, -12);
  ctx.lineTo(-20, -6);
  ctx.lineTo(-20, 6);
  ctx.lineTo(-16, 12);
  ctx.lineTo(10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Amber racing stripe
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(-10, -9, 7, 18);

  // Cobalt cockpit canopy
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.ellipse(6, 0, 9, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.ellipse(8, -1.2, 4, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shield shimmer ring on hit
  if (space.shipHitFlash > 0 && space.shield > 0) {
    ctx.strokeStyle = `rgba(96, 165, 250, ${space.shipHitFlash * 2.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawRadar(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  space: SpaceWorldState
): void {
  const r = width < 480 ? 40 : 52;
  const cx = width - r - 18;
  const cy = width < 480 ? 112 : 124;
  const range = 1600;

  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = 'rgba(6, 14, 29, 0.78)';
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crosshair rings
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.stroke();

  const plot = (wx: number, wy: number, color: string, size: number) => {
    const dx = ((wx - space.shipX) / range) * r;
    const dy = ((wy - space.shipY) / range) * r;
    const d = Math.hypot(dx, dy);
    const scale = d > r - 4 ? (r - 4) / d : 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(dx * scale, dy * scale, size, 0, Math.PI * 2);
    ctx.fill();
  };

  for (const p of space.planets) plot(p.x, p.y, '#34d399', 3.5);
  for (const b of space.buoys) if (b.active) plot(b.x, b.y, '#f5a623', 3);
  for (const a of space.asteroids) {
    if (Math.hypot(a.x - space.shipX, a.y - space.shipY) < range) {
      plot(a.x, a.y, '#94a3b8', 1.4);
    }
  }
  for (const rd of space.raiders) plot(rd.x, rd.y, '#ef4444', 2.8);

  // Center player arrow
  ctx.fillStyle = '#eef4fc';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderSpaceScene(p: SpaceRenderParams): void {
  const { ctx, width, height, space, time } = p;

  // Deep twilight indigo cosmic gradient
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    40,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.85
  );
  if (space.sector === 2) {
    bg.addColorStop(0, '#18143b');
    bg.addColorStop(0.6, '#0b1026');
    bg.addColorStop(1, '#040712');
  } else if (space.sector === 3) {
    bg.addColorStop(0, '#22172b');
    bg.addColorStop(0.6, '#0e1326');
    bg.addColorStop(1, '#050812');
  } else {
    bg.addColorStop(0, '#0f2347');
    bg.addColorStop(0.6, '#081229');
    bg.addColorStop(1, '#040814');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Volumetric parallax nebula clouds
  for (const neb of space.nebulae) {
    const sx = width / 2 + (neb.x - p.camX) * 0.28;
    const sy = height / 2 + (neb.y - p.camY) * 0.28;
    if (sx < -neb.r || sx > width + neb.r || sy < -neb.r || sy > height + neb.r) continue;
    const g = ctx.createRadialGradient(sx, sy, neb.r * 0.08, sx, sy, neb.r);
    g.addColorStop(0, neb.color + Math.round(neb.alpha * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Three parallax starfields (+ boost warp streaks!)
  for (const st of space.bgStars) {
    const pf = st.layer === 2 ? 0.55 : st.layer === 1 ? 0.28 : 0.12;
    const sx = (((st.x - p.camX * pf) % width) + width) % width;
    const sy = (((st.y - p.camY * pf) % height) + height) % height;
    const tw = st.a * (0.72 + 0.28 * Math.sin(time * 2.4 + st.x * 0.1));
    ctx.globalAlpha = tw;
    if (space.boosting && st.layer >= 1) {
      ctx.strokeStyle = st.tint;
      ctx.lineWidth = st.r * 0.9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - space.shipVx * 0.055 * pf, sy - space.shipVy * 0.055 * pf);
      ctx.stroke();
    } else {
      ctx.fillStyle = st.tint;
      ctx.fillRect(sx, sy, st.r, st.r);
    }
  }
  ctx.globalAlpha = 1;

  // World-space transform
  ctx.save();
  ctx.translate(width / 2 + p.shakeX, height / 2 + p.shakeY);
  ctx.translate(-p.camX, -p.camY);

  // Subtle sector boundary ring
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.22)';
  ctx.lineWidth = 4;
  ctx.setLineDash([24, 16]);
  ctx.beginPath();
  ctx.arc(0, 0, space.worldRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Planets
  for (const pl of space.planets) {
    drawPlanetBody(
      ctx,
      pl,
      pl.planetId === space.nearestPlanetId,
      time,
      space.shipX,
      space.shipY
    );
  }

  // Anomaly buoys
  for (const b of space.buoys) {
    drawBuoy(ctx, b, time);
  }

  // Asteroids
  for (const a of space.asteroids) {
    drawAsteroid(ctx, a);
  }

  // Pickups
  for (const pk of space.pickups) {
    const bob = Math.sin(time * 6 + pk.bobPhase) * 2.5;
    const col =
      pk.kind === 'ore'
        ? '#cbd5e1'
        : pk.kind === 'crystal'
        ? '#60a5fa'
        : pk.kind === 'shard'
        ? '#f5a623'
        : '#34d399';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(pk.x, pk.y + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eef4fc';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Enemy raiders
  for (const r of space.raiders) {
    drawRaider(ctx, r, time);
  }

  // Projectiles (laser beams, heavy plasma, enemy bolts)
  for (const pr of space.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle);
    if (pr.kind === 'laser') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-14, -2.5, 22, 5);
      ctx.fillStyle = '#eef4fc';
      ctx.fillRect(-8, -1.2, 16, 2.4);
    } else if (pr.kind === 'plasma') {
      ctx.fillStyle = 'rgba(245, 166, 35, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-9, -2.5, 16, 5);
      ctx.fillStyle = '#fecaca';
      ctx.fillRect(-4, -1, 10, 2);
    }
    ctx.restore();
  }

  // Player Ark-7 starship
  drawArkShip(ctx, space, time, p.muzzleFlash);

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

  // Sector mini-radar
  drawRadar(ctx, width, height, space);
}
