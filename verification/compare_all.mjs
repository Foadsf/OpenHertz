/**
 * Automated comparison of OpenHertz JS solver against:
 * 1. GNU Octave independent calculations (verification/octave_results.json)
 * 2. Elmer FEM axisymmetric continuum elasticity simulation (verification/elmer_hertz_sphere/results/)
 */

import fs from 'node:fs';
import { calculate, computeSurfaceDisplacement, computeZProfile } from '../src/math/calculator.js';

let failed = 0;

function check(label, openhertzVal, refVal, maxRelErr) {
  const relErr = Math.abs(openhertzVal - refVal) / Math.max(Math.abs(refVal), 1e-12);
  const ok = relErr <= maxRelErr;
  if (!ok) failed++;
  console.log(
    `  [${ok ? 'PASS' : 'FAIL'}] ${label.padEnd(36)} OpenHertz=${openhertzVal.toFixed(6).padStart(12)} | Ref=${refVal.toFixed(6).padStart(12)} | err=${(relErr * 100).toFixed(4)}%`
  );
}

// 1. GNU Octave comparison
if (fs.existsSync('verification/octave_results.json')) {
  console.log('\n=== 1. OPENHERTZ vs GNU OCTAVE (Independent ellipke / fzero / fminbnd) ===');
  const oct = JSON.parse(fs.readFileSync('verification/octave_results.json', 'utf8'));

  const rSph = calculate({ contactType: 'sphere-plane', R1: 10, force: 100, E1: 210, nu1: 0.30, E2: 210, nu2: 0.30, friction: 0.2, tangentialForce: 10 });
  const rSphDry = calculate({ contactType: 'sphere-plane', R1: 10, force: 100, E1: 210, nu1: 0.30, E2: 210, nu2: 0.30 });
  check('Sphere a [mm]', rSphDry.a, oct.sphere.a_mm, 1e-6);
  check('Sphere delta [mm]', rSphDry.delta, oct.sphere.delta_mm, 1e-6);
  check('Sphere p0 [MPa]', rSphDry.p0, oct.sphere.p0_MPa, 1e-6);
  check('Sphere Cz [N/mm]', rSphDry.Cz, oct.sphere.Cz_Nmm, 1e-6);
  check('Sphere Mindlin Cx [N/mm]', rSphDry.Cx, oct.sphere.Cx_Nmm, 1e-6);
  check('Sphere vM_max [MPa]', rSphDry.body1.vm, oct.sphere.vm_MPa, 1e-5);
  check('Sphere z_vM [mm]', rSphDry.body1.zVm, oct.sphere.z_vm_mm, 1e-4);
  check('Sphere rim tensile [MPa]', rSphDry.body1.tensileAtA, oct.sphere.rim_MPa, 1e-6);
  check('Partial-slip stick radius c [mm]', rSph.partialSlip.stickRadius_mm, oct.partialSlip.stickRadius_mm, 1e-6);
  check('Partial-slip micro-disp [um]', rSph.partialSlip.deltaT_um, oct.partialSlip.deltaT_um, 1e-6);

  const rEll = calculate({ contactType: 'elliptical', R1x: 10, R1y: 50, R2xInf: true, R2yInf: true, force: 500, E1: 210, nu1: 0.30, E2: 210, nu2: 0.30 });
  check('Elliptical (B/A=5) k=b/a', rEll.k, oct.elliptical.k, 1e-6);
  check('Elliptical (B/A=5) a [mm]', rEll.a, oct.elliptical.a_mm, 1e-6);
  check('Elliptical (B/A=5) b [mm]', rEll.b, oct.elliptical.b_mm, 1e-6);
  check('Elliptical (B/A=5) delta [mm]', rEll.delta, oct.elliptical.delta_mm, 1e-6);
  check('Elliptical (B/A=5) p0 [MPa]', rEll.p0, oct.elliptical.p0_MPa, 1e-6);
  check('Elliptical (B/A=5) Mindlin Cx', rEll.Cx, oct.elliptical.Cx_Nmm, 1e-6);
  check('Elliptical (B/A=5) Mindlin Cy', rEll.Cy, oct.elliptical.Cy_Nmm, 1e-6);

  const rLine = calculate({ contactType: 'cylinder-parallel', R1: 20, R2: 35, L: 20, force: 4000, E1: 210, nu1: 0.29, E2: 210, nu2: 0.29 });
  check('Line half-width b [mm]', rLine.b, oct.line.b_mm, 1e-6);
  check('Line p0 [MPa]', rLine.p0, oct.line.p0_MPa, 1e-6);
  check('Line vM_max [MPa]', rLine.body1.vm, oct.line.vm_MPa, 1e-5);
  check('Line z_vM [mm]', rLine.body1.zVm, oct.line.z_vm_mm, 1e-4);

  if (oct.inverseApproach) {
    const rInv = calculate({
      contactType: 'elliptical',
      R1x: 10,
      R1y: 50,
      R2xInf: true,
      R2yInf: true,
      loadMode: 'delta',
      targetDelta_mm: oct.inverseApproach.targetDelta_mm,
      E1: 210,
      nu1: 0.30,
      E2: 210,
      nu2: 0.30,
    });
    check('Inverse delta->F (ellip 10um) [N]', rInv.inputs.F, oct.inverseApproach.F_elliptical_N, 1e-6);
  }
}

// 2. Elmer FEM Axisymmetric Elastic Half-Space Comparison
const zNamesPath = 'verification/elmer_hertz_sphere/results/z_axis_profile.dat.names';
const zDataPath = 'verification/elmer_hertz_sphere/results/z_axis_profile.dat';
const sDataPath = 'verification/elmer_hertz_sphere/results/surface_profile.dat';

if (fs.existsSync(zNamesPath) && fs.existsSync(zDataPath)) {
  console.log('\n=== 2. OPENHERTZ vs ELMER FEM (Axisymmetric P2 Linear Elasticity PDE) ===');
  const namesTxt = fs.readFileSync(zNamesPath, 'utf8');
  const colMap = {};
  for (const line of namesTxt.split(/\r?\n/)) {
    const m = line.match(/^\s*(\d+):\s*(.+)$/);
    if (m) colMap[m[2].trim().toLowerCase()] = Number(m[1]) - 1;
  }
  console.log('  Elmer columns:', Object.keys(colMap).join(', '));

  const parseRows = (fp) =>
    fs
      .readFileSync(fp, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .map((l) => l.split(/\s+/).map(Number));

  const zRows = parseRows(zDataPath);
  const sRows = fs.existsSync(sDataPath) ? parseRows(sDataPath) : [];

  const idxCoord1 = colMap['coordinate 1'];
  const idxCoord2 = colMap['coordinate 2'];
  const idxU2 = colMap['displacement 2'];
  const idxVM = colMap['vonmises'];
  const idxTresca = colMap['tresca'];
  const idxSxx = colMap['stress_xx'];
  const idxSyy = colMap['stress_yy'];

  // Extract Elmer peak subsurface von Mises, Tresca, & depth along z-axis, plus center displacement & surface pressure
  let elmerVmMax = 0;
  let elmerTauMax = 0;
  let elmerZVm = 0;
  let elmerCenterU2 = 0;
  let elmerCenterSz = 0;
  let minZ = Infinity;
  for (const row of zRows) {
    const z = row[idxCoord2];
    const vm = row[idxVM];
    const tau = idxTresca !== undefined ? row[idxTresca] : 0; // Elmer 'tresca' outputs tau_max = (sigma1 - sigma3)/2
    if (z < minZ) {
      minZ = z;
      elmerCenterU2 = row[idxU2];
      elmerCenterSz = row[idxSyy];
    }
    if (vm > elmerVmMax) {
      elmerVmMax = vm;
      elmerZVm = z;
    }
    if (tau > elmerTauMax) {
      elmerTauMax = tau;
    }
  }

  // Extract Elmer exterior free-surface radial tensile stress at r = 1.25 * a (smooth region outside rim slope singularity)
  const rProbe = 1.25 * 0.186630956;
  let elmerSurfSr = 0;
  let bestDist = Infinity;
  let actualR = rProbe;
  for (const row of sRows) {
    const r = row[idxCoord1];
    const d = Math.abs(r - rProbe);
    if (d < bestDist) {
      bestDist = d;
      elmerSurfSr = row[idxSxx];
      actualR = r;
    }
  }

  const rSph = calculate({ contactType: 'sphere-plane', R1: 10, force: 100, E1: 210, nu1: 0.30, E2: 210, nu2: 0.30 });
  const expectedSurfSr = rSph.body1.tensileAtA * Math.pow(rSph.a / actualR, 2);
  // Half-space deflection delta1 = delta / 2 (one elastic body); 32a finite-box truncation is ~2.1%
  check('Elmer FEM half-space u_z(0,0) [mm]', rSph.delta1, elmerCenterU2, 0.03);
  check('Elmer FEM center pressure s_z(0,0) [MPa]', -rSph.p0, elmerCenterSz, 0.02);
  check('Elmer FEM subsurface vM_max [MPa]', rSph.body1.vm, elmerVmMax, 0.01);
  check('Elmer FEM subsurface tau_max [MPa]', rSph.body1.tau, elmerTauMax, 0.01);
  check('Elmer FEM peak depth z_vM [mm]', rSph.body1.zVm, elmerZVm, 0.02);
  if (idxSxx !== undefined && sRows.length > 0) {
    check('Elmer FEM surface tensile s_r(1.25a) [MPa]', expectedSurfSr, elmerSurfSr, 0.04);
  } else {
    console.error('  [FAIL] Elmer FEM surface_profile.dat had 0 rows!');
    failed++;
  }
}

if (failed > 0) {
  console.error(`\nVERIFICATION FAILED: ${failed} check(s) exceeded tolerance.`);
  process.exit(1);
}
console.log('\nALL VERIFICATION CHECKS PASSED!');
