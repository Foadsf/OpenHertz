/**
 * High-DPI Interactive HTML5 Canvas Engineering Plots:
 * 1. 1D Z-Axis Subsurface Stress Depth Profile (with hover crosshair readout)
 * 2. 2D X-Z Subsurface Stress Contour Heatmap (perceptual colormap + click/hover probe)
 * 3. Force-Displacement F(delta) Curve
 */

/**
 * Perceptual Turbo-inspired RGB LUT (256 entries) for clean engineering heatmaps.
 */
function buildColormap() {
  const stops = [
    [0.0, [18, 58, 99]],     // Deep Navy
    [0.2, [33, 113, 181]],   // Steel Blue
    [0.4, [12, 166, 152]],   // Teal
    [0.6, [122, 209, 81]],   // Green-Yellow
    [0.8, [245, 166, 35]],   // Amber
    [1.0, [198, 40, 40]],    // Deep Red
  ];
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let s0 = stops[0];
    let s1 = stops[stops.length - 1];
    for (let j = 0; j < stops.length - 1; j++) {
      if (t >= stops[j][0] && t <= stops[j + 1][0]) {
        s0 = stops[j];
        s1 = stops[j + 1];
        break;
      }
    }
    const f = s1[0] === s0[0] ? 0 : (t - s0[0]) / (s1[0] - s0[0]);
    lut[i * 3] = Math.round(s0[1][0] + f * (s1[1][0] - s0[1][0]));
    lut[i * 3 + 1] = Math.round(s0[1][1] + f * (s1[1][1] - s0[1][1]));
    lut[i * 3 + 2] = Math.round(s0[1][2] + f * (s1[1][2] - s0[1][2]));
  }
  return lut;
}

const COLORMAP = buildColormap();

function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(300, Math.round(rect.width || 640));
  const h = Math.max(260, Math.round(rect.height || 360));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function getThemeColors() {
  const cs = getComputedStyle(document.documentElement);
  return {
    bg: cs.getPropertyValue('--plot-bg').trim() || '#ffffff',
    grid: cs.getPropertyValue('--border-subtle').trim() || '#e2e8f0',
    axis: cs.getPropertyValue('--text-muted').trim() || '#475569',
    text: cs.getPropertyValue('--text-primary').trim() || '#0f172a',
  };
}

/**
 * Draw 1D Z-Axis Stress Profile.
 */
export function drawZProfilePlot(canvas, profile, unitCfg, hoverX = null) {
  const { ctx, w, h } = setupCanvas(canvas);
  const theme = getThemeColors();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  if (!profile || profile.length === 0) {
    ctx.fillStyle = theme.axis;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Enter a positive load F > 0 to plot subsurface stresses.', w / 2, h / 2);
    return null;
  }

  const pad = { l: 64, r: 24, t: 32, b: 44 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const zScale = unitCfg.microLength.fromSI; // mm -> um or mil
  const sScale = unitCfg.stress.fromSI; // MPa -> MPa or psi

  const zMax = profile[profile.length - 1].z * zScale;
  let yMin = 0;
  let yMax = 0;
  for (const pt of profile) {
    for (const k of ['sx', 'sy', 'sz', 'tau', 'vm']) {
      const v = pt[k] * sScale;
      if (v < yMin) yMin = v;
      if (v > yMax) yMax = v;
    }
  }
  const yPad = Math.max(1e-6, (yMax - yMin) * 0.08);
  yMin -= yPad;
  yMax += yPad;

  const toX = (zVal) => pad.l + (zVal / zMax) * pw;
  const toY = (sVal) => pad.t + ph - ((sVal - yMin) / (yMax - yMin)) * ph;

  // Grid lines
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = theme.axis;

  const nxTicks = 5;
  for (let i = 0; i <= nxTicks; i++) {
    const xv = (zMax * i) / nxTicks;
    const px = toX(xv);
    ctx.beginPath();
    ctx.moveTo(px, pad.t);
    ctx.lineTo(px, pad.t + ph);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillText(xv.toFixed(1), px, pad.t + ph + 16);
  }

  const nyTicks = 6;
  for (let i = 0; i <= nyTicks; i++) {
    const yv = yMin + ((yMax - yMin) * i) / nyTicks;
    const py = toY(yv);
    ctx.beginPath();
    ctx.moveTo(pad.l, py);
    ctx.lineTo(pad.l + pw, py);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(yv.toFixed(0), pad.l - 8, py + 4);
  }

  // Zero stress horizontal axis
  if (yMin < 0 && yMax > 0) {
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.l, toY(0));
    ctx.lineTo(pad.l + pw, toY(0));
    ctx.stroke();
  }

  // Series
  const series = [
    { key: 'vm', label: 'von Mises', color: '#c62828', width: 2.4 },
    { key: 'tau', label: 'Tresca τ_max', color: '#b86e18', width: 2.2 },
    { key: 'sz', label: 'σ_z', color: '#123a63', width: 1.8 },
    { key: 'sx', label: 'σ_x', color: '#0c7a6b', width: 1.8 },
    { key: 'sy', label: 'σ_y', color: '#64748b', width: 1.6, dash: [5, 4] },
  ];

  for (const s of series) {
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width;
    if (s.dash) ctx.setLineDash(s.dash);
    ctx.beginPath();
    profile.forEach((pt, idx) => {
      const px = toX(pt.z * zScale);
      const py = toY(pt[s.key] * sScale);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Legend top bar
  let lx = pad.l;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const s of series) {
    ctx.fillStyle = s.color;
    ctx.fillRect(lx, 10, 12, 3);
    ctx.fillStyle = theme.text;
    ctx.fillText(s.label, lx + 16, 15);
    lx += ctx.measureText(s.label).width + 30;
  }

  // Axis labels
  ctx.fillStyle = theme.text;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Depth z [${unitCfg.microLength.label}]`, pad.l + pw / 2, h - 8);
  ctx.save();
  ctx.translate(16, pad.t + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`Stress [${unitCfg.stress.label}]`, 0, 0);
  ctx.restore();

  // Hover crosshair
  let hoverInfo = null;
  if (hoverX !== null && hoverX >= pad.l && hoverX <= pad.l + pw) {
    const frac = (hoverX - pad.l) / pw;
    const idx = Math.min(profile.length - 1, Math.max(0, Math.round(frac * (profile.length - 1))));
    const pt = profile[idx];
    const cx = toX(pt.z * zScale);
    ctx.strokeStyle = theme.axis;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, pad.t);
    ctx.lineTo(cx, pad.t + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    hoverInfo = {
      z: pt.z * zScale,
      vm: pt.vm * sScale,
      tau: pt.tau * sScale,
      sx: pt.sx * sScale,
      sy: pt.sy * sScale,
      sz: pt.sz * sScale,
    };
  }
  return hoverInfo;
}

/**
 * Draw 2D X-Z Subsurface Stress Contour Heatmap.
 */
export function drawXZContourPlot(canvas, grid, unitCfg, hoverPos = null) {
  const { ctx, w, h } = setupCanvas(canvas);
  const theme = getThemeColors();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  if (!grid) {
    ctx.fillStyle = theme.axis;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Enter a positive load F > 0 to generate the 2D stress contour.', w / 2, h / 2);
    return null;
  }

  const pad = { l: 62, r: 78, t: 28, b: 44 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const lScale = unitCfg.microLength.fromSI;
  const sScale = unitCfg.stress.fromSI;

  // Render heatmap onto offscreen pixel buffer at grid resolution and scale smoothly
  const off = document.createElement('canvas');
  off.width = grid.nx;
  off.height = grid.nz;
  const octx = off.getContext('2d');
  const img = octx.createImageData(grid.nx, grid.nz);
  const span = Math.max(1e-9, grid.maxVal - grid.minVal);

  for (let iz = 0; iz < grid.nz; iz++) {
    for (let ix = 0; ix < grid.nx; ix++) {
      const v = grid.values[iz * grid.nx + ix];
      const idx = Math.max(0, Math.min(255, Math.round(((v - grid.minVal) / span) * 255)));
      const p = (iz * grid.nx + ix) * 4;
      img.data[p] = COLORMAP[idx * 3];
      img.data[p + 1] = COLORMAP[idx * 3 + 1];
      img.data[p + 2] = COLORMAP[idx * 3 + 2];
      img.data[p + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(off, pad.l, pad.t, pw, ph);

  // Marching-squares iso-stress contour overlay (6 evenly spaced levels)
  const toX = (xVal) => pad.l + ((xVal - grid.xMin) / (grid.xMax - grid.xMin)) * pw;
  const toY = (zVal) => pad.t + ((zVal - grid.zMin) / (grid.zMax - grid.zMin)) * ph;
  const nLevels = 6;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1;
  for (let lv = 1; lv <= nLevels; lv++) {
    const iso = grid.minVal + (span * lv) / (nLevels + 1);
    ctx.beginPath();
    for (let iz = 0; iz < grid.nz - 1; iz++) {
      const y0 = pad.t + (iz / (grid.nz - 1)) * ph;
      const y1 = pad.t + ((iz + 1) / (grid.nz - 1)) * ph;
      for (let ix = 0; ix < grid.nx - 1; ix++) {
        const x0 = pad.l + (ix / (grid.nx - 1)) * pw;
        const x1 = pad.l + ((ix + 1) / (grid.nx - 1)) * pw;
        const v00 = grid.values[iz * grid.nx + ix];
        const v10 = grid.values[iz * grid.nx + ix + 1];
        const v11 = grid.values[(iz + 1) * grid.nx + ix + 1];
        const v01 = grid.values[(iz + 1) * grid.nx + ix];
        const pts = [];
        const interp = (a, b, va, vb) => a + ((iso - va) / (vb - va)) * (b - a);
        if ((v00 < iso) !== (v10 < iso)) pts.push([interp(x0, x1, v00, v10), y0]);
        if ((v10 < iso) !== (v11 < iso)) pts.push([x1, interp(y0, y1, v10, v11)]);
        if ((v01 < iso) !== (v11 < iso)) pts.push([interp(x0, x1, v01, v11), y1]);
        if ((v00 < iso) !== (v01 < iso)) pts.push([x0, interp(y0, y1, v00, v01)]);
        if (pts.length >= 2) {
          ctx.moveTo(pts[0][0], pts[0][1]);
          ctx.lineTo(pts[1][0], pts[1][1]);
          if (pts.length === 4) {
            ctx.moveTo(pts[2][0], pts[2][1]);
            ctx.lineTo(pts[3][0], pts[3][1]);
          }
        }
      }
    }
    ctx.stroke();
  }
  ctx.restore();

  // Border
  ctx.strokeStyle = theme.axis;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.l, pad.t, pw, ph);

  // Contact patch highlight bar on top surface z = 0

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(toX(-grid.contactHalfWidth), pad.t);
  ctx.lineTo(toX(grid.contactHalfWidth), pad.t);
  ctx.stroke();

  // Peak marker crosshair
  const pxPeak = toX(grid.peakX);
  const pyPeak = toY(grid.peakZ);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pxPeak, pyPeak, 5, 0, 2 * Math.PI);
  ctx.moveTo(pxPeak - 8, pyPeak);
  ctx.lineTo(pxPeak + 8, pyPeak);
  ctx.moveTo(pxPeak, pyPeak - 8);
  ctx.lineTo(pxPeak, pyPeak + 8);
  ctx.stroke();

  // Axes ticks
  ctx.fillStyle = theme.axis;
  ctx.font = '11px system-ui, sans-serif';
  for (let i = 0; i <= 6; i++) {
    const xv = grid.xMin + ((grid.xMax - grid.xMin) * i) / 6;
    const px = toX(xv);
    ctx.textAlign = 'center';
    ctx.fillText((xv * lScale).toFixed(0), px, pad.t + ph + 16);
  }
  for (let i = 0; i <= 5; i++) {
    const zv = grid.zMin + ((grid.zMax - grid.zMin) * i) / 5;
    const py = toY(zv);
    ctx.textAlign = 'right';
    ctx.fillText((zv * lScale).toFixed(0), pad.l - 8, py + 4);
  }

  // Colorbar
  const cbX = pad.l + pw + 14;
  const cbW = 14;
  for (let y = 0; y < ph; y++) {
    const idx = Math.round(((ph - 1 - y) / Math.max(1, ph - 1)) * 255);
    ctx.fillStyle = `rgb(${COLORMAP[idx * 3]},${COLORMAP[idx * 3 + 1]},${COLORMAP[idx * 3 + 2]})`;
    ctx.fillRect(cbX, pad.t + y, cbW, 1.5);
  }
  ctx.strokeStyle = theme.axis;
  ctx.strokeRect(cbX, pad.t, cbW, ph);
  ctx.fillStyle = theme.axis;
  ctx.textAlign = 'left';
  ctx.fillText((grid.maxVal * sScale).toFixed(0), cbX + cbW + 6, pad.t + 8);
  ctx.fillText((((grid.maxVal + grid.minVal) / 2) * sScale).toFixed(0), cbX + cbW + 6, pad.t + ph / 2 + 4);
  ctx.fillText((grid.minVal * sScale).toFixed(0), cbX + cbW + 6, pad.t + ph);

  // Labels
  const hAxis = grid.plane === 'yz' ? 'y' : 'x';
  ctx.fillStyle = theme.text;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${hAxis} [${unitCfg.microLength.label}] (white bar = contact width · white lines = iso-stress)`, pad.l + pw / 2, h - 8);
  ctx.save();
  ctx.translate(15, pad.t + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`Depth z [${unitCfg.microLength.label}]`, 0, 0);
  ctx.restore();
  ctx.fillStyle = theme.axis;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`[${unitCfg.stress.label}]`, w - 6, pad.t - 8);

  // Interactive hover probe
  let probe = null;
  if (hoverPos && hoverPos.x >= pad.l && hoverPos.x <= pad.l + pw && hoverPos.y >= pad.t && hoverPos.y <= pad.t + ph) {
    const fx = (hoverPos.x - pad.l) / pw;
    const fz = (hoverPos.y - pad.t) / ph;
    const ix = Math.min(grid.nx - 1, Math.max(0, Math.round(fx * (grid.nx - 1))));
    const iz = Math.min(grid.nz - 1, Math.max(0, Math.round(fz * (grid.nz - 1))));
    const val = grid.values[iz * grid.nx + ix];
    const xMm = grid.xMin + fx * (grid.xMax - grid.xMin);
    const zMm = grid.zMin + fz * (grid.zMax - grid.zMin);

    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(hoverPos.x, pad.t);
    ctx.lineTo(hoverPos.x, pad.t + ph);
    ctx.moveTo(pad.l, hoverPos.y);
    ctx.lineTo(pad.l + pw, hoverPos.y);
    ctx.stroke();
    ctx.setLineDash([]);

    probe = { x: xMm * lScale, z: zMm * lScale, value: val * sScale };
  }
  return probe;
}

/**
 * Draw Force-Displacement F(delta) curve.
 */
export function drawForceDisplacementPlot(canvas, pts, currentResult, unitCfg) {
  const { ctx, w, h } = setupCanvas(canvas);
  const theme = getThemeColors();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  if (!pts || pts.length < 2) {
    ctx.fillStyle = theme.axis;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Enter a positive load F > 0 to plot Force vs Displacement.', w / 2, h / 2);
    return;
  }

  const pad = { l: 64, r: 24, t: 28, b: 44 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const dScale = unitCfg.microLength.fromSI;
  const fScale = unitCfg.force.fromSI;

  const maxD = Math.max(1e-9, pts[pts.length - 1].delta * dScale);
  const maxF = Math.max(1e-9, pts[pts.length - 1].F * fScale);

  const toX = (d) => pad.l + (d / maxD) * pw;
  const toY = (f) => pad.t + ph - (f / maxF) * ph;

  ctx.strokeStyle = theme.grid;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = theme.axis;

  for (let i = 0; i <= 5; i++) {
    const xv = (maxD * i) / 5;
    const px = toX(xv);
    ctx.beginPath();
    ctx.moveTo(px, pad.t);
    ctx.lineTo(px, pad.t + ph);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillText(xv.toFixed(1), px, pad.t + ph + 16);

    const yv = (maxF * i) / 5;
    const py = toY(yv);
    ctx.beginPath();
    ctx.moveTo(pad.l, py);
    ctx.lineTo(pad.l + pw, py);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(yv.toFixed(0), pad.l - 8, py + 4);
  }

  // Shaded area = elastic energy U
  ctx.fillStyle = 'rgba(12, 122, 107, 0.14)';
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(0));
  for (const pt of pts) {
    if (pt.F <= currentResult.inputs.F * 1.001) {
      ctx.lineTo(toX(pt.delta * dScale), toY(pt.F * fScale));
    }
  }
  ctx.lineTo(toX(currentResult.delta * dScale), toY(0));
  ctx.closePath();
  ctx.fill();

  // Curve
  ctx.strokeStyle = '#123a63';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const px = toX(pt.delta * dScale);
    const py = toY(pt.F * fScale);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Operating point
  const opX = toX(currentResult.delta * dScale);
  const opY = toY(currentResult.inputs.F * fScale);
  ctx.fillStyle = '#b86e18';
  ctx.beginPath();
  ctx.arc(opX, opY, 5.5, 0, 2 * Math.PI);
  ctx.fill();

  ctx.fillStyle = theme.text;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Total Approach δ [${unitCfg.microLength.label}] (shaded area = elastic strain energy U)`, pad.l + pw / 2, h - 8);
  ctx.save();
  ctx.translate(16, pad.t + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`Normal Load F [${unitCfg.force.label}]`, 0, 0);
  ctx.restore();
}

/**
 * Draw 1D Surface Stress Profile along X or Y axis at z = 0 (with hover crosshair).
 */
export function drawSurfaceStressPlot(canvas, data, unitCfg, hoverX = null) {
  const { ctx, w, h } = setupCanvas(canvas);
  const theme = getThemeColors();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  if (!data || !data.points || data.points.length === 0) {
    ctx.fillStyle = theme.axis;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Enter a positive load F > 0 to plot surface stresses.', w / 2, h / 2);
    return null;
  }

  const pad = { l: 64, r: 24, t: 32, b: 44 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const lScale = unitCfg.microLength.fromSI;
  const sScale = unitCfg.stress.fromSI;
  const pts = data.points;
  const xMin = pts[0].s * lScale;
  const xMax = pts[pts.length - 1].s * lScale;

  let yMin = 0;
  let yMax = 0;
  for (const pt of pts) {
    for (const k of ['sx', 'sy', 'sz', 'vm']) {
      const v = pt[k] * sScale;
      if (v < yMin) yMin = v;
      if (v > yMax) yMax = v;
    }
  }
  const yPad = Math.max(1e-6, (yMax - yMin) * 0.08);
  yMin -= yPad;
  yMax += yPad;

  const toX = (xv) => pad.l + ((xv - xMin) / (xMax - xMin)) * pw;
  const toY = (yv) => pad.t + ph - ((yv - yMin) / (yMax - yMin)) * ph;

  // Shaded contact zone [-halfWidth, +halfWidth]
  const hw = data.halfWidth * lScale;
  ctx.fillStyle = 'rgba(18, 58, 99, 0.06)';
  ctx.fillRect(toX(-hw), pad.t, toX(hw) - toX(-hw), ph);

  // Grid & ticks
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = theme.axis;

  for (let i = 0; i <= 6; i++) {
    const xv = xMin + ((xMax - xMin) * i) / 6;
    const px = toX(xv);
    ctx.beginPath();
    ctx.moveTo(px, pad.t);
    ctx.lineTo(px, pad.t + ph);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillText(xv.toFixed(0), px, pad.t + ph + 16);
  }
  for (let i = 0; i <= 6; i++) {
    const yv = yMin + ((yMax - yMin) * i) / 6;
    const py = toY(yv);
    ctx.beginPath();
    ctx.moveTo(pad.l, py);
    ctx.lineTo(pad.l + pw, py);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(yv.toFixed(0), pad.l - 8, py + 4);
  }

  // Zero axis
  if (yMin < 0 && yMax > 0) {
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.l, toY(0));
    ctx.lineTo(pad.l + pw, toY(0));
    ctx.stroke();
  }

  const series = [
    { key: 'sx', label: 'σ_x (surface)', color: '#0c7a6b', width: 2.3 },
    { key: 'sy', label: 'σ_y (surface)', color: '#64748b', width: 1.9, dash: [5, 3] },
    { key: 'sz', label: 'σ_z (-p)', color: '#123a63', width: 2.0 },
    { key: 'vm', label: 'von Mises', color: '#c62828', width: 2.0 },
  ];

  for (const s of series) {
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width;
    if (s.dash) ctx.setLineDash(s.dash);
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const px = toX(pt.s * lScale);
      const py = toY(pt[s.key] * sScale);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  let lx = pad.l;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const s of series) {
    ctx.fillStyle = s.color;
    ctx.fillRect(lx, 10, 12, 3);
    ctx.fillStyle = theme.text;
    ctx.fillText(s.label, lx + 16, 15);
    lx += ctx.measureText(s.label).width + 28;
  }

  ctx.fillStyle = theme.text;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Surface Position ${data.axis} [${unitCfg.microLength.label}] (shaded = contact zone)`, pad.l + pw / 2, h - 8);
  ctx.save();
  ctx.translate(16, pad.t + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`Surface Stress [${unitCfg.stress.label}]`, 0, 0);
  ctx.restore();

  if (hoverX !== null && hoverX >= pad.l && hoverX <= pad.l + pw) {
    const frac = (hoverX - pad.l) / pw;
    const idx = Math.min(pts.length - 1, Math.max(0, Math.round(frac * (pts.length - 1))));
    const pt = pts[idx];
    const cx = toX(pt.s * lScale);
    ctx.strokeStyle = theme.axis;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, pad.t);
    ctx.lineTo(cx, pad.t + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    return {
      s: pt.s * lScale,
      sx: pt.sx * sScale,
      sy: pt.sy * sScale,
      sz: pt.sz * sScale,
      vm: pt.vm * sScale,
    };
  }
  return null;
}

/**
 * Draw 1D Surface Vertical Displacement Profile dZ(s) along X or Y axis (z = 0).
 */
export function drawSurfaceDisplacementPlot(canvas, data, unitCfg, hoverX = null) {
  const { ctx, w, h } = setupCanvas(canvas);
  const theme = getThemeColors();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  if (!data || !data.points || data.points.length === 0) {
    ctx.fillStyle = theme.axis;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Enter a positive load F > 0 to plot surface displacement.', w / 2, h / 2);
    return null;
  }

  const pad = { l: 64, r: 24, t: 32, b: 44 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const lScale = unitCfg.microLength.fromSI;
  const pts = data.points;
  const xMin = pts[0].s * lScale;
  const xMax = pts[pts.length - 1].s * lScale;

  let yMax = 0;
  for (const pt of pts) {
    const v = pt.dzTotal * lScale;
    if (v > yMax) yMax = v;
  }
  yMax = Math.max(1e-6, yMax * 1.1);

  const toX = (xv) => pad.l + ((xv - xMin) / (xMax - xMin)) * pw;
  const toY = (yv) => pad.t + ph - (yv / yMax) * ph;

  // Shaded contact zone
  const hw = data.halfWidth * lScale;
  ctx.fillStyle = 'rgba(12, 122, 107, 0.08)';
  ctx.fillRect(toX(-hw), pad.t, toX(hw) - toX(-hw), ph);

  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = theme.axis;

  for (let i = 0; i <= 6; i++) {
    const xv = xMin + ((xMax - xMin) * i) / 6;
    const px = toX(xv);
    ctx.beginPath();
    ctx.moveTo(px, pad.t);
    ctx.lineTo(px, pad.t + ph);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillText(xv.toFixed(0), px, pad.t + ph + 16);
  }
  for (let i = 0; i <= 5; i++) {
    const yv = (yMax * i) / 5;
    const py = toY(yv);
    ctx.beginPath();
    ctx.moveTo(pad.l, py);
    ctx.lineTo(pad.l + pw, py);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(yv.toFixed(2), pad.l - 8, py + 4);
  }

  const series = [
    { key: 'dzTotal', label: 'Total dZ', color: '#123a63', width: 2.5 },
    { key: 'dz1', label: 'Body 1 dZ₁', color: '#0c7a6b', width: 2.0 },
    { key: 'dz2', label: 'Body 2 dZ₂', color: '#b86e18', width: 2.0, dash: [5, 4] },
  ];

  for (const s of series) {
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width;
    if (s.dash) ctx.setLineDash(s.dash);
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const px = toX(pt.s * lScale);
      const py = toY(pt[s.key] * lScale);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  let lx = pad.l;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const s of series) {
    ctx.fillStyle = s.color;
    ctx.fillRect(lx, 10, 12, 3);
    ctx.fillStyle = theme.text;
    ctx.fillText(s.label, lx + 16, 15);
    lx += ctx.measureText(s.label).width + 28;
  }

  ctx.fillStyle = theme.text;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Surface Position ${data.axis} [${unitCfg.microLength.label}] (shaded = contact zone)`, pad.l + pw / 2, h - 8);
  ctx.save();
  ctx.translate(16, pad.t + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`Surface Deflection dZ [${unitCfg.microLength.label}]`, 0, 0);
  ctx.restore();

  if (hoverX !== null && hoverX >= pad.l && hoverX <= pad.l + pw) {
    const frac = (hoverX - pad.l) / pw;
    const idx = Math.min(pts.length - 1, Math.max(0, Math.round(frac * (pts.length - 1))));
    const pt = pts[idx];
    const cx = toX(pt.s * lScale);
    ctx.strokeStyle = theme.axis;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, pad.t);
    ctx.lineTo(cx, pad.t + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    return {
      s: pt.s * lScale,
      dzTotal: pt.dzTotal * lScale,
      dz1: pt.dz1 * lScale,
      dz2: pt.dz2 * lScale,
    };
  }
  return null;
}

/**
 * Draw 6th Plot Mode: Parametric Design Sweep (p0 & Safety Factor vs Radius R1 or Load F).
 */
export function drawParametricSweepPlot(canvas, sweep, currentResult, unitCfg, hoverX = null) {
  const { ctx, w, h } = setupCanvas(canvas);
  const theme = getThemeColors();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  if (!sweep || !sweep.points || sweep.points.length < 2) {
    ctx.fillStyle = theme.axis;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Enter valid positive load and geometry to sweep design parameters.', w / 2, h / 2);
    return null;
  }

  const pad = { l: 64, r: 62, t: 32, b: 44 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const isR = sweep.param === 'R1';
  const xScale = isR ? unitCfg.length.fromSI : unitCfg.force.fromSI;
  const xUnit = isR ? unitCfg.length.label : unitCfg.force.label;
  const sScale = unitCfg.stress.fromSI;

  const pts = sweep.points;
  const xMin = pts[0].x * xScale;
  const xMax = pts[pts.length - 1].x * xScale;
  const maxP0 = Math.max(1e-6, ...pts.map((p) => p.p0 * sScale)) * 1.1;
  const maxSF = Math.max(2.0, Math.min(10.0, Math.max(...pts.map((p) => p.sf)) * 1.1));

  const toX = (xv) => pad.l + ((xv - xMin) / (xMax - xMin)) * pw;
  const toYp = (pv) => pad.t + ph - (pv / maxP0) * ph;
  const toYsf = (sf) => pad.t + ph - (Math.min(sf, maxSF) / maxSF) * ph;

  // Grid & axes
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = theme.axis;
  for (let i = 0; i <= 5; i++) {
    const xv = xMin + ((xMax - xMin) * i) / 5;
    const px = toX(xv);
    ctx.beginPath();
    ctx.moveTo(px, pad.t);
    ctx.lineTo(px, pad.t + ph);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillText(xv.toFixed(isR ? 1 : 0), px, pad.t + ph + 16);

    const pv = (maxP0 * i) / 5;
    const py = toYp(pv);
    ctx.beginPath();
    ctx.moveTo(pad.l, py);
    ctx.lineTo(pad.l + pw, py);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#123a63';
    ctx.fillText(pv.toFixed(0), pad.l - 8, py + 4);

    const sfv = (maxSF * i) / 5;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0c7a6b';
    ctx.fillText(sfv.toFixed(1), pad.l + pw + 8, py + 4);
    ctx.fillStyle = theme.axis;
  }

  // SF = 1.0 yield/fracture reference line
  if (maxSF >= 1.0) {
    const y1 = toYsf(1.0);
    ctx.save();
    ctx.strokeStyle = 'rgba(198, 40, 40, 0.55)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.l, y1);
    ctx.lineTo(pad.l + pw, y1);
    ctx.stroke();
    ctx.fillStyle = '#c62828';
    ctx.textAlign = 'right';
    ctx.fillText('SF = 1.0 limit', pad.l + pw - 6, y1 - 4);
    ctx.restore();
  }

  // p0 curve
  ctx.strokeStyle = '#123a63';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const px = toX(p.x * xScale);
    const py = toYp(p.p0 * sScale);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // SF curve
  ctx.strokeStyle = '#0c7a6b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const px = toX(p.x * xScale);
    const py = toYsf(p.sf);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Operating point vertical marker
  const opX = toX(sweep.nominal * xScale);
  ctx.save();
  ctx.strokeStyle = '#b86e18';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(opX, pad.t);
  ctx.lineTo(opX, pad.t + ph);
  ctx.stroke();
  ctx.fillStyle = '#b86e18';
  ctx.beginPath();
  ctx.arc(opX, toYp(currentResult.p0 * sScale), 4.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();

  // Legend
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#123a63';
  ctx.fillRect(pad.l, 10, 12, 3);
  ctx.fillStyle = theme.text;
  ctx.fillText(`Peak Pressure p₀ [${unitCfg.stress.label}] (left)`, pad.l + 16, 15);
  const lx2 = pad.l + 225;
  ctx.fillStyle = '#0c7a6b';
  ctx.fillRect(lx2, 10, 12, 3);
  ctx.fillStyle = theme.text;
  ctx.fillText('Safety Factor SF (right)', lx2 + 16, 15);

  ctx.textAlign = 'center';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`${isR ? 'Radius R₁' : 'Normal Load F'} [${xUnit}] (amber line = current operating point)`, pad.l + pw / 2, h - 8);
  ctx.save();
  ctx.translate(16, pad.t + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#123a63';
  ctx.fillText(`Peak Pressure p₀ [${unitCfg.stress.label}]`, 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(w - 14, pad.t + ph / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#0c7a6b';
  ctx.fillText('Safety Factor [-]', 0, 0);
  ctx.restore();

  if (hoverX !== null && hoverX >= pad.l && hoverX <= pad.l + pw) {
    const frac = (hoverX - pad.l) / pw;
    const idx = Math.min(pts.length - 1, Math.max(0, Math.round(frac * (pts.length - 1))));
    const pt = pts[idx];
    const cx = toX(pt.x * xScale);
    ctx.strokeStyle = theme.axis;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, pad.t);
    ctx.lineTo(cx, pad.t + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    return {
      param: isR ? 'R₁' : 'F',
      xUnit,
      x: pt.x * xScale,
      p0: pt.p0 * sScale,
      sf: pt.sf,
      Cz: pt.Cz * unitCfg.stiffness.fromSI,
    };
  }
  return null;
}
