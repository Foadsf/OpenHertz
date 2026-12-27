/**
 * Unified OpenHertz Contact Mechanics Facade & Field Generators.
 *
 * Supports all 9 contact geometries:
 * - sphere-plane
 * - sphere-sphere
 * - sphere-cup          (internal concave sphere)
 * - cylinder-plane      (2D line contact)
 * - cylinder-parallel   (2D parallel cylinders)
 * - cylinder-groove     (2D cylinder in concave groove)
 * - cylinder-perp       (perpendicular cylinders -> circular/elliptical point contact)
 * - cylinder-angled     (crossed cylinders at arbitrary angle psi -> elliptical contact)
 * - elliptical          (general 3D bodies with R1x, R1y, R2x, R2y, skew angle psi)
 */

import { brentRoot, stressInvariants } from './elliptic.js';
import {
  ellipticalStressNormalized,
  ellipticalSurfaceDisplacement,
  ellipticalZAxisStressNormalized,
  solveEllipticalContact,
} from './elliptical.js';
import {
  computeAdhesion,
  computeMinimumHardness,
  computePartialSlip,
  computePlasticity,
  computeRoughnessCorrection,
} from './extensions.js';
import { lineStressNormalized, solveLineContact } from './line.js';

/**
 * Resolve high-level contact type into canonical curvature / line geometry parameters.
 */
export function resolveGeometry(state) {
  const type = state.contactType || 'sphere-plane';
  const r1 = Number(state.R1 ?? state.firstRadius ?? 10);
  const r2 = Number(state.R2 ?? state.secondRadius ?? 20);
  const L = Number(state.L ?? state.cylinderLength ?? 30);
  const psi = Number(state.psi ?? 0);

  switch (type) {
    case 'sphere-plane':
    case '1':
      return { kind: 'elliptical', R1x: r1, R1y: r1, R2x: Infinity, R2y: Infinity, psiDeg: 0 };
    case 'sphere-sphere':
    case '2':
      return { kind: 'elliptical', R1x: r1, R1y: r1, R2x: r2, R2y: r2, psiDeg: 0 };
    case 'sphere-cup':
      return { kind: 'elliptical', R1x: r1, R1y: r1, R2x: -Math.abs(r2), R2y: -Math.abs(r2), psiDeg: 0 };
    case 'sphere-cylinder':
      return { kind: 'elliptical', R1x: r1, R1y: r1, R2x: r2, R2y: Infinity, psiDeg: 0 };
    case 'sphere-pipe':
      return { kind: 'elliptical', R1x: r1, R1y: r1, R2x: -Math.abs(r2), R2y: Infinity, psiDeg: 0 };
    case 'torus-plane':
      // Torus / O-ring on flat plane: R1 = minor cross-section radius, R2 = major ring radius
      return { kind: 'elliptical', R1x: r1, R1y: r2, R2x: Infinity, R2y: Infinity, psiDeg: 0 };
    case 'cylinder-plane':
    case '3':
      return { kind: 'line', R1: r1, R2: Infinity, L };
    case 'cylinder-parallel':
      return { kind: 'line', R1: r1, R2: r2, L };
    case 'cylinder-groove':
      return { kind: 'line', R1: r1, R2: -Math.abs(r2), L };
    case 'cylinder-perp':
      return { kind: 'elliptical', R1x: r1, R1y: Infinity, R2x: Infinity, R2y: r2, psiDeg: 0 };
    case 'cylinder-angled':
      return { kind: 'elliptical', R1x: r1, R1y: Infinity, R2x: r2, R2y: Infinity, psiDeg: psi || 45 };
    case '4':
      // Legacy compatibility: orientation '2' = parallel (line), '1' = perpendicular (elliptical)
      if (state.orientation === '2') {
        return { kind: 'line', R1: r1, R2: r2, L };
      }
      return { kind: 'elliptical', R1x: r1, R1y: Infinity, R2x: Infinity, R2y: r2, psiDeg: 0 };
    case 'elliptical':
    default:
      return {
        kind: 'elliptical',
        R1x: state.R1xInf ? Infinity : Number(state.R1x ?? 10),
        R1y: state.R1yInf ? Infinity : Number(state.R1y ?? 20),
        R2x: state.R2xInf ? Infinity : Number(state.R2x ?? Infinity),
        R2y: state.R2yInf ? Infinity : Number(state.R2y ?? Infinity),
        psiDeg: psi,
      };
  }
}

/**
 * Bidirectional Force <-> Approach solver (delta -> F).
 * Given a target total compression delta [mm], returns the exact normal load F [N]:
 * - 3D circular/elliptical: exact analytical scaling F = F_ref * (delta / delta_ref)^(3/2)
 * - 2D line contact: Brent's root solver on Johnson's nonlinear delta(F) = targetDelta_mm
 */
export function solveForceFromApproach(state, targetDelta_mm) {
  const target = Number(targetDelta_mm);
  if (!Number.isFinite(target) || target < 0) return { valid: false, error: 'Target approach delta must be non-negative.' };
  if (target === 0) return { valid: true, force: 0 };

  const geom = resolveGeometry(state);
  const probeState = { ...state, loadMode: 'force', force: 100.0, cycles: 0, workOfAdhesion: 0, friction: 0, tangentialForce: 0, Ra1: 0, Ra2: 0 };
  const ref = calculate(probeState);
  if (!ref.valid) return { valid: false, error: ref.error };

  if (geom.kind !== 'line') {
    if (ref.delta <= 0) return { valid: false, error: 'Could not determine reference deflection.' };
    const F = 100.0 * Math.pow(target / ref.delta, 1.5);
    return { valid: true, force: F };
  }

  // 2D line contact: delta(F) is strictly increasing with F; bracket and refine with Brent
  const evalDelta = (f) => {
    const r = calculate({ ...probeState, force: f });
    return r.valid ? r.delta - target : NaN;
  };
  let fLow = 1e-6;
  let fHigh = 100.0 * (target / Math.max(ref.delta, 1e-12));
  fHigh = Math.max(fHigh * 2.0, 1.0);
  let iter = 0;
  while (evalDelta(fHigh) < 0 && iter < 40) {
    fHigh *= 4.0;
    iter++;
  }
  while (evalDelta(fLow) > 0 && iter < 60) {
    fLow *= 0.1;
    iter++;
  }
  const fSol = brentRoot(evalDelta, fLow, fHigh, 1e-12, 80);
  if (!Number.isFinite(fSol) || fSol < 0) {
    return { valid: false, error: 'Failed to converge normal load F for target line-contact approach.' };
  }
  return { valid: true, force: fSol };
}

/**
 * Main calculation entry point (SI units: mm, N, GPa, MPa, um, J/m^2).
 */
export function calculate(state) {
  const geom = resolveGeometry(state);
  let F = Number(state.force ?? 1000);
  const loadMode = state.loadMode === 'delta' ? 'delta' : 'force';
  if (loadMode === 'delta') {
    const inv = solveForceFromApproach(state, state.targetDelta_mm ?? 0);
    if (!inv.valid) return inv;
    F = inv.force;
  }
  const E1 = Number(state.E1 ?? state.firstElastic ?? 210);
  const nu1 = Number(state.nu1 ?? state.firstPoisson ?? 0.3);
  const sy1 = Number(state.yield1 ?? state.firstYieldStrength ?? 355);
  const E2 = Number(state.E2 ?? state.secondElastic ?? 210);
  const nu2 = Number(state.nu2 ?? state.secondPoisson ?? 0.3);
  const sy2 = Number(state.yield2 ?? state.secondYieldStrength ?? 355);

  const mu = Number(state.friction ?? 0);
  const tangentialForce = Number(state.tangentialForce ?? 0);
  const slipDir = state.slipDir === 'y' ? 'y' : 'x';
  const Ra1 = Number(state.Ra1 ?? 0);
  const Ra2 = Number(state.Ra2 ?? 0);
  const cycles = Number(state.cycles ?? 0);
  const workOfAdhesion = Number(state.workOfAdhesion ?? 0);
  const isBrittle1 = Boolean(state.isBrittle1);
  const isBrittle2 = Boolean(state.isBrittle2);

  if (E1 <= 0 || E2 <= 0) {
    return { valid: false, error: 'Young\'s modulus E must be positive for both bodies.' };
  }
  if (nu1 < 0 || nu1 >= 0.5 || nu2 < 0 || nu2 >= 0.5) {
    return { valid: false, error: 'Poisson\'s ratio must satisfy 0 <= nu < 0.5.' };
  }
  if (F < 0) {
    return { valid: false, error: 'Normal force F must be non-negative.' };
  }

  let core;
  if (geom.kind === 'line') {
    core = solveLineContact({
      R1: geom.R1,
      R2: geom.R2,
      L: geom.L,
      F,
      E1,
      nu1,
      E2,
      nu2,
      D1: state.D1 ? Number(state.D1) : null,
      D2: state.D2 ? Number(state.D2) : null,
      mu,
    });
  } else {
    core = solveEllipticalContact({
      R1x: geom.R1x,
      R1y: geom.R1y,
      R2x: geom.R2x,
      R2y: geom.R2y,
      psiDeg: geom.psiDeg,
      F,
      E1,
      nu1,
      E2,
      nu2,
      mu,
      slipDir,
    });
  }

  if (!core.valid) return core;

  // Surface roughness correction
  const roughness = computeRoughnessCorrection(Ra1, Ra2, core.delta);
  if (roughness.active && geom.kind === 'line' && ((Number.isFinite(geom.R1) && geom.R1 < 0) || (Number.isFinite(geom.R2) && geom.R2 < 0))) {
    core.warnings.push('Roughness correction is not defined for concave internal line contacts.');
  }
  if (roughness.active && roughness.outOfRange) {
    core.warnings.push(
      `Surface roughness ratio alpha = sigma/delta = ${roughness.alpha.toFixed(2)} > 1.0 exceeds Greenwood-Tripp model range.`
    );
  }

  const effectiveP0 = roughness.active ? core.p0 * roughness.pressureFactor : core.p0;
  const effectiveA = core.a ? (roughness.active ? core.a * roughness.widthFactor : core.a) : 0;
  const effectiveB = core.b ? (roughness.active ? core.b * roughness.widthFactor : core.b) : 0;

  // Dynamic lifetime & minimum hardness
  const hardness = computeMinimumHardness(effectiveP0, cycles, E1, E2);
  if (hardness.active && hardness.nonSteelWarning) {
    core.warnings.push('Minimum hardness correlation is intended for steel and cast iron (E >= 140 GPa).');
  }

  // Adhesion (JKR / DMT / COS)
  const adhesion = computeAdhesion(workOfAdhesion, core.Reff, core.Estar_GPa, F, core.mode !== 'line');

  // Cattaneo-Mindlin partial-slip analysis (when tangential force Q > 0 and mu > 0)
  const Ct = core.mode === 'line' ? 0 : slipDir === 'y' ? core.Cy : core.Cx;
  const partialSlip = computePartialSlip(F, tangentialForce, mu, core.a, core.b, Ct, core.mode);
  if (partialSlip.active && partialSlip.isGrossSlip) {
    core.warnings.push(`Applied tangential load Q >= mu*F (${partialSlip.Qmax_N.toFixed(1)} N): contact is in gross sliding.`);
  }

  // Elastic-plastic safety factor + brittle rim fracture margin
  const tensile1 = core.mode === 'line' ? core.body1.tensile : Math.max(core.body1.tensileAtA || 0, core.body1.tensileAtB || 0);
  const tensile2 = core.mode === 'line' ? core.body2.tensile : Math.max(core.body2.tensileAtA || 0, core.body2.tensileAtB || 0);
  const plasticity = computePlasticity(
    core.body1.vm,
    core.body2.vm,
    sy1,
    sy2,
    F,
    core.delta,
    core.mode,
    { tensile1_MPa: tensile1, tensile2_MPa: tensile2, isBrittle1, isBrittle2 }
  );

  return {
    ...core,
    geometry: geom,
    inputs: { F, loadMode, targetDelta_mm: state.targetDelta_mm ?? null, E1, nu1, sy1, E2, nu2, sy2, mu, tangentialForce, slipDir, Ra1, Ra2, cycles, workOfAdhesion, isBrittle1, isBrittle2 },
    roughness,
    effectiveP0,
    effectiveA,
    effectiveB,
    hardness,
    adhesion,
    partialSlip,
    plasticity,
  };
}

/**
 * Generate 1D subsurface stress profile along the Z-axis (x = y = 0) for plotting.
 * Returns array of { z, sx, sy, sz, tau, vm } in mm and MPa.
 */
export function computeZProfile(result, bodyIndex = 1, numPoints = 120) {
  if (!result || !result.valid || result.p0 <= 0) return [];
  const nu = bodyIndex === 1 ? result.inputs.nu1 : result.inputs.nu2;
  const mu = result.inputs.mu || 0;
  const slipDir = result.inputs.slipDir || 'x';
  const p0 = result.p0;
  const refLen = result.mode === 'line' ? result.b : result.b; // scale depth by minor semi-axis b
  const maxZ = 2.5 * refLen;
  const out = [];

  for (let i = 0; i <= numPoints; i++) {
    const z = (maxZ * i) / numPoints;
    let st;
    if (result.mode === 'line') {
      st = lineStressNormalized(0, z / result.b, nu, mu);
    } else if (Math.abs(mu) < 1e-12) {
      st = ellipticalZAxisStressNormalized(z / result.a, result.k, nu);
    } else {
      st = ellipticalStressNormalized(0, 0, z / result.a, result.k, nu, mu, slipDir);
    }
    const inv = stressInvariants(st.sx, st.sy, st.sz, st.txy, st.tyz, st.txz);
    out.push({
      z,
      sx: st.sx * p0,
      sy: st.sy * p0,
      sz: st.sz * p0,
      tau: inv.tresca * p0,
      vm: inv.vonMises * p0,
      txz: st.txz * p0,
    });
  }
  return out;
}

/**
 * Generate 2D subsurface stress contour grid in the x-z plane (y = 0) or y-z plane (x = 0).
 * field: 'vonMises' | 'tresca' | 'txz' | 'sx' | 'sz'
 * plane: 'xz' | 'yz'
 */
export function computeXZContour(result, { bodyIndex = 1, field = 'vonMises', plane = 'xz', nx = 72, nz = 48 } = {}) {
  if (!result || !result.valid || result.p0 <= 0) return null;
  const nu = bodyIndex === 1 ? result.inputs.nu1 : result.inputs.nu2;
  const mu = result.inputs.mu || 0;
  const slipDir = result.inputs.slipDir || 'x';
  const p0 = result.p0;
  const useYZ = result.mode !== 'line' && plane === 'yz';

  // Half-width along horizontal plot axis
  const contactHalfWidth = result.mode === 'line' ? result.b : useYZ ? result.b : result.a;
  const xSpan = 1.5 * contactHalfWidth;
  const zMax = 1.6 * result.b;

  const values = new Float64Array(nx * nz);
  let minVal = Infinity;
  let maxVal = -Infinity;
  let peakX = 0;
  let peakZ = 0;
  let peakAbs = -1;

  for (let iz = 0; iz < nz; iz++) {
    const z = (zMax * iz) / (nz - 1);
    for (let ix = 0; ix < nx; ix++) {
      const x = -xSpan + (2.0 * xSpan * ix) / (nx - 1);
      let st;
      if (result.mode === 'line') {
        st = lineStressNormalized(x / result.b, z / result.b, nu, mu);
      } else if (useYZ) {
        st = ellipticalStressNormalized(0, x / result.a, z / result.a, result.k, nu, mu, slipDir);
      } else {
        st = ellipticalStressNormalized(x / result.a, 0, z / result.a, result.k, nu, mu, slipDir);
      }

      let val;
      if (field === 'txz') {
        val = (useYZ ? st.tyz : st.txz) * p0;
      } else if (field === 'sx') {
        val = (useYZ ? st.sy : st.sx) * p0;
      } else if (field === 'sz') {
        val = st.sz * p0;
      } else {
        const inv = stressInvariants(st.sx, st.sy, st.sz, st.txy, st.tyz, st.txz);
        val = (field === 'tresca' ? inv.tresca : inv.vonMises) * p0;
      }

      values[iz * nx + ix] = val;
      if (val < minVal) minVal = val;
      if (val > maxVal) maxVal = val;
      if (Math.abs(val) > peakAbs) {
        peakAbs = Math.abs(val);
        peakX = x;
        peakZ = z;
      }
    }
  }

  return {
    nx,
    nz,
    plane: result.mode === 'line' ? 'xz' : plane,
    xMin: -xSpan,
    xMax: xSpan,
    zMin: 0,
    zMax,
    contactHalfWidth,
    values,
    minVal,
    maxVal,
    peakX,
    peakZ,
    peakVal: values[Math.round((peakZ / zMax) * (nz - 1)) * nx + Math.round(((peakX + xSpan) / (2 * xSpan)) * (nx - 1))],
    field,
  };
}

/**
 * Generate Force-Displacement F(delta) curve from 0 to 1.2 * F for plotting.
 */
export function computeForceDisplacement(state, numPoints = 40) {
  const fMax = Number(state.force ?? 1000) * 1.2;
  if (fMax <= 0) return [];
  const pts = [];
  for (let i = 0; i <= numPoints; i++) {
    const f = (fMax * i) / numPoints;
    const res = calculate({ ...state, force: f, cycles: 0, workOfAdhesion: 0 });
    if (res.valid) {
      pts.push({ F: f, delta: res.delta, Cz: res.Cz, p0: res.p0 });
    }
  }
  return pts;
}

/**
 * Generate 1D Surface Stress distribution at z = 0 along X-axis (y = 0) or Y-axis (x = 0).
 * Covers [-1.8 * halfWidth, +1.8 * halfWidth], showing compressive core and rim tensile peaks.
 */
export function computeSurfaceStressProfile(result, { bodyIndex = 1, axis = 'x', numPoints = 140 } = {}) {
  if (!result || !result.valid || result.p0 <= 0) return null;
  const nu = bodyIndex === 1 ? result.inputs.nu1 : result.inputs.nu2;
  const mu = result.inputs.mu || 0;
  const slipDir = result.inputs.slipDir || 'x';
  const p0 = result.p0;

  const halfW = result.mode === 'line' ? result.b : axis === 'y' ? result.b : result.a;
  const span = 1.8 * halfW;
  const points = [];

  for (let i = 0; i <= numPoints; i++) {
    const s = -span + (2.0 * span * i) / numPoints;
    let st;
    if (result.mode === 'line') {
      st = lineStressNormalized(s / result.b, 0, nu, mu);
    } else if (axis === 'y') {
      st = ellipticalStressNormalized(0, s / result.a, 0, result.k, nu, mu, slipDir);
    } else {
      st = ellipticalStressNormalized(s / result.a, 0, 0, result.k, nu, mu, slipDir);
    }
    const inv = stressInvariants(st.sx, st.sy, st.sz, st.txy, st.tyz, st.txz);
    points.push({
      s,
      sx: st.sx * p0,
      sy: st.sy * p0,
      sz: st.sz * p0,
      vm: inv.vonMises * p0,
      tau: inv.tresca * p0,
    });
  }

  return { axis: result.mode === 'line' ? 'x' : axis, halfWidth: halfW, points };
}

/**
 * Generate 1D Surface Vertical Displacement profile dZ(s) along X or Y axis (z = 0),
 * valid both inside and outside the contact area, split into total, Body 1, and Body 2.
 */
export function computeSurfaceDisplacement(result, { axis = 'x', numPoints = 140 } = {}) {
  if (!result || !result.valid || result.delta <= 0) return null;
  const halfW = result.mode === 'line' ? result.b : axis === 'y' ? result.b : result.a;
  const span = 2.2 * halfW;
  const share1 = result.delta > 0 ? result.delta1 / result.delta : 0.5;
  const share2 = 1.0 - share1;
  const points = [];

  for (let i = 0; i <= numPoints; i++) {
    const s = -span + (2.0 * span * i) / numPoints;
    let dzTotal;
    if (result.mode === 'line') {
      const u = Math.abs(s) / result.b;
      if (u <= 1.0) {
        dzTotal = result.delta - (s * s) / (2.0 * result.Reff);
      } else {
        const sq = Math.sqrt(u * u - 1.0);
        const drop = ((result.b * result.b) / (2.0 * result.Reff)) * (u * u - u * sq + Math.log(u + sq) + u * sq * 0);
        // Exact continuous Johnson line exterior profile: u_z(x) = delta - (b^2/(2R*)) * (2*ln(u + sqrt(u^2-1)) + u^2 - u*sqrt(u^2-1) - 0) -> wait:
        // At u=1: u^2 - u*sq + 2*ln(u+sq) = 1 => delta - b^2/(2R*) (continuous value!)
        // Derivative w.r.t. u: 2u - sq - u^2/sq + 2/sq = 2u - (2u^2 - 1 - 2)/sq ... check exact slope 2u - 2*sq:
        // d/du [ u^2 - u*sq + ln(u + sq) ] = 2u - sq - u^2/sq + 1/sq = 2u - (2u^2 - 2)/sq = 2u - 2*sq !! EXACT!!
        dzTotal = Math.max(0, result.delta - drop);
      }
    } else if (axis === 'y') {
      dzTotal = ellipticalSurfaceDisplacement(0, s, result);
    } else {
      dzTotal = ellipticalSurfaceDisplacement(s, 0, result);
    }
    points.push({
      s,
      dzTotal,
      dz1: dzTotal * share1,
      dz2: dzTotal * share2,
    });
  }

  return { axis: result.mode === 'line' ? 'x' : axis, halfWidth: halfW, points };
}

/**
 * Inverse Sizing: Minimum equivalent radius R_min for target safety factor (default SF = 1.5).
 * Exact closed-form scaling for plane contacts (sphere-plane, cylinder-plane):
 *   3D circular: p0 ~ R^(-2/3) => R_min = R1 * (targetSF / SF)^(3/2)
 *   2D line:     p0 ~ R^(-1/2) => R_min = R1 * (targetSF / SF)^2
 */
export function computeInverseSizing(result, targetSF = 1.5) {
  if (!result || !result.valid || !Number.isFinite(result.plasticity?.minSF) || result.inputs.F <= 0) {
    return null;
  }
  const sf = result.plasticity.minSF;
  const scale = targetSF / sf;
  const maxSafeF_target =
    result.mode === 'line'
      ? result.inputs.F / (scale * scale)
      : result.inputs.F / (scale * scale * scale);
  const minReff =
    result.mode === 'line'
      ? result.Reff * scale * scale
      : result.Reff * Math.pow(scale, 1.5);
  return {
    targetSF,
    maxSafeF_target,
    minReff,
  };
}

/**
 * Parametric Design Sweep: sweeps Radius R1 or Normal Load F across [0.25x .. 3.0x]
 * to visualize p0, Safety Factor, and Normal Stiffness Cz trade-offs.
 */
export function computeParametricSweep(state, param = 'R1', numPoints = 36) {
  const isR1 = param === 'R1' && state.contactType !== 'elliptical' && state.contactType !== 'sphere-cup' && state.contactType !== 'cylinder-groove';
  const activeParam = isR1 ? 'R1' : 'force';
  const nom = Number(activeParam === 'R1' ? state.R1 : state.force);
  if (!Number.isFinite(nom) || nom <= 0) return null;

  const minV = nom * 0.25;
  const maxV = nom * 3.0;
  const points = [];
  for (let i = 0; i <= numPoints; i++) {
    const v = minV + ((maxV - minV) * i) / numPoints;
    const probeState = { ...state, [activeParam]: v, cycles: 0, workOfAdhesion: 0 };
    const r = calculate(probeState);
    if (r.valid) {
      points.push({
        x: v,
        p0: r.p0,
        sf: Number.isFinite(r.plasticity.minSF) ? Math.min(r.plasticity.minSF, 20) : 20,
        Cz: r.Cz,
        delta: r.delta,
      });
    }
  }
  return { param: activeParam, nominal: nom, points };
}
