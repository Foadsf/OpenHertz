/**
 * OpenHertz v2.1 UI Controller
 * Manages inputs, SI/Imperial conversion, EN/NL i18n, full material CRUD + CSV import/export,
 * live calculation, 5 interactive Canvas plots, offline KaTeX equations, and Help/Traceability.
 */

import {
  calculate,
  computeForceDisplacement,
  computeSurfaceDisplacement,
  computeSurfaceStressProfile,
  computeXZContour,
  computeZProfile,
} from '../math/calculator.js';
import { UNITS } from '../math/extensions.js';
import {
  DEFAULT_MATERIALS,
  exportMaterialsCSV,
  parseMaterialsCSV,
} from '../math/materials.js';
import { renderContactDiagram } from './diagrams.js';
import { renderEquationsPanel } from './equations.js';
import { renderHelpPanel } from './help.js';
import { t } from './i18n.js';
import {
  drawForceDisplacementPlot,
  drawSurfaceDisplacementPlot,
  drawSurfaceStressPlot,
  drawXZContourPlot,
  drawZProfilePlot,
} from './plots.js';

const STORAGE_MAT_KEY = 'openhertz_materials_v2_1';
const STORAGE_THEME_KEY = 'openhertz_theme_v2';
const STORAGE_LANG_KEY = 'openhertz_lang_v2';

const state = {
  unitSystem: 'si',
  lang: 'en',
  activeTab: 'results',
  activePlot: 'zprofile',
  plotBody: 1,
  plotAxis: 'x',
  contourField: 'vonMises',
  sameMaterial: true,
  materials: [...DEFAULT_MATERIALS],
  lastResult: null,
  lastProfile: null,
  lastContour: null,
  lastSurfStress: null,
  lastSurfDisp: null,
  lastFD: null,
};

const $ = (id) => document.getElementById(id);

function loadMaterials() {
  try {
    const raw = localStorage.getItem(STORAGE_MAT_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved) && saved.length > 0) {
      state.materials = saved;
    }
  } catch {
    // Ignore storage errors
  }
}

function saveMaterials() {
  try {
    localStorage.setItem(STORAGE_MAT_KEY, JSON.stringify(state.materials));
  } catch {
    // Ignore storage errors
  }
}

function populateMaterialSelects() {
  const s1 = $('mat1Select');
  const s2 = $('mat2Select');
  const prev1 = s1.value || 'steel-s355';
  const prev2 = s2.value || 'steel-s355';

  const optsHtml =
    '<option value="custom-manual">Custom (enter values below)</option>' +
    state.materials
      .map((m) => {
        const gradeStr = m.grade ? ` [${m.grade}]` : '';
        return `<option value="${m.id}">${m.name}${gradeStr} (E=${m.E} GPa, ν=${m.nu}, σy=${m.yieldStrength} MPa)</option>`;
      })
      .join('');

  s1.innerHTML = optsHtml;
  s2.innerHTML = optsHtml;
  s1.value = state.materials.some((m) => m.id === prev1) ? prev1 : state.materials[0]?.id || 'custom-manual';
  s2.value = state.materials.some((m) => m.id === prev2) ? prev2 : state.materials[0]?.id || 'custom-manual';
}

function applyMaterialToBody(bodyIdx, matId) {
  const mat = state.materials.find((m) => m.id === matId);
  if (!mat) return;
  const u = UNITS[state.unitSystem];
  $(`E${bodyIdx}`).value = (mat.E * u.modulus.fromSI).toFixed(state.unitSystem === 'si' ? 1 : 0);
  $(`nu${bodyIdx}`).value = mat.nu;
  $(`yield${bodyIdx}`).value = (mat.yieldStrength * u.stress.fromSI).toFixed(0);
  if (bodyIdx === 1) {
    $('customMatName').value = mat.name;
    $('customMatGrade').value = mat.grade || '';
  }
}

function syncSameMaterial() {
  const disabled = $('sameMaterial').checked;
  state.sameMaterial = disabled;
  if (disabled) {
    $('mat2Select').value = $('mat1Select').value;
    $('E2').value = $('E1').value;
    $('nu2').value = $('nu1').value;
    $('yield2').value = $('yield1').value;
  }
  $('mat2Select').disabled = disabled;
  $('E2').disabled = disabled;
  $('nu2').disabled = disabled;
  $('yield2').disabled = disabled;
}

function applyLanguage(lang) {
  state.lang = lang;
  localStorage.setItem(STORAGE_LANG_KEY, lang);
  $('btnLangEN').classList.toggle('active', lang === 'en');
  $('btnLangNL').classList.toggle('active', lang === 'nl');

  $('appSubtitle').textContent = t(lang, 'subtitle');
  $('secGeometry').textContent = t(lang, 'secGeometry');
  $('secMaterials').textContent = t(lang, 'secMaterials');
  $('secFriction').textContent = t(lang, 'secFriction');
  $('secExtensions').textContent = t(lang, 'secExtensions');
  $('secMatMgr').textContent = t(lang, 'secMatMgr');
  $('tabBtnResults').textContent = t(lang, 'tabResults');
  $('tabBtnPlots').textContent = t(lang, 'tabPlots');
  $('tabBtnEquations').textContent = t(lang, 'tabEquations');
  $('tabBtnHelp').textContent = t(lang, 'tabHelp');
  $('lblContactType').textContent = t(lang, 'contactType');
  $('lblNormalLoad').textContent = t(lang, 'normalLoad');
  $('lblBody1Mat').textContent = t(lang, 'body1Mat');
  $('lblBody2Mat').textContent = t(lang, 'body2Mat');
  $('lblSameMat').textContent = t(lang, 'sameMat');
  $('btnExportCSV').textContent = t(lang, 'exportCSV');
  $('btnExportJSON').textContent = t(lang, 'exportJSON');
  $('btnExportPlot').textContent = t(lang, 'downloadPNG');

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  $('btnTheme').textContent = t(lang, isDark ? 'lightTheme' : 'darkTheme');

  const plotOpts = $('plotTypeSelect').options;
  plotOpts[0].textContent = t(lang, 'plotZProfile');
  plotOpts[1].textContent = t(lang, 'plotContour');
  plotOpts[2].textContent = t(lang, 'plotSurfaceStress');
  plotOpts[3].textContent = t(lang, 'plotSurfaceDisp');
  plotOpts[4].textContent = t(lang, 'plotFD');

  if (state.activeTab === 'help') {
    renderHelpPanel($('helpContainer'), state.lang);
  }
}

function updateGeometryFieldVisibility() {
  const type = $('contactType').value;
  $('diagramBox').innerHTML = renderContactDiagram(type);

  const isSimpleR1 = [
    'sphere-plane',
    'sphere-sphere',
    'sphere-cup',
    'cylinder-plane',
    'cylinder-parallel',
    'cylinder-groove',
    'cylinder-perp',
    'cylinder-angled',
  ].includes(type);
  const needsR2 = [
    'sphere-sphere',
    'sphere-cup',
    'cylinder-parallel',
    'cylinder-groove',
    'cylinder-perp',
    'cylinder-angled',
  ].includes(type);
  const needsL = ['cylinder-plane', 'cylinder-parallel', 'cylinder-groove'].includes(type);
  const needsPsi = type === 'cylinder-angled' || type === 'elliptical';
  const isEllip = type === 'elliptical';

  $('simpleGeomFields').classList.toggle('hidden', !isSimpleR1);
  $('fieldR2').classList.toggle('hidden', !needsR2);
  $('fieldL').classList.toggle('hidden', !needsL);
  $('lineDepthFields').classList.toggle('hidden', !needsL);
  $('fieldPsi').classList.toggle('hidden', !needsPsi);
  $('ellipticalGeomFields').classList.toggle('hidden', !isEllip);
  $('fieldSlipDir').classList.toggle('hidden', needsL);

  if (type === 'sphere-cup' || type === 'cylinder-groove') {
    $('labelR2').textContent = 'Cup / Groove Radius R₂ (concave)';
  } else {
    $('labelR2').textContent = 'Body 2 Radius R₂';
  }
}

function updateUnitLabels() {
  const u = UNITS[state.unitSystem];
  document.querySelectorAll('[data-unit-kind]').forEach((el) => {
    const kind = el.getAttribute('data-unit-kind');
    if (u[kind]) el.textContent = u[kind].label;
  });
}

function convertInputsBetweenUnits(fromSys, toSys) {
  if (fromSys === toSys) return;
  const fromU = UNITS[fromSys];
  const toU = UNITS[toSys];

  const convertField = (id, kind, digits = 4) => {
    const el = $(id);
    if (!el || el.value === '') return;
    const val = parseFloat(el.value);
    if (!Number.isFinite(val)) return;
    const siVal = val * fromU[kind].toSI;
    const newVal = siVal * toU[kind].fromSI;
    el.value = Number(newVal.toPrecision(digits));
  };

  for (const id of ['R1', 'R2', 'L', 'D1', 'D2', 'R1x', 'R1y', 'R2x', 'R2y']) {
    convertField(id, 'length', 5);
  }
  convertField('force', 'force', 5);
  convertField('E1', 'modulus', 4);
  convertField('E2', 'modulus', 4);
  convertField('yield1', 'stress', 4);
  convertField('yield2', 'stress', 4);
  convertField('Ra1', 'roughness', 4);
  convertField('Ra2', 'roughness', 4);
}

function readInputStateInSI() {
  const u = UNITS[state.unitSystem];
  const num = (id, fallback = 0) => {
    const v = parseFloat($(id)?.value);
    return Number.isFinite(v) ? v : fallback;
  };
  const lenSI = (id, fallback = 0) => num(id, fallback) * u.length.toSI;

  return {
    contactType: $('contactType').value,
    R1: lenSI('R1', 10),
    R2: lenSI('R2', 20),
    L: lenSI('L', 30),
    D1: $('D1').value ? lenSI('D1', 0) : null,
    D2: $('D2').value ? lenSI('D2', 0) : null,
    psi: num('psi', 0),
    R1x: lenSI('R1x', 10),
    R1y: lenSI('R1y', 25),
    R2x: lenSI('R2x', 50),
    R2y: lenSI('R2y', 50),
    R1xInf: $('R1xInf').checked,
    R1yInf: $('R1yInf').checked,
    R2xInf: $('R2xInf').checked,
    R2yInf: $('R2yInf').checked,
    force: num('force', 1000) * u.force.toSI,
    E1: num('E1', 210) * u.modulus.toSI,
    nu1: num('nu1', 0.3),
    yield1: num('yield1', 355) * u.stress.toSI,
    E2: num('E2', 210) * u.modulus.toSI,
    nu2: num('nu2', 0.3),
    yield2: num('yield2', 355) * u.stress.toSI,
    friction: num('friction', 0),
    slipDir: $('slipDir').value,
    Ra1: num('Ra1', 0) * u.roughness.toSI,
    Ra2: num('Ra2', 0) * u.roughness.toSI,
    cycles: num('cycles', 0),
    workOfAdhesion: num('workOfAdhesion', 0),
  };
}

function fmt(val, digits = 2) {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'N/A';
  if (Math.abs(val) >= 1e5 || (Math.abs(val) > 0 && Math.abs(val) < 1e-2)) {
    return val.toExponential(3);
  }
  return val.toFixed(digits);
}

function renderResults(res, elapsedMs) {
  $('perfPill').textContent = `Solved in ${elapsedMs.toFixed(2)} ms`;
  const u = UNITS[state.unitSystem];
  const alertBox = $('alertsContainer');

  if (!res.valid) {
    alertBox.innerHTML = `<div class="alert error"><strong>Input Error:</strong> ${res.error}</div>`;
    $('kpiStrip').innerHTML = '';
    $('resultsCards').innerHTML = '';
    return;
  }

  alertBox.innerHTML = res.warnings
    .map((w) => `<div class="alert"><strong>Warning:</strong> ${w}</div>`)
    .join('');

  const lenS = u.microLength.fromSI;
  const lenU = u.microLength.label;
  const areaS = u.area.fromSI;
  const areaU = u.area.label;
  const strS = u.stress.fromSI;
  const strU = u.stress.label;
  const stfS = u.stiffness.fromSI;
  const stfU = u.stiffness.label;
  const engS = u.energy.fromSI;
  const engU = u.energy.label;
  const fS = u.force.fromSI;
  const fU = u.force.label;

  const sf = res.plasticity.minSF;
  const sfBadgeClass = sf >= 1.25 ? 'badge-ok' : sf >= 1.0 ? 'badge-warn' : 'badge-danger';
  const patchText =
    res.mode === 'line'
      ? `b = ${fmt(res.b * lenS, 2)} ${lenU}`
      : res.mode === 'circular'
      ? `a = ${fmt(res.a * lenS, 2)} ${lenU}`
      : `${fmt(res.a * lenS, 1)} × ${fmt(res.b * lenS, 1)} ${lenU}`;

  $('kpiStrip').innerHTML = `
    <div class="kpi">
      <div class="kpi-label">Peak Hertz Pressure p₀</div>
      <div class="kpi-value">${fmt(res.p0 * strS, 1)} <span class="unit-tag">${strU}</span></div>
      <div class="kpi-sub">Mean p_m = ${fmt(res.pMean * strS, 1)} ${strU}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${res.mode === 'line' ? 'Contact Half-Width' : 'Contact Semi-Axes'}</div>
      <div class="kpi-value">${patchText}</div>
      <div class="kpi-sub">Area = ${fmt(res.contactArea * areaS, 4)} ${areaU}${res.k ? ` · b/a = ${res.k.toFixed(3)}` : ''}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Approach δ</div>
      <div class="kpi-value">${fmt(res.delta * lenS, 3)} <span class="unit-tag">${lenU}</span></div>
      <div class="kpi-sub">C_z = ${fmt(res.Cz * stfS, 1)} ${stfU}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Yield Safety Factor</div>
      <div class="kpi-value"><span class="badge ${sfBadgeClass}">${Number.isFinite(sf) ? sf.toFixed(2) : '∞'} · ${res.plasticity.regime}</span></div>
      <div class="kpi-sub">F_yield = ${fmt(res.plasticity.yieldForce_N * fS, 1)} ${fU} (Body ${res.plasticity.governingBody})</div>
    </div>
  `;

  const b1 = res.body1;
  const b2 = res.body2;
  const orthRow1 =
    res.mode === 'line'
      ? `<tr><td>Orthogonal Shear τ_zx</td><td>±${fmt(b1.orthShear * strS, 2)} ${strU} @ z=${fmt(b1.zOrth * lenS, 2)} ${lenU}</td></tr>`
      : `<tr><td>Orthogonal Shear τ_zx / τ_zy</td><td>±${fmt(b1.orthZx * strS, 1)} / ±${fmt(b1.orthZy * strS, 1)} ${strU}</td></tr>`;
  const rimRow1 =
    res.mode === 'line'
      ? `<tr><td>Surface Max Tensile</td><td>${fmt(b1.tensile * strS, 2)} ${strU}</td></tr>`
      : `<tr><td>Surface Rim Tensile (a / b)</td><td>${fmt(b1.tensileAtA * strS, 1)} / ${fmt(b1.tensileAtB * strS, 1)} ${strU}</td></tr>`;
  const rimRow2 =
    res.mode === 'line'
      ? `<tr><td>Surface Max Tensile</td><td>${fmt(b2.tensile * strS, 2)} ${strU}</td></tr>`
      : `<tr><td>Surface Rim Tensile (a / b)</td><td>${fmt(b2.tensileAtA * strS, 1)} / ${fmt(b2.tensileAtB * strS, 1)} ${strU}</td></tr>`;

  let cardsHtml = `
    <div class="res-card">
      <h3>Contact Geometry &amp; Kinematics</h3>
      <table class="kv-table">
        <tr><td>Contact Type</td><td>${res.mode.toUpperCase()}</td></tr>
        <tr><td>Effective Modulus E*</td><td>${fmt(res.Estar_GPa * u.modulus.fromSI, 2)} ${u.modulus.label}</td></tr>
        <tr><td>Equivalent Radius R*</td><td>${fmt(res.Reff * u.length.fromSI, 3)} ${u.length.label}</td></tr>
        ${res.mode === 'line'
          ? `<tr><td>Half-Width b</td><td>${fmt(res.b * lenS, 3)} ${lenU}</td></tr>`
          : `<tr><td>Semi-Axes a / b</td><td>${fmt(res.a * lenS, 2)} / ${fmt(res.b * lenS, 2)} ${lenU}</td></tr>
             <tr><td>Aspect Ratio k = b / a</td><td>${res.k.toFixed(5)}</td></tr>`}
        <tr><td>Contact Area A</td><td>${fmt(res.contactArea * areaS, 4)} ${areaU}</td></tr>
        <tr><td>Approach δ₁ / δ₂ / Total</td><td>${fmt(res.delta1 * lenS, 2)} / ${fmt(res.delta2 * lenS, 2)} / ${fmt(res.delta * lenS, 2)} ${lenU}</td></tr>
      </table>
    </div>

    <div class="res-card">
      <h3>Stiffness &amp; Strain Energy</h3>
      <table class="kv-table">
        <tr><td>Normal Stiffness C_z (dF/dδ)</td><td>${fmt(res.Cz * stfS, 1)} ${stfU}</td></tr>
        <tr><td>Tangential Stiffness C_x (Mindlin)</td><td>${res.Cx !== null ? `${fmt(res.Cx * stfS, 1)} ${stfU}` : 'N/A (2D line)'}</td></tr>
        <tr><td>Tangential Stiffness C_y (Mindlin)</td><td>${res.Cy !== null ? `${fmt(res.Cy * stfS, 1)} ${stfU}` : 'N/A (2D line)'}</td></tr>
        <tr><td>Elastic Strain Energy U</td><td>${fmt(res.energy_mJ * engS, 4)} ${engU}</td></tr>
        <tr><td>Onset of Yield Load F_y</td><td>${fmt(res.plasticity.yieldForce_N * fS, 1)} ${fU}</td></tr>
        <tr><td>Safety Factor (Body 1 / Body 2)</td><td>${fmt(res.plasticity.sf1, 2)} / ${fmt(res.plasticity.sf2, 2)}</td></tr>
      </table>
    </div>

    <div class="res-card">
      <h3>Subsurface Stresses: Body 1 (ν₁ = ${res.inputs.nu1})</h3>
      <table class="kv-table">
        <tr><td>Max von Mises σ_vM</td><td>${fmt(b1.vm * strS, 2)} ${strU}</td></tr>
        <tr><td>Depth z_vM (x_vM)</td><td>${fmt(b1.zVm * lenS, 2)} ${lenU} (${fmt(b1.xVm * lenS, 1)})</td></tr>
        <tr><td>Max Shear (Tresca) τ_max</td><td>${fmt(b1.tau * strS, 2)} ${strU}</td></tr>
        <tr><td>Depth z_τ (x_τ)</td><td>${fmt(b1.zTau * lenS, 2)} ${lenU} (${fmt(b1.xTau * lenS, 1)})</td></tr>
        ${rimRow1}
        ${orthRow1}
      </table>
    </div>

    <div class="res-card">
      <h3>Subsurface Stresses: Body 2 (ν₂ = ${res.inputs.nu2})</h3>
      <table class="kv-table">
        <tr><td>Max von Mises σ_vM</td><td>${fmt(b2.vm * strS, 2)} ${strU}</td></tr>
        <tr><td>Depth z_vM (x_vM)</td><td>${fmt(b2.zVm * lenS, 2)} ${lenU} (${fmt(b2.xVm * lenS, 1)})</td></tr>
        <tr><td>Max Shear (Tresca) τ_max</td><td>${fmt(b2.tau * strS, 2)} ${strU}</td></tr>
        <tr><td>Depth z_τ (x_τ)</td><td>${fmt(b2.zTau * lenS, 2)} ${lenU} (${fmt(b2.xTau * lenS, 1)})</td></tr>
        ${rimRow2}
        <tr><td>Rolling Fatigue Range 2τ_orth</td><td>${fmt(2 * (res.mode === 'line' ? b2.orthShear : Math.max(b2.orthZx, b2.orthZy)) * strS, 2)} ${strU}</td></tr>
      </table>
    </div>
  `;

  if (res.roughness.active || res.hardness.active || res.adhesion.active) {
    cardsHtml += `<div class="res-card"><h3>Tribology &amp; Advanced Extensions</h3><table class="kv-table">`;
    if (res.roughness.active) {
      cardsHtml += `
        <tr><td>Combined RMS Roughness σ</td><td>${fmt(res.roughness.sigma_um * u.roughness.fromSI, 2)} ${u.roughness.label}</td></tr>
        <tr><td>Roughness Ratio α = σ / δ</td><td>${res.roughness.alpha.toFixed(3)}${res.roughness.outOfRange ? ' (OUT OF RANGE)' : ''}</td></tr>
        <tr><td>Rough-Adjusted Peak Pressure</td><td>${fmt(res.effectiveP0 * strS, 2)} ${strU}</td></tr>
      `;
    }
    if (res.hardness.active) {
      cardsHtml += `
        <tr><td>Wöhler Life Factor Z_N</td><td>${res.hardness.ZN.toFixed(4)}</td></tr>
        <tr><td>Min Required Hardness</td><td>${Math.round(res.hardness.HB)} HB · ${Math.round(res.hardness.HV)} HV · ${res.hardness.hrcText}</td></tr>
      `;
    }
    if (res.adhesion.active) {
      cardsHtml += `
        <tr><td>Tabor Parameter μ_T</td><td>${res.adhesion.taborParameter.toFixed(3)} (${res.adhesion.model})</td></tr>
        <tr><td>Pull-off Force (JKR / DMT / COS)</td><td>${fmt(res.adhesion.pullOffJKR * fS, 4)} / ${fmt(res.adhesion.pullOffDMT * fS, 4)} / ${fmt(res.adhesion.pullOffCOS * fS, 4)} ${fU}</td></tr>
        <tr><td>Zero-Load JKR Radius a₀</td><td>${fmt(res.adhesion.aZeroLoad_um * (state.unitSystem === 'si' ? 1 : 1 / 25.4), 3)} ${lenU}</td></tr>
      `;
    }
    cardsHtml += `</table></div>`;
  }

  $('resultsCards').innerHTML = cardsHtml;
}

function renderActivePlot() {
  const res = state.lastResult;
  const canvas = $('plotCanvas');
  const u = UNITS[state.unitSystem];
  const probeEl = $('plotProbe');

  $('contourFieldSelect').classList.toggle('hidden', state.activePlot !== 'contour');
  $('plotBodySelect').classList.toggle('hidden', state.activePlot === 'fd' || state.activePlot === 'surfdisp');
  $('plotAxisSelect').classList.toggle(
    'hidden',
    !(state.activePlot === 'surfstress' || state.activePlot === 'surfdisp') || res?.mode === 'line'
  );

  if (!res || !res.valid) return;

  if (state.activePlot === 'zprofile') {
    state.lastProfile = computeZProfile(res, state.plotBody, 120);
    drawZProfilePlot(canvas, state.lastProfile, u);
    probeEl.textContent = 'Hover across the plot to inspect exact stress components at any depth z.';
  } else if (state.activePlot === 'contour') {
    const t0 = performance.now();
    state.lastContour = computeXZContour(res, {
      bodyIndex: state.plotBody,
      field: state.contourField,
      nx: 72,
      nz: 48,
    });
    const dt = performance.now() - t0;
    drawXZContourPlot(canvas, state.lastContour, u);
    if (state.lastContour) {
      const lS = u.microLength.fromSI;
      const sS = u.stress.fromSI;
      probeEl.textContent = `Peak = ${(state.lastContour.peakVal * sS).toFixed(1)} ${u.stress.label} at (x=${(state.lastContour.peakX * lS).toFixed(1)}, z=${(state.lastContour.peakZ * lS).toFixed(1)}) ${u.microLength.label} · Grid computed in ${dt.toFixed(1)} ms`;
    }
  } else if (state.activePlot === 'surfstress') {
    const t0 = performance.now();
    state.lastSurfStress = computeSurfaceStressProfile(res, {
      bodyIndex: state.plotBody,
      axis: state.plotAxis,
      numPoints: 140,
    });
    const dt = performance.now() - t0;
    drawSurfaceStressPlot(canvas, state.lastSurfStress, u);
    probeEl.textContent = `Surface stress profile along ${state.plotAxis.toUpperCase()}-axis at z = 0 computed in ${dt.toFixed(1)} ms. Hover to inspect rim tensile peaks.`;
  } else if (state.activePlot === 'surfdisp') {
    state.lastSurfDisp = computeSurfaceDisplacement(res, { axis: state.plotAxis, numPoints: 140 });
    drawSurfaceDisplacementPlot(canvas, state.lastSurfDisp, u);
    probeEl.textContent = `Surface deflection dZ along ${state.plotAxis.toUpperCase()}-axis (center δ = ${fmt(res.delta * u.microLength.fromSI, 3)} ${u.microLength.label}). Hover to inspect.`;
  } else if (state.activePlot === 'fd') {
    state.lastFD = computeForceDisplacement(readInputStateInSI(), 40);
    drawForceDisplacementPlot(canvas, state.lastFD, res, u);
    probeEl.textContent = `Operating point: F = ${fmt(res.inputs.F * u.force.fromSI, 1)} ${u.force.label}, δ = ${fmt(res.delta * u.microLength.fromSI, 3)} ${u.microLength.label}, U = ${fmt(res.energy_mJ * u.energy.fromSI, 3)} ${u.energy.label}`;
  }
}

function recalculate() {
  syncSameMaterial();
  const siInputs = readInputStateInSI();
  const t0 = performance.now();
  const res = calculate(siInputs);
  const dt = performance.now() - t0;
  state.lastResult = res;

  renderResults(res, dt);
  if (state.activeTab === 'plots') renderActivePlot();
  if (state.activeTab === 'equations') renderEquationsPanel($('equationsContainer'), res);
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function initEventListeners() {
  $('contactType').addEventListener('change', () => {
    updateGeometryFieldVisibility();
    recalculate();
  });

  for (const id of ['R1x', 'R1y', 'R2x', 'R2y']) {
    $(`${id}Inf`).addEventListener('change', (e) => {
      $(id).disabled = e.target.checked;
      recalculate();
    });
  }

  $('mat1Select').addEventListener('change', (e) => {
    if (e.target.value !== 'custom-manual') applyMaterialToBody(1, e.target.value);
    recalculate();
  });
  $('mat2Select').addEventListener('change', (e) => {
    if (e.target.value !== 'custom-manual') applyMaterialToBody(2, e.target.value);
    recalculate();
  });
  $('sameMaterial').addEventListener('change', recalculate);

  for (const id of ['E1', 'nu1', 'yield1']) {
    $(id).addEventListener('input', () => {
      $('mat1Select').value = 'custom-manual';
      recalculate();
    });
  }
  for (const id of ['E2', 'nu2', 'yield2']) {
    $(id).addEventListener('input', () => {
      $('mat2Select').value = 'custom-manual';
      recalculate();
    });
  }

  document.querySelectorAll('#inputsForm input, #inputsForm select').forEach((el) => {
    if (
      [
        'contactType',
        'mat1Select',
        'mat2Select',
        'sameMaterial',
        'E1',
        'nu1',
        'yield1',
        'E2',
        'nu2',
        'yield2',
        'customMatName',
        'customMatGrade',
        'inputImportMats',
      ].includes(el.id)
    ) {
      return;
    }
    el.addEventListener('input', recalculate);
    el.addEventListener('change', recalculate);
  });

  // Material Library Manager CRUD + CSV Import/Export
  const setMatStatus = (msg) => {
    $('matMgrStatus').textContent = msg;
  };

  $('btnAddMat').addEventListener('click', () => {
    const name = $('customMatName').value.trim();
    const grade = $('customMatGrade').value.trim();
    const u = UNITS[state.unitSystem];
    const E = parseFloat($('E1').value) * u.modulus.toSI;
    const nu = parseFloat($('nu1').value);
    const yieldStrength = parseFloat($('yield1').value) * u.stress.toSI;
    if (!name || !Number.isFinite(E) || E <= 0 || !Number.isFinite(nu)) {
      setMatStatus('Enter a valid name and Body 1 material values first.');
      return;
    }
    const id = 'custom-' + Date.now();
    state.materials.push({
      id,
      name,
      grade: grade || 'Custom',
      category: 'Custom',
      E: Number(E.toFixed(2)),
      nu,
      yieldStrength: Number(yieldStrength.toFixed(1)),
    });
    saveMaterials();
    populateMaterialSelects();
    $('mat1Select').value = id;
    setMatStatus(`Added "${name}" (${state.materials.length} materials total).`);
    recalculate();
  });

  $('btnUpdateMat').addEventListener('click', () => {
    const selId = $('mat1Select').value;
    const idx = state.materials.findIndex((m) => m.id === selId);
    if (idx === -1) {
      setMatStatus('Select an existing material in Body 1 dropdown to update.');
      return;
    }
    const u = UNITS[state.unitSystem];
    const name = $('customMatName').value.trim() || state.materials[idx].name;
    const grade = $('customMatGrade').value.trim();
    const E = parseFloat($('E1').value) * u.modulus.toSI;
    const nu = parseFloat($('nu1').value);
    const yieldStrength = parseFloat($('yield1').value) * u.stress.toSI;
    if (!Number.isFinite(E) || E <= 0 || !Number.isFinite(nu)) return;
    state.materials[idx] = {
      ...state.materials[idx],
      name,
      grade,
      E: Number(E.toFixed(2)),
      nu,
      yieldStrength: Number(yieldStrength.toFixed(1)),
    };
    saveMaterials();
    populateMaterialSelects();
    $('mat1Select').value = selId;
    setMatStatus(`Updated "${name}".`);
    recalculate();
  });

  $('btnDeleteMat').addEventListener('click', () => {
    const selId = $('mat1Select').value;
    const idx = state.materials.findIndex((m) => m.id === selId);
    if (idx === -1 || state.materials.length <= 1) {
      setMatStatus('Cannot delete: select a valid material (at least 1 must remain).');
      return;
    }
    const removed = state.materials.splice(idx, 1)[0];
    saveMaterials();
    populateMaterialSelects();
    applyMaterialToBody(1, state.materials[0].id);
    setMatStatus(`Deleted "${removed.name}" (${state.materials.length} remaining).`);
    recalculate();
  });

  $('btnResetMats').addEventListener('click', () => {
    state.materials = [...DEFAULT_MATERIALS];
    saveMaterials();
    populateMaterialSelects();
    applyMaterialToBody(1, 'steel-s355');
    setMatStatus(`Restored ${DEFAULT_MATERIALS.length} default materials.`);
    recalculate();
  });

  $('inputImportMats').addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseMaterialsCSV(text);
    if (parsed.length === 0) {
      setMatStatus('No valid material rows found in CSV.');
      return;
    }
    state.materials.push(...parsed);
    saveMaterials();
    populateMaterialSelects();
    setMatStatus(`Imported ${parsed.length} materials from ${file.name}.`);
    ev.target.value = '';
  });

  $('btnExportMats').addEventListener('click', () => {
    downloadFile('OpenHertz_Materials.csv', exportMaterialsCSV(state.materials), 'text/csv');
  });

  // SI / Imperial toggle
  $('btnUnitSI').addEventListener('click', () => {
    if (state.unitSystem === 'si') return;
    convertInputsBetweenUnits('imperial', 'si');
    state.unitSystem = 'si';
    $('btnUnitSI').classList.add('active');
    $('btnUnitImp').classList.remove('active');
    updateUnitLabels();
    recalculate();
  });
  $('btnUnitImp').addEventListener('click', () => {
    if (state.unitSystem === 'imperial') return;
    convertInputsBetweenUnits('si', 'imperial');
    state.unitSystem = 'imperial';
    $('btnUnitImp').classList.add('active');
    $('btnUnitSI').classList.remove('active');
    updateUnitLabels();
    recalculate();
  });

  // EN / NL language toggle
  $('btnLangEN').addEventListener('click', () => applyLanguage('en'));
  $('btnLangNL').addEventListener('click', () => applyLanguage('nl'));

  // Theme toggle
  $('btnTheme').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_THEME_KEY, next);
    $('btnTheme').textContent = t(state.lang, next === 'dark' ? 'lightTheme' : 'darkTheme');
    if (state.activeTab === 'plots') renderActivePlot();
  });

  // Main Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      state.activeTab = target;
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('active', p.id === `tab-${target}`));
      if (target === 'plots') renderActivePlot();
      if (target === 'equations') renderEquationsPanel($('equationsContainer'), state.lastResult);
      if (target === 'help') renderHelpPanel($('helpContainer'), state.lang);
    });
  });

  // Plot controls
  $('plotTypeSelect').addEventListener('change', (e) => {
    state.activePlot = e.target.value;
    renderActivePlot();
  });
  $('plotBodySelect').addEventListener('change', (e) => {
    state.plotBody = Number(e.target.value);
    renderActivePlot();
  });
  $('plotAxisSelect').addEventListener('change', (e) => {
    state.plotAxis = e.target.value;
    renderActivePlot();
  });
  $('contourFieldSelect').addEventListener('change', (e) => {
    state.contourField = e.target.value;
    renderActivePlot();
  });
  $('btnExportPlot').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `OpenHertz_${state.activePlot}.png`;
    link.href = $('plotCanvas').toDataURL('image/png');
    link.click();
  });

  // Interactive Canvas Hover
  const canvas = $('plotCanvas');
  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    const u = UNITS[state.unitSystem];
    const probeEl = $('plotProbe');

    if (state.activePlot === 'zprofile' && state.lastProfile) {
      const info = drawZProfilePlot(canvas, state.lastProfile, u, x);
      if (info) {
        probeEl.textContent = `z=${info.z.toFixed(1)} ${u.microLength.label} | vM=${info.vm.toFixed(1)}, τ_max=${info.tau.toFixed(1)}, σ_z=${info.sz.toFixed(1)}, σ_x=${info.sx.toFixed(1)}, σ_y=${info.sy.toFixed(1)} ${u.stress.label}`;
      }
    } else if (state.activePlot === 'contour' && state.lastContour) {
      const info = drawXZContourPlot(canvas, state.lastContour, u, { x, y });
      if (info) {
        probeEl.textContent = `Cursor (x=${info.x.toFixed(1)}, z=${info.z.toFixed(1)}) ${u.microLength.label} -> ${state.contourField} = ${info.value.toFixed(2)} ${u.stress.label}`;
      }
    } else if (state.activePlot === 'surfstress' && state.lastSurfStress) {
      const info = drawSurfaceStressPlot(canvas, state.lastSurfStress, u, x);
      if (info) {
        probeEl.textContent = `${state.plotAxis}=${info.s.toFixed(1)} ${u.microLength.label} | σ_x=${info.sx.toFixed(1)}, σ_y=${info.sy.toFixed(1)}, σ_z=${info.sz.toFixed(1)}, vM=${info.vm.toFixed(1)} ${u.stress.label}`;
      }
    } else if (state.activePlot === 'surfdisp' && state.lastSurfDisp) {
      const info = drawSurfaceDisplacementPlot(canvas, state.lastSurfDisp, u, x);
      if (info) {
        probeEl.textContent = `${state.plotAxis}=${info.s.toFixed(1)} ${u.microLength.label} | Total dZ=${info.dzTotal.toFixed(3)}, dZ₁=${info.dz1.toFixed(3)}, dZ₂=${info.dz2.toFixed(3)} ${u.microLength.label}`;
      }
    }
  });

  // Export JSON / CSV
  $('btnExportJSON').addEventListener('click', () => {
    if (!state.lastResult) return;
    downloadFile('OpenHertz_Results.json', JSON.stringify(state.lastResult, null, 2), 'application/json');
  });

  $('btnExportCSV').addEventListener('click', () => {
    const r = state.lastResult;
    if (!r || !r.valid) return;
    const rows = [
      ['Metric', 'Value_SI', 'Unit'],
      ['Mode', r.mode, ''],
      ['Effective_Modulus_Estar', r.Estar_GPa, 'GPa'],
      ['Equivalent_Radius_Reff', r.Reff, 'mm'],
      ['Semi_Major_a', r.a, 'mm'],
      ['Semi_Minor_b', r.b, 'mm'],
      ['Contact_Area', r.contactArea, 'mm^2'],
      ['Peak_Pressure_p0', r.p0, 'MPa'],
      ['Mean_Pressure_pm', r.pMean, 'MPa'],
      ['Total_Approach_delta', r.delta, 'mm'],
      ['Normal_Stiffness_Cz', r.Cz, 'N/mm'],
      ['Tangential_Stiffness_Cx', r.Cx ?? '', 'N/mm'],
      ['Tangential_Stiffness_Cy', r.Cy ?? '', 'N/mm'],
      ['Elastic_Energy_U', r.energy_mJ, 'mJ'],
      ['Body1_vonMises', r.body1.vm, 'MPa'],
      ['Body1_z_vonMises', r.body1.zVm, 'mm'],
      ['Body1_Tresca', r.body1.tau, 'MPa'],
      ['Body1_z_Tresca', r.body1.zTau, 'mm'],
      ['Body2_vonMises', r.body2.vm, 'MPa'],
      ['Body2_Tresca', r.body2.tau, 'MPa'],
      ['Yield_Safety_Factor', r.plasticity.minSF, ''],
    ];
    downloadFile('OpenHertz_Results.csv', rows.map((row) => row.join(',')).join('\n'), 'text/csv');
  });

  window.addEventListener('resize', () => {
    if (state.activeTab === 'plots') renderActivePlot();
  });
}

function boot() {
  const savedTheme = localStorage.getItem(STORAGE_THEME_KEY) || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  const savedLang = localStorage.getItem(STORAGE_LANG_KEY) || 'en';

  loadMaterials();
  populateMaterialSelects();
  applyMaterialToBody(1, 'steel-s355');
  applyMaterialToBody(2, 'steel-s355');
  updateUnitLabels();
  updateGeometryFieldVisibility();
  initEventListeners();
  applyLanguage(savedLang);
  renderHelpPanel($('helpContainer'), savedLang);
  recalculate();

  window.addEventListener('load', () => {
    if (state.activeTab === 'equations') {
      renderEquationsPanel($('equationsContainer'), state.lastResult);
    }
  });
}

document.addEventListener('DOMContentLoaded', boot);
