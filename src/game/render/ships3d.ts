/**
 * Volumetric 3D-shaded aerospace renderer for:
 *  - All 5 player fleet ships (modeled directly on the user's 5 player reference designs)
 *  - All 5 distinct enemy ship classes (modeled directly on the user's 5 enemy reference designs)
 *  - Interactive 3D turntable showroom preview for the Docking Store (StationShop)
 *  - 3D rotating isometric Orbital Docking Station
 *
 * Uses directional metallic key/rim lighting, cast ambient occlusion, specular
 * canopy glass, glowing turbine rings, panel seams, and dynamic banking perspective.
 */
import type { SpaceRaider } from '../types';
import { drawExtraShip3D } from './fleetExtra3d';

function drawBevelPoly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.1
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

function drawPlume(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  halfW: number,
  len: number,
  inner: string,
  mid: string,
  angle = Math.PI
): void {
  if (len <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.22, inner);
  g.addColorStop(0.58, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -halfW);
  ctx.quadraticCurveTo(len * 0.45, -halfW * 0.55, len, 0);
  ctx.quadraticCurveTo(len * 0.45, halfW * 0.55, 0, halfW);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTurbineRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  glowColor: string,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  const rim = ctx.createRadialGradient(-rx * 0.25, -ry * 0.25, rx * 0.2, 0, 0, Math.max(rx, ry) * 1.15);
  rim.addColorStop(0, '#334155');
  rim.addColorStop(0.65, '#0f172a');
  rim.addColorStop(1, '#475569');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.35, glowColor);
  core.addColorStop(1, 'rgba(0,0,0,0.85)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.84, ry * 0.84, 0, 0, Math.PI * 2);
  ctx.fill();

  // Spinning compressor blades
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 6; i++) {
    const a = time * 10 + (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * rx * 0.78, Math.sin(a) * ry * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCanopy3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  hi: string,
  mid: string,
  dark: string,
  frame = '#1e293b'
): void {
  ctx.save();
  ctx.translate(x, y);
  // Recessed bezel
  ctx.fillStyle = frame;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx + 1.4, ry + 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curved glass dome with top-left specular key light
  const g = ctx.createRadialGradient(-rx * 0.28, -ry * 0.35, rx * 0.08, 0, 0, rx * 1.15);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.22, hi);
  g.addColorStop(0.58, mid);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp curved reflection streak
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = Math.max(0.8, ry * 0.24);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.1, -ry * 0.28, rx * 0.62, ry * 0.28, -0.05, Math.PI * 1.08, Math.PI * 1.88);
  ctx.stroke();

  // Canopy brace rib
  ctx.strokeStyle = 'rgba(15,23,42,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rx * 0.1, -ry);
  ctx.lineTo(rx * 0.1, ry);
  ctx.stroke();
  ctx.restore();
}

function drawCastDropShadow(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  ctx.translate(-3, 5);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * High-detail 3D-shaded player spacecraft oriented along +X axis, centered at (0, 0).
 */
export function drawShip3D(
  ctx: CanvasRenderingContext2D,
  shipId: string,
  thrust: number,
  time: number,
  hitFlash: boolean,
  boosting: boolean,
  inShowroom = false
): void {
  ctx.save();
  // No drop shadow in empty space — only draw grounded shadow in the Docking Hangar showroom
  if (inShowroom) {
    drawCastDropShadow(ctx, 26, 15);
  }

  const flick = 0.88 + Math.sin(time * 38) * 0.14;
  const pLen = (boosting ? 36 : 16) * Math.max(0.35, thrust) * flick;

  if (drawExtraShip3D(ctx, shipId, pLen, hitFlash)) {
    // Wingtip navigation strobes
    const blink = Math.sin(time * 5) > 0;
    ctx.fillStyle = blink ? '#f87171' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(-10, -24, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = blink ? '#34d399' : '#065f46';
    ctx.beginPath();
    ctx.arc(-10, 24, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (shipId === 'kestrel') {
    // === REF #3: Crisp White / Obsidian / Crimson VF Interceptor ===
    drawPlume(ctx, -22, -7.5, 3.6, pLen, '#fef08a', '#f97316');
    drawPlume(ctx, -22, 7.5, 3.6, pLen, '#fef08a', '#f97316');

    const wTop = ctx.createLinearGradient(0, -32, 0, 32);
    wTop.addColorStop(0, hitFlash ? '#fecaca' : '#ffffff');
    wTop.addColorStop(0.5, hitFlash ? '#fca5a5' : '#e2e8f0');
    wTop.addColorStop(1, hitFlash ? '#ef4444' : '#94a3b8');

    // Outer swept white delta wings
    for (const s of [-1, 1]) {
      drawBevelPoly(
        ctx,
        [[8, s * 6], [-8, s * 32], [-18, s * 30], [-14, s * 22], [-19, s * 17], [-16, s * 8]],
        wTop,
        '#475569',
        0.9
      );
      // Black leading-edge armor trim
      drawBevelPoly(
        ctx,
        [[8, s * 6], [-8, s * 32], [-11, s * 30], [2, s * 8]],
        '#111827'
      );
      // Crimson racing stripe
      drawBevelPoly(
        ctx,
        [[3, s * 8], [-11, s * 29], [-14, s * 27], [-1, s * 8]],
        '#dc2626'
      );
      // Small forward canard
      drawBevelPoly(
        ctx,
        [[18, s * 3.5], [10, s * 11], [7, s * 10], [11, s * 4.5]],
        '#1e293b',
        '#dc2626',
        0.8
      );
      // Canted rear vertical fin
      drawBevelPoly(
        ctx,
        [[-15, s * 11], [-27, s * 19], [-29, s * 14], [-18, s * 8]],
        '#f8fafc',
        '#1e293b',
        0.85
      );
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-17, s * 11);
      ctx.lineTo(-27, s * 17.5);
      ctx.stroke();

      // Twin dark engine nacelles
      const nacG = ctx.createLinearGradient(-22, s * 4, -22, s * 11);
      nacG.addColorStop(0, '#475569');
      nacG.addColorStop(0.5, '#0f172a');
      nacG.addColorStop(1, '#1e293b');
      drawBevelPoly(
        ctx,
        [[-2, s * 4], [-22, s * 4], [-25, s * 7.5], [-22, s * 11], [-2, s * 10]],
        nacG,
        '#020617',
        0.8
      );
      // Afterburner nozzle cone
      drawBevelPoly(
        ctx,
        [[-21, s * 5.2], [-27, s * 6.5], [-27, s * 8.5], [-21, s * 9.8]],
        '#64748b',
        '#0f172a',
        0.6
      );
    }

    // Main sculpted needle fuselage
    const fGrad = ctx.createLinearGradient(0, -7, 0, 7);
    fGrad.addColorStop(0, hitFlash ? '#fecaca' : '#f8fafc');
    fGrad.addColorStop(0.45, '#e2e8f0');
    fGrad.addColorStop(1, '#94a3b8');
    drawBevelPoly(
      ctx,
      [[34, 0], [18, -4.5], [-2, -6.5], [-22, -5.5], [-22, 5.5], [-2, 6.5], [18, 4.5]],
      fGrad,
      '#334155',
      0.95
    );
    // Central spine stripe
    drawBevelPoly(
      ctx,
      [[26, -1.6], [-18, -2], [-18, 2], [26, 1.6]],
      '#0f172a'
    );
    drawBevelPoly(
      ctx,
      [[24, -0.5], [-16, -0.6], [-16, 0.6], [24, 0.5]],
      '#ef4444'
    );
    // Amber tinted canopy
    drawCanopy3D(ctx, 11, 0, 8.2, 3.3, '#fef08a', '#d97706', '#451a03', '#0f172a');
    // Pitot probe
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(39, 0);
    ctx.stroke();
  } else if (shipId === 'bulwark') {
    // === REF #2: Olive-Green Heavy 4-Engine Military Gunship ===
    for (const ny of [-22, -13, 13, 22]) {
      drawPlume(ctx, -11, ny, 2.2, pLen * 0.68, '#fef08a', '#ea580c');
    }

    const oliveLight = hitFlash ? '#fecaca' : '#8ea05f';
    const oliveMid = hitFlash ? '#fca5a5' : '#657343';
    const oliveDark = hitFlash ? '#ef4444' : '#3a4424';

    // High-aspect armored military wings
    for (const s of [-1, 1]) {
      const wg = ctx.createLinearGradient(0, 0, 0, s * 36);
      wg.addColorStop(0, oliveLight);
      wg.addColorStop(0.55, oliveMid);
      wg.addColorStop(1, oliveDark);
      drawBevelPoly(
        ctx,
        [[8, s * 7], [-5, s * 37], [-14, s * 36], [-10, s * 8]],
        wg,
        '#1f2912',
        0.95
      );
      // Twin-boom high tailplane
      drawBevelPoly(
        ctx,
        [[-22, s * 2], [-30, s * 17], [-34, s * 16], [-27, s * 2]],
        oliveMid,
        '#1f2912',
        0.8
      );
      // Rear vertical stabilizer tip
      drawBevelPoly(
        ctx,
        [[-29, s * 15], [-34, s * 18], [-32, s * 13]],
        oliveLight,
        '#1f2912',
        0.7
      );
      // Inner large turbofan pod + outer smaller pod
      for (const pod of [
        { py: s * 13, w: 16, h: 6.2 },
        { py: s * 22, w: 13, h: 4.8 },
      ]) {
        const pg = ctx.createLinearGradient(-10, pod.py - pod.h, -10, pod.py + pod.h);
        pg.addColorStop(0, oliveLight);
        pg.addColorStop(0.5, oliveMid);
        pg.addColorStop(1, oliveDark);
        drawBevelPoly(
          ctx,
          [[pod.w * 0.5, pod.py - pod.h * 0.65], [-pod.w * 0.55, pod.py - pod.h * 0.55], [-pod.w * 0.55, pod.py + pod.h * 0.55], [pod.w * 0.5, pod.py + pod.h * 0.65]],
          pg,
          '#11180b',
          0.8
        );
        drawTurbineRing(ctx, pod.w * 0.45, pod.py, 2.2, pod.h * 0.55, '#fbbf24', time);
      }
      // Side panel seam
      ctx.strokeStyle = 'rgba(20,28,12,0.55)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(4, s * 10);
      ctx.lineTo(-8, s * 35);
      ctx.stroke();
      // Chin side gun barrel
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(10, s * 7 - 1, 9, 2);
    }

    // Heavy armored central hull
    const hg = ctx.createLinearGradient(0, -10, 0, 10);
    hg.addColorStop(0, oliveLight);
    hg.addColorStop(0.45, oliveMid);
    hg.addColorStop(1, oliveDark);
    drawBevelPoly(
      ctx,
      [[30, -4], [28, 4], [14, 9], [-2, 11], [-30, 4], [-30, -4], [-2, -11], [14, -9]],
      hg,
      '#1a220e',
      1.1
    );
    // Panel highlights
    drawBevelPoly(
      ctx,
      [[10, -6.5], [-6, -7.5], [-8, 7.5], [10, 6.5]],
      'rgba(255,255,255,0.08)',
      '#1f2912',
      0.7
    );
    // Chin gatling barrels
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1;
    for (const gy of [-2.4, -0.8, 0.8, 2.4]) {
      ctx.beginPath();
      ctx.moveTo(29, gy);
      ctx.lineTo(35, gy);
      ctx.stroke();
    }
    // Dual-pane blue armored cockpit
    drawCanopy3D(ctx, 18, 0, 6.4, 3.8, '#dbeafe', '#60a5fa', '#1e3a8a', '#1e293b');
    // Dorsal rotary turret
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, -1.2, 6, 2.4);
  } else if (shipId === 'sunlance') {
    // === REF #5: Metallic Gold "BORAMAE" Needle Fighter w/ Triangular Wing Cutouts ===
    drawPlume(ctx, -26, -8, 3.2, pLen * 1.1, '#fef9c3', '#f59e0b');
    drawPlume(ctx, -26, 8, 3.2, pLen * 1.1, '#fef9c3', '#f59e0b');

    const goldGrad = ctx.createLinearGradient(0, -28, 0, 28);
    goldGrad.addColorStop(0, hitFlash ? '#fecaca' : '#fef08a');
    goldGrad.addColorStop(0.28, hitFlash ? '#fca5a5' : '#eab308');
    goldGrad.addColorStop(0.65, hitFlash ? '#ef4444' : '#ca8a04');
    goldGrad.addColorStop(1, hitFlash ? '#991b1b' : '#713f12');

    // Outer swept wing frames leaving iconic hollow triangular cutouts!
    for (const s of [-1, 1]) {
      // Forward bridge arm connecting nose shoulder to outer wing
      drawBevelPoly(
        ctx,
        [[18, s * 2.8], [4, s * 12], [-2, s * 14], [-8, s * 32], [-18, s * 30], [-14, s * 13], [-24, s * 11], [-24, s * 4.5], [-10, s * 5.2], [-4, s * 9.5], [10, s * 4]],
        goldGrad,
        '#422006',
        0.95
      );
      // Black aero leading trim & stripe
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(14, s * 4.2);
      ctx.lineTo(-1, s * 13);
      ctx.lineTo(-8, s * 31.5);
      ctx.stroke();

      // Rear angled canted tail fins
      drawBevelPoly(
        ctx,
        [[-18, s * 12], [-28, s * 20], [-29, s * 16], [-21, s * 10]],
        goldGrad,
        '#18181b',
        0.8
      );
      // Dark twin exhaust nozzles
      drawBevelPoly(
        ctx,
        [[-22, s * 5.8], [-29, s * 6.8], [-29, s * 9.4], [-22, s * 10.4]],
        '#334155',
        '#09090b',
        0.7
      );
    }

    // Long sculpted liquid-gold central needle spine
    const spine = ctx.createLinearGradient(0, -6.5, 0, 6.5);
    spine.addColorStop(0, '#fef9c3');
    spine.addColorStop(0.35, hitFlash ? '#fca5a5' : '#facc15');
    spine.addColorStop(0.75, '#a16207');
    spine.addColorStop(1, '#422006');
    drawBevelPoly(
      ctx,
      [[38, 0], [22, -3.4], [2, -5.8], [-22, -5.5], [-30, -2.5], [-30, 2.5], [-22, 5.5], [2, 5.8], [22, 3.4]],
      spine,
      '#422006',
      0.95
    );
    // Specular ridge along needle nose
    ctx.strokeStyle = 'rgba(255,255,240,0.85)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(35, -0.5);
    ctx.lineTo(-22, -1);
    ctx.stroke();
    // Sleek stealth canopy slit
    drawCanopy3D(ctx, 10, 0, 7, 2.2, '#fef08a', '#18181b', '#09090b', '#713f12');
  } else if (shipId === 'aurora') {
    // === REF #10: Faceted Grey Camo "WANOCO" Ring-Drive Explorer ===
    drawPlume(ctx, -26, -21, 4.4, pLen * 0.95, '#fef08a', '#f97316');
    drawPlume(ctx, -26, 21, 4.4, pLen * 0.95, '#fef08a', '#f97316');
    drawPlume(ctx, -22, 0, 3.8, pLen * 0.78, '#bae6fd', '#0ea5e9');

    const camoL = hitFlash ? '#fecaca' : '#cbd5e1';
    const camoM = hitFlash ? '#fca5a5' : '#64748b';
    const camoD = hitFlash ? '#ef4444' : '#334155';

    // Huge circular rear warp ring arch framing the stern
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.arc(-12, 0, 21, Math.PI * 0.48, Math.PI * 1.52);
    ctx.stroke();
    ctx.strokeStyle = camoL;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(-12, 0, 21, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    // Glowing amber inner ring vents
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(-12, 0, 17.5, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Wing pylons + twin oversized outboard turbine pods
    for (const s of [-1, 1]) {
      drawBevelPoly(
        ctx,
        [[6, s * 6], [-12, s * 22], [-20, s * 19], [-12, s * 6]],
        camoM,
        '#0f172a',
        0.95
      );
      // Heavy outboard engine pod
      const podG = ctx.createLinearGradient(-22, s * 15, -22, s * 27);
      podG.addColorStop(0, camoL);
      podG.addColorStop(0.5, '#1e293b');
      podG.addColorStop(1, camoD);
      drawBevelPoly(
        ctx,
        [[2, s * 16], [-24, s * 15], [-26, s * 21], [-24, s * 27], [2, s * 26], [4, s * 21]],
        podG,
        '#0f172a',
        1
      );
      // Iconic glowing amber turbine ring nozzle
      drawTurbineRing(ctx, -23, s * 21, 3.2, 5.2, '#fb923c', time);
      // Forward maneuvering pod
      drawBevelPoly(
        ctx,
        [[11, s * 9.5], [2, s * 10.5], [2, s * 13.5], [11, s * 12.5]],
        camoD,
        '#0f172a',
        0.7
      );
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(1.5, s * 12, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Angular faceted central fuselage wedge
    const bodyG = ctx.createLinearGradient(0, -10, 0, 10);
    bodyG.addColorStop(0, camoL);
    bodyG.addColorStop(0.5, camoM);
    bodyG.addColorStop(1, camoD);
    drawBevelPoly(
      ctx,
      [[34, 0], [18, -6], [2, -10], [-20, -9], [-24, 0], [-20, 9], [2, 10], [18, 6]],
      bodyG,
      '#0f172a',
      1.1
    );
    // Digital camo facets
    drawBevelPoly(ctx, [[22, -4], [10, -7], [8, -1], [18, 0]], camoD);
    drawBevelPoly(ctx, [[4, 2], [-8, 8], [-15, 3], [-4, 0]], camoL);
    drawBevelPoly(ctx, [[-6, -8], [-18, -7], [-16, -2], [-6, -2]], '#1e293b');
    // Armored smoked-bronze forward visor
    drawCanopy3D(ctx, 16, 0, 6.2, 4.2, '#fde68a', '#78350f', '#0f172a', '#020617');
  } else {
    // === USER STARSHIP (Default/Starter Ark-7): Ceramic-White, Gunmetal & Ice-Blue Delta Fighter ===
    // Twin huge main thruster plumes + small outer vernier jets
    drawPlume(ctx, -26, -11, 4.8, pLen * 1.18, '#e0f2fe', '#0284c7');
    drawPlume(ctx, -26, 11, 4.8, pLen * 1.18, '#e0f2fe', '#0284c7');
    drawPlume(ctx, -22, -21, 2.2, pLen * 0.56, '#bae6fd', '#0ea5e9');
    drawPlume(ctx, -22, 21, 2.2, pLen * 0.56, '#bae6fd', '#0ea5e9');

    const wTop = ctx.createLinearGradient(0, -34, 0, 34);
    wTop.addColorStop(0, hitFlash ? '#fecaca' : '#f8fafc');
    wTop.addColorStop(0.5, hitFlash ? '#fca5a5' : '#e5e9ef');
    wTop.addColorStop(1, hitFlash ? '#ef4444' : '#cbd5e1');

    const gunmetal = (x0: number, y0: number, x1: number, y1: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#475569');
      g.addColorStop(0.45, '#1e242e');
      g.addColorStop(1, '#334155');
      return g;
    };

    for (const s of [-1, 1]) {
      // Swept outer ceramic-white delta wings
      drawBevelPoly(
        ctx,
        [[10, s * 6], [-8, s * 34], [-17, s * 34], [-17, s * 14], [-8, s * 6]],
        wTop,
        '#334155',
        0.9
      );
      // Dark gunmetal angled leading edge armor
      drawBevelPoly(
        ctx,
        [[4, s * 12], [-9, s * 34], [-12, s * 33], [1, s * 14]],
        '#1f2937'
      );
      // Squared wingtip cap
      drawBevelPoly(
        ctx,
        [[-8, s * 34], [-17, s * 34], [-17, s * 31.5], [-8, s * 31.5]],
        '#334155',
        '#0f172a',
        0.65
      );
      // Ice-blue trailing-edge accent strip
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-15.5, s * 22);
      ctx.lineTo(-15.5, s * 30.5);
      ctx.stroke();

      // Forward-pointing outer gun/sensor pylon flanking fuselage
      drawBevelPoly(
        ctx,
        [[4, s * 20], [-20, s * 19.5], [-20, s * 23], [4, s * 22.5]],
        wTop,
        '#1e293b',
        0.8
      );
      drawBevelPoly(
        ctx,
        [[10, s * 21.2], [3, s * 19.8], [3, s * 22.6]],
        '#1f2937'
      );
      // Small outer vernier nozzle
      drawBevelPoly(
        ctx,
        [[-19, s * 19.8], [-24, s * 20.2], [-24, s * 22.4], [-19, s * 22.8]],
        gunmetal(-24, s * 20, -19, s * 23),
        '#0f172a',
        0.6
      );

      // Thick inner rear engine fairing housing
      drawBevelPoly(
        ctx,
        [[2, s * 5], [-19, s * 5.2], [-22, s * 11], [-19, s * 18], [-2, s * 18]],
        wTop,
        '#334155',
        0.85
      );
      // Panel vent slot + glowing ice-blue micro slit on fairing
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-13, s * 10 - (s > 0 ? 0 : 3.2), 7, 3.2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-11.5, s * 11.2 - (s > 0 ? 0 : 1.1), 4, 1.1);

      // Massive ribbed main thruster bell nozzle
      drawBevelPoly(
        ctx,
        [[-19, s * 6.5], [-27, s * 7.6], [-27, s * 14.6], [-19, s * 15.8]],
        gunmetal(-27, s * 7, -19, s * 16),
        '#020617',
        0.85
      );
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-22.5, s * 7);
      ctx.lineTo(-22.5, s * 15.2);
      ctx.moveTo(-25, s * 7.4);
      ctx.lineTo(-25, s * 14.8);
      ctx.stroke();
      // Ice-blue afterburner ring glow at nozzle base
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-20, s * 9 - (s > 0 ? 0 : 4), 1.4, 4);
    }

    // Main sculpted ceramic-white spearhead fuselage
    drawBevelPoly(
      ctx,
      [[35, 0], [22, -6], [8, -8.5], [-19, -8.5], [-23, -4], [-23, 4], [-19, 8.5], [8, 8.5], [22, 6]],
      wTop,
      '#334155',
      0.95
    );
    // Dark gunmetal armored nose tip plate
    drawBevelPoly(
      ctx,
      [[35, 0], [26, -3], [26, 3]],
      '#1e242e'
    );
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(28, -0.7, 3, 1.4);

    // Central recessed charcoal spine housing behind canopy
    drawBevelPoly(
      ctx,
      [[1, -3.8], [-21, -3.6], [-22, 0], [-21, 3.6], [1, 3.8]],
      '#1f2937',
      '#0f172a',
      0.7
    );
    // Glowing ice-blue spine reactor vents
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-4, -1.2, 2.5, 2.4);
    ctx.fillRect(-13, -1.6, 3, 3.2);
    ctx.fillRect(-18, -1.1, 2.2, 2.2);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-22.5, -2.1, 1.2, 4.2);

    // Subtle mechanical panel seams across hull
    ctx.strokeStyle = 'rgba(30,41,59,0.45)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(22, -5);
    ctx.lineTo(22, 5);
    ctx.moveTo(4, -7.8);
    ctx.lineTo(4, 7.8);
    ctx.moveTo(-10, -17);
    ctx.lineTo(-10, 17);
    ctx.stroke();

    // Elongated multi-frame cerulean-teal armored cockpit canopy
    drawCanopy3D(ctx, 13, 0, 9.6, 3.8, '#bae6fd', '#0284c7', '#082f49', '#0f172a');
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(9, -3.5);
    ctx.lineTo(9, 3.5);
    ctx.moveTo(16.5, -3.3);
    ctx.lineTo(16.5, 3.3);
    ctx.stroke();
  }

  // Wingtip navigation strobes
  const blink = Math.sin(time * 5) > 0;
  ctx.fillStyle = blink ? '#f87171' : '#7f1d1d';
  ctx.beginPath();
  ctx.arc(-10, -24, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? '#34d399' : '#065f46';
  ctx.beginPath();
  ctx.arc(-10, 24, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Interactive 3D turntable showroom preview for the Docking Store (StationShop).
 * Projects a holographic ring plinth, grounded shadow, dynamic 3D yaw banking tilt,
 * and volumetric rim lighting so every ship looks genuinely 3D.
 */
export function drawShipTurntable3D(
  ctx: CanvasRenderingContext2D,
  shipId: string,
  w: number,
  h: number,
  time: number,
  active: boolean,
  userYaw = 0
): void {
  ctx.clearRect(0, 0, w, h);

  // Studio deep-space backdrop with radial rim light
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, 6, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, active ? '#153458' : '#102442');
  bg.addColorStop(0.65, '#091428');
  bg.addColorStop(1, '#040812');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle background starfield
  ctx.fillStyle = '#e2eeff';
  for (let i = 0; i < 18; i++) {
    const sx = (i * 53 + shipId.length * 19) % w;
    const sy = (i * 29 + 7) % h;
    ctx.globalAlpha = 0.22 + 0.35 * Math.sin(time * 2.1 + i);
    ctx.fillRect(sx, sy, i % 4 === 0 ? 1.8 : 1.1, i % 4 === 0 ? 1.8 : 1.1);
  }
  ctx.globalAlpha = 1;

  // Holographic 3D turntable pedestal ring
  const cx = w * 0.5;
  const cy = h * 0.74;
  ctx.save();
  ctx.translate(cx, cy);
  const ringGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 68);
  ringGrad.addColorStop(0, active ? 'rgba(52,211,153,0.28)' : 'rgba(96,165,250,0.2)');
  ringGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 74, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = active ? 'rgba(52,211,153,0.62)' : 'rgba(96,165,250,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 14, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(148,163,184,0.28)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.ellipse(0, 0, 48, 10.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Static crisp angled 3D showcase pose (no spinning)
  const yaw = userYaw - 0.36;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  // Projected shadow beneath floating 3D ship
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.85 + Math.abs(cosY) * 0.22, 0.22);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Render stacked 3D hull extrusion layers for real perceived thickness
  const shipCx = cx;
  const shipCy = h * 0.45;
  const scale = 1.48;
  const pitchSquash = 0.66 + Math.abs(sinY) * 0.1;

  const layers = 3;
  for (let i = layers; i >= 1; i--) {
    ctx.save();
    ctx.translate(shipCx, shipCy + i * 2.2);
    ctx.scale(scale, scale * pitchSquash);
    ctx.rotate(yaw);
    ctx.globalAlpha = 0.88;
    ctx.filter = `brightness(${0.42 + (layers - i) * 0.12})`;
    drawShip3D(ctx, shipId, active ? 0.8 : 0.4, 0, false, active, true);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(shipCx, shipCy);
  ctx.scale(scale, scale * pitchSquash);
  ctx.rotate(yaw);
  ctx.filter = 'none';
  drawShip3D(ctx, shipId, active ? 0.95 : 0.5, 0, false, active, true);
  ctx.restore();

  ctx.fillStyle = active ? '#6ee7b7' : '#93c5fd';
  ctx.font = 'bold 8.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(active ? 'ACTIVE SHIP' : '3D MODEL', 8, 13);
}

/**
 * 5 distinct 3D-shaded enemy spacecraft classes directly matching the user's enemy references:
 *  - scout:   Ref #8 translucent slate-violet stealth interceptor
 *  - raider:  Ref #9 sleek glossy crimson & obsidian curved bio-fighter
 *  - gunship: Ref #1 twin-prong grey camo striker with mechanical vent bays
 *  - prism:   Ref #6 vibrant magenta/cyan/yellow cyber-racing interceptor
 *  - warlord: Ref #7 massive black & white "TEMPEST" dreadnought cruiser
 */
export function drawEnemyShip3D(
  ctx: CanvasRenderingContext2D,
  r: SpaceRaider,
  time: number
): void {
  const isBoss = r.id.startsWith('warlord');
  const variant = isBoss
    ? 'warlord'
    : r.variant === 'prism'
    ? 'prism'
    : r.variant === 'gunship' || r.maxHp >= 90
    ? 'gunship'
    : r.variant === 'scout' || r.maxHp <= 45
    ? 'scout'
    : 'raider';
  const scale = isBoss ? 1.95 : variant === 'gunship' ? 1.32 : variant === 'prism' ? 1.15 : variant === 'scout' ? 0.98 : 1.1;

  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.angle);
  ctx.scale(scale, scale);

  // No floating drop shadow in deep space

  const hit = r.hitFlash > 0;
  const wind = r.state === 'windup';

  if (variant === 'warlord') {
    // === REF #7: Black & White "TEMPEST" Dreadnought Cruiser ===
    for (const ny of [-13, -7, 7, 13]) {
      drawPlume(ctx, -26, ny, 2.5, 19 + Math.sin(time * 32 + ny) * 3, '#e0f2fe', '#38bdf8');
    }
    const hullW = hit ? '#fecaca' : '#f1f5f9';
    const hullB = hit ? '#991b1b' : '#0b0e14';

    // Wide flared black outer stern hull
    drawBevelPoly(
      ctx,
      [[28, 0], [16, -3.8], [-2, -6], [-18, -20], [-27, -18], [-27, 18], [-18, 20], [-2, 6], [16, 3.8]],
      hullB,
      wind ? '#fef08a' : '#94a3b8',
      1.1
    );
    // White armored bow & stern wings
    for (const s of [-1, 1]) {
      drawBevelPoly(
        ctx,
        [[22, s * 1.4], [-4, s * 3.8], [-16, s * 14], [-25, s * 14], [-25, s * 7], [-12, s * 4.2]],
        hullW
      );
      // Bow canard stabilizer
      drawBevelPoly(
        ctx,
        [[21, s * 2.5], [15, s * 7.5], [13, s * 7], [15, s * 2.8]],
        hullW,
        '#0f172a',
        0.65
      );
      // Crimson spine chevron stripe
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10, s * 1.8);
      ctx.lineTo(-10, s * 4.2);
      ctx.lineTo(-22, s * 8.2);
      ctx.stroke();
      // Heavy shrouded stern thruster blocks
      drawBevelPoly(
        ctx,
        [[-22, s * 15], [-29, s * 15], [-29, s * 11], [-22, s * 11]],
        '#334155',
        '#020617',
        0.7
      );
      drawBevelPoly(
        ctx,
        [[-22, s * 9], [-29, s * 9], [-29, s * 5.2], [-22, s * 5.2]],
        '#e2e8f0',
        '#020617',
        0.7
      );
    }
    // Central black reactor dome
    ctx.fillStyle = wind ? '#fef08a' : '#ef4444';
    ctx.beginPath();
    ctx.arc(-11, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    drawCanopy3D(ctx, 16, 0, 4.2, 1.8, '#e0f2fe', '#38bdf8', '#0f172a');
  } else if (variant === 'gunship') {
    // === REF #1: Twin-Prong Grey Camo Siege Striker ===
    drawPlume(ctx, -22, 0, 5, 18 + Math.sin(time * 34) * 3, '#fef08a', '#f97316');

    const gLight = hit ? '#fecaca' : '#cbd5e1';
    const gMid = hit ? '#fca5a5' : '#94a3b8';
    const gDark = hit ? '#7f1d1d' : '#475569';

    // Swept rear main wings
    for (const s of [-1, 1]) {
      const wg = ctx.createLinearGradient(0, 0, 0, s * 28);
      wg.addColorStop(0, gLight);
      wg.addColorStop(0.6, gMid);
      wg.addColorStop(1, gDark);
      drawBevelPoly(
        ctx,
        [[2, s * 8], [-12, s * 28], [-22, s * 20], [-14, s * 7]],
        wg,
        '#1e293b',
        0.95
      );
      // Iconic twin forward split prongs!
      drawBevelPoly(
        ctx,
        [[28, s * 7], [24, s * 10], [-6, s * 11], [-8, s * 4.5], [14, s * 3.8]],
        gLight,
        '#1e293b',
        0.9
      );
      // Exposed dark mechanical cooling vent bay inside each prong
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, s * 5.2 - (s > 0 ? 0 : 3.2), 11, 3.2);
      ctx.fillStyle = '#64748b';
      for (let vx = 4; vx <= 10; vx += 2.5) {
        ctx.fillRect(vx, s * 5.4 - (s > 0 ? 0 : 2.8), 1.3, 2.8);
      }
      // Red intake trim accent
      drawBevelPoly(
        ctx,
        [[18, s * 10.2], [11, s * 11], [10, s * 9.2], [17, s * 8.8]],
        '#b91c1c'
      );
    }
    // Central dorsal core & oversized turbine exhaust
    drawBevelPoly(
      ctx,
      [[18, 0], [8, -5.5], [-20, -6.5], [-23, 0], [-20, 6.5], [8, 5.5]],
      gMid,
      '#1e293b',
      0.95
    );
    drawTurbineRing(ctx, -18, 0, 4, 4.6, wind ? '#fef08a' : '#f97316', time);
    // Amber bubble canopy tucked between twin prongs
    drawCanopy3D(ctx, 5, 0, 6.5, 2.9, '#fef08a', '#b45309', '#451a03');
  } else if (variant === 'prism') {
    // === REF #6: Vibrant Cyber-Racing Multi-Color Interceptor ===
    for (const ny of [-9, -4, 4, 9]) {
      drawPlume(ctx, -20, ny, 2.2, 16 + Math.sin(time * 40 + ny) * 2.5, '#fecaca', '#ef4444');
    }

    // Swept multi-color split wings
    for (const s of [-1, 1]) {
      drawBevelPoly(
        ctx,
        [[4, s * 6], [-12, s * 25], [-22, s * 20], [-14, s * 7]],
        hit ? '#fecaca' : '#f8fafc',
        '#0f172a',
        0.9
      );
      // Orange & sky-blue racing blocks
      drawBevelPoly(
        ctx,
        [[-2, s * 10], [-10, s * 23], [-15, s * 21], [-6, s * 9]],
        '#f97316'
      );
      drawBevelPoly(
        ctx,
        [[-5, s * 14], [-11, s * 23], [-13, s * 21], [-8, s * 13]],
        '#0ea5e9'
      );
      // Yellow rear wing pod highlight
      drawBevelPoly(
        ctx,
        [[-10, s * 6], [-20, s * 12], [-22, s * 7], [-12, s * 4.5]],
        '#facc15',
        '#1e293b',
        0.65
      );
    }
    // Neon magenta & cyan sculpted racing hull
    const pGrad = ctx.createLinearGradient(28, 0, -20, 0);
    pGrad.addColorStop(0, hit ? '#fecaca' : '#ec4899');
    pGrad.addColorStop(0.5, '#38bdf8');
    pGrad.addColorStop(1, '#facc15');
    drawBevelPoly(
      ctx,
      [[28, 0], [10, -5.8], [-18, -6.5], [-22, 0], [-18, 6.5], [10, 5.8]],
      pGrad,
      '#0f172a',
      0.95
    );
    drawCanopy3D(ctx, 7, 0, 6.6, 2.8, '#e0f2fe', '#0284c7', '#082f49');
  } else if (variant === 'scout') {
    // === REF #8: Translucent Slate-Violet Faceted Stealth Dart ===
    drawPlume(ctx, -18, -5, 2.2, 16 + Math.sin(time * 42) * 3, '#e9d5ff', '#8b5cf6');
    drawPlume(ctx, -18, 5, 2.2, 16 + Math.sin(time * 42) * 3, '#e9d5ff', '#8b5cf6');

    const vGrad = ctx.createLinearGradient(0, -24, 0, 24);
    vGrad.addColorStop(0, hit ? '#fecaca' : '#64748b');
    vGrad.addColorStop(0.5, hit ? '#fca5a5' : '#334155');
    vGrad.addColorStop(1, hit ? '#7f1d1d' : '#1e1b4b');

    for (const s of [-1, 1]) {
      // Notched delta wings
      drawBevelPoly(
        ctx,
        [[6, s * 4.5], [-8, s * 22], [-14, s * 20], [-11, s * 11], [-18, s * 10], [-15, s * 4]],
        vGrad,
        '#94a3b8',
        0.75
      );
      // Glowing violet wingtip strips
      ctx.strokeStyle = wind ? '#fef08a' : '#818cf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7, s * 21);
      ctx.lineTo(-14, s * 19.5);
      ctx.stroke();
      // Splayed V-tail fins
      drawBevelPoly(
        ctx,
        [[-14, s * 5], [-24, s * 11], [-22, s * 6], [-16, s * 3.5]],
        '#475569',
        '#c4b5fd',
        0.6
      );
    }
    // Sharp needle body
    drawBevelPoly(
      ctx,
      [[30, 0], [10, -4.5], [-18, -5.5], [-20, 0], [-18, 5.5], [10, 4.5]],
      vGrad,
      '#cbd5e1',
      0.85
    );
    // Glowing violet dorsal spine seam
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-16, 0);
    ctx.stroke();
    drawCanopy3D(ctx, 8, 0, 5.8, 2.1, '#ddd6fe', '#6d28d9', '#1e1b4b');
  } else {
    // === REF #9: Glossy Crimson & Obsidian Curved Bio-Fighter ===
    drawPlume(ctx, -18, 0, 3.8, 17 + Math.sin(time * 36) * 3, '#fecaca', '#ef4444');

    const redGrad = ctx.createLinearGradient(0, -22, 0, 22);
    redGrad.addColorStop(0, hit ? '#fef08a' : '#f87171');
    redGrad.addColorStop(0.28, hit ? '#fca5a5' : '#dc2626');
    redGrad.addColorStop(0.62, '#7f1d1d');
    redGrad.addColorStop(1, '#09090b');

    // Swept crescent sculptural forward-curving winglets
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, s * 4);
      ctx.quadraticCurveTo(-8, s * 22, -20, s * 23);
      ctx.quadraticCurveTo(-14, s * 14, -18, s * 6);
      ctx.closePath();
      ctx.fillStyle = redGrad;
      ctx.fill();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Glossy rim specular curve
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-2, s * 6);
      ctx.quadraticCurveTo(-8, s * 19, -18, s * 21);
      ctx.stroke();
    }
    // Curved rear arch ring
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-14, 0, 8, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();

    // Elongated glossy crimson needle fuselage
    drawBevelPoly(
      ctx,
      [[29, 0], [10, -4.6], [-8, -8], [-20, -4], [-20, 4], [-8, 8], [10, 4.6]],
      redGrad,
      '#09090b',
      0.95
    );
    // Silver armored canopy slits
    drawCanopy3D(ctx, 13, 0, 6.2, 2.2, '#f8fafc', '#94a3b8', '#1e293b', '#450a0a');
  }

  ctx.restore();

  // Windup targeting glow
  if (wind) {
    ctx.strokeStyle = `rgba(254, 240, 138, ${0.65 + Math.sin(time * 28) * 0.3})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 24 * scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Health bar
  const bw = isBoss ? 72 : 36;
  const by = r.y - 28 * scale;
  ctx.fillStyle = 'rgba(8,16,31,0.88)';
  ctx.fillRect(r.x - bw / 2, by, bw, 4.5);
  ctx.fillStyle = isBoss ? '#e879f9' : variant === 'prism' ? '#38bdf8' : '#ef4444';
  ctx.fillRect(r.x - bw / 2, by, bw * Math.max(0, r.hp / r.maxHp), 4.5);
}

/**
 * Two distinct monumental 3D orbital docking station architectures for different sectors/universes:
 *  - variant 0: Dark-steel Vertical Starbase Citadel (terraced octagonal saucer cap,
 *               twin antenna masts, extended horizontal docking arms, window-lit central
 *               tower column, vertical armored fin pylons).
 *  - variant 1: Porcelain-white Retro-Futuristic Orbital Hub (fluted tapered upper tower
 *               with red stripe, central collar, 4 circular disc habitat pods on thick arms,
 *               ribbed spherical lower dome with antenna truss array).
 */
export function drawDockingStation3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time: number,
  variant = 0
): void {
  const s = r / 36;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Expanding docking radar guidance pulse
  const pulse = (time * 0.52) % 1;
  ctx.strokeStyle =
    variant === 1
      ? `rgba(147, 197, 253, ${(1 - pulse) * 0.42})`
      : `rgba(52, 211, 153, ${(1 - pulse) * 0.42})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44 + pulse * 26, (44 + pulse * 26) * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (variant % 2 === 1) {
    // === VARIANT 1: Clean White Retro-Futuristic Disc-Pod Orbital Hub (Ref #2) ===
    const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 74);
    aura.addColorStop(0, 'rgba(186, 230, 253, 0.25)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();

    // Subtle slow orbital float
    ctx.translate(0, Math.sin(time * 1.3) * 2.2);

    const wGrad = (x0: number, x1: number) => {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, '#94a3b8');
      g.addColorStop(0.28, '#f8fafc');
      g.addColorStop(0.65, '#e2e8f0');
      g.addColorStop(1, '#64748b');
      return g;
    };

    // Antenna truss under spherical dome
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.lineTo(0, 56);
    ctx.moveTo(-6, 46);
    ctx.lineTo(6, 46);
    ctx.moveTo(-4, 51);
    ctx.lineTo(4, 51);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(4, 54, 2.2, 0, Math.PI * 2);
    ctx.stroke();

    // Back-left & back-right disc habitat pods (depth layered behind hub)
    const drawDiscPod = (px: number, py: number, scalePod: number, front: boolean) => {
      ctx.save();
      ctx.translate(px, py);
      // Connecting thick structural arm to center
      ctx.strokeStyle = front ? '#cbd5e1' : '#64748b';
      ctx.lineWidth = 7 * scalePod;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-px * 0.52, -py * 0.52);
      ctx.stroke();

      // Recessed concentric underside
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(0, 4 * scalePod, 17 * scalePod, 8 * scalePod, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 4.5 * scalePod, 11 * scalePod, 4.8 * scalePod, -0.18, 0, Math.PI * 2);
      ctx.stroke();

      // White thick disc cylinder band
      ctx.fillStyle = wGrad(-17 * scalePod, 17 * scalePod);
      ctx.beginPath();
      ctx.ellipse(0, -1 * scalePod, 17 * scalePod, 7.6 * scalePod, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Dark rectangular viewport windows around outer rim
      ctx.fillStyle = '#0f172a';
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(i * 5.2 * scalePod - 1.3, 0.2 * scalePod, 2.4 * scalePod, 1.8 * scalePod);
      }
      // Subtle cyan beacon dot
      ctx.fillStyle = Math.sin(time * 4 + px) > 0 ? '#38bdf8' : '#0ea5e9';
      ctx.fillRect(-1, -6.5 * scalePod, 2, 1.4);
      ctx.restore();
    };

    // Rear pods
    drawDiscPod(-24, -10, 0.72, false);
    drawDiscPod(24, -13, 0.72, false);

    // Lower ribbed spherical reactor/storage dome
    const sphG = ctx.createRadialGradient(-6, 18, 2, 0, 24, 19);
    sphG.addColorStop(0, '#ffffff');
    sphG.addColorStop(0.5, '#cbd5e1');
    sphG.addColorStop(1, '#334155');
    ctx.fillStyle = sphG;
    ctx.beginPath();
    ctx.arc(0, 23, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // Red equatorial stripe on lower dome
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 22, 15.2, 3.8, 0, 0.1, Math.PI - 0.1);
    ctx.stroke();
    // Lower vertical ribs
    ctx.strokeStyle = 'rgba(51,65,85,0.45)';
    ctx.lineWidth = 0.8;
    for (let rx = -10; rx <= 10; rx += 4) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.85, 31);
      ctx.lineTo(rx * 0.3, 38);
      ctx.stroke();
    }
    // Tiny dark windows on dome
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-7, 17, 2.2, 1.6);
    ctx.fillRect(5, 25, 2.4, 1.6);
    ctx.fillRect(-2, 26, 2, 1.6);

    // Central armored saucer collar hub
    const colG = ctx.createLinearGradient(-22, -4, 22, 4);
    colG.addColorStop(0, '#64748b');
    colG.addColorStop(0.35, '#ffffff');
    colG.addColorStop(0.75, '#cbd5e1');
    colG.addColorStop(1, '#334155');
    ctx.fillStyle = colG;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -1, 21, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Red hull docking band
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19.5, 7.6, 0, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // Front disc habitat pods (overlap cleanly in 3D!)
    drawDiscPod(-33, 6, 0.92, true);
    drawDiscPod(33, 3, 0.92, true);

    // Tall fluted white upper command tower
    drawBevelPoly(
      ctx,
      [[-11, -4], [-14, -22], [-12, -38], [12, -38], [14, -22], [11, -4]],
      wGrad(-14, 14),
      '#475569',
      0.95
    );
    // Fluted cooling louvers band
    ctx.strokeStyle = 'rgba(51,65,85,0.55)';
    ctx.lineWidth = 0.9;
    for (let lx = -10; lx <= 10; lx += 2.6) {
      ctx.beginPath();
      ctx.moveTo(lx, -16);
      ctx.lineTo(lx, -24);
      ctx.stroke();
    }
    // Red trim ring + blue/white insignia plate
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12.5, -13);
    ctx.lineTo(12.5, -13);
    ctx.stroke();
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(-5, -33, 10, 5.5);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-5, -33);
    ctx.lineTo(5, -27.5);
    ctx.moveTo(5, -33);
    ctx.lineTo(-5, -27.5);
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(0, -27.5);
    ctx.moveTo(-5, -30.2);
    ctx.lineTo(5, -30.2);
    ctx.stroke();

    // Top command dome & mast
    ctx.fillStyle = wGrad(-11, 11);
    ctx.beginPath();
    ctx.ellipse(0, -38, 12, 4.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(0, -52);
    ctx.stroke();
    ctx.fillStyle = Math.sin(time * 5) > 0 ? '#ef4444' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -53, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // === VARIANT 0: Dark-Steel Vertical Starbase Citadel (Ref #1) ===
    const aura = ctx.createRadialGradient(0, -6, 10, 0, -4, 72);
    aura.addColorStop(0, 'rgba(245, 195, 90, 0.2)');
    aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.08)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -4, 72, 0, Math.PI * 2);
    ctx.fill();

    // Gentle vertical hover sway
    ctx.translate(0, Math.sin(time * 1.1) * 1.8);

    const metalCol = (x0: number, x1: number) => {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(0.32, '#475569');
      g.addColorStop(0.58, '#94a3b8');
      g.addColorStop(1, '#1e293b');
      return g;
    };

    // Lower vertical tapered reactor base column
    drawBevelPoly(
      ctx,
      [[-6, 30], [6, 30], [5, 48], [-5, 48]],
      metalCol(-6, 6),
      '#020617',
      0.8
    );
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, 48, 5, 1.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Central tall window-studded citadel shaft
    drawBevelPoly(
      ctx,
      [[-9.5, -6], [9.5, -6], [8.5, 32], [-8.5, 32]],
      metalCol(-10, 10),
      '#020617',
      0.95
    );
    // Dark horizontal armored ring collars on shaft
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-9.5, 4, 19, 3);
    ctx.fillRect(-9, 23, 18, 3);

    // Hundreds of crisp warm/cool glowing tiny city windows on shaft
    for (let wy = -3; wy < 30; wy += 2.6) {
      if ((wy > 3 && wy < 7.5) || (wy > 22 && wy < 26.5)) continue;
      for (let wx = -7; wx <= 7; wx += 2.8) {
        const hash = Math.sin(wx * 19.3 + wy * 31.7);
        if (hash > 0.15) {
          ctx.fillStyle = hash > 0.72 ? '#fef08a' : hash > 0.45 ? '#bae6fd' : '#e2e8f0';
          ctx.fillRect(wx, wy, 1.3, 1.2);
        }
      }
    }

    // 4 flanking vertical armored radiator fin pylons (iconic Ref #1 silhouette!)
    for (const f of [
      { ox: -12, top: 8, bot: 42, w: 6 },
      { ox: 12, top: 8, bot: 42, w: 6 },
      { ox: -17, top: 15, bot: 36, w: 4.5 },
      { ox: 17, top: 15, bot: 36, w: 4.5 },
    ]) {
      drawBevelPoly(
        ctx,
        [[f.ox - f.w * 0.5, f.top + 3], [f.ox + f.w * 0.5, f.top], [f.ox + f.w * 0.5, f.bot], [f.ox - f.w * 0.5, f.bot - 4]],
        metalCol(f.ox - f.w, f.ox + f.w),
        '#0f172a',
        0.7
      );
      // Connecting truss arm
      ctx.fillStyle = '#334155';
      ctx.fillRect(f.ox < 0 ? f.ox + f.w * 0.4 : 7, f.top + 10, 5, 3);
      // Subtle greeble louver bars
      ctx.fillStyle = '#0f172a';
      for (let gy = f.top + 6; gy < f.bot - 5; gy += 4) {
        ctx.fillRect(f.ox - f.w * 0.32, gy, f.w * 0.64, 1.3);
      }
    }

    // Back horizontal docking arm
    drawBevelPoly(
      ctx,
      [[-32, -20], [-14, -22], [0, -14], [-18, -10]],
      metalCol(-32, -14),
      '#020617',
      0.85
    );

    // Front-left & front-right massive horizontal docking bay arms
    for (const side of [-1, 1]) {
      drawBevelPoly(
        ctx,
        [[side * 6, -12], [side * 44, -6], [side * 46, -1], [side * 40, 4], [side * 6, -2]],
        metalCol(side < 0 ? -46 : 6, side < 0 ? -6 : 46),
        '#020617',
        0.95
      );
      // Top lit apron deck on arm
      drawBevelPoly(
        ctx,
        [[side * 9, -11], [side * 38, -7], [side * 41, -3], [side * 9, -7]],
        '#64748b'
      );
      // Warm glowing hangar bays & tiny docking port lights along arm
      for (let i = 0; i < 6; i++) {
        const bx = side * (13 + i * 5);
        const by = -8.5 + i * 0.8;
        ctx.fillStyle = i % 3 === 0 ? '#34d399' : '#fef08a';
        ctx.fillRect(bx - 1, by, 2, 1.4);
      }
      // Circular docking airlock collar at arm tip
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(side * 44, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(side * 43.2, -2.8, 1.6, 1.6);
    }

    // Dark recessed underside of upper saucer ring
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -14, 30, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lit terraced octagonal saucer roof cap (iconic Ref #1 silhouette!)
    const capTiers = [
      { w: 32, y: -18, h: 6, c: '#64748b' },
      { w: 26, y: -23, h: 5, c: '#94a3b8' },
      { w: 18, y: -27, h: 4, c: '#cbd5e1' },
      { w: 9, y: -32, h: 5, c: '#e2e8f0' },
    ];
    for (const tier of capTiers) {
      drawBevelPoly(
        ctx,
        [[-tier.w, tier.y], [-tier.w * 0.65, tier.y - tier.h], [tier.w * 0.65, tier.y - tier.h], [tier.w, tier.y], [tier.w * 0.85, tier.y + 2], [-tier.w * 0.85, tier.y + 2]],
        tier.c,
        '#1e293b',
        0.8
      );
    }
    // Warm window band around saucer belly
    for (let wx = -24; wx <= 24; wx += 4) {
      ctx.fillStyle = wx % 8 === 0 ? '#fef08a' : '#38bdf8';
      ctx.fillRect(wx, -16, 1.6, 1.2);
    }

    // Twin tall spire antenna masts on apex
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -37);
    ctx.lineTo(0, -54);
    ctx.moveTo(-3.5, -36);
    ctx.lineTo(-3.5, -48);
    ctx.stroke();
    ctx.fillStyle = Math.sin(time * 5.5) > 0 ? '#ef4444' : '#34d399';
    ctx.beginPath();
    ctx.arc(0, -55, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
