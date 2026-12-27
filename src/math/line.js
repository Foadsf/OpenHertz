/**
 * Exact 2D Line (Cylindrical) Hertzian Contact Mechanics Engine.
 *
 * Units convention inside solver (SI):
 * - Radii R1, R2, length L, reference depths D1, D2: mm
 * - Normal force F: N
 * - Young's moduli E1, E2: GPa (1 GPa = 1000 N/mm^2 = 1000 MPa)
 * - Outputs: half-width b [mm], indentation delta [mm], pressures/stresses [MPa],
 *   stiffness Cz [N/mm], elastic energy U [mJ = N*mm].
 *
 * References:
 * - K. L. Johnson, "Contact Mechanics", Cambridge University Press (2003), Ch. 4 & 7.
 * - J. O. Smith and C. K. Liu, "Stresses due to tangential and normal loads on an
 *   elastic solid with application to some contact stress problems", J. Appl. Mech. 20 (1953), 157-166.
 * - I. Green, "Poisson ratio effects and critical values in spherical and cylindrical
 *   Hertzian contacts", Int. J. Appl. Mech. Eng. 10(3) (2005), 451-462.
 */

import { adaptiveSimpson, brentMax, stressInvariants } from './elliptic.js';

/**
 * Exact 2D plane-strain stress tensor at normalized (x = X/b, z = Z/b >= 0)
 * under Hertzian normal pressure p(x) = p0 * sqrt(1 - x^2) and full-slip
 * tangential traction q(x) = mu * p(x) in +x direction (normalized by p0).
 *
 * Uses the exact Muskhelishvili / Smith-Liu complex potential Z(w) = i*(w - sqrt(w^2 - 1)).
 */
export function lineStressNormalized(x, z, nu, mu = 0) {
  if (z < 1e-11) {
    let sxN = 0;
    let szN = 0;
    let txzN = 0;
    let sxT = 0;
    let txzT = 0;
    if (Math.abs(x) <= 1.0) {
      const s = Math.sqrt(Math.max(0, 1.0 - x * x));
      sxN = -s;
      szN = -s;
      sxT = -2.0 * x;
      txzT = -s;
    } else {
      const s = Math.sqrt(x * x - 1.0);
      const sgn = x > 0 ? 1.0 : -1.0;
      sxT = -2.0 * (x - sgn * s);
    }
    const sx = sxN + mu * sxT;
    const sz = szN;
    const txz = txzN + mu * txzT;
    const sy = nu * (sx + sz);
    return { sx, sy, sz, txy: 0, tyz: 0, txz };
  }

  // w = x + i*z, compute sw = sqrt(w^2 - 1) on branch Im(sw) >= 0 (and Re(sw)*x >= 0)
  const w2Re = x * x - z * z - 1.0;
  const w2Im = 2.0 * x * z;
  const mag = Math.hypot(w2Re, w2Im);
  let swRe = Math.sqrt(Math.max(0, 0.5 * (mag + w2Re)));
  let swIm = Math.sqrt(Math.max(0, 0.5 * (mag - w2Re)));
  if (x < 0) swRe = -swRe; // preserves sw ~ +w at infinity with swIm >= 0 for z > 0

  // Z = i*(w - sw) = -(z - swIm) + i*(x - swRe)
  const ZRe = -(z - swIm);
  const ZIm = x - swRe;

  // w / sw = (x + i*z) / (swRe + i*swIm)
  const swMag2 = swRe * swRe + swIm * swIm;
  const qRe = (x * swRe + z * swIm) / swMag2;
  const qIm = (z * swRe - x * swIm) / swMag2;

  // Z' = i*(1 - w/sw) = qIm + i*(1 - qRe)
  const ZpRe = qIm;
  const ZpIm = 1.0 - qRe;

  // Normal load:
  // sxN + szN = -2*ZRe
  // (szN - sxN) + 2i*txzN = 2i*z*Zp = -2*z*ZpIm + 2i*z*ZpRe
  const sumN = -2.0 * ZRe;
  const difNRe = -2.0 * z * ZpIm;
  const difNIm = 2.0 * z * ZpRe;
  const szN = 0.5 * (sumN + difNRe);
  const sxN = 0.5 * (sumN - difNRe);
  const txzN = 0.5 * difNIm;

  // Tangential load (+x traction):
  // sxT + szT = -2*ZIm
  // (szT - sxT) + 2i*txzT = -2i*Z + 2*z*Zp = (2*ZIm + 2*z*ZpRe) + i*(-2*ZRe + 2*z*ZpIm)
  const sumT = -2.0 * ZIm;
  const difTRe = 2.0 * ZIm + 2.0 * z * ZpRe;
  const difTIm = -2.0 * ZRe + 2.0 * z * ZpIm;
  const szT = 0.5 * (sumT + difTRe);
  const sxT = 0.5 * (sumT - difTRe);
  const txzT = 0.5 * difTIm;

  const sx = sxN + mu * sxT;
  const sz = szN + mu * szT;
  const txz = txzN + mu * txzT;
  const sy = nu * (sx + sz);
  return { sx, sy, sz, txy: 0, tyz: 0, txz };
}

/**
 * Exact peak subsurface Tresca shear and von Mises stress along z-axis (normal load, mu = 0)
 * for 2D line contact, valid for any Poisson ratio nu in [0, 0.5].
 */
export function findLinePeakStressesNormal(nu) {
  const evalZ = (zeta) => {
    const r = Math.sqrt(1.0 + zeta * zeta);
    const sz = -1.0 / r;
    const sx = -((1.0 + 2.0 * zeta * zeta) / r - 2.0 * zeta);
    const sy = -2.0 * nu * (r - zeta);
    const tau = 0.5 * Math.max(Math.abs(sx - sy), Math.abs(sy - sz), Math.abs(sz - sx));
    const vm = Math.sqrt(0.5 * ((sx - sy) ** 2 + (sy - sz) ** 2 + (sz - sx) ** 2));
    return { tau, vm };
  };

  // Check both potential subsurface intervals and surface z = 0
  const tauPeak1 = brentMax((z) => evalZ(z).tau, 0, 0.55, 1e-10);
  const tauPeak2 = brentMax((z) => evalZ(z).tau, 0.55, 2.0, 1e-10);
  const tau0 = evalZ(0).tau;
  let tauRatio = tauPeak2.value;
  let zTauRatio = tauPeak2.x;
  if (tauPeak1.value > tauRatio) {
    tauRatio = tauPeak1.value;
    zTauRatio = tauPeak1.x;
  }
  if (tau0 >= tauRatio) {
    tauRatio = tau0;
    zTauRatio = 0;
  }

  const vmPeak = brentMax((z) => evalZ(z).vm, 1e-6, 2.0, 1e-10);
  const vm0 = evalZ(0).vm;
  let vmRatio = vmPeak.value;
  let zVmRatio = vmPeak.x;
  if (vm0 >= vmRatio) {
    vmRatio = vm0;
    zVmRatio = 0;
  }

  return { tauRatio, zTauRatio, vmRatio, zVmRatio };
}

/**
 * Adaptive 2D peak search for line contact under full slip (mu > 0).
 * Searches x/b in [-1.25, 1.25], z/b in [0, 1.1] with coarse scan + local refinement.
 */
export function findLinePeakStressesFullSlip(nu, mu) {
  if (Math.abs(mu) < 1e-12) {
    const p = findLinePeakStressesNormal(nu);
    return {
      vmRatio: p.vmRatio,
      xVmRatio: 0,
      zVmRatio: p.zVmRatio,
      tauRatio: p.tauRatio,
      xTauRatio: 0,
      zTauRatio: p.zTauRatio,
      surfaceMaxTensileRatio: 0,
    };
  }

  let bestVm = { val: 0, x: 0, z: 0 };
  let bestTau = { val: 0, x: 0, z: 0 };

  // Coarse grid (fast: ~41 x 25 = 1025 evaluations, < 0.3 ms)
  const nx = 44;
  const nz = 24;
  for (let ix = 0; ix <= nx; ix++) {
    const x = -1.2 + (2.4 * ix) / nx;
    for (let iz = 0; iz <= nz; iz++) {
      const z = (1.0 * iz) / nz;
      const st = lineStressNormalized(x, z, nu, mu);
      const inv = stressInvariants(st.sx, st.sy, st.sz, 0, 0, st.txz);
      if (inv.vonMises > bestVm.val) bestVm = { val: inv.vonMises, x, z };
      if (inv.tresca > bestTau.val) bestTau = { val: inv.tresca, x, z };
    }
  }

  // Refine around each peak (3 zoom levels)
  function refine(best, key) {
    let cur = { ...best };
    let dx = 2.4 / nx;
    let dz = 1.0 / nz;
    for (let level = 0; level < 3; level++) {
      const x0 = cur.x;
      const z0 = cur.z;
      for (let i = -4; i <= 4; i++) {
        const x = x0 + (i * dx) / 4;
        for (let j = -4; j <= 4; j++) {
          const z = Math.max(0, z0 + (j * dz) / 4);
          const st = lineStressNormalized(x, z, nu, mu);
          const inv = stressInvariants(st.sx, st.sy, st.sz, 0, 0, st.txz);
          if (inv[key] > cur.val) cur = { val: inv[key], x, z };
        }
      }
      dx /= 4;
      dz /= 4;
    }
    return cur;
  }

  bestVm = refine(bestVm, 'vonMises');
  bestTau = refine(bestTau, 'tresca');

  // Exact surface tensile peak at trailing edge x = -sign(mu)
  const xTrail = mu >= 0 ? -1.0 : 1.0;
  const surfSt = lineStressNormalized(xTrail, 0, nu, mu);
  const surfaceMaxTensileRatio = Math.max(0, surfSt.sx);

  return {
    vmRatio: bestVm.val,
    xVmRatio: bestVm.x,
    zVmRatio: bestVm.z,
    tauRatio: bestTau.val,
    xTauRatio: bestTau.x,
    zTauRatio: bestTau.z,
    surfaceMaxTensileRatio,
  };
}

/**
 * Full 2D line contact solver.
 */
export function solveLineContact({
  R1,
  R2,
  L,
  F,
  E1,
  nu1,
  E2,
  nu2,
  D1 = null,
  D2 = null,
  mu = 0,
}) {
  const warnings = [];
  const k1 = Number.isFinite(R1) && R1 !== 0 ? 1.0 / R1 : 0.0;
  const k2 = Number.isFinite(R2) && R2 !== 0 ? 1.0 / R2 : 0.0;
  const kSum = k1 + k2;
  if (kSum <= 0) {
    return { valid: false, error: 'Invalid geometry: combined curvature 1/R1 + 1/R2 must be positive.' };
  }
  if (L <= 0) {
    return { valid: false, error: 'Contact length L must be positive.' };
  }

  const Reff = 1.0 / kSum; // mm
  // Convert E from GPa to MPa (N/mm^2)
  const E1_MPa = E1 * 1000.0;
  const E2_MPa = E2 * 1000.0;
  const theta1 = (1.0 - nu1 * nu1) / E1_MPa; // mm^2/N
  const theta2 = (1.0 - nu2 * nu2) / E2_MPa;
  const invEstar = theta1 + theta2;
  const Estar_MPa = 1.0 / invEstar;
  const Estar_GPa = Estar_MPa / 1000.0;

  if (F <= 0) {
    return {
      valid: true,
      mode: 'line',
      Reff,
      Estar_GPa,
      b: 0,
      contactArea: 0,
      p0: 0,
      pMean: 0,
      delta1: 0,
      delta2: 0,
      delta: 0,
      Cz: 0,
      Cx: null,
      Cy: null,
      energy_mJ: 0,
      body1: { vm: 0, zVm: 0, xVm: 0, tau: 0, zTau: 0, xTau: 0, tensile: 0, orthShear: 0, zOrth: 0 },
      body2: { vm: 0, zVm: 0, xVm: 0, tau: 0, zTau: 0, xTau: 0, tensile: 0, orthShear: 0, zOrth: 0 },
      warnings,
    };
  }

  // Contact half-width b [mm]: b = sqrt((4 * F * Reff) / (pi * L * E*))
  const calcBForF = (force) => Math.sqrt((4.0 * force * Reff) / (Math.PI * L * Estar_MPa));
  const b = calcBForF(F);
  const contactArea = 2.0 * b * L; // mm^2

  // Peak & mean Hertzian pressure [MPa]
  const p0 = (2.0 * F) / (Math.PI * b * L);
  const pMean = F / contactArea;

  // Compression delta using Johnson (2003) eq. (4.30) / (5.16)
  // Default reference depths D1 = |R1| (or 2*Reff for flat plane), D2 = |R2| (or 2*Reff for flat plane)
  const d1Ref = D1 && D1 > 0 ? D1 : Number.isFinite(R1) ? Math.abs(R1) : 2.0 * Reff;
  const d2Ref = D2 && D2 > 0 ? D2 : Number.isFinite(R2) ? Math.abs(R2) : 2.0 * Reff;

  const isCylinder1 = Number.isFinite(R1) && R1 > 0;
  const isCylinder2 = Number.isFinite(R2) && R2 > 0;
  if ((Number.isFinite(R1) && R1 < 0) || (Number.isFinite(R2) && R2 < 0)) {
    warnings.push('Internal (concave) line contact compression is approximate; Johnson finite-depth theory assumes external cylinders.');
  }

  const calcDeltaForF = (force) => {
    if (force <= 0) return { d1: 0, d2: 0, d: 0 };
    const bf = calcBForF(force);
    const term1 = isCylinder1
      ? 2.0 * Math.log(Math.max(1.0001, (4.0 * d1Ref) / bf)) - 1.0
      : 2.0 * Math.log(Math.max(1.0001, (2.0 * d1Ref) / bf)) - nu1 / (1.0 - nu1);
    const term2 = isCylinder2
      ? 2.0 * Math.log(Math.max(1.0001, (4.0 * d2Ref) / bf)) - 1.0
      : 2.0 * Math.log(Math.max(1.0001, (2.0 * d2Ref) / bf)) - nu2 / (1.0 - nu2);
    const d1 = Math.max(0, (force * theta1 * term1) / (Math.PI * L));
    const d2 = Math.max(0, (force * theta2 * term2) / (Math.PI * L));
    return { d1, d2, d: d1 + d2 };
  };

  const { d1: delta1, d2: delta2, d: delta } = calcDeltaForF(F);

  // Local normal stiffness Cz = dF / d(delta) via central finite difference
  const dF = Math.max(1e-6 * F, 1e-9);
  const dPlus = calcDeltaForF(F + dF).d;
  const dMinus = calcDeltaForF(Math.max(1e-12, F - dF)).d;
  const Cz = dPlus > dMinus ? (2.0 * dF) / (dPlus - dMinus) : 0;

  // Elastic strain energy U = integral_0^F F d(delta) = F*delta - integral_0^F delta(f) df [mJ = N*mm]
  const intDelta = adaptiveSimpson((f) => calcDeltaForF(f).d, 0, F, 1e-7, 10);
  const energy_mJ = Math.max(0, F * delta - intDelta);

  if (F > 0 && b > 0) {
    if (d1Ref / b <= 2.5) {
      warnings.push(`Reference depth D1/b = ${(d1Ref / b).toFixed(2)} <= 2.5: Johnson line compression requires D1/b > 2.5.`);
    }
    if (d2Ref / b <= 2.5) {
      warnings.push(`Reference depth D2/b = ${(d2Ref / b).toFixed(2)} <= 2.5: Johnson line compression requires D2/b > 2.5.`);
    }
    if (D1 && D1 > 0 && Number.isFinite(R1) && D1 > Math.abs(R1)) {
      warnings.push(`Reference depth D1 (${D1.toFixed(2)} mm) exceeds cylinder radius |R1| (${Math.abs(R1).toFixed(2)} mm).`);
    }
    if (D2 && D2 > 0 && Number.isFinite(R2) && D2 > Math.abs(R2)) {
      warnings.push(`Reference depth D2 (${D2.toFixed(2)} mm) exceeds cylinder radius |R2| (${Math.abs(R2).toFixed(2)} mm).`);
    }
  }

  const ratio = b / Reff;
  if (ratio > 1.0) {
    warnings.push(`Contact half-width exceeds equivalent radius (b/R* = ${ratio.toFixed(3)} > 1.0): Hertzian half-space model is physically invalid.`);
  } else if (ratio > 0.30) {
    warnings.push(`Very large contact area (b/R* = ${ratio.toFixed(3)} > 0.30): expected Hertzian error > 20%.`);
  } else if (ratio > 0.15) {
    warnings.push(`Large contact area (b/R* = ${ratio.toFixed(3)} > 0.15): expected Hertzian error > 10%.`);
  } else if (ratio > 0.10) {
    warnings.push(`Moderately large contact area (b/R* = ${ratio.toFixed(3)} > 0.10): minor curvature error (< 10%).`);
  }

  // Subsurface stresses (both bodies)
  const p1 = findLinePeakStressesFullSlip(nu1, mu);
  const p2 = findLinePeakStressesFullSlip(nu2, mu);

  // Exact free-rolling orthogonal shear for 2D line contact: tau_zx,max = 0.25 * p0 at x = +/- 0.866025*b, z = 0.5*b
  const orthRatio = 0.25;
  const zOrth = 0.5 * b;

  return {
    valid: true,
    mode: 'line',
    Reff,
    Estar_GPa,
    b,
    a: L / 2.0,
    contactLength: L,
    contactArea,
    p0,
    pMean,
    delta1,
    delta2,
    delta,
    d1Ref,
    d2Ref,
    Cz,
    Cx: null,
    Cy: null,
    energy_mJ,
    body1: {
      vm: p1.vmRatio * p0,
      zVm: p1.zVmRatio * b,
      xVm: p1.xVmRatio * b,
      tau: p1.tauRatio * p0,
      zTau: p1.zTauRatio * b,
      xTau: p1.xTauRatio * b,
      tensile: p1.surfaceMaxTensileRatio * p0,
      orthShear: orthRatio * p0,
      zOrth,
    },
    body2: {
      vm: p2.vmRatio * p0,
      zVm: p2.zVmRatio * b,
      xVm: p2.xVmRatio * b,
      tau: p2.tauRatio * p0,
      zTau: p2.zTauRatio * b,
      xTau: p2.xTauRatio * b,
      tensile: p2.surfaceMaxTensileRatio * p0,
      orthShear: orthRatio * p0,
      zOrth,
    },
    warnings,
  };
}
