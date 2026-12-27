/**
 * OpenHertz v3.0 UI Controller
 * Clean centered engineering-notebook flow inspired by Foad's hand-crafted original OpenHertz:
 * Geometry (with 3D CAD renders) -> Load (F <-> delta) -> Materials (Body 1 vs Body 2 table)
 * -> Results (Values + inline offline KaTeX equations) -> 6 Interactive Plots -> Library & Validation.
 */

import {
  calculate,
  computeForceDisplacement,
  computeInverseSizing,
  computeParametricSweep,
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
import { renderHelpPanel } from './help.js';
import { t } from './i18n.js';
import {
  drawForceDisplacementPlot,
  drawParametricSweepPlot,
  drawSurfaceDisplacementPlot,
  drawSurfaceStressPlot,
  drawXZContourPlot,
  drawZProfilePlot,
} from './plots.js';

const STORAGE_MAT_KEY = 'openhertz_materials_v2_3';
const STORAGE_THEME_KEY = 'openhertz_theme_v2';
const STORAGE_LANG_KEY = 'openhertz_lang_v2';

const state = {
  unitSystem: 'si',
  lang: 'en',
  activePlot: 'zprofile',
  plotBody: 1,
  plotAxis: 'x',
  contourPlane: 'xz',
  contourField: 'vonMises',
  contourRes: 'std',
  loadMode: 'force',
  sweepParam: 'R1',
  plotLockAxes: false,
  lockedBounds: null,
  matFlagFilter: 'all',
  editingMatId: null,
  pinnedSnapshot: null,
  sameMaterial: true,
  materials: [...DEFAULT_MATERIALS],
  lastResult: null,
  lastProfile: null,
  lastContour: null,
  lastSurfStress: null,
  lastSurfDisp: null,
  lastFD: null,
  lastSweep: null,
};

const $ = (id) => document.getElementById(id);

function katexInline(tex) {
  if (typeof window !== 'undefined' && window.katex) {
    try {
      return window.katex.renderToString(tex, { displayMode: false, throwOnError: false, strict: false });
    } catch {
      return `<code>${tex}</code>`;
    }
  }
  return `<code>${tex}</code>`;
}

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
    box.innerHTML = '<span class="tag-chip">Custom</span>';
    return;
  }
  const chips = [];
  if (mat.cte !== null && mat.cte !== undefined) chips.push(`<span class="tag-chip">CTE ${mat.cte} ppm/K</span>`);
  if (mat.density) chips.push(`<span class="tag-chip">ρ ${mat.density} g/cm³</span>`);
  if (mat.k) chips.push(`<span class="tag-chip">k ${mat.k} W/mK</span>`);
  if (mat.uhv) chips.push('<span class="tag-chip">UHV</span>');
  if (mat.magnetic === 'Non-magnetic') chips.push('<span class="tag-chip">Non-mag</span>');
  if (mat.isBrittle) chips.push('<span class="tag-chip brittle">Brittle</span>');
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
  for (const id of ['mat2Select', 'E2', 'nu2', 'yield2']) {
    $(id).disabled = same;
  }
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
      const prevUnit = state.unitSystem;
      if (prevUnit !== 'si') state.unitSystem = 'si';

      const s = preset.state;
      $('contactType').value = s.contactType;
      updateGeometryFieldVisibility();
      if (s.R1 !== undefined) $('R1').value = s.R1;
      if (s.R2 !== undefined) $('R2').value = s.R2;
      if (s.L !== undefined) $('L').value = s.L;
      if (s.psi !== undefined) $('psi').value = s.psi;
      state.loadMode = 'force';
      updateLoadModeUI();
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
      syncSameMaterial();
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
  const flag = state.matFlagFilter || 'all';
  const tbody = $('materialsTableBody');

  const filtered = state.materials.filter((m) => {
    if (cat !== 'all' && (m.category || 'Custom') !== cat) return false;
    if (flag === 'uhv' && !m.uhv) return false;
    if (flag === 'nonmag' && m.magnetic !== 'Non-magnetic') return false;
    if (flag === 'lowcte' && !(m.cte !== null && m.cte !== undefined && m.cte < 2.0)) return false;
    if (flag === 'brittle' && !m.isBrittle) return false;
    if (!query) return true;
    const hay = `${m.name} ${m.grade || ''} ${m.category || ''} ${m.source || ''} ${m.magnetic || ''} ${(m.tags || []).join(' ')}`.toLowerCase();
    return hay.includes(query);
  });

  tbody.innerHTML = filtered
    .map(
      (m) => `
      <tr>
        <td>
          <strong>${m.name}</strong>
          <div class="unit-tag">${m.grade || m.category || 'Custom'}${m.source ? ` · ${m.source}` : ''}</div>
        </td>
        <td class="num">${m.E}</td>
        <td class="num">${m.nu}</td>
        <td class="num">${m.yieldStrength}${m.isBrittle ? '*' : ''}</td>
        <td class="num">${m.cte !== null && m.cte !== undefined ? m.cte : '-'}</td>
        <td class="num">${m.density ? `${m.density} / ${m.k ?? '-'}` : '-'}</td>
        <td><span class="unit-tag">${m.uhv ? 'UHV' : 'Std'} · ${m.magnetic === 'Non-magnetic' ? 'Non-mag' : m.magnetic || '-'}</span></td>
        <td style="white-space: nowrap;">
          <button type="button" class="btn btn-sm" data-use-b1="${m.id}">B1</button>
          <button type="button" class="btn btn-sm" data-use-b2="${m.id}">B2</button>
          <button type="button" class="btn btn-sm" data-edit-mat="${m.id}">Edit</button>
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
      $('secMaterials').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  tbody.querySelectorAll('[data-use-b2]').forEach((b) => {
    b.addEventListener('click', () => {
      $('sameMaterial').checked = false;
      syncSameMaterial();
      $('mat2Select').value = b.dataset.useB2;
      applyMaterialToBody(2, b.dataset.useB2);
      recalculate();
      $('secMaterials').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  tbody.querySelectorAll('[data-edit-mat]').forEach((b) => {
    b.addEventListener('click', () => {
      const m = getMatById(b.dataset.editMat);
      if (!m) return;
      state.editingMatId = m.id;
      $('newMatName').value = m.name;
      $('newMatGrade').value = m.grade || '';
      $('newMatE').value = m.E;
      $('newMatNu').value = m.nu;
      $('newMatSy').value = m.yieldStrength;
      $('btnAddMat').textContent = 'Update Material';
      $('matMgrStatus').textContent = `Editing "${m.name}": edit fields above and click Update Material.`;
      $('newMatName').focus();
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

function updateLoadModeUI() {
  const isDelta = state.loadMode === 'delta';
  const u = UNITS[state.unitSystem];
  $('lblNormalLoad').textContent = isDelta
    ? state.lang === 'nl' ? 'Indrukking δ' : 'Target Approach δ'
    : t(state.lang, 'normalLoad');
  const tag = $('loadUnitTag');
  if (tag) {
    tag.setAttribute('data-unit-kind', isDelta ? 'microLength' : 'force');
    tag.textContent = isDelta ? u.microLength.label : u.force.label;
  }
  $('btnToggleLoadMode')?.classList.toggle('active', isDelta);
}

function applyLanguage(lang) {
  state.lang = lang;
  localStorage.setItem(STORAGE_LANG_KEY, lang);
  $('btnLangEN').classList.toggle('active', lang === 'en');
  $('btnLangNL').classList.toggle('active', lang === 'nl');

  $('appSubtitle').textContent = t(lang, 'subtitle');
  $('secGeometry').textContent = lang === 'nl' ? 'Geometrie' : 'Geometry';
  $('secLoad').textContent = lang === 'nl' ? 'Belasting' : 'Load';
  $('secMaterials').textContent = lang === 'nl' ? 'Materialen' : 'Materials';
  $('secResults').textContent = lang === 'nl' ? 'Resultaten & Exacte Vergelijkingen' : 'Results & Exact Equations';
  $('secPlots').textContent = lang === 'nl' ? 'Interactieve Grafieken' : 'Interactive Plots';
  $('secAdvanced').textContent = t(lang, 'secAdvanced');
  $('lblContactType').textContent = t(lang, 'contactType');
  $('lblSameMat').textContent = lang === 'nl' ? 'Zelfde als lichaam 1' : 'Same as Body 1';
  $('btnExportPlot').textContent = t(lang, 'downloadPNG');
  updateLoadModeUI();

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  $('btnTheme').textContent = isDark ? (lang === 'nl' ? 'Licht' : 'Light') : (lang === 'nl' ? 'Donker' : 'Dark');
  renderHelpPanel($('helpContainer'), lang);
}

function updateGeometryFieldVisibility() {
  const type = $('contactType').value;
  $('diagramBox').innerHTML = renderContactDiagram(type);

  const isEllip = type === 'elliptical';
  const needsR2 = [
    'sphere-sphere', 'sphere-cup', 'sphere-cylinder', 'sphere-pipe', 'torus-plane',
    'cylinder-parallel', 'cylinder-groove', 'cylinder-perp', 'cylinder-angled',
  ].includes(type);
  const needsL = ['cylinder-plane', 'cylinder-parallel', 'cylinder-groove'].includes(type);
  const needsPsi = type === 'cylinder-angled' || isEllip;

  $('fieldR1').classList.toggle('hidden', isEllip);
  $('fieldR2').classList.toggle('hidden', !needsR2);
  $('fieldL').classList.toggle('hidden', !needsL);
  $('lineDepthFields').classList.toggle('hidden', !needsL);
  $('fieldPsi').classList.toggle('hidden', !needsPsi);
  $('ellipticalGeomFields').classList.toggle('hidden', !isEllip);
  $('fieldSlipDir').classList.toggle('hidden', needsL);

  const r2Labels = {
    'sphere-cup': 'Cup Radius R₂',
    'cylinder-groove': 'Groove Radius R₂',
    'sphere-cylinder': 'Cylinder Radius R₂',
    'sphere-pipe': 'Pipe Radius R₂',
    'torus-plane': 'Major Radius R₂',
  };
  $('labelR2').textContent = r2Labels[type] || 'Radius R₂';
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
  convertField('force', state.loadMode === 'delta' ? 'microLength' : 'force', 5);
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
    loadMode: state.loadMode,
    force: state.loadMode === 'delta' ? 0 : num('force', 100) * u.force.toSI,
    targetDelta_mm: state.loadMode === 'delta' ? num('force', 3.5) * u.microLength.toSI : null,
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

function deltaBadge(curr, ref, higherIsBetter = false) {
  if (!state.pinnedSnapshot || !Number.isFinite(curr) || !Number.isFinite(ref) || Math.abs(ref) < 1e-12) return '';
  const pct = ((curr - ref) / Math.abs(ref)) * 100;
  if (Math.abs(pct) < 0.05) return '<span class="delta-chip">0%</span>';
  const good = higherIsBetter ? pct > 0 : pct < 0;
  return `<span class="delta-chip ${good ? 'better' : 'worse'}">${pct > 0 ? '+' : ''}${pct.toFixed(1)}%</span>`;
}

function renderResults(res, elapsedMs) {
  $('perfPill').textContent = `${elapsedMs.toFixed(2)} ms`;
  const u = UNITS[state.unitSystem];
  const alertBox = $('alertsContainer');

  if (!res.valid) {
    alertBox.innerHTML = `<div class="alert error"><strong>Input Error:</strong> ${res.error}</div>`;
    $('kpiStrip').innerHTML = '';
    $('resultsBody').innerHTML = '';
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
  const snap = state.pinnedSnapshot;
  const sizing = computeInverseSizing(res, 1.5);

  const patchText =
    res.mode === 'line'
      ? `b = ${fmt(res.b * lenS, 2)} ${lenU}`
      : res.mode === 'circular'
      ? `a = ${fmt(res.a * lenS, 2)} ${lenU}`
      : `${fmt(res.a * lenS, 1)} × ${fmt(res.b * lenS, 1)} ${lenU}`;

  $('kpiStrip').innerHTML = `
    <div class="kpi">
      <div class="kpi-label">Peak Pressure p<sub>0</sub></div>
      <div class="kpi-value">${fmt(res.p0 * strS, 1)} <span class="unit-tag">${strU}</span>${snap ? deltaBadge(res.p0, snap.p0, false) : ''}</div>
      <div class="kpi-sub">Mean p<sub>m</sub> = ${fmt(res.pMean * strS, 1)} ${strU}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${res.mode === 'line' ? 'Half-Width b' : 'Contact Patch'}</div>
      <div class="kpi-value">${patchText}</div>
      <div class="kpi-sub">A = ${fmt(res.contactArea * areaS, 4)} ${areaU}${res.k ? ` · k = ${res.k.toFixed(3)}` : ''}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${res.inputs.loadMode === 'delta' ? 'Solved Load F &amp; Stiffness' : 'Approach δ &amp; Stiffness'}</div>
      <div class="kpi-value">${
        res.inputs.loadMode === 'delta'
          ? `${fmt(res.inputs.F * fS, 2)} <span class="unit-tag">${fU}</span>`
          : `${fmt(res.delta * lenS, 3)} <span class="unit-tag">${lenU}</span>`
      }${snap ? deltaBadge(res.Cz, snap.Cz, true) : ''}</div>
      <div class="kpi-sub">C<sub>z</sub> = ${fmt(res.Cz * stfS, 1)} ${stfU}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Safety Factor (${res.plasticity.failureMode === 'Brittle Rim Tensile Fracture' ? 'Brittle' : 'Yield'})</div>
      <div class="kpi-value"><span class="badge ${sfClass}">${Number.isFinite(sf) ? sf.toFixed(2) : '∞'} · ${res.plasticity.regime}</span>${snap ? deltaBadge(sf, snap.sf, true) : ''}</div>
      <div class="kpi-sub">F<sub>max</sub> = ${fmt(res.plasticity.yieldForce_N * fS, 1)} ${fU} (Body ${res.plasticity.governingBody})</div>
      <div class="sf-bar-track"><div class="sf-bar-fill" style="width:${sfPct}%; background:${sfColor};"></div></div>
    </div>
  `;

  // Mode-aware inline KaTeX equations (Foad's signature Quantity | Value | Equation table)
  const isLine = res.mode === 'line';
  const isCirc = res.mode === 'circular';

  const eqRows = [
    [
      'Effective Modulus E*',
      `${fmt(res.Estar_GPa * u.modulus.fromSI, 2)} ${u.modulus.label}`,
      String.raw`\frac{1}{E^*} = \frac{1-\nu_1^2}{E_1} + \frac{1-\nu_2^2}{E_2}`,
    ],
    [
      'Equivalent Radius R*',
      `${fmt(res.Reff * u.length.fromSI, 3)} ${u.length.label}`,
      isLine || isCirc
        ? String.raw`\frac{1}{R^*} = \frac{1}{R_1} + \frac{1}{R_2}`
        : String.raw`A+B = \tfrac{1}{2}\!\left(\tfrac{1}{R_{1x}}+\tfrac{1}{R_{1y}}+\tfrac{1}{R_{2x}}+\tfrac{1}{R_{2y}}\right)`,
    ],
    [
      isLine ? 'Contact Half-Width b' : isCirc ? 'Contact Radius a' : 'Contact Semi-Axes a × b',
      `${patchText} (A = ${fmt(res.contactArea * areaS, 4)} ${areaU})`,
      isLine
        ? String.raw`b = \sqrt{\frac{4 F R^*}{\pi L E^*}}`
        : isCirc
        ? String.raw`a = \left(\frac{3 F R^*}{4 E^*}\right)^{1/3}`
        : String.raw`a = \left(\frac{F\,R_D(0,k^2,1)}{2\pi E^* A}\right)^{1/3},\; b = k a`,
    ],
    [
      'Peak & Mean Pressure p<sub>0</sub> / p<sub>m</sub>',
      `${fmt(res.p0 * strS, 1)} / ${fmt(res.pMean * strS, 1)} ${strU}`,
      isLine
        ? String.raw`p_0 = \frac{2F}{\pi b L},\quad p_m = \frac{\pi}{4}p_0`
        : String.raw`p_0 = \frac{3F}{2\pi a b},\quad p_m = \frac{2}{3}p_0`,
    ],
    [
      res.inputs.loadMode === 'delta' ? 'Solved Load F & Approach δ' : 'Approach δ (δ<sub>1</sub> / δ<sub>2</sub>)',
      res.inputs.loadMode === 'delta'
        ? `${fmt(res.inputs.F * fS, 2)} ${fU} (δ = ${fmt(res.delta * lenS, 3)} ${lenU})`
        : `${fmt(res.delta * lenS, 3)} ${lenU} (${fmt(res.delta1 * lenS, 2)} / ${fmt(res.delta2 * lenS, 2)})`,
      isLine
        ? String.raw`\delta_i = \frac{F(1-\nu_i^2)}{\pi L E_i}\!\left(2\ln\frac{4D_i}{b}-1\right)`
        : isCirc
        ? String.raw`\delta = \frac{a^2}{R^*}`
        : String.raw`\delta = \frac{3 F\,R_F(0,k^2,1)}{2\pi E^* a}`,
    ],
    [
      'Normal Stiffness C<sub>z</sub>',
      `${fmt(res.Cz * stfS, 1)} ${stfU}`,
      isLine ? String.raw`C_z = \frac{\mathrm{d}F}{\mathrm{d}\delta}` : String.raw`C_z = \frac{\mathrm{d}F}{\mathrm{d}\delta} = \frac{3F}{2\delta}`,
    ],
  ];

  if (!isLine) {
    eqRows.push([
      'Mindlin Tangential Stiffness C<sub>x</sub> / C<sub>y</sub>',
      `${fmt(res.Cx * stfS, 0)} / ${fmt(res.Cy * stfS, 0)} ${stfU}`,
      isCirc
        ? String.raw`C_x = C_y = \frac{8a}{\frac{2-\nu_1}{G_1} + \frac{2-\nu_2}{G_2}}`
        : String.raw`C_i = \frac{4a}{\Phi_i(\nu_1,e)/G_1 + \Phi_i(\nu_2,e)/G_2}`,
    ]);
  }

  eqRows.push([
    'Elastic Strain Energy U',
    `${fmt(res.energy_mJ * engS, 4)} ${engU}`,
    isLine ? String.raw`U = \int_0^\delta F(\delta')\,\mathrm{d}\delta'` : String.raw`U = \frac{2}{5} F \delta`,
  ]);

  if (sizing) {
    eqRows.push([
      'Inverse Sizing (Target SF = 1.5)',
      `R* ≥ ${fmt(sizing.minReff * u.length.fromSI, 2)} ${u.length.label} · F ≤ ${fmt(sizing.maxSafeF_target * fS, 1)} ${fU}`,
      isLine
        ? String.raw`F_{\max} = F\,\mathrm{SF}^2,\quad R^*_{\min} = R^*\!\left(\frac{\mathrm{SF}_t}{\mathrm{SF}}\right)^2`
        : String.raw`F_{\max} = F\,\mathrm{SF}^3,\quad R^*_{\min} = R^*\!\left(\frac{\mathrm{SF}_t}{\mathrm{SF}}\right)^{3/2}`,
    ]);
  }

  const b1 = res.body1;
  const b2 = res.body2;
  const rim1 = isLine ? `${fmt(b1.tensile * strS, 1)} ${strU}` : `${fmt(b1.tensileAtA * strS, 1)} / ${fmt(b1.tensileAtB * strS, 1)}`;
  const rim2 = isLine ? `${fmt(b2.tensile * strS, 1)} ${strU}` : `${fmt(b2.tensileAtA * strS, 1)} / ${fmt(b2.tensileAtB * strS, 1)}`;
  const orth1 = isLine ? `±${fmt(b1.orthShear * strS, 1)}` : `±${fmt(b1.orthZx * strS, 1)} / ±${fmt(b1.orthZy * strS, 1)}`;
  const orth2 = isLine ? `±${fmt(b2.orthShear * strS, 1)}` : `±${fmt(b2.orthZx * strS, 1)} / ±${fmt(b2.orthZy * strS, 1)}`;

  let html = `
    <div class="subhead">Contact Geometry, Pressure &amp; Stiffness</div>
    <div style="overflow-x:auto;">
      <table class="eq-table">
        <thead>
          <tr><th>Quantity</th><th>Value</th><th>Exact Equation</th></tr>
        </thead>
        <tbody>
          ${eqRows
            .map(([q, v, tex]) => `<tr><td>${q}</td><td class="val-cell">${v}</td><td class="tex-cell">${katexInline(tex)}</td></tr>`)
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="subhead">Subsurface &amp; Surface Stresses <span class="unit-preserve">(${strU} / ${lenU})</span></div>
    <table class="stress-table">
      <thead>
        <tr>
          <th>Stress Metric</th>
          <th><span class="dot-b1"></span> Body 1 (ν = ${res.inputs.nu1})</th>
          <th><span class="dot-b2"></span> Body 2 (ν = ${res.inputs.nu2})</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Max von Mises Stress σ<sub>vM</sub> <span class="unit-tag">${strU}</span></td><td>${fmt(b1.vm * strS, 1)}</td><td>${fmt(b2.vm * strS, 1)}</td></tr>
        <tr><td>Depth of Max von Mises z<sub>vM</sub> <span class="unit-tag">${lenU}</span></td><td>${fmt(b1.zVm * lenS, 2)}</td><td>${fmt(b2.zVm * lenS, 2)}</td></tr>
        <tr><td>Max Shear Stress (Tresca) τ<sub>max</sub> <span class="unit-tag">${strU}</span></td><td>${fmt(b1.tau * strS, 1)}</td><td>${fmt(b2.tau * strS, 1)}</td></tr>
        <tr><td>Depth of Max Shear z<sub>τ</sub> <span class="unit-tag">${lenU}</span></td><td>${fmt(b1.zTau * lenS, 2)}</td><td>${fmt(b2.zTau * lenS, 2)}</td></tr>
        <tr><td>Surface Rim Tensile Stress (a / b) <span class="unit-tag">${strU}</span></td><td>${rim1}</td><td>${rim2}</td></tr>
        <tr><td>Rolling Orthogonal Shear τ<sub>orth</sub> <span class="unit-tag">${strU}</span></td><td>${orth1}</td><td>${orth2}</td></tr>
        <tr><td>Safety Factor (${res.plasticity.failureMode === 'Brittle Rim Tensile Fracture' ? 'Brittle Rim' : 'von Mises'})</td><td>${fmt(res.plasticity.sf1, 2)}</td><td>${fmt(res.plasticity.sf2, 2)}</td></tr>
      </tbody>
    </table>
  `;

  if (res.partialSlip?.active || res.roughness.active || res.hardness.active || res.adhesion.active) {
    const extRows = [];
    if (res.partialSlip?.active) {
      const ps = res.partialSlip;
      extRows.push([
        'Cattaneo-Mindlin Stick Ratio c / a',
        ps.isGrossSlip ? '0 (Gross Slip)' : `${ps.stickRatio.toFixed(4)} (c = ${fmt(ps.stickRadius_mm * lenS, 2)} ${lenU}, slip = ${fmt(ps.slipAnnulus_mm * lenS, 2)} ${lenU})`,
        String.raw`\frac{c}{a} = \left(1 - \frac{Q}{\mu F}\right)^{1/3}`,
      ]);
      if (ps.deltaT_um !== null) {
        extRows.push([
          'Micro-Slip δ<sub>t</sub> &amp; Fretting Loss ΔW',
          `${fmt(ps.deltaT_um * (state.unitSystem === 'si' ? 1 : 1 / 25.4), 3)} ${lenU} · ${fmt(ps.dissipation_uJ, 3)} µJ/cycle`,
          String.raw`\delta_t = \frac{3\mu F}{2C_t}\!\left[1-\left(1-\frac{Q}{\mu F}\right)^{2/3}\right]`,
        ]);
      }
    }
    if (res.roughness.active) {
      extRows.push([
        'Greenwood-Tripp Roughness',
        `σ = ${fmt(res.roughness.sigma_um * u.roughness.fromSI, 2)} ${u.roughness.label}, α = ${res.roughness.alpha.toFixed(3)} -> p<sub>0,eff</sub> = ${fmt(res.effectiveP0 * strS, 1)} ${strU}`,
        String.raw`\alpha = \frac{\sigma_{\text{rms}}}{\delta}`,
      ]);
    }
    if (res.hardness.active) {
      extRows.push([
        'Min Required Steel Hardness',
        `${Math.round(res.hardness.HB)} HB · ${Math.round(res.hardness.HV)} HV · ${res.hardness.hrcText} (Z<sub>N</sub>=${res.hardness.ZN.toFixed(3)})`,
        String.raw`Z_N = \left(\frac{10^7}{N}\right)^{1/6}`,
      ]);
    }
    if (res.adhesion.active) {
      extRows.push([
        `Adhesion (${res.adhesion.model})`,
        `μ<sub>T</sub> = ${res.adhesion.taborParameter.toFixed(3)} · JKR/DMT/COS: ${fmt(res.adhesion.pullOffJKR * fS, 4)} / ${fmt(res.adhesion.pullOffDMT * fS, 4)} / ${fmt(res.adhesion.pullOffCOS * fS, 4)} ${fU}`,
        String.raw`\mu_T = \left(\frac{R^*\Delta\gamma^2}{E^{*2}z_0^3}\right)^{1/3}`,
      ]);
    }
    html += `
      <div class="subhead">Advanced Tribology &amp; Extensions</div>
      <div style="overflow-x:auto;">
        <table class="eq-table">
          <thead><tr><th>Extension</th><th>Value</th><th>Equation</th></tr></thead>
          <tbody>
            ${extRows.map(([q, v, tex]) => `<tr><td>${q}</td><td class="val-cell">${v}</td><td class="tex-cell">${katexInline(tex)}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  $('resultsBody').innerHTML = html;
}

function getPlotOpts() {
  const res = state.lastResult;
  const isB1 = state.plotBody === 1;
  const yieldLimit = res ? (isB1 ? res.inputs.sy1 : res.inputs.sy2) : null;
  const isBrittle = res ? (isB1 ? res.inputs.isBrittle1 : res.inputs.isBrittle2) : false;
  return {
    yieldLimit,
    isBrittle,
    yieldForce_N: res?.plasticity?.yieldForce_N || null,
    lockedBounds: state.plotLockAxes ? state.lockedBounds : null,
    pinnedProfile: state.pinnedSnapshot?.profile || null,
    pinnedFD: state.pinnedSnapshot?.fd || null,
  };
}

function renderActivePlot() {
  const res = state.lastResult;
  const canvas = $('plotCanvas');
  const u = UNITS[state.unitSystem];
  const probeEl = $('plotProbe');
  const opts = getPlotOpts();

  $('contourFieldSelect').classList.toggle('hidden', state.activePlot !== 'contour');
  $('contourPlaneSelect').classList.toggle('hidden', state.activePlot !== 'contour' || res?.mode === 'line');
  $('contourResSelect').classList.toggle('hidden', state.activePlot !== 'contour');
  $('sweepParamSelect').classList.toggle('hidden', state.activePlot !== 'sweep');
  $('plotBodySelect').classList.toggle('hidden', state.activePlot === 'fd' || state.activePlot === 'surfdisp' || state.activePlot === 'sweep');
  $('plotAxisSelect').classList.toggle(
    'hidden',
    !(state.activePlot === 'surfstress' || state.activePlot === 'surfdisp') || res?.mode === 'line'
  );

  if (!res || !res.valid) return;

  if (state.activePlot === 'zprofile') {
    state.lastProfile = computeZProfile(res, state.plotBody, 120);
    drawZProfilePlot(canvas, state.lastProfile, u, null, opts);
    probeEl.textContent = 'Hover across the plot to inspect exact stress components at any depth z. Toggle Lock Axes to freeze scale.';
  } else if (state.activePlot === 'contour') {
    const resMap = { low: [48, 32], std: [72, 48], high: [120, 80] };
    const [nx, nz] = resMap[state.contourRes] || [72, 48];
    const t0 = performance.now();
    state.lastContour = computeXZContour(res, {
      bodyIndex: state.plotBody,
      field: state.contourField,
      plane: state.contourPlane,
      nx,
      nz,
    });
    const dt = performance.now() - t0;
    drawXZContourPlot(canvas, state.lastContour, u, null, opts);
    if (state.lastContour) {
      const lS = u.microLength.fromSI;
      const sS = u.stress.fromSI;
      const hAx = state.lastContour.plane === 'yz' ? 'y' : 'x';
      probeEl.textContent = `Peak = ${(state.lastContour.peakVal * sS).toFixed(1)} ${u.stress.label} at (${hAx}=${(state.lastContour.peakX * lS).toFixed(1)}, z=${(state.lastContour.peakZ * lS).toFixed(1)}) ${u.microLength.label} · ${dt.toFixed(1)} ms`;
    }
  } else if (state.activePlot === 'surfstress') {
    state.lastSurfStress = computeSurfaceStressProfile(res, { bodyIndex: state.plotBody, axis: state.plotAxis, numPoints: 140 });
    drawSurfaceStressPlot(canvas, state.lastSurfStress, u, null, opts);
    probeEl.textContent = `Surface stress profile along ${state.plotAxis.toUpperCase()}-axis at z = 0. Hover to inspect rim tensile peaks.`;
  } else if (state.activePlot === 'surfdisp') {
    state.lastSurfDisp = computeSurfaceDisplacement(res, { axis: state.plotAxis, numPoints: 140 });
    drawSurfaceDisplacementPlot(canvas, state.lastSurfDisp, u, null, opts);
    probeEl.textContent = `Surface deflection dZ along ${state.plotAxis.toUpperCase()}-axis (center δ = ${fmt(res.delta * u.microLength.fromSI, 3)} ${u.microLength.label}).`;
  } else if (state.activePlot === 'fd') {
    const fdState = { ...readInputStateInSI(), loadMode: 'force', force: res.inputs.F };
    state.lastFD = computeForceDisplacement(fdState, 40);
    drawForceDisplacementPlot(canvas, state.lastFD, res, u, null, opts);
    probeEl.textContent = `F = ${fmt(res.inputs.F * u.force.fromSI, 1)} ${u.force.label}, δ = ${fmt(res.delta * u.microLength.fromSI, 3)} ${u.microLength.label}, U = ${fmt(res.energy_mJ * u.energy.fromSI, 3)} ${u.energy.label} · Hover to inspect F(δ) & stiffness.`;
  } else if (state.activePlot === 'sweep') {
    const swState = { ...readInputStateInSI(), loadMode: 'force', force: res.inputs.F };
    state.lastSweep = computeParametricSweep(swState, state.sweepParam, 36);
    drawParametricSweepPlot(canvas, state.lastSweep, res, u, null, opts);
    probeEl.textContent = 'Hover across the sweep to inspect Peak Pressure p₀, Safety Factor, and Stiffness Cz trade-offs.';
  }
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
  renderActivePlot();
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

  $('btnToggleLoadMode').addEventListener('click', () => {
    const u = UNITS[state.unitSystem];
    const r = state.lastResult;
    if (state.loadMode === 'force') {
      state.loadMode = 'delta';
      if (r && r.valid && Number.isFinite(r.delta)) {
        $('force').value = Number((r.delta * u.microLength.fromSI).toPrecision(5));
      }
    } else {
      state.loadMode = 'force';
      if (r && r.valid && Number.isFinite(r.inputs?.F)) {
        $('force').value = Number((r.inputs.F * u.force.fromSI).toPrecision(5));
      }
    }
    updateLoadModeUI();
    recalculate();
  });

  $('lubricationRegime').addEventListener('change', (e) => {
    const muMap = { boundary: 0.12, mixed: 0.06, 'full-film': 0.02 };
    if (e.target.value in muMap) {
      $('friction').value = muMap[e.target.value];
      recalculate();
    }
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

  $('btnOpenMatDrawer').addEventListener('click', () => {
    const drawer = $('materialsDrawer');
    drawer.open = true;
    renderMaterialsTable();
    drawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('materialsDrawer').addEventListener('toggle', () => {
    if ($('materialsDrawer').open) renderMaterialsTable();
  });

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
    if ([
      'contactType', 'mat1Select', 'mat2Select', 'sameMaterial', 'E1', 'nu1', 'yield1', 'E2', 'nu2', 'yield2',
      'matSearch', 'matCatFilter', 'newMatName', 'newMatGrade', 'newMatE', 'newMatNu', 'newMatSy', 'inputImportMats',
      'plotBodySelect', 'plotAxisSelect', 'contourPlaneSelect', 'contourFieldSelect', 'contourResSelect', 'sweepParamSelect', 'plotLockAxes',
      'lubricationRegime',
    ].includes(el.id)) return;
    el.addEventListener('input', recalculate);
    el.addEventListener('change', recalculate);
  });

  // Materials Explorer Drawer Events
  $('matSearch').addEventListener('input', renderMaterialsTable);
  $('matCatFilter').addEventListener('change', renderMaterialsTable);
  $('matFilterPills').querySelectorAll('[data-mat-flag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.matFlagFilter = btn.dataset.matFlag;
      $('matFilterPills').querySelectorAll('[data-mat-flag]').forEach((b) => b.classList.toggle('active', b === btn));
      renderMaterialsTable();
    });
  });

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
    if (state.editingMatId) {
      const target = getMatById(state.editingMatId);
      if (target) {
        target.name = name;
        target.grade = grade || target.grade;
        target.E = E;
        target.nu = nu;
        target.yieldStrength = Number.isFinite(yieldStrength) ? yieldStrength : target.yieldStrength;
      }
      state.editingMatId = null;
      $('btnAddMat').textContent = '+ Save Material';
      $('matMgrStatus').textContent = `Updated "${name}".`;
    } else {
      state.materials.unshift({
        id: 'custom-' + Date.now(),
        name,
        grade: grade || 'Custom',
        category: 'Custom',
        E,
        nu,
        yieldStrength: Number.isFinite(yieldStrength) ? yieldStrength : 300,
        isBrittle: false,
        cte: null,
        density: null,
        k: null,
        magnetic: 'Unknown',
        uhv: false,
        source: 'User',
        tags: ['Custom'],
      });
      $('matMgrStatus').textContent = `Added "${name}" (${state.materials.length} total).`;
    }
    saveMaterials();
    populateMaterialSelects();
    renderMaterialsTable();
    $('newMatName').value = '';
    $('newMatGrade').value = '';
    recalculate();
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
    state.plotLockAxes = false;
    state.lockedBounds = null;
    $('plotLockAxes').checked = false;
    convertInputsBetweenUnits('imperial', 'si');
    state.unitSystem = 'si';
    $('btnUnitSI').classList.add('active');
    $('btnUnitImp').classList.remove('active');
    updateUnitLabels();
    updateLoadModeUI();
    recalculate();
  });
  $('btnUnitImp').addEventListener('click', () => {
    if (state.unitSystem === 'imperial') return;
    state.plotLockAxes = false;
    state.lockedBounds = null;
    $('plotLockAxes').checked = false;
    convertInputsBetweenUnits('si', 'imperial');
    state.unitSystem = 'imperial';
    $('btnUnitImp').classList.add('active');
    $('btnUnitSI').classList.remove('active');
    updateUnitLabels();
    updateLoadModeUI();
    recalculate();
  });

  $('btnLangEN').addEventListener('click', () => applyLanguage('en'));
  $('btnLangNL').addEventListener('click', () => applyLanguage('nl'));

  $('btnTheme').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_THEME_KEY, next);
    applyLanguage(state.lang);
    renderActivePlot();
  });

  // Plot mode pills & controls
  $('plotModePills').querySelectorAll('[data-plot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activePlot = btn.dataset.plot;
      state.plotLockAxes = false;
      state.lockedBounds = null;
      $('plotLockAxes').checked = false;
      $('plotModePills').querySelectorAll('[data-plot]').forEach((b) => b.classList.toggle('active', b === btn));
      renderActivePlot();
    });
  });

  $('plotLockAxes').addEventListener('change', (e) => {
    state.plotLockAxes = e.target.checked;
    state.lockedBounds = state.plotLockAxes ? ($('plotCanvas')._lastBounds || null) : null;
    renderActivePlot();
  });

  $('plotBodySelect').addEventListener('change', (e) => { state.plotBody = Number(e.target.value); renderActivePlot(); });
  $('plotAxisSelect').addEventListener('change', (e) => { state.plotAxis = e.target.value; renderActivePlot(); });
  $('contourPlaneSelect').addEventListener('change', (e) => { state.contourPlane = e.target.value; renderActivePlot(); });
  $('contourFieldSelect').addEventListener('change', (e) => {
    state.contourField = e.target.value;
    state.plotLockAxes = false;
    state.lockedBounds = null;
    $('plotLockAxes').checked = false;
    renderActivePlot();
  });
  $('contourResSelect').addEventListener('change', (e) => { state.contourRes = e.target.value; renderActivePlot(); });
  $('sweepParamSelect').addEventListener('change', (e) => {
    state.sweepParam = e.target.value;
    state.plotLockAxes = false;
    state.lockedBounds = null;
    $('plotLockAxes').checked = false;
    renderActivePlot();
  });

  $('btnExportPlotCSV').addEventListener('click', () => {
    if (state.activePlot === 'zprofile' && state.lastProfile) {
      const hdr = 'z_mm,sx_MPa,sy_MPa,sz_MPa,tau_max_MPa,vonMises_MPa\n';
      downloadFile('OpenHertz_ZProfile.csv', hdr + state.lastProfile.map((p) => `${p.z},${p.sx},${p.sy},${p.sz},${p.tau},${p.vm}`).join('\n'), 'text/csv');
    } else if (state.activePlot === 'surfstress' && state.lastSurfStress) {
      const hdr = 'pos_mm,sx_MPa,sy_MPa,sz_MPa,vonMises_MPa\n';
      downloadFile('OpenHertz_SurfaceStress.csv', hdr + state.lastSurfStress.points.map((p) => `${p.s},${p.sx},${p.sy},${p.sz},${p.vm}`).join('\n'), 'text/csv');
    } else if (state.activePlot === 'surfdisp' && state.lastSurfDisp) {
      const hdr = 'pos_mm,dZ_total_mm,dZ1_mm,dZ2_mm\n';
      downloadFile('OpenHertz_SurfaceDisp.csv', hdr + state.lastSurfDisp.points.map((p) => `${p.s},${p.dzTotal},${p.dz1},${p.dz2}`).join('\n'), 'text/csv');
    } else if (state.activePlot === 'fd' && state.lastFD) {
      const hdr = 'F_N,delta_mm,Cz_Nmm,p0_MPa\n';
      downloadFile('OpenHertz_ForceDisp.csv', hdr + state.lastFD.map((p) => `${p.F},${p.delta},${p.Cz},${p.p0}`).join('\n'), 'text/csv');
    } else if (state.activePlot === 'sweep' && state.lastSweep) {
      const hdr = `${state.lastSweep.param},p0_MPa,SF,Cz_Nmm,delta_mm\n`;
      downloadFile('OpenHertz_Sweep.csv', hdr + state.lastSweep.points.map((p) => `${p.x},${p.p0},${p.sf},${p.Cz},${p.delta}`).join('\n'), 'text/csv');
    } else if (state.activePlot === 'contour' && state.lastContour) {
      const g = state.lastContour;
      const rows = [`x_or_y_mm,z_mm,${g.field}_MPa`];
      for (let iz = 0; iz < g.nz; iz++) {
        const z = (g.zMax * iz) / (g.nz - 1);
        for (let ix = 0; ix < g.nx; ix++) {
          const x = g.xMin + ((g.xMax - g.xMin) * ix) / (g.nx - 1);
          rows.push(`${x.toFixed(6)},${z.toFixed(6)},${g.values[iz * g.nx + ix].toFixed(4)}`);
        }
      }
      downloadFile(`OpenHertz_Contour_${g.plane}.csv`, rows.join('\n'), 'text/csv');
    }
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
    const opts = getPlotOpts();

    if (state.activePlot === 'zprofile' && state.lastProfile) {
      const info = drawZProfilePlot(canvas, state.lastProfile, u, x, opts);
      if (info) probeEl.textContent = `z=${info.z.toFixed(1)} ${u.microLength.label} | vM=${info.vm.toFixed(1)}, τ_max=${info.tau.toFixed(1)}, σ_z=${info.sz.toFixed(1)}, σ_x=${info.sx.toFixed(1)} ${u.stress.label}`;
    } else if (state.activePlot === 'contour' && state.lastContour) {
      const info = drawXZContourPlot(canvas, state.lastContour, u, { x, y }, opts);
      const hAx = state.lastContour.plane === 'yz' ? 'y' : 'x';
      if (info) probeEl.textContent = `(${hAx}=${info.x.toFixed(1)}, z=${info.z.toFixed(1)}) ${u.microLength.label} -> ${state.contourField} = ${info.value.toFixed(2)} ${u.stress.label}`;
    } else if (state.activePlot === 'surfstress' && state.lastSurfStress) {
      const info = drawSurfaceStressPlot(canvas, state.lastSurfStress, u, x, opts);
      if (info) probeEl.textContent = `${state.plotAxis}=${info.s.toFixed(1)} ${u.microLength.label} | σ_x=${info.sx.toFixed(1)}, σ_y=${info.sy.toFixed(1)}, σ_z=${info.sz.toFixed(1)}, vM=${info.vm.toFixed(1)} ${u.stress.label}`;
    } else if (state.activePlot === 'surfdisp' && state.lastSurfDisp) {
      const info = drawSurfaceDisplacementPlot(canvas, state.lastSurfDisp, u, x, opts);
      if (info) probeEl.textContent = `${state.plotAxis}=${info.s.toFixed(1)} ${u.microLength.label} | Total dZ=${info.dzTotal.toFixed(3)}, dZ₁=${info.dz1.toFixed(3)}, dZ₂=${info.dz2.toFixed(3)} ${u.microLength.label}`;
    } else if (state.activePlot === 'fd' && state.lastFD && state.lastResult) {
      const info = drawForceDisplacementPlot(canvas, state.lastFD, state.lastResult, u, x, opts);
      if (info) probeEl.textContent = `δ=${info.delta.toFixed(3)} ${u.microLength.label} | F=${info.F.toFixed(1)} ${u.force.label} | Local Stiffness Cz=${info.Cz.toFixed(0)} ${u.stiffness.label}`;
    } else if (state.activePlot === 'sweep' && state.lastSweep && state.lastResult) {
      const info = drawParametricSweepPlot(canvas, state.lastSweep, state.lastResult, u, x, opts);
      if (info) probeEl.textContent = `${info.param}=${info.x.toFixed(2)} ${info.xUnit} | p₀=${info.p0.toFixed(1)} ${u.stress.label} | SF=${info.sf.toFixed(2)} | Cz=${info.Cz.toFixed(0)} ${u.stiffness.label}`;
    }
  });

  canvas.addEventListener('mouseleave', () => {
    renderActivePlot();
  });

  $('btnPinSnapshot').addEventListener('click', () => {
    const btn = $('btnPinSnapshot');
    if (state.pinnedSnapshot) {
      state.pinnedSnapshot = null;
      btn.classList.remove('pinned');
      btn.textContent = 'Pin A';
    } else if (state.lastResult && state.lastResult.valid) {
      const fdState = { ...readInputStateInSI(), loadMode: 'force', force: state.lastResult.inputs.F };
      state.pinnedSnapshot = {
        p0: state.lastResult.p0,
        Cz: state.lastResult.Cz,
        sf: state.lastResult.plasticity.minSF,
        profile: computeZProfile(state.lastResult, state.plotBody, 120),
        fd: computeForceDisplacement(fdState, 40),
      };
      btn.classList.add('pinned');
      btn.textContent = 'Clear A';
    }
    recalculate();
  });

  $('btnShareLink').addEventListener('click', async () => {
    const si = readInputStateInSI();
    const params = new URLSearchParams({
      type: si.contactType, R1: String(si.R1), R2: String(si.R2), L: String(si.L), psi: String(si.psi),
      lm: state.loadMode, F: String(state.loadMode === 'delta' ? (si.targetDelta_mm * 1000).toFixed(4) : si.force),
      m1: $('mat1Select').value, m2: $('mat2Select').value, same: $('sameMaterial').checked ? '1' : '0',
      mu: String(si.friction), Q: String(si.tangentialForce),
    });
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', `?${params.toString()}`);
    try {
      await navigator.clipboard.writeText(url);
      $('btnShareLink').textContent = 'Copied';
      setTimeout(() => ($('btnShareLink').textContent = 'Link'), 1600);
    } catch {
      $('btnShareLink').textContent = 'URL Set';
      setTimeout(() => ($('btnShareLink').textContent = 'Link'), 1600);
    }
  });

  $('btnPrintReport').addEventListener('click', () => window.print());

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
      ['Normal_Load_F', r.inputs.F, 'N'],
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

  window.addEventListener('resize', renderActivePlot);
}

function applyUrlParamsIfPresent() {
  const sp = new URLSearchParams(window.location.search);
  if (!sp.has('type') && !sp.has('F')) return;
  if (sp.has('type')) $('contactType').value = sp.get('type');
  updateGeometryFieldVisibility();
  if (sp.has('lm') && sp.get('lm') === 'delta') {
    state.loadMode = 'delta';
    updateLoadModeUI();
  }
  for (const [q, id] of [['R1', 'R1'], ['R2', 'R2'], ['L', 'L'], ['psi', 'psi'], ['F', 'force'], ['mu', 'friction'], ['Q', 'tangentialForce']]) {
    if (sp.has(q)) $(id).value = sp.get(q);
  }
  if (sp.has('m1') && getMatById(sp.get('m1'))) {
    $('mat1Select').value = sp.get('m1');
    applyMaterialToBody(1, sp.get('m1'));
  }
  if (sp.has('same')) $('sameMaterial').checked = sp.get('same') !== '0';
  if (sp.has('m2') && getMatById(sp.get('m2')) && !$('sameMaterial').checked) {
    $('mat2Select').value = sp.get('m2');
    applyMaterialToBody(2, sp.get('m2'));
  }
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
  applyUrlParamsIfPresent();
  initEventListeners();
  applyLanguage(savedLang);
  renderHelpPanel($('helpContainer'), savedLang);
  recalculate();

  // Re-render inline KaTeX equations once deferred katex.min.js loads
  window.addEventListener('load', () => {
    if (state.lastResult) renderResults(state.lastResult, 0);
  });
}

document.addEventListener('DOMContentLoaded', boot);
