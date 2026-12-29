/**
 * Volumetric 3D-shaded AETHER Security Flying Drone matching the user's reference droid:
 * - Patrolling Form: tucked side shield pods, glowing cyan side slits, orange-red cyclops eye & red flare
 * - Attacking Form: side pods slide open exposing twin glowing cyan weapon barrels & red targeting lasers
 * - Scanning Form: sweeping cyan holographic scan cone aimed automatically at nearby alien species
 */

export interface AetherDroneOptions {
  mode: 'patrol' | 'attack' | 'scan';
  time: number;
  attackOpen?: number; // 0 (closed) .. 1 (fully open)
  aiConnected?: boolean;
  scanTarget?: { x: number; y: number; progress: number; name?: string } | null;
  attackTarget?: { x: number; y: number } | null;
  facing?: 1 | -1;
}

export function drawAetherDrone3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: AetherDroneOptions
): void {
  const { time, mode } = opts;
  const open = Math.max(0, Math.min(1, opts.attackOpen ?? (mode === 'attack' ? 1 : 0)));
  const r = 14.5;

  // Holographic cyan scan cone projected from drone's corner lamp onto target creature
  if (mode === 'scan' && opts.scanTarget) {
    const tx = opts.scanTarget.x;
    const ty = opts.scanTarget.y;
    const lampX = x + (tx >= x ? 7 : -7);
    const lampY = y + 8;

    ctx.save();
    const beamGrad = ctx.createLinearGradient(lampX, lampY, tx, ty);
    beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.58)');
    beamGrad.addColorStop(0.65, 'rgba(34, 211, 238, 0.22)');
    beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0.04)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(lampX, lampY);
    ctx.lineTo(tx - 24, ty + 8);
    ctx.lineTo(tx + 24, ty + 8);
    ctx.closePath();
    ctx.fill();

    // Moving horizontal scan line sweeping over target
    const sweep = (time * 2.2) % 1;
    const sy = lampY + (ty - lampY) * sweep;
    const sxL = lampX + (tx - 24 - lampX) * sweep;
    const sxR = lampX + (tx + 24 - lampX) * sweep;
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sxL, sy);
    ctx.lineTo(sxR, sy);
    ctx.stroke();

    // Target progress ring
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty - 14, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * opts.scanTarget.progress);
    ctx.stroke();

    ctx.fillStyle = '#a5f3fc';
    ctx.font = '700 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${Math.round(opts.scanTarget.progress * 100)}%`, tx, ty - 38);
    ctx.restore();
  }

  // Subtle ambient patrol blue spotlight cone downward
  if (mode === 'patrol') {
    const dir = opts.facing ?? 1;
    const spot = ctx.createLinearGradient(x + dir * 7, y + 7, x + dir * 32, y + 48);
    spot.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    spot.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.moveTo(x + dir * 6, y + 6);
    ctx.lineTo(x + dir * 18, y + 48);
    ctx.lineTo(x + dir * 48, y + 44);
    ctx.closePath();
    ctx.fill();
  }

  // Attacking red laser targeting line
  if (mode === 'attack' && opts.attackTarget) {
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x, y + 1);
    ctx.lineTo(opts.attackTarget.x, opts.attackTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);

  // Subtle hover shadow ring far below drone
  const hGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.35);
  hGlow.addColorStop(0, mode === 'attack' ? 'rgba(244, 63, 94, 0.24)' : 'rgba(56, 189, 248, 0.2)');
  hGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hGlow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
  ctx.fill();

  // Twin vertical red-tipped antennas behind sphere
  for (const ax of [-8, 8]) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ax, -10);
    ctx.lineTo(ax * 1.15, -24);
    ctx.stroke();
    ctx.fillStyle = opts.aiConnected ? '#38bdf8' : '#ef4444';
    ctx.shadowColor = opts.aiConnected ? '#38bdf8' : '#ef4444';
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(ax * 1.15, -24.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Sliding side weapon pods (Patrolling: closed, Attacking: slid out with twin cyan emitter barrels!)
  const slide = open * 7.5;
  for (const side of [-1, 1]) {
    if (open > 0.08) {
      // Exposed internal gun mount rail
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(side * (r - 2) - (side < 0 ? slide : 0), -4, slide + 2, 8);
      // Glowing cyan rail plasma emitter tip
      ctx.fillStyle = '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 8;
      ctx.fillRect(side * (r + slide - 1) - (side < 0 ? 3 : 0), -5.5, 3, 11);
      ctx.shadowBlur = 0;
    }

    // Outer circular armor shield pod cap
    const px = side * (r - 1 + slide * 0.8);
    const podGrad = ctx.createLinearGradient(px - 3, -9, px + 3, 9);
    podGrad.addColorStop(0, '#948d82');
    podGrad.addColorStop(0.5, '#47433e');
    podGrad.addColorStop(1, '#1e1c1a');
    ctx.fillStyle = podGrad;
    ctx.beginPath();
    ctx.ellipse(px, 0, 3.6, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing vertical cyan side slit vent
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 5;
    ctx.fillRect(px - side * 1.1 - 0.8, -4.5, 1.6, 9);
    ctx.shadowBlur = 0;
  }

  // Main brushed titanium/bronze-grey armored spherical orb
  const orbGrad = ctx.createRadialGradient(-5, -6, 2, 0, 0, r);
  orbGrad.addColorStop(0, '#d6cfc2');
  orbGrad.addColorStop(0.32, '#8b8378');
  orbGrad.addColorStop(0.7, '#44413c');
  orbGrad.addColorStop(1, '#18181b');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Matte dark top armor cap stripe ("CYBER" brow plate)
  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.arc(0, -1, r * 0.96, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.lineTo(5, -4);
  ctx.lineTo(-5, -4);
  ctx.closePath();
  ctx.fill();

  // Red brow indicator line
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88, -Math.PI * 0.68, -Math.PI * 0.32);
  ctx.stroke();

  // Panel seam grooves
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Central deep recessed cyclops camera housing
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(0, 2.2, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#71717a';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Glowing orange-red iris core lens
  const pulse = 0.85 + Math.sin(time * (mode === 'attack' ? 14 : 5)) * 0.15;
  const eyeColor = mode === 'scan' ? '#22d3ee' : '#f97316';
  const iris = ctx.createRadialGradient(-0.8, 1.5, 0.6, 0, 2.2, 5.2);
  iris.addColorStop(0, '#ffffff');
  iris.addColorStop(0.35, mode === 'scan' ? '#67e8f9' : '#fb923c');
  iris.addColorStop(0.75, mode === 'scan' ? '#0284c7' : '#dc2626');
  iris.addColorStop(1, '#1c1917');
  ctx.fillStyle = iris;
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 2.2, 4.8, 0, Math.PI * 2);
  ctx.fill();

  // Signature vertical optical lens flare streak
  ctx.strokeStyle = mode === 'scan' ? 'rgba(103, 232, 249, 0.72)' : 'rgba(239, 68, 68, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 2.2 - 12 * pulse);
  ctx.lineTo(0, 2.2 + 12 * pulse);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Lower-right corner blue dual projector lamp
  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(7.5, 7.5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Tiny AI-LINK live indicator dot on upper cheek when user connects any LLM API
  if (opts.aiConnected) {
    ctx.fillStyle = '#34d399';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(-7.5, -5.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}
