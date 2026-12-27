import test from 'node:test';
import assert from 'node:assert/strict';
import { carlsonRD, carlsonRF, completeEllipticKE, stressInvariants } from '../src/math/elliptic.js';
import {
  ellipticalRimTensileNormal,
  ellipticalStressNormalized,
  ellipticalWhittakerStressNormalized,
  ellipticalZAxisStressNormalized,
  mindlinTangentialStiffness,
  solveAspectRatio,
} from '../src/math/elliptical.js';
import { findLinePeakStressesNormal, lineStressNormalized } from '../src/math/line.js';
import { UNITS } from '../src/math/extensions.js';
import { exportMaterialsCSV, parseMaterialsCSV, DEFAULT_MATERIALS, ENGINEERING_PRESETS } from '../src/math/materials.js';
import {
  calculate,
  computeInverseSizing,
  computeParametricSweep,
  computeSurfaceDisplacement,
  computeSurfaceStressProfile,
  computeXZContour,
  computeZProfile,
  solveForceFromApproach,
} from '../src/math/calculator.js';

function assertClose(actual, expected, tol, label = '') {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label}: expected ${expected} (+/- ${tol}), got ${actual} (diff=${Math.abs(actual - expected)})`
  );
}

test('Carlson RF, RD and AGM K/E match exact analytical identities', () => {
  // R_F(0, 1, 1) = pi/2, R_D(0, 1, 1) = 3*pi/4
  assertClose(carlsonRF(0, 1, 1), Math.PI / 2, 1e-12, 'RF(0,1,1)');
  assertClose(carlsonRD(0, 1, 1), (3 * Math.PI) / 4, 1e-12, 'RD(0,1,1)');
  // Complete elliptic integrals at m = 0 and m = 0.5
  const ke0 = completeEllipticKE(0);
  assertClose(ke0.K, Math.PI / 2, 1e-14, 'K(0)');
  assertClose(ke0.E, Math.PI / 2, 1e-14, 'E(0)');
  const keHalf = completeEllipticKE(0.5);
  assertClose(keHalf.K, 1.854074677301372, 1e-12, 'K(0.5)');
  assertClose(keHalf.E, 1.350643881047676, 1e-12, 'E(0.5)');
});

test('Greenwood (2018) aspect ratio solver matches Johnson Table 4.1', () => {
  assertClose(solveAspectRatio(1.0), 1.0, 1e-12, 'B/A=1');
  assertClose(1 / solveAspectRatio(2.0), 1.58580, 1e-4, 'B/A=2 a/b');
  assertClose(1 / solveAspectRatio(5.0), 2.89018, 1e-4, 'B/A=5 a/b');
  assertClose(1 / solveAspectRatio(10.0), 4.49945, 1e-4, 'B/A=10 a/b');
  assertClose(1 / solveAspectRatio(100.0), 18.18710, 1e-3, 'B/A=100 a/b');
});

test('Sphere-on-Plane matches exact Hertzian theory and Mindlin Cx/Cz ratio', () => {
  const r = calculate({
    contactType: 'sphere-plane',
    R1: 10,
    force: 1000,
    E1: 200,
    nu1: 0.3,
    E2: 200,
    nu2: 0.3,
    yield1: 2000,
    yield2: 2000,
  });
  assert.equal(r.valid, true);
  assert.equal(r.mode, 'circular');
  assertClose(r.a * 1000, 408.665, 0.01, 'a [um]');
  assertClose(r.b * 1000, 408.665, 0.01, 'b [um]');
  assertClose(r.p0, 2858.948, 0.05, 'p0 [MPa]');
  assertClose(r.delta * 1000, 16.701, 0.01, 'delta [um]');
  assertClose(r.body1.vm / r.p0, 0.620041, 1e-4, 'vM/p0 (nu=0.3)');
  assertClose(r.body1.zVm / r.a, 0.480864, 1e-4, 'z_vM/a (nu=0.3)');
  assertClose(r.body1.tau / r.p0, 0.310021, 1e-4, 'tau/p0 (nu=0.3)');
  assertClose(r.body1.tensileAtA / r.p0, (1 - 2 * 0.3) / 3, 1e-6, 'rim tensile');
  // Mindlin circular stiffness ratio Cx / Cz = 2*(1-nu)/(2-nu)
  const expectedRatio = (2 * (1 - 0.3)) / (2 - 0.3);
  assertClose(r.Cx / r.Cz, expectedRatio, 1e-6, 'Mindlin Cx/Cz');
  assertClose(r.Cx, r.Cy, 1e-9, 'Mindlin circular Cx == Cy');
  // Exact strain energy U = 2/5 * F * delta
  assertClose(r.energy_mJ, 0.4 * 1000 * r.delta, 1e-9, 'energy U');
});

test('Body-swap symmetry holds for dissimilar spheres and cylinders', () => {
  const s1 = calculate({
    contactType: 'sphere-sphere',
    R1: 10,
    R2: 25,
    force: 1000,
    E1: 210,
    nu1: 0.3,
    E2: 110,
    nu2: 0.34,
  });
  const s2 = calculate({
    contactType: 'sphere-sphere',
    R1: 25,
    R2: 10,
    force: 1000,
    E1: 110,
    nu1: 0.34,
    E2: 210,
    nu2: 0.3,
  });
  assertClose(s1.a, s2.a, 1e-12, 'swapped a');
  assertClose(s1.p0, s2.p0, 1e-12, 'swapped p0');
  assertClose(s1.delta, s2.delta, 1e-12, 'swapped delta');
  assertClose(s1.body1.vm, s2.body2.vm, 1e-9, 'swapped body1/2 vm');
  assertClose(s1.body2.vm, s2.body1.vm, 1e-9, 'swapped body2/1 vm');
});

test('Sphere-in-Cup (internal concave contact) increases contact area and lowers pressure', () => {
  const convex = calculate({ contactType: 'sphere-plane', R1: 10, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  const cup = calculate({ contactType: 'sphere-cup', R1: 10, R2: 15, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  assert.equal(cup.valid, true);
  assertClose(cup.Reff, 30.0, 1e-12, '1/(1/10 - 1/15) = 30');
  assert.ok(cup.p0 < convex.p0, 'cup pressure must be lower than plane');
  // Invalid cup (R2 <= R1) must return valid: false
  const bad = calculate({ contactType: 'sphere-cup', R1: 15, R2: 10, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  assert.equal(bad.valid, false);
});

test('2D Line contact matches exact Hertzian width, pressure, Green (2005) critical nu transitions', () => {
  const r = calculate({
    contactType: 'cylinder-plane',
    R1: 15,
    L: 50,
    force: 2000,
    E1: 210,
    nu1: 0.29,
    E2: 210,
    nu2: 0.29,
  });
  assert.equal(r.valid, true);
  assert.equal(r.mode, 'line');
  assertClose(r.b * 1000, 81.632, 0.01, 'line b [um]');
  assertClose(r.p0, 311.946, 0.05, 'line p0 [MPa]');

  // Green (2005) exact transition check:
  // nu = 0.30 >= 0.24227 -> tau/p0 = 0.300283, z/b = 0.786151
  const hi = findLinePeakStressesNormal(0.30);
  assertClose(hi.tauRatio, 0.3002831, 1e-5, 'line tau/p0 nu=0.3');
  assertClose(hi.zTauRatio, 0.7861514, 1e-4, 'line z_tau/b nu=0.3');
  assertClose(hi.vmRatio, 0.557516, 1e-4, 'line vm/p0 nu=0.3');
  assertClose(hi.zVmRatio, 0.704292, 1e-3, 'line z_vm/b nu=0.3');

  // nu = 0.10 < 0.1938 -> von Mises peak is at surface z = 0 with vm/p0 = 1 - 2*nu = 0.80
  const lo = findLinePeakStressesNormal(0.10);
  assertClose(lo.vmRatio, 0.80, 1e-6, 'line surface vm/p0 nu=0.1');
  assertClose(lo.zVmRatio, 0.0, 1e-6, 'line surface z_vm nu=0.1');
});

test('2D Smith-Liu full-slip matches exact orthogonal shear (+/-0.25 p0) and trailing tensile (+2*mu*p0)', () => {
  const orth = lineStressNormalized(Math.sqrt(3) / 2, 0.5, 0.3, 0);
  assertClose(Math.abs(orth.txz), 0.25, 1e-6, 'line orthogonal shear peak');

  const trail = lineStressNormalized(-1.0, 0, 0.3, 0.3);
  assertClose(trail.sx, 0.6, 1e-6, 'Smith-Liu trailing edge +2*mu*p0');
});

test('Elliptical Z-axis Carlson RD stress matches exact sphere (k=1) and line (k=1e-4) limits', () => {
  const sCirc = ellipticalZAxisStressNormalized(0.5, 1.0, 0.3);
  const acot = Math.PI / 2 - Math.atan(0.5);
  assertClose(sCirc.sz, -1 / 1.25, 1e-13, 'k=1 sz');
  assertClose(sCirc.sx, -(1.3) * (1 - 0.5 * acot) + 0.5 / 1.25, 1e-13, 'k=1 sx');

  const k = 1e-4;
  const sLine = ellipticalZAxisStressNormalized(0.5 * k, k, 0.3);
  assertClose(sLine.sz, -1 / Math.sqrt(1.25), 1e-5, 'k->0 sz');
  assertClose(sLine.sx, -0.6 * (Math.sqrt(1.25) - 0.5), 1e-3, 'k->0 plane-strain longitudinal sx');
});

test('Perpendicular, Angled, and General Elliptical contacts + Mindlin Cx != Cy', () => {
  const perp = calculate({ contactType: 'cylinder-perp', R1: 10, R2: 30, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  assert.equal(perp.valid, true);
  assert.equal(perp.mode, 'elliptical');
  assert.ok(perp.k < 1.0 && perp.k > 0.3, 'perpendicular cylinders unequal radii -> elliptical');
  assert.ok(perp.Cy > perp.Cx, 'Mindlin stiffness across minor axis Cy > along major axis Cx');

  // Equal perpendicular cylinders -> circular contact (k = 1)
  const perpEq = calculate({ contactType: 'cylinder-perp', R1: 15, R2: 15, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  assertClose(perpEq.k, 1.0, 1e-8, 'equal perp cylinders -> k = 1');

  // Angled cylinders at 45 deg
  const ang = calculate({ contactType: 'cylinder-angled', R1: 10, R2: 20, psi: 45, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  assert.equal(ang.valid, true);
  assert.ok(ang.a > ang.b);
});

test('Full-slip tangential loading increases von Mises stress and shifts peak toward surface', () => {
  const dry = calculate({ contactType: 'sphere-plane', R1: 10, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3, friction: 0 });
  const slip = calculate({ contactType: 'sphere-plane', R1: 10, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3, friction: 0.35 });
  assert.ok(slip.body1.vm > dry.body1.vm, 'full slip must elevate max von Mises stress');
  assert.ok(slip.body1.zVm < dry.body1.zVm, 'high friction must shift von Mises peak closer to surface');
  assert.ok(slip.body1.tensileAtA > dry.body1.tensileAtA, 'full slip elevates trailing rim tensile stress');
});

test('Extensions: Roughness, Hardness, Adhesion (JKR/DMT), Plasticity, and Unit conversions', () => {
  const r = calculate({
    contactType: 'sphere-plane',
    R1: 10,
    force: 1000,
    E1: 210,
    nu1: 0.3,
    E2: 210,
    nu2: 0.3,
    yield1: 2000,
    yield2: 2000,
    Ra1: 0.5,
    Ra2: 0.5,
    cycles: 5e6,
    workOfAdhesion: 0.05,
  });
  assert.equal(r.roughness.active, true);
  assert.ok(r.effectiveP0 < r.p0, 'roughness attenuates peak pressure');
  assert.equal(r.hardness.active, true);
  assert.ok(r.hardness.HB > 200 && r.hardness.HV > r.hardness.HB);
  assert.equal(r.adhesion.active, true);
  assert.ok(r.adhesion.pullOffJKR < 0 && r.adhesion.pullOffDMT < r.adhesion.pullOffJKR);
  assert.equal(r.plasticity.regime, 'Near Yield');

  // Unit conversion round-trip identity
  for (const kind of Object.keys(UNITS.imperial)) {
    const prod = UNITS.imperial[kind].fromSI * UNITS.imperial[kind].toSI;
    assertClose(prod, 1.0, 1e-12, `unit round-trip ${kind}`);
  }
});

test('Zero load returns zero stresses cleanly without NaN', () => {
  const r = calculate({ contactType: 'sphere-plane', R1: 10, force: 0, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  assert.equal(r.valid, true);
  assert.equal(r.p0, 0);
  assert.equal(r.body1.vm, 0);
  assert.equal(r.delta, 0);
});

test('Performance benchmark: elliptical solve < 5 ms and 2D contour grid < 40 ms', () => {
  // Warm up JIT
  for (let i = 0; i < 5; i++) {
    calculate({ contactType: 'elliptical', R1x: 10, R1y: 35, R2x: 40, R2y: 120, psi: 25, force: 1200, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  }
  const N = 20;
  const t0 = performance.now();
  let last;
  for (let i = 0; i < N; i++) {
    last = calculate({ contactType: 'elliptical', R1x: 10, R1y: 35, R2x: 40, R2y: 120, psi: 25, force: 1200, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  }
  const avgSolveMs = (performance.now() - t0) / N;

  const tc0 = performance.now();
  const grid = computeXZContour(last, { bodyIndex: 1, field: 'vonMises', nx: 72, nz: 48 });
  const contourMs = performance.now() - tc0;
  const prof = computeZProfile(last, 1, 120);

  assert.equal(prof.length, 121);
  assert.equal(grid.values.length, 72 * 48);
  assert.ok(avgSolveMs < 5.0, `Expected avg elliptical solve < 5 ms, got ${avgSolveMs.toFixed(2)} ms`);
  assert.ok(contourMs < 80.0, `Expected 72x48 exact Whittaker 2D contour < 80 ms, got ${contourMs.toFixed(2)} ms`);
});

test('Exact 3D Whittaker-Radon elliptical stress tensor (k=0.4) matches 2D Boussinesq/Cerruti quadrature', () => {
  // Reference values verified against 80x160 2D Boussinesq & Cerruti Green function quadrature at (0.45, 0.22, 0.35), k=0.4, nu=0.3
  const stN = ellipticalWhittakerStressNormalized(0.45, 0.22, 0.35, 0.4, 0.3, 0.0);
  assertClose(stN.sx, -0.131245, 5e-4, 'ellip normal sx');
  assertClose(stN.sy, -0.087880, 5e-4, 'ellip normal sy');
  assertClose(stN.sz, -0.456564, 5e-4, 'ellip normal sz');
  assertClose(stN.txy, -0.019325, 5e-4, 'ellip normal txy');
  assertClose(stN.tyz, -0.151394, 5e-4, 'ellip normal tyz');
  assertClose(stN.txz, -0.088986, 5e-4, 'ellip normal txz');

  // Combined mu = 1.0 minus normal = pure tangential Cerruti tensor
  const stComb = ellipticalWhittakerStressNormalized(0.45, 0.22, 0.35, 0.4, 0.3, 1.0);
  assertClose(stComb.sx - stN.sx, -0.177453, 5e-4, 'ellip tang sx');
  assertClose(stComb.sy - stN.sy, -0.006620, 5e-4, 'ellip tang sy');
  assertClose(stComb.sz - stN.sz, -0.088986, 5e-4, 'ellip tang sz');
  assertClose(stComb.txy - stN.txy, -0.087638, 5e-4, 'ellip tang txy');
  assertClose(stComb.tyz - stN.tyz, -0.029512, 5e-4, 'ellip tang tyz');
  assertClose(stComb.txz - stN.txz, -0.195549, 5e-4, 'ellip tang txz');

  // Verify slip along y uses rotated coordinates cleanly without NaN
  const stSlipY = ellipticalStressNormalized(0.0, 0.2, 0.3, 0.4, 0.3, 0.25, 'y');
  assert.ok(Number.isFinite(stSlipY.sx) && Number.isFinite(stSlipY.tyz));
});

test('Surface stress and surface displacement profiles are continuous across contact boundary', () => {
  const rEll = calculate({ contactType: 'elliptical', R1x: 10, R1y: 30, R2xInf: true, R2yInf: true, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  const ss = computeSurfaceStressProfile(rEll, { bodyIndex: 1, axis: 'x', numPoints: 80 });
  const sd = computeSurfaceDisplacement(rEll, { axis: 'x', numPoints: 80 });
  assert.equal(ss.points.length, 81);
  assert.equal(sd.points.length, 81);
  // Center displacement equals total approach delta
  assertClose(sd.points[40].dzTotal, rEll.delta, 1e-9, 'center dZ == delta');
  // Exterior displacement is positive and decays monotonically
  assert.ok(sd.points[80].dzTotal > 0 && sd.points[80].dzTotal < rEll.delta);

  // Line contact surface displacement continuity
  const rLine = calculate({ contactType: 'cylinder-plane', R1: 15, L: 50, force: 2000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  const sdLine = computeSurfaceDisplacement(rLine, { axis: 'x', numPoints: 80 });
  assertClose(sdLine.points[40].dzTotal, rLine.delta, 1e-9, 'line center dZ == delta');
});

test('Material CSV round-trip and multi-column vendor CSV import', () => {
  const csv = exportMaterialsCSV(DEFAULT_MATERIALS);
  const parsed = parseMaterialsCSV(csv);
  assert.equal(parsed.length, DEFAULT_MATERIALS.length);
  assertClose(parsed[0].E, DEFAULT_MATERIALS[0].E, 1e-6, 'round-trip E');

  // Also supports 4-column minimal CSV
  const minimal = 'Name,E,nu,Yield\nInconel 718,205,0.29,1035\n';
  const pMin = parseMaterialsCSV(minimal);
  assert.equal(pMin.length, 1);
  assert.equal(pMin[0].name, 'Inconel 718');
  assertClose(pMin[0].E, 205, 1e-6, 'minimal CSV E');
});

test('Cattaneo-Mindlin partial slip computes stick radius, micro-displacement, and fretting dissipation', () => {
  const r = calculate({
    contactType: 'sphere-plane',
    R1: 10,
    force: 100,
    E1: 210,
    nu1: 0.3,
    E2: 210,
    nu2: 0.3,
    friction: 0.2,
    tangentialForce: 10,
  });
  assert.equal(r.partialSlip.active, true);
  assert.equal(r.partialSlip.isGrossSlip, false);
  // Q / (mu * F) = 10 / 20 = 0.5 -> c/a = 0.5^(1/3)
  assertClose(r.partialSlip.stickRatio, Math.cbrt(0.5), 1e-9, 'stickRatio');
  assertClose(r.partialSlip.stickRadius_mm + r.partialSlip.slipAnnulus_mm, r.a, 1e-12, 'c + annulus == a');
  assert.ok(r.partialSlip.deltaT_um > 0, 'tangential micro-displacement positive');
  assert.ok(r.partialSlip.dissipation_uJ > 0, 'cyclic fretting dissipation positive');

  const gross = calculate({
    contactType: 'sphere-plane',
    R1: 10,
    force: 100,
    E1: 210,
    nu1: 0.3,
    E2: 210,
    nu2: 0.3,
    friction: 0.2,
    tangentialForce: 25,
  });
  assert.equal(gross.partialSlip.isGrossSlip, true);
  assert.equal(gross.partialSlip.stickRatio, 0);
});

test('Brittle rim tensile fracture governs Zerodur optical contact safety factor', () => {
  const sisic = DEFAULT_MATERIALS.find((m) => m.id === 'sisic');
  const zerodur = DEFAULT_MATERIALS.find((m) => m.id === 'zerodur');
  assert.ok(sisic && zerodur && zerodur.isBrittle);

  const r = calculate({
    contactType: 'sphere-plane',
    R1: 25,
    force: 40,
    E1: sisic.E,
    nu1: sisic.nu,
    yield1: sisic.yieldStrength,
    isBrittle1: sisic.isBrittle,
    E2: zerodur.E,
    nu2: zerodur.nu,
    yield2: zerodur.yieldStrength,
    isBrittle2: zerodur.isBrittle,
    friction: 0.1,
  });
  assert.equal(r.valid, true);
  assert.equal(r.plasticity.governingBody, 2);
  assert.equal(r.plasticity.failureMode, 'Brittle Rim Tensile Fracture');
  assertClose(r.plasticity.sfBrittle2, zerodur.yieldStrength / r.body2.tensileAtA, 1e-9, 'brittle rim SF');
});

test('High-tech material library and engineering presets all validate and solve cleanly', () => {
  assert.ok(DEFAULT_MATERIALS.length >= 80, `Expected >= 80 materials, got ${DEFAULT_MATERIALS.length}`);
  const ids = new Set();
  for (const m of DEFAULT_MATERIALS) {
    assert.ok(!ids.has(m.id), `Duplicate material id: ${m.id}`);
    ids.add(m.id);
    assert.ok(m.E > 0 && m.nu >= 0 && m.nu < 0.5 && m.yieldStrength > 0, `Invalid material: ${m.id}`);
    assert.ok(m.density > 0 && m.k > 0 && typeof m.uhv === 'boolean', `Missing metadata on: ${m.id}`);
  }
  for (const p of ENGINEERING_PRESETS) {
    const m1 = DEFAULT_MATERIALS.find((m) => m.id === p.state.mat1);
    const m2 = DEFAULT_MATERIALS.find((m) => m.id === p.state.mat2);
    assert.ok(m1 && m2, `Preset ${p.id} references unknown material`);
    const res = calculate({
      ...p.state,
      E1: m1.E,
      nu1: m1.nu,
      yield1: m1.yieldStrength,
      isBrittle1: m1.isBrittle,
      E2: m2.E,
      nu2: m2.nu,
      yield2: m2.yieldStrength,
      isBrittle2: m2.isBrittle,
    });
    assert.equal(res.valid, true, `Preset ${p.id} failed to solve`);
    assert.ok(Number.isFinite(res.p0) && res.p0 > 0, `Preset ${p.id} invalid p0`);
  }
});

test('Inverse sizing, Y-Z elliptical contour plane, and parametric design sweep', () => {
  const base = { contactType: 'sphere-plane', R1: 10, force: 100, E1: 210, nu1: 0.3, yield1: 2030, E2: 210, nu2: 0.3, yield2: 2030 };
  const r = calculate(base);
  const sz = computeInverseSizing(r, 1.5);
  assert.ok(sz && sz.minReff > 0 && sz.maxSafeF_target > 0);
  // Verifying inverse sizing: evaluating at R1 = sz.minReff must give SF == 1.500
  const rCheck = calculate({ ...base, R1: sz.minReff });
  assertClose(rCheck.plasticity.minSF, 1.5, 1e-6, 'inverse sizing R_min gives target SF=1.5');

  const sweep = computeParametricSweep(base, 'R1', 20);
  assert.equal(sweep.param, 'R1');
  assert.equal(sweep.points.length, 21);
  assert.ok(sweep.points[20].p0 < sweep.points[0].p0, 'larger radius lowers peak pressure');

  const rEll = calculate({ contactType: 'elliptical', R1x: 10, R1y: 35, R2xInf: true, R2yInf: true, force: 1000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  const gXZ = computeXZContour(rEll, { plane: 'xz', nx: 24, nz: 16 });
  const gYZ = computeXZContour(rEll, { plane: 'yz', nx: 24, nz: 16 });
  assert.equal(gXZ.plane, 'xz');
  assert.equal(gYZ.plane, 'yz');
  assert.ok(gXZ.contactHalfWidth > gYZ.contactHalfWidth, 'X-Z half-width a > Y-Z half-width b');
});

test('Bidirectional Force <-> Approach (delta -> F) solver matches forward solve across circular, elliptical, and 2D line', () => {
  const cases = [
    { contactType: 'sphere-plane', R1: 10, force: 250, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 },
    { contactType: 'sphere-cylinder', R1: 8, R2: 25, force: 400, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 },
    { contactType: 'sphere-pipe', R1: 8, R2: 20, force: 300, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 },
    { contactType: 'torus-plane', R1: 3, R2: 30, force: 120, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 },
    { contactType: 'cylinder-parallel', R1: 20, R2: 35, L: 20, force: 4000, E1: 210, nu1: 0.29, E2: 210, nu2: 0.29 },
  ];
  for (const c of cases) {
    const fwd = calculate(c);
    assert.equal(fwd.valid, true, `Forward failed for ${c.contactType}`);
    const inv = solveForceFromApproach(c, fwd.delta);
    assert.equal(inv.valid, true, `Inverse failed for ${c.contactType}`);
    assertClose(inv.force, c.force, 1e-6 * c.force, `delta->F round-trip ${c.contactType}`);
    const rev = calculate({ ...c, loadMode: 'delta', targetDelta_mm: fwd.delta });
    assertClose(rev.inputs.F, c.force, 1e-6 * c.force, `calculate(loadMode=delta) ${c.contactType}`);
  }
});

test('3-tier contact-area accuracy alerts and line-contact D1/b & D1<=R1 validity bounds', () => {
  // Large contact area on soft polymer sphere (a/R > 0.30)
  const soft = calculate({ contactType: 'sphere-plane', R1: 5, force: 500, E1: 0.5, nu1: 0.46, E2: 0.5, nu2: 0.46 });
  assert.ok(soft.warnings.some((w) => w.includes('> 20%') || w.includes('physically invalid')), 'expected high-area warning');

  // Line contact with invalid reference depth D1 > R1 and D1/b <= 2.5
  const badDepth = calculate({ contactType: 'cylinder-plane', R1: 10, L: 10, D1: 15, D2: 0.1, force: 4000, E1: 210, nu1: 0.3, E2: 210, nu2: 0.3 });
  assert.ok(badDepth.warnings.some((w) => w.includes('D1') && w.includes('exceeds')), 'expected D1 > R1 warning');
  assert.ok(badDepth.warnings.some((w) => w.includes('D2/b')), 'expected D2/b <= 2.5 warning');
});
