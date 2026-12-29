import type { AlienEntity, BiomeType } from '../types';

/**
 * Volumetric 3D-shaded organic alien wildlife species (all 12 biome species).
 */
export function drawSpecies3D(
  ctx: CanvasRenderingContext2D,
  alien: AlienEntity,
  y: number,
  time: number
): void {
  ctx.save();
  ctx.translate(Math.round(alien.x), Math.round(y));

  // Contact shadow
  const shGrad = ctx.createRadialGradient(0, 2, 2, 0, 2, alien.size * 0.82);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.45)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(0, 2, alien.size * 0.82, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = Math.abs(Math.sin(alien.walkPhase)) * 3.5;
  ctx.scale(alien.facing, 1);

  const detected = alien.behavior === 'territorial' && alien.state === 'INSPECT';
  if (detected) {
    const pulse = 0.35 + 0.3 * Math.sin(time * 8);
    ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -alien.size * 0.65, alien.size * (0.95 + (Math.sin(time * 6) + 1) * 0.18), 0, Math.PI * 2);
    ctx.stroke();
  }

  const sp = alien.speciesId;

  if (sp === 'sp-pelagic-ray') {
    // Undulating translucent ribbon-ray glider
    const hover = Math.sin(time * 3.2 + alien.homeX) * 6;
    const flap = Math.sin(time * 5 + alien.homeX) * 5;
    const g = ctx.createLinearGradient(-22, -40 + hover, 20, -24 + hover);
    g.addColorStop(0, '#0e7490');
    g.addColorStop(0.5, '#67e8f9');
    g.addColorStop(1, '#cffafe');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-26, -34 + hover + flap);
    ctx.quadraticCurveTo(0, -48 + hover, 22, -32 + hover);
    ctx.quadraticCurveTo(0, -22 + hover - flap * 0.4, -26, -34 + hover + flap);
    ctx.fill();
    // Trailing ribbon tail
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-22, -34 + hover + flap * 0.7);
    ctx.quadraticCurveTo(-36, -28 + hover - flap, -46, -36 + hover + flap);
    ctx.stroke();
    ctx.fillStyle = '#083344';
    ctx.beginPath();
    ctx.arc(14, -33 + hover, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp === 'sp-tide-lantern') {
    // Glowing bioluminescent jellyfish drifter
    const hover = Math.sin(time * 2.5 + alien.homeX) * 8;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    const bell = ctx.createRadialGradient(-3, -44 + hover, 2, 0, -40 + hover, 15);
    bell.addColorStop(0, '#e0f2fe');
    bell.addColorStop(0.6, '#38bdf8');
    bell.addColorStop(1, '#0369a1');
    ctx.fillStyle = bell;
    ctx.beginPath();
    ctx.arc(0, -38 + hover, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
    ctx.lineWidth = 1.8;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4.5, -38 + hover);
      ctx.quadraticCurveTo(i * 5 + Math.sin(time * 4 + i) * 5, -24 + hover, i * 4, -10 + hover * 0.3);
      ctx.stroke();
    }
  } else if (sp === 'sp-spore-stag') {
    // Antlered glowing mycelium herbivore
    const g = ctx.createLinearGradient(-16, -34 - bob, 16, -12 - bob);
    g.addColorStop(0, '#5b21b6');
    g.addColorStop(0.5, '#a78bfa');
    g.addColorStop(1, '#ede9fe');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -22 - bob, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(-12, -14, 4, 14);
    ctx.fillRect(-4, -14, 4, 14);
    ctx.fillRect(6, -14, 4, 14);
    ctx.fillRect(12, -14, 4, 14);
    // Neck & head
    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.ellipse(16, -30 - bob, 7, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Glowing antlers
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, -34 - bob);
    ctx.lineTo(10, -47 - bob);
    ctx.moveTo(12, -41 - bob);
    ctx.lineTo(18, -46 - bob);
    ctx.stroke();
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(18, -32 - bob, 3, 2);
  } else if (sp === 'sp-prism-moth') {
    // Faceted crystalline floating moth
    const hover = Math.sin(time * 5 + alien.homeX) * 6;
    const wing = Math.sin(time * 12) * 8;
    const wg = ctx.createLinearGradient(-16, -42 + hover, 16, -24 + hover);
    wg.addColorStop(0, '#38bdf8');
    wg.addColorStop(0.5, '#f0f9ff');
    wg.addColorStop(1, '#818cf8');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(0, -34 + hover);
    ctx.lineTo(-18, -48 + hover + wing);
    ctx.lineTo(-10, -24 + hover);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -34 + hover);
    ctx.lineTo(18, -48 + hover - wing);
    ctx.lineTo(10, -24 + hover);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(0, -34 + hover, 5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp === 'sp-cinder-beetle') {
    // Lava-plated giant scarab
    const shell = ctx.createRadialGradient(-4, -18 - bob, 3, 0, -14 - bob, 20);
    shell.addColorStop(0, '#fbbf24');
    shell.addColorStop(0.5, '#9a3412');
    shell.addColorStop(1, '#292524');
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.ellipse(0, -14 - bob, 18, 12, 0, Math.PI, 0);
    ctx.lineTo(18, -6 - bob);
    ctx.lineTo(-18, -6 - bob);
    ctx.closePath();
    ctx.fill();
    // Glowing lava seam
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -10 - bob);
    ctx.lineTo(14, -10 - bob);
    ctx.stroke();
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-13, -7, 4, 7);
    ctx.fillRect(-2, -7, 4, 7);
    ctx.fillRect(9, -7, 4, 7);
  } else if (sp === 'sp-frost-hare') {
    // Fluffy horned glacier pika
    const hop = Math.abs(Math.sin(alien.walkPhase * 1.4)) * 7;
    const g = ctx.createRadialGradient(2, -16 - hop, 3, 0, -14 - hop, 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.7, '#bae6fd');
    g.addColorStop(1, '#64748b');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -14 - hop, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(11, -20 - hop, 7, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(7, -30 - hop, 2.8, 7, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(12, -29 - hop, 2.5, 6.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(14, -21 - hop, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp === 'sp-amber-fox') {
    // Nimble amber jungle fox-lizard
    const g = ctx.createLinearGradient(-15, -24 - bob, 16, -12 - bob);
    g.addColorStop(0, '#b45309');
    g.addColorStop(0.55, '#fbbf24');
    g.addColorStop(1, '#fef3c7');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -16 - bob, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bushy crest tail
    ctx.beginPath();
    ctx.moveTo(-12, -16 - bob);
    ctx.quadraticCurveTo(-28, -28 - bob + Math.sin(time * 6) * 4, -22, -10 - bob);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-10, -10, 3.5, 10);
    ctx.fillRect(6, -10, 3.5, 10);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(14, -22 - bob, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(16, -24 - bob, 2.5, 2.5);
  } else {
    // Non-hostile proximity-detecting armored alien wildlife species
    const g = ctx.createLinearGradient(-20, -alien.size, 20, 0);
    g.addColorStop(0, '#431407');
    g.addColorStop(0.45, alien.color);
    g.addColorStop(1, alien.accent);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-alien.size * 0.65, -4);
    ctx.lineTo(-alien.size * 0.45, -alien.size * 0.92 - bob);
    ctx.lineTo(alien.size * 0.15, -alien.size * 1.05 - bob);
    ctx.lineTo(alien.size * 0.62, -alien.size * 0.65 - bob);
    ctx.lineTo(alien.size * 0.72, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing dorsal spines & eye
    ctx.fillStyle = detected ? '#fef08a' : alien.accent;
    ctx.shadowColor = detected ? '#fbbf24' : alien.accent;
    ctx.shadowBlur = detected ? 11 : 7;
    ctx.beginPath();
    ctx.moveTo(-8, -alien.size * 0.92 - bob);
    ctx.lineTo(-3, -alien.size * 1.22 - bob);
    ctx.lineTo(2, -alien.size * 0.95 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(alien.size * 0.25, -alien.size * 0.72 - bob, 6, 4);
    ctx.shadowBlur = 0;
  }

  ctx.restore();

  if (detected) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('! NEARBY', alien.x, y - alien.size - (alien.scanned || alien.scanProgress > 0 ? 35 : 22));
    ctx.textAlign = 'left';
  }

  if (alien.scanned) {
    ctx.fillStyle = '#34d399';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CODEX ✓', alien.x, y - alien.size - 24);
    ctx.textAlign = 'left';
  } else if (alien.scanProgress > 0) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(alien.x - 20, y - alien.size - 24, 40, 5);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(alien.x - 20, y - alien.size - 24, 40 * alien.scanProgress, 5);
  }
}

/**
 * Draws a glowing ancient derelict salvage pod (found especially on empty planets).
 */
export function drawDerelictPod3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opened: boolean,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const g = ctx.createLinearGradient(-22, -32, 22, 0);
  g.addColorStop(0, '#334155');
  g.addColorStop(0.45, '#cbd5e1');
  g.addColorStop(1, '#1e293b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-16, -28);
  ctx.lineTo(16, -28);
  ctx.lineTo(22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (!opened) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    ctx.fillStyle = `rgba(56, 189, 248, ${0.6 + pulse * 0.4})`;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.fillRect(-10, -18, 20, 6);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SALVAGE POD', 0, -38);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -18, 20, 6);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOOTED', 0, -36);
  }
  ctx.restore();
}

/**
 * Draws the dramatic glowing Combat Arena Obelisk & dome boundary on Arena planets.
 */
export function drawArenaObelisk3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  cleared: boolean,
  wave: number,
  time: number,
  biome: BiomeType
): void {
  const accent = cleared
    ? '#34d399'
    : active
    ? '#f43f5e'
    : biome === 'Frozen'
    ? '#38bdf8'
    : '#f59e0b';

  ctx.save();
  ctx.translate(x, y);

  // Arena combat dome glow
  if (active) {
    const domeGrad = ctx.createRadialGradient(0, -40, 20, 0, -40, 340);
    domeGrad.addColorStop(0, 'rgba(244, 63, 94, 0.04)');
    domeGrad.addColorStop(0.85, 'rgba(244, 63, 94, 0.14)');
    domeGrad.addColorStop(1, 'rgba(244, 63, 94, 0.35)');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 340, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.6)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 340, Math.PI, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Pedestal shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 42, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base platform
  const baseGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  baseGrad.addColorStop(0, '#1e293b');
  baseGrad.addColorStop(0.5, '#64748b');
  baseGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.lineTo(-26, -18);
  ctx.lineTo(26, -18);
  ctx.lineTo(36, 0);
  ctx.closePath();
  ctx.fill();

  // Monolith spire
  const hover = Math.sin(time * 2.4) * 5;
  const obGrad = ctx.createLinearGradient(-14, -95, 14, -20);
  obGrad.addColorStop(0, '#1e293b');
  obGrad.addColorStop(0.45, '#94a3b8');
  obGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = obGrad;
  ctx.beginPath();
  ctx.moveTo(0, -112 + hover);
  ctx.lineTo(14, -76 + hover);
  ctx.lineTo(10, -24 + hover);
  ctx.lineTo(0, -16 + hover);
  ctx.lineTo(-10, -24 + hover);
  ctx.lineTo(-14, -76 + hover);
  ctx.closePath();
  ctx.fill();

  // Glowing energy core
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(0, -90 + hover);
  ctx.lineTo(5, -66 + hover);
  ctx.lineTo(0, -40 + hover);
  ctx.lineTo(-5, -66 + hover);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.textAlign = 'center';
  ctx.font = '700 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = accent;
  ctx.fillText(
    cleared
      ? 'ARENA CLEARED ✓'
      : active
      ? `ARENA WAVE ${wave}/3`
      : 'COMBAT ARENA · [E / FIRE]',
    0,
    -126 + hover
  );
  ctx.restore();
}
