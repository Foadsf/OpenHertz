/**
 * OpenHertz v2.2 UI Controller
 * Clean minimal workflow, 1-click precision engineering presets, 51+ high-tech materials explorer,
 * collapsible Body 2 & Advanced Physics, Cattaneo-Mindlin partial slip, brittle rim margin,
 * 5 interactive High-DPI Canvas plots, offline KaTeX, and EN/NL localization.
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
  ENGINEERING_PRESETS,
  MATERIAL_CATEGORIES,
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

const STORAGE_MAT_KEY = 'openhertz_materials_v2_2';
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
    if (Array.isArray(saved) && saved.length > 0) state.materials = saved;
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

function getMatById(id) {
  return state.materials.find((m) => m.id === id) || null;
}

function populateMaterialSelects() {
  const s1 = $('mat1Select');
  const s2 = $('mat2Select');
  const prev1 = s1.value || '100cr6';
  const prev2 = s2.value || '100cr6';

  const groups = MATERIAL_CATEGORIES.map((cat) => {
    const items = state.materials.filter((m) => (m.category || 'Custom') === cat);
    if (items.length === 0) return '';
    return `<optgroup label="${cat}">${items
      .map((m) => `<option value="${m.id}">${m.name}${m.grade ? ` · ${m.grade}` : ''}</option>`)
      .join('')}</optgroup>`;
  }).join('');

  const html = '<option value="custom-manual">Custom (manual input)</option>' + groups;
  s1.innerHTML = html;
  s2.innerHTML = html;
  s1.value = getMatById(prev1) ? prev1 : '100cr6';
  s2.value = getMatById(prev2) ? prev2 : '100cr6';

  // Category filter in Materials tab
  const catSel = $('matCatFilter');
  const prevCat = catSel.value || 'all';
  catSel.innerHTML =
    `<option value="all">All Categories (${state.materials.length})</option>` +
    MATERIAL_CATEGORIES.map((c) => {
      const cnt = state.materials.filter((m) => (m.category || 'Custom') === c).length;
      return cnt > 0 ? `<option value="${c}">${c} (${cnt})</option>` : '';
    }).join('');
  catSel.value = prevCat;
}

function renderMaterialMeta(bodyIdx, mat) {
  const box = $(`mat${bodyIdx}Meta`);
  if (!box) return;
  if (!mat) {
    box.innerHTML = '<span class="tag-chip">Custom properties</span>';
    return;
  }
  const chips = [];
  if (mat.grade) chips.push(`<span class="tag-chip">${mat.grade}</span>`);
  if (mat.cte !== null && mat.cte !== undefined) chips.push(`<span class="tag-chip">CTE ${mat.cte} ppm/K</span>`);
  if (mat.isBrittle) chips.push('<span class="tag-chip brittle">Brittle (Rim Tensile Checked)</span>');
  if (Array.isArray(mat.tags)) {
    for (const tg of mat.tags.slice(0, 2)) chips.push(`<span class="tag-chip">${tg}</span>`);
  }
  box.innerHTML = chips.join('');
}

function applyMaterialToBody(bodyIdx, matId) {
  const mat = getMatById(matId);
  renderMaterialMeta(bodyIdx, mat);
  if (!mat) return;
  const u = UNITS[state.unitSystem];
  $(`E${bodyIdx}`).value = Number((mat.E * u.modulus.fromSI).toPrecision(4));
  $(`nu${bodyIdx}`).value = mat.nu;
  $(`yield${bodyIdx}`).value = Math.round(mat.yieldStrength * u.stress.fromSI);
}

function syncSameMaterial() {
  const same = $('sameMaterial').checked;
  state.sameMaterial = same;
  $('body2MatBlock').classList.toggle('hidden', same);
  if (same) {
    $('mat2Select').value = $('mat1Select').value;
    $('E2').value = $('E1').value;
    $('nu2').value = $('nu1').value;
    $('yield2').value = $('yield1').value;
    renderMaterialMeta(2, getMatById($('mat1Select').value));
  }
}

function renderPresetBar() {
  const bar = $('presetBar');
  bar.innerHTML =
    '<span class="preset-label">Presets</span>' +
    ENGINEERING_PRESETS.map(
      (p) => `<button type="button" class="preset-pill" data-preset="${p.id}" title="${p.desc}">${p.label}</button>`
    ).join('');

  bar.querySelectorAll('.preset-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = ENGINEERING_PRESETS.find((p) => p.id === btn.dataset.preset);
      if (!preset) return;
      // Switch to SI briefly to apply SI preset cleanly, then convert back if user is in Imperial
      const prevUnit = state.unitSystem;
      if (prevUnit !== 'si') {
        state.unitSystem = 'si';
      }
      const s = preset.state;
      $('contactType').value = s.contactType;
      updateGeometryFieldVisibility();
      if (s.R1 !== undefined) $('R1').value = s.R1;
      if (s.R2 !== undefined) $('R2').value = s.R2;
      if (s.L !== undefined) $('L').value = s.L;
      if (s.psi !== undefined) $('psi').value = s.psi;
      $('force').value = s.force;
      $('friction').value = s.friction ?? 0;
      $('tangentialForce').value = s.tangentialForce ?? 0;
      $('cycles').value = s.cycles ?? 0;
      $('Ra1').value = 0;
      $('Ra2').value = 0;
      $('workOfAdhesion').value = 0;

      $('mat1Select').value = s.mat1;
      applyMaterialToBody(1, s.mat1);
      $('sameMaterial').checked = s.sameMaterial;
      if (!s.sameMaterial) {
        $('mat2Select').value = s.mat2;
        applyMaterialToBody(2, s.mat2);
      }

      if (prevUnit !== 'si') {
        convertInputsBetweenUnits('si', prevUnit);
        state.unitSystem = prevUnit;
      }
      bar.querySelectorAll('.preset-pill').forEach((b) => b.classList.toggle('active', b === btn));
      recalculate();
    });
  });
}

function renderMaterialsTable() {
  const query = ($('matSearch').value || '').trim().toLowerCase();
  const cat = $('matCatFilter').value || 'all';
  const tbody = $('materialsTableBody');

  const filtered = state.materials.filter((m) => {
    if (cat !== 'all' && (m.category || 'Custom') !== cat) return false;
    if (!query) return true;
    const hay = `${m.name} ${m.grade || ''} ${m.category || ''} ${(m.tags || []).join(' ')}`.toLowerCase();
    return hay.includes(query);
  });

  tbody.innerHTML = filtered
    .map(
      (m) => `
      <tr>
        <td>
          <strong>${m.name}</strong>
          ${m.grade ? `<div class="unit-tag">${m.grade}</div>` : ''}
        </td>
        <td><span class="unit-tag">${m.category || 'Custom'}</span></td>
        <td class="num">${m.E}</td>
        <td class="num">${m.nu}</td>
        <td class="num">${m.yieldStrength}</td>
        <td class="num">${m.cte !== null && m.cte !== undefined ? m.cte : '-'}</td>
        <td style="white-space: nowrap;">
          <button type="button" class="btn btn-sm" data-use-b1="${m.id}">Body 1</button>
          <button type="button" class="btn btn-sm" data-use-b2="${m.id}">Body 2</button>
          <button type="button" class="btn btn-sm" data-del-mat="${m.id}" title="Delete">×</button>
        </td>
      </tr>`
    )
    .join('');

  tbody.querySelectorAll('[data-use-b1]').forEach((b) => {
    b.addEventListener('click', () => {
      $('mat1Select').value = b.dataset.useB1;
      applyMaterialToBody(1, b.dataset.useB1);
      recalculate();
      switchTab('results');
    });
  });
  tbody.querySelectorAll('[data-use-b2]').forEach((b) => {
    b.addEventListener('click', () => {
      $('sameMaterial').checked = false;
      syncSameMaterial();
      $('mat2Select').value = b.dataset.useB2;
      applyMaterialToBody(2, b.dataset.useB2);
      recalculate();
      switchTab('results');
    });
  });
  tbody.querySelectorAll('[data-del-mat]').forEach((b) => {
    b.addEventListener('click', () => {
      if (state.materials.length <= 1) return;
      state.materials = state.materials.filter((m) => m.id !== b.dataset.delMat);
      saveMaterials();
      populateMaterialSelects();
      renderMaterialsTable();
      recalculate();
    });
  });
}

function applyLanguage(lang) {
  state.lang = lang;
  localStorage.setItem(STORAGE_LANG_KEY, lang);
  $('btnLangEN').classList.toggle('active', lang === 'en');
  $('btnLangNL').classList.toggle('active', lang === 'nl');

  $('appSubtitle').textContent = t(lang, 'subtitle');
  $('secGeometry').textContent = t(lang, 'secGeometry');
  $('secMaterials').textContent = t(lang, 'secMaterials');
  $('secAdvanced').textContent = t(lang, 'secAdvanced');
  $('tabBtnResults').textContent = t(lang, 'tabResults');
  $('tabBtnPlots').textContent = t(lang, 'tabPlots');
  $('tabBtnEquations').textContent = t(lang, 'tabEquations');
  $('tabBtnMaterials').textContent = t(lang, 'tabMaterials');
  $('tabBtnHelp').textContent = t(lang, 'tabHelp');
  $('lblContactType').textContent = t(lang, 'contactType');
  $('lblNormalLoad').textContent = t(lang, 'normalLoad');
  $('lblBody1Mat').textContent = t(lang, 'body1Mat');
  $('lblBody2Mat').textContent = t(lang, 'body2Mat');
  $('lblSameMat').textContent = t(lang, 'sameMat');
  $('btnExportPlot').textContent = t(lang, 'downloadPNG');

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  $('btnTheme').textContent = isDark ? (lang === 'nl' ? 'Licht' : 'Light') : (lang === 'nl' ? 'Donker' : 'Dark');

  const plotOpts = $('plotTypeSelect').options;
  plotOpts[0].textContent = t(lang, 'plotZProfile');
  plotOpts[1].textContent = t(lang, 'plotContour');
  plotOpts[2].textContent = t(lang, 'plotSurfaceStress');
  plotOpts[3].textContent = t(lang, 'plotSurfaceDisp');
  plotOpts[4].textContent = t(lang, 'plotFD');

  if (state.activeTab === 'help') renderHelpPanel($('helpContainer'), state.lang);
}

function updateGeometryFieldVisibility() {
  const type = $('contactType').value;
  $('diagramBox').innerHTML = renderContactDiagram(type);

  const isEllip = type === 'elliptical';
  const needsR2 = ['sphere-sphere', 'sphere-cup', 'cylinder-parallel', 'cylinder-groove', 'cylinder-perp', 'cylinder-angled'].includes(type);
  const needsL = ['cylinder-plane', 'cylinder-parallel', 'cylinder-groove'].includes(type);
  const needsPsi = type === 'cylinder-angled' || isEllip;

  $('fieldR1').classList.toggle('hidden', isEllip);
  $('fieldR2').classList.toggle('hidden', !needsR2);
  $('fieldL').classList.toggle('hidden', !needsL);
  $('lineDepthFields').classList.toggle('hidden', !needsL);
  $('fieldPsi').classList.toggle('hidden', !needsPsi);
  $('ellipticalGeomFields').classList.toggle('hidden', !isEllip);
  $('fieldSlipDir').classList.toggle('hidden', needsL);

  $('labelR2').textContent =
    type === 'sphere-cup' || type === 'cylinder-groove' ? 'Cup / Groove R₂' : 'Radius R₂';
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
    el.value = Number(((val * fromU[kind].toSI) * toU[kind].fromSI).toPrecision(digits));
  };

  for (const id of ['R1', 'R2', 'L', 'D1', 'D2', 'R1x', 'R1y', 'R2x', 'R2y']) convertField(id, 'length', 5);
  convertField('force', 'force', 5);
  convertField('tangentialForce', 'force', 5);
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
  const m1 = getMatById($('mat1Select').value);
  const m2 = getMatById($('mat2Select').value);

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
    force: num('force', 100) * u.force.toSI,
    tangentialForce: num('tangentialForce', 0) * u.force.toSI,
    E1: num('E1', 210) * u.modulus.toSI,
    nu1: num('nu1', 0.3),
    yield1: num('yield1', 2030) * u.stress.toSI,
    isBrittle1: Boolean(m1?.isBrittle),
    E2: num('E2', 210) * u.modulus.toSI,
    nu2: num('nu2', 0.3),
    yield2: num('yield2', 2030) * u.stress.toSI,
    isBrittle2: Boolean(m2?.isBrittle),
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
  if (Math.abs(val) >= 1e5 || (Math.abs(val) > 0 && Math.abs(val) < 1e-2)) return val.toExponential(3);
  return val.toFixed(digits);
}

function updateAdvancedBadge(si) {
  const activeCount = [
    si.friction > 0,
    si.tangentialForce > 0,
    si.Ra1 > 0 || si.Ra2 > 0,
    si.cycles > 0,
    si.workOfAdhesion > 0,
  ].filter(Boolean).length;
  const badge = $('advBadge');
  badge.classList.toggle('hidden', activeCount === 0);
  badge.textContent = `${activeCount} active`;
}

function renderResults(res, elapsedMs) {
  $('perfPill').textContent = `${elapsedMs.toFixed(2)} ms`;
  const u = UNITS[state.unitSystem];
  const alertBox = $('alertsContainer');

  if (!res.valid) {
    alertBox.innerHTML = `<div class="alert error"><strong>Input Error:</strong> ${res.error}</div>`;
    $('kpiStrip').innerHTML = '';
    $('resultsCards').innerHTML = '';
    return;
  }

  alertBox.innerHTML = res.warnings.map((w) => `<div class="alert"><strong>Note:</strong> ${w}</div>`).join('');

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
  const sfClass = sf >= 1.25 ? 'badge-ok' : sf >= 1.0 ? 'badge-warn' : 'badge-danger';
  const sfColor = sf >= 1.25 ? 'var(--brand-teal)' : sf >= 1.0 ? 'var(--accent-amber)' : 'var(--danger)';
  const sfPct = Number.isFinite(sf) ? Math.min(100, Math.max(8, (sf / 2.5) * 100)) : 100;

  const patchText =
    res.mode === 'line'
      ? `b = ${fmt(res.b * lenS, 2)} ${lenU}`
      : res.mode === 'circular'
      ? `a = ${fmt(res.a * lenS, 2)} ${lenU}`
      : `${fmt(res.a * lenS, 1)} × ${fmt(res.b * lenS, 1)} ${lenU}`;

  $('kpiStrip').innerHTML = `
    <div class="kpi">
      <div class="kpi-label">Peak Pressure p₀</div>
      <div class="kpi-value">${fmt(res.p0 * strS, 1)} <span class="unit-tag">${strU}</span></div>
      <div class="kpi-sub">Mean p_m = ${fmt(res.pMean * strS, 1)} ${strU}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${res.mode === 'line' ? 'Half-Width b' : 'Contact Patch'}</div>
      <div class="kpi-value">${patchText}</div>
      <div class="kpi-sub">Area = ${fmt(res.contactArea * areaS, 4)} ${areaU}${res.k ? ` · b/a = ${res.k.toFixed(3)}` : ''}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Approach δ &amp; Stiffness</div>
      <div class="kpi-value">${fmt(res.delta * lenS, 3)} <span class="unit-tag">${lenU}</span></div>
      <div class="kpi-sub">C_z = ${fmt(res.Cz * stfS, 1)} ${stfU}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Safety Factor (${res.plasticity.failureMode === 'Brittle Rim Tensile Fracture' ? 'Brittle' : 'Yield'})</div>
      <div class="kpi-value"><span class="badge ${sfClass}">${Number.isFinite(sf) ? sf.toFixed(2) : '∞'} · ${res.plasticity.regime}</span></div>
      <div class="kpi-sub">Max Safe F = ${fmt(res.plasticity.yieldForce_N * fS, 1)} ${fU} (Body ${res.plasticity.governingBody})</div>
      <div class="sf-bar-track"><div class="sf-bar-fill" style="width:${sfPct}%; background:${sfColor};"></div></div>
    </div>
  `;

  const b1 = res.body1;
  const b2 = res.body2;
  const rim1 = res.mode === 'line' ? `${fmt(b1.tensile * strS, 1)} ${strU}` : `${fmt(b1.tensileAtA * strS, 1)} / ${fmt(b1.tensileAtB * strS, 1)}`;
  const rim2 = res.mode === 'line' ? `${fmt(b2.tensile * strS, 1)} ${strU}` : `${fmt(b2.tensileAtA * strS, 1)} / ${fmt(b2.tensileAtB * strS, 1)}`;
  const orth1 = res.mode === 'line' ? `±${fmt(b1.orthShear * strS, 1)}` : `±${fmt(b1.orthZx * strS, 1)} / ±${fmt(b1.orthZy * strS, 1)}`;
  const orth2 = res.mode === 'line' ? `±${fmt(b2.orthShear * strS, 1)}` : `±${fmt(b2.orthZx * strS, 1)} / ±${fmt(b2.orthZy * strS, 1)}`;

  let cardsHtml = `
    <div class="res-card">
      <h3>Geometry &amp; Stiffness</h3>
      <table class="kv-table">
        <tr><td>Contact Mode</td><td>${res.mode.toUpperCase()}</td></tr>
        <tr><td>Effective Modulus E*</td><td>${fmt(res.Estar_GPa * u.modulus.fromSI, 2)} ${u.modulus.label}</td></tr>
        <tr><td>Equivalent Radius R*</td><td>${fmt(res.Reff * u.length.fromSI, 3)} ${u.length.label}</td></tr>
        <tr><td>Approach δ₁ / δ₂</td><td>${fmt(res.delta1 * lenS, 2)} / ${fmt(res.delta2 * lenS, 2)} ${lenU}</td></tr>
        <tr><td>Normal Stiffness C_z</td><td>${fmt(res.Cz * stfS, 1)} ${stfU}</td></tr>
        <tr><td>Mindlin Stiffness C_x / C_y</td><td>${res.Cx !== null ? `${fmt(res.Cx * stfS, 0)} / ${fmt(res.Cy * stfS, 0)} ${stfU}` : 'N/A (2D line)'}</td></tr>
        <tr><td>Elastic Strain Energy U</td><td>${fmt(res.energy_mJ * engS, 4)} ${engU}</td></tr>
      </table>
    </div>

    <div class="res-card">
      <h3>Subsurface &amp; Surface Stress Comparison <span class="unit-tag">${strU} / ${lenU}</span></h3>
      <table class="kv-table">
        <thead>
          <tr><th>Metric</th><th>Body 1 (ν=${res.inputs.nu1})</th><th>Body 2 (ν=${res.inputs.nu2})</th></tr>
        </thead>
        <tbody>
          <tr><td>Max von Mises σ_vM</td><td>${fmt(b1.vm * strS, 1)}</td><td>${fmt(b2.vm * strS, 1)}</td></tr>
          <tr><td>Depth z_vM</td><td>${fmt(b1.zVm * lenS, 2)}</td><td>${fmt(b2.zVm * lenS, 2)}</td></tr>
          <tr><td>Max Shear (Tresca) τ_max</td><td>${fmt(b1.tau * strS, 1)}</td><td>${fmt(b2.tau * strS, 1)}</td></tr>
          <tr><td>Depth z_τ</td><td>${fmt(b1.zTau * lenS, 2)}</td><td>${fmt(b2.zTau * lenS, 2)}</td></tr>
          <tr><td>Rim Tensile (a / b)</td><td>${rim1}</td><td>${rim2}</td></tr>
          <tr><td>Orthogonal Shear τ_orth</td><td>${orth1}</td><td>${orth2}</td></tr>
          <tr><td>Safety Factor</td><td>${fmt(res.plasticity.sf1, 2)}</td><td>${fmt(res.plasticity.sf2, 2)}</td></tr>
        </tbody>
      </table>
    </div>
  `;

  if (res.partialSlip?.active || res.roughness.active || res.hardness.active || res.adhesion.active) {
    cardsHtml += `<div class="res-card full-span"><h3>Advanced Tribology &amp; Extensions</h3><table class="kv-table">`;
    if (res.partialSlip?.active) {
      const ps = res.partialSlip;
      cardsHtml += `
        <tr><td>Cattaneo-Mindlin Stick Ratio c / a</td><td>${ps.isGrossSlip ? '0 (Gross Slip)' : `${ps.stickRatio.toFixed(4)} (c = ${fmt(ps.stickRadius_mm * lenS, 2)} ${lenU}, slip annulus = ${fmt(ps.slipAnnulus_mm * lenS, 2)} ${lenU})`}</td></tr>
        ${ps.deltaT_um !== null ? `<tr><td>Tangential Micro-Displacement δ_t &amp; Fretting Loss ΔW</td><td>${fmt(ps.deltaT_um * (state.unitSystem === 'si' ? 1 : 1 / 25.4), 3)} ${lenU} · ${fmt(ps.dissipation_uJ, 3)} µJ/cycle</td></tr>` : ''}
      `;
    }
    if (res.roughness.active) {
      cardsHtml += `
        <tr><td>Greenwood-Tripp Roughness (σ, α = σ/δ)</td><td>σ = ${fmt(res.roughness.sigma_um * u.roughness.fromSI, 2)} ${u.roughness.label}, α = ${res.roughness.alpha.toFixed(3)} -> p₀,eff = ${fmt(res.effectiveP0 * strS, 1)} ${strU}</td></tr>
      `;
    }
    if (res.hardness.active) {
      cardsHtml += `
        <tr><td>Rolling Lifetime Min Hardness (Z_N = ${res.hardness.ZN.toFixed(3)})</td><td>${Math.round(res.hardness.HB)} HB · ${Math.round(res.hardness.HV)} HV · ${res.hardness.hrcText}</td></tr>
      `;
    }
    if (res.adhesion.active) {
      cardsHtml += `
        <tr><td>Adhesion (Tabor μ_T = ${res.adhesion.taborParameter.toFixed(3)} · ${res.adhesion.model})</td><td>Pull-off JKR/DMT/COS: ${fmt(res.adhesion.pullOffJKR * fS, 4)} / ${fmt(res.adhesion.pullOffDMT * fS, 4)} / ${fmt(res.adhesion.pullOffCOS * fS, 4)} ${fU}</td></tr>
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
      probeEl.textContent = `Peak = ${(state.lastContour.peakVal * sS).toFixed(1)} ${u.stress.label} at (x=${(state.lastContour.peakX * lS).toFixed(1)}, z=${(state.lastContour.peakZ * lS).toFixed(1)}) ${u.microLength.label} · ${dt.toFixed(1)} ms`;
    }
  } else if (state.activePlot === 'surfstress') {
    state.lastSurfStress = computeSurfaceStressProfile(res, { bodyIndex: state.plotBody, axis: state.plotAxis, numPoints: 140 });
    drawSurfaceStressPlot(canvas, state.lastSurfStress, u);
    probeEl.textContent = `Surface stress profile along ${state.plotAxis.toUpperCase()}-axis at z = 0. Hover to inspect rim tensile peaks.`;
  } else if (state.activePlot === 'surfdisp') {
    state.lastSurfDisp = computeSurfaceDisplacement(res, { axis: state.plotAxis, numPoints: 140 });
    drawSurfaceDisplacementPlot(canvas, state.lastSurfDisp, u);
    probeEl.textContent = `Surface deflection dZ along ${state.plotAxis.toUpperCase()}-axis (center δ = ${fmt(res.delta * u.microLength.fromSI, 3)} ${u.microLength.label}).`;
  } else if (state.activePlot === 'fd') {
    state.lastFD = computeForceDisplacement(readInputStateInSI(), 40);
    drawForceDisplacementPlot(canvas, state.lastFD, res, u);
    probeEl.textContent = `F = ${fmt(res.inputs.F * u.force.fromSI, 1)} ${u.force.label}, δ = ${fmt(res.delta * u.microLength.fromSI, 3)} ${u.microLength.label}, U = ${fmt(res.energy_mJ * u.energy.fromSI, 3)} ${u.energy.label}`;
  }
}

function switchTab(target) {
  state.activeTab = target;
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === target));
  document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('active', p.id === `tab-${target}`));
  if (target === 'plots') renderActivePlot();
  if (target === 'equations') renderEquationsPanel($('equationsContainer'), state.lastResult);
  if (target === 'materials') renderMaterialsTable();
  if (target === 'help') renderHelpPanel($('helpContainer'), state.lang);
}

function recalculate() {
  syncSameMaterial();
  const si = readInputStateInSI();
  updateAdvancedBadge(si);
  const t0 = performance.now();
  const res = calculate(si);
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
    applyMaterialToBody(1, e.target.value);
    recalculate();
  });
  $('mat2Select').addEventListener('change', (e) => {
    applyMaterialToBody(2, e.target.value);
    recalculate();
  });
  $('sameMaterial').addEventListener('change', recalculate);
  $('btnOpenMatTab').addEventListener('click', () => switchTab('materials'));

  for (const id of ['E1', 'nu1', 'yield1']) {
    $(id).addEventListener('input', () => {
      $('mat1Select').value = 'custom-manual';
      renderMaterialMeta(1, null);
      recalculate();
    });
  }
  for (const id of ['E2', 'nu2', 'yield2']) {
    $(id).addEventListener('input', () => {
      $('mat2Select').value = 'custom-manual';
      renderMaterialMeta(2, null);
      recalculate();
    });
  }

  document.querySelectorAll('#inputsForm input, #inputsForm select').forEach((el) => {
    if (['contactType', 'mat1Select', 'mat2Select', 'sameMaterial', 'E1', 'nu1', 'yield1', 'E2', 'nu2', 'yield2'].includes(el.id)) return;
    el.addEventListener('input', recalculate);
    el.addEventListener('change', recalculate);
  });

  // Materials Explorer Tab Events
  $('matSearch').addEventListener('input', renderMaterialsTable);
  $('matCatFilter').addEventListener('change', renderMaterialsTable);

  $('btnAddMat').addEventListener('click', () => {
    const name = $('newMatName').value.trim();
    const grade = $('newMatGrade').value.trim();
    const E = parseFloat($('newMatE').value);
    const nu = parseFloat($('newMatNu').value);
    const yieldStrength = parseFloat($('newMatSy').value);
    if (!name || !Number.isFinite(E) || E <= 0 || !Number.isFinite(nu) || nu < 0 || nu >= 0.5) {
      $('matMgrStatus').textContent = 'Enter valid Name, E > 0, and 0 <= ν < 0.5.';
      return;
    }
    const id = 'custom-' + Date.now();
    state.materials.unshift({
      id,
      name,
      grade: grade || 'Custom',
      category: 'Custom',
      E,
      nu,
      yieldStrength: Number.isFinite(yieldStrength) ? yieldStrength : 300,
      isBrittle: false,
      cte: null,
      tags: ['Custom'],
    });
    saveMaterials();
    populateMaterialSelects();
    renderMaterialsTable();
    $('newMatName').value = '';
    $('newMatGrade').value = '';
    $('matMgrStatus').textContent = `Added "${name}" (${state.materials.length} total).`;
  });

  $('inputImportMats').addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const parsed = parseMaterialsCSV(await file.text());
    if (parsed.length === 0) {
      $('matMgrStatus').textContent = 'No valid rows found in CSV.';
      return;
    }
    state.materials.unshift(...parsed);
    saveMaterials();
    populateMaterialSelects();
    renderMaterialsTable();
    $('matMgrStatus').textContent = `Imported ${parsed.length} materials from ${file.name}.`;
    ev.target.value = '';
  });

  $('btnExportMats').addEventListener('click', () => {
    downloadFile('OpenHertz_Materials.csv', exportMaterialsCSV(state.materials), 'text/csv');
  });

  $('btnResetMats').addEventListener('click', () => {
    state.materials = [...DEFAULT_MATERIALS];
    saveMaterials();
    populateMaterialSelects();
    renderMaterialsTable();
    $('matMgrStatus').textContent = `Restored ${DEFAULT_MATERIALS.length} default high-tech materials.`;
  });

  // Topbar toggles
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

  $('btnLangEN').addEventListener('click', () => applyLanguage('en'));
  $('btnLangNL').addEventListener('click', () => applyLanguage('nl'));

  $('btnTheme').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_THEME_KEY, next);
    applyLanguage(state.lang);
    if (state.activeTab === 'plots') renderActivePlot();
  });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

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

  const canvas = $('plotCanvas');
  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    const u = UNITS[state.unitSystem];
    const probeEl = $('plotProbe');

    if (state.activePlot === 'zprofile' && state.lastProfile) {
      const info = drawZProfilePlot(canvas, state.lastProfile, u, x);
      if (info) probeEl.textContent = `z=${info.z.toFixed(1)} ${u.microLength.label} | vM=${info.vm.toFixed(1)}, τ_max=${info.tau.toFixed(1)}, σ_z=${info.sz.toFixed(1)}, σ_x=${info.sx.toFixed(1)} ${u.stress.label}`;
    } else if (state.activePlot === 'contour' && state.lastContour) {
      const info = drawXZContourPlot(canvas, state.lastContour, u, { x, y });
      if (info) probeEl.textContent = `(x=${info.x.toFixed(1)}, z=${info.z.toFixed(1)}) ${u.microLength.label} -> ${state.contourField} = ${info.value.toFixed(2)} ${u.stress.label}`;
    } else if (state.activePlot === 'surfstress' && state.lastSurfStress) {
      const info = drawSurfaceStressPlot(canvas, state.lastSurfStress, u, x);
      if (info) probeEl.textContent = `${state.plotAxis}=${info.s.toFixed(1)} ${u.microLength.label} | σ_x=${info.sx.toFixed(1)}, σ_y=${info.sy.toFixed(1)}, σ_z=${info.sz.toFixed(1)}, vM=${info.vm.toFixed(1)} ${u.stress.label}`;
    } else if (state.activePlot === 'surfdisp' && state.lastSurfDisp) {
      const info = drawSurfaceDisplacementPlot(canvas, state.lastSurfDisp, u, x);
      if (info) probeEl.textContent = `${state.plotAxis}=${info.s.toFixed(1)} ${u.microLength.label} | Total dZ=${info.dzTotal.toFixed(3)}, dZ₁=${info.dz1.toFixed(3)}, dZ₂=${info.dz2.toFixed(3)} ${u.microLength.label}`;
    }
  });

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
      ['Peak_Pressure_p0', r.p0, 'MPa'],
      ['Total_Approach_delta', r.delta, 'mm'],
      ['Normal_Stiffness_Cz', r.Cz, 'N/mm'],
      ['Tangential_Stiffness_Cx', r.Cx ?? '', 'N/mm'],
      ['Tangential_Stiffness_Cy', r.Cy ?? '', 'N/mm'],
      ['Elastic_Energy_U', r.energy_mJ, 'mJ'],
      ['Body1_vonMises', r.body1.vm, 'MPa'],
      ['Body1_Tresca', r.body1.tau, 'MPa'],
      ['Body2_vonMises', r.body2.vm, 'MPa'],
      ['Body2_Tresca', r.body2.tau, 'MPa'],
      ['Min_Safety_Factor', r.plasticity.minSF, ''],
      ['Max_Safe_Load_N', r.plasticity.yieldForce_N, 'N'],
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
  renderPresetBar();
  applyMaterialToBody(1, '100cr6');
  applyMaterialToBody(2, '100cr6');
  updateUnitLabels();
  updateGeometryFieldVisibility();
  initEventListeners();
  applyLanguage(savedLang);
  renderHelpPanel($('helpContainer'), savedLang);
  recalculate();

  window.addEventListener('load', () => {
    if (state.activeTab === 'equations') renderEquationsPanel($('equationsContainer'), state.lastResult);
  });
}

document.addEventListener('DOMContentLoaded', boot);
