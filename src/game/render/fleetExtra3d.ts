/**
 * 10 additional distinct 3D-shaded starship classes for the expanded 15-ship fleet market.
 * Each has its own silhouette, metallic palette, wing geometry, canopy, and thruster arrangement.
 */

function poly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1
): void {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function plume(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hw: number,
  len: number,
  inner: string,
  mid: string
): void {
  if (len <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, inner);
  g.addColorStop(0.65, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -hw);
  ctx.quadraticCurveTo(len * 0.45, -hw * 0.5, len, 0);
  ctx.quadraticCurveTo(len * 0.45, hw * 0.5, 0, hw);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function canopy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  hi: string,
  mid: string,
  dark: string
): void {
  const g = ctx.createRadialGradient(x - rx * 0.25, y - ry * 0.3, 1, x, y, rx * 1.15);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, hi);
  g.addColorStop(0.65, mid);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.7)';
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

function metalGrad(
  ctx: CanvasRenderingContext2D,
  span: number,
  hit: boolean,
  light: string,
  mid: string,
  dark: string
): CanvasGradient {
  const g = ctx.createLinearGradient(0, -span, 0, span);
  g.addColorStop(0, hit ? '#fecaca' : light);
  g.addColorStop(0.5, hit ? '#ef4444' : mid);
  g.addColorStop(1, hit ? '#7f1d1d' : dark);
  return g;
}

/** Returns true if shipId was drawn by this module. */
export function drawExtraShip3D(
  ctx: CanvasRenderingContext2D,
  shipId: string,
  pLen: number,
  hit: boolean
): boolean {
  if (shipId === 'viper') {
    // Twin-blade emerald striker with split needle forks
    plume(ctx, -23, -8, 3.2, pLen * 1.05, '#bbf7d0', '#10b981');
    plume(ctx, -23, 8, 3.2, pLen * 1.05, '#bbf7d0', '#10b981');
    const g = metalGrad(ctx, 26, hit, '#86efac', '#15803d', '#052e16');
    for (const s of [-1, 1]) {
      poly(ctx, [[32, s * 6], [6, s * 10], [-14, s * 28], [-22, s * 24], [-14, s * 11], [-22, s * 6]], g, '#022c22');
      poly(ctx, [[36, s * 6.5], [14, s * 8], [14, s * 4.2]], '#1e293b', '#4ade80', 0.8);
    }
    poly(ctx, [[22, 0], [4, -7], [-22, -8], [-25, 0], [-22, 8], [4, 7]], metalGrad(ctx, 8, hit, '#cbd5e1', '#334155', '#0f172a'), '#10b981');
    canopy(ctx, 6, 0, 7, 3, '#d1fae5', '#10b981', '#064e3b');
    return true;
  }

  if (shipId === 'phantom') {
    // Ultra-wide obsidian flying-wing stealth craft
    plume(ctx, -18, -5, 2.8, pLen * 0.9, '#ddd6fe', '#7c3aed');
    plume(ctx, -18, 5, 2.8, pLen * 0.9, '#ddd6fe', '#7c3aed');
    const g = metalGrad(ctx, 36, hit, '#475569', '#1e1b4b', '#09090b');
    poly(ctx, [[24, 0], [2, -16], [-12, -36], [-22, -30], [-14, -12], [-20, 0], [-14, 12], [-22, 30], [-12, 36], [2, 16]], g, '#6d28d9', 1.1);
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(12, s * 6);
      ctx.lineTo(-10, s * 28);
      ctx.stroke();
    }
    canopy(ctx, 7, 0, 7.5, 2.7, '#e9d5ff', '#7c3aed', '#1e1b4b');
    return true;
  }

  if (shipId === 'valkyrie') {
    // Forward-swept pearl & sapphire ace interceptor
    plume(ctx, -24, 0, 4.5, pLen * 1.25, '#e0f2fe', '#2563eb');
    const g = metalGrad(ctx, 32, hit, '#ffffff', '#dbeafe', '#1e40af');
    for (const s of [-1, 1]) {
      poly(ctx, [[8, s * 5], [16, s * 32], [6, s * 33], [-6, s * 11], [-18, s * 9]], g, '#1e3a8a', 1);
      poly(ctx, [[-12, s * 6], [-26, s * 18], [-27, s * 12], [-17, s * 5]], '#2563eb', '#0f172a', 0.8);
    }
    poly(ctx, [[36, 0], [16, -5.5], [-18, -7], [-25, 0], [-18, 7], [16, 5.5]], g, '#1e3a8a', 1);
    canopy(ctx, 13, 0, 8.2, 3.1, '#fef08a', '#3b82f6', '#172554');
    return true;
  }

  if (shipId === 'titan') {
    // Heavy industrial orange & steel armored corvette
    plume(ctx, -28, -14, 4.5, pLen * 0.9, '#fef08a', '#f97316');
    plume(ctx, -28, 14, 4.5, pLen * 0.9, '#fef08a', '#f97316');
    plume(ctx, -28, 0, 4, pLen * 0.8, '#fef08a', '#ea580c');
    const steel = metalGrad(ctx, 24, hit, '#94a3b8', '#475569', '#1e293b');
    const armor = metalGrad(ctx, 20, hit, '#fdba74', '#ea580c', '#7c2d12');
    for (const s of [-1, 1]) {
      poly(ctx, [[22, s * 10], [-28, s * 10], [-29, s * 22], [10, s * 24], [24, s * 18]], steel, '#0f172a', 1.1);
      poly(ctx, [[12, s * 12], [-12, s * 12], [-14, s * 21], [8, s * 21]], armor, '#431407', 0.8);
    }
    poly(ctx, [[26, -9], [26, 9], [-27, 11], [-27, -11]], steel, '#0f172a', 1.2);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-10, -4, 18, 8);
    canopy(ctx, 16, 0, 5.5, 4.8, '#bae6fd', '#0284c7', '#0c4a6e');
    return true;
  }

  if (shipId === 'corsair') {
    // Crimson-gold notched pirate raider fighter
    plume(ctx, -24, -10, 3.6, pLen * 1.1, '#fed7aa', '#dc2626');
    plume(ctx, -24, 10, 3.6, pLen * 1.1, '#fed7aa', '#dc2626');
    const g = metalGrad(ctx, 30, hit, '#fca5a5', '#b91c1c', '#450a0a');
    for (const s of [-1, 1]) {
      poly(ctx, [[14, s * 5], [-4, s * 29], [-18, s * 26], [-10, s * 15], [-24, s * 12], [-20, s * 5]], g, '#fbbf24', 0.95);
    }
    poly(ctx, [[34, 0], [10, -6], [-22, -7.5], [-26, 0], [-22, 7.5], [10, 6]], g, '#fbbf24', 1);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, -2.5, 16, 5);
    canopy(ctx, 12, 0, 6.8, 2.8, '#fef08a', '#d97706', '#451a03');
    return true;
  }

  if (shipId === 'tempest') {
    // Twin-boom cyan/white escort frigate
    plume(ctx, -30, -18, 4.2, pLen, '#e0f2fe', '#06b6d4');
    plume(ctx, -30, 18, 4.2, pLen, '#e0f2fe', '#06b6d4');
    const g = metalGrad(ctx, 26, hit, '#f8fafc', '#64748b', '#0f172a');
    for (const s of [-1, 1]) {
      poly(ctx, [[30, s * 14], [30, s * 21], [-30, s * 22], [-30, s * 13]], g, '#06b6d4', 0.95);
      poly(ctx, [[4, s * 6], [-16, s * 14], [-16, s * 6]], '#0891b2', '#0f172a', 0.8);
    }
    poly(ctx, [[22, -7], [14, -9], [-20, -9], [-24, 0], [-20, 9], [14, 9], [22, 7]], g, '#0f172a', 1.1);
    canopy(ctx, 10, 0, 7.2, 4.2, '#cffafe', '#06b6d4', '#164e63');
    return true;
  }

  if (shipId === 'aegis') {
    // Rounded white/cobalt shield-cruiser with emitter arcs
    plume(ctx, -26, -12, 4, pLen * 0.9, '#dbeafe', '#3b82f6');
    plume(ctx, -26, 12, 4, pLen * 0.9, '#dbeafe', '#3b82f6');
    const g = metalGrad(ctx, 28, hit, '#f8fafc', '#93c5fd', '#1e3a8a');
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 23, -1.1, 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 23, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
    poly(ctx, [[26, 0], [16, -14], [-10, -20], [-24, -10], [-24, 10], [-10, 20], [16, 14]], g, '#1e3a8a', 1.1);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-6, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    canopy(ctx, 11, 0, 7.4, 3.8, '#e0f2fe', '#0284c7', '#082f49');
    return true;
  }

  if (shipId === 'nebula') {
    // Swept violet/magenta crescent plasma bomber
    plume(ctx, -22, -16, 3.6, pLen * 1.1, '#f5d0fe', '#d946ef');
    plume(ctx, -22, 16, 3.6, pLen * 1.1, '#f5d0fe', '#d946ef');
    plume(ctx, -24, 0, 4.2, pLen * 1.1, '#e879f9', '#7e22ce');
    const g = metalGrad(ctx, 32, hit, '#f0abfc', '#7e22ce', '#2e1065');
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(22, s * 4);
      ctx.quadraticCurveTo(4, s * 30, -24, s * 32);
      ctx.quadraticCurveTo(-12, s * 16, -20, s * 6);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#fae8ff';
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }
    poly(ctx, [[30, 0], [8, -8], [-22, -9], [-26, 0], [-22, 9], [8, 8]], g, '#3b0764', 1);
    canopy(ctx, 8, 0, 8, 3.4, '#fae8ff', '#e879f9', '#4a044e');
    return true;
  }

  if (shipId === 'sovereign') {
    // Massive gunmetal & gold Dreadnought battleship
    plume(ctx, -32, -14, 5.2, pLen * 1.15, '#fef08a', '#f59e0b');
    plume(ctx, -32, 14, 5.2, pLen * 1.15, '#fef08a', '#f59e0b');
    plume(ctx, -34, 0, 6, pLen * 1.25, '#e0f2fe', '#0ea5e9');
    const dark = metalGrad(ctx, 26, hit, '#64748b', '#1e293b', '#020617');
    const gold = metalGrad(ctx, 20, hit, '#fef08a', '#ca8a04', '#713f12');
    for (const s of [-1, 1]) {
      poly(ctx, [[16, s * 9], [-4, s * 28], [-28, s * 28], [-32, s * 16], [-18, s * 8]], dark, '#eab308', 1);
      poly(ctx, [[30, s * 7], [6, s * 14], [-14, s * 14], [-14, s * 8]], gold, '#0f172a', 0.8);
    }
    poly(ctx, [[38, -4], [38, 4], [18, 12], [-28, 14], [-34, 0], [-28, -14], [18, -12]], dark, '#facc15', 1.2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-18, -3, 24, 6);
    canopy(ctx, 18, 0, 7.2, 4, '#fef9c3', '#f59e0b', '#451a03');
    return true;
  }

  if (shipId === 'celestial') {
    // Apex white/platinum/gold solar-crown flagship
    plume(ctx, -30, -18, 4.8, pLen * 1.3, '#fef9c3', '#38bdf8');
    plume(ctx, -30, 18, 4.8, pLen * 1.3, '#fef9c3', '#38bdf8');
    plume(ctx, -32, 0, 5.8, pLen * 1.4, '#ffffff', '#60a5fa');
    const pearl = metalGrad(ctx, 34, hit, '#ffffff', '#e2e8f0', '#64748b');
    const gold = metalGrad(ctx, 24, hit, '#fef9c3', '#facc15', '#a16207');
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-6, 0, 28, Math.PI * 0.45, Math.PI * 1.55);
    ctx.stroke();
    for (const s of [-1, 1]) {
      poly(ctx, [[22, s * 5], [2, s * 34], [-18, s * 32], [-10, s * 16], [-28, s * 14], [-22, s * 5]], pearl, '#eab308', 1.05);
      poly(ctx, [[12, s * 8], [-6, s * 24], [-12, s * 22], [2, s * 8]], gold, '#422006', 0.7);
    }
    poly(ctx, [[40, 0], [20, -7], [-12, -9], [-30, -6], [-32, 0], [-30, 6], [-12, 9], [20, 7]], pearl, '#eab308', 1.2);
    canopy(ctx, 16, 0, 9.5, 3.6, '#ffffff', '#38bdf8', '#0c4a6e');
    return true;
  }

  return false;
}
