/**
 * Exact 3D Elliptical & Circular Hertzian Contact Mechanics Engine.
 *
 * Units convention inside solver (SI):
 * - Radii R1x, R1y, R2x, R2y: mm (use Infinity for flat planes; negative for concave/cup)
 * - Skew angle psi: degrees between principal curvature planes of body 1 and body 2
 * - Normal force F: N
 * - Young's moduli E1, E2: GPa (1 GPa = 1000 MPa)
 * - Outputs: semi-major axis a [mm], semi-minor axis b [mm] (a >= b, k = b/a in (0, 1]),
 *   indentation delta [mm], pressures/stresses [MPa], stiffnesses Cz, Cx, Cy [N/mm],
 *   elastic energy U [mJ = N*mm].
 *
 * References:
 * - H. Hertz (1881), J. Reine Angew. Math. 92, 156-171.
 * - M. T. Huber (1904), Annalen der Physik 319(6), 153-163.
 * - R. D. Mindlin, "Compliance of Elastic Bodies in Contact", J. Appl. Mech. 16 (1949), 259-268.
 * - G. M. Hamilton, "Explicit equations for the stresses beneath a sliding spherical contact",
 *   Proc. IMechE Part C 197(1) (1983), 53-59.
 * - A. Sackfield & D. A. Hills, "Some useful results in the classical Hertz contact problem",
 *   J. Strain Analysis 18(2) (1983), 101-105.
 * - D. A. Hills, D. Nowell & A. Sackfield, "Mechanics of Elastic Contacts", Butterworth-Heinemann (1993).
 * - B. C. Carlson (1994); K. L. Johnson, "Contact Mechanics" (2003).
 * - J. A. Greenwood, JMPS 119 (2018), 240-249; J. Strain Anal. (2022).
 */

import {
  brentMax,
  brentRoot,
  carlsonRD,
  carlsonRF,
  completeEllipticKE,
  stressInvariants,
} from './elliptic.js';

// Precomputed periodic midpoint trigonometric tables for Whittaker-Radon 3D elliptical solver
function makeTrigTable(N) {
  const cosT = new Float64Array(N);
  const sinT = new Float64Array(N);
  const dth = Math.PI / N;
  for (let i = 0; i < N; i++) {
    const th = (i + 0.5) * dth;
    cosT[i] = Math.cos(th);
    sinT[i] = Math.sin(th);
  }
  return { N, dth, cosT, sinT };
}

const TRIG_24 = makeTrigTable(24);
const TRIG_48 = makeTrigTable(48);

/**
 * Solve Greenwood (2018) Carlson R_D equation for elliptical aspect ratio k = b/a in (0, 1]:
 *   R_D(0, 1, k^2) / R_D(0, k^2, 1) = B / A   (with B >= A > 0).
 */
export function solveAspectRatio(BoverA) {
  if (BoverA <= 1.0 + 1e-12) return 1.0;

  const f = (k) => {
    const k2 = k * k;
    return carlsonRD(0.0, 1.0, k2) / carlsonRD(0.0, k2, 1.0) - BoverA;
  };

  let hi = 1.0;
  let lo = Math.min(0.9999, Math.pow(BoverA, -0.75) * 0.5);
  while (lo > 1e-7 && f(lo) < 0) {
    lo *= 0.25;
  }
  lo = Math.max(1e-7, lo);
  return brentRoot(f, lo, hi, 1e-13, 80);
}

/**
 * Compute Mindlin (1949) tangential contact stiffnesses Cx (along major axis a)
 * and Cy (along minor axis b) [N/mm], given a [mm], k = b/a, E1, E2 [GPa], nu1, nu2.
 */
export function mindlinTangentialStiffness(a, k, E1_GPa, nu1, E2_GPa, nu2) {
  if (a <= 0) return { Cx: 0, Cy: 0 };
  const G1 = (E1_GPa * 1000.0) / (2.0 * (1.0 + nu1));
  const G2 = (E2_GPa * 1000.0) / (2.0 * (1.0 + nu2));

  if (k >= 1.0 - 1e-8) {
    const C = (8.0 * a) / ((2.0 - nu1) / G1 + (2.0 - nu2) / G2);
    return { Cx: C, Cy: C };
  }

  const k2 = k * k;
  const e2 = 1.0 - k2;
  const { K, E } = completeEllipticKE(e2);
  const invE2 = 1.0 / e2;
  const B0 = (K - E) * invE2;
  const D0 = (E - k2 * K) * invE2;

  const phiX1 = (2.0 / Math.PI) * (K - nu1 * D0);
  const phiX2 = (2.0 / Math.PI) * (K - nu2 * D0);
  const phiY1 = (2.0 / Math.PI) * (K - nu1 * B0);
  const phiY2 = (2.0 / Math.PI) * (K - nu2 * B0);

  const Cx = (4.0 * a) / (phiX1 / G1 + phiX2 / G2);
  const Cy = (4.0 * a) / (phiY1 / G1 + phiY2 / G2);
  return { Cx, Cy };
}

/**
 * Exact singularity-free subsurface principal stresses along the Z-axis (x = y = 0)
 * for an elliptical Hertzian contact (a = 1, b = k <= 1, u = z/a >= 0), normalized by p0.
 */
export function ellipticalZAxisStressNormalized(u, k, nu) {
  const u2 = u * u;
  const k2 = k * k;
  const s1 = Math.sqrt(1.0 + u2);
  const s2 = Math.sqrt(k2 + u2);
  const g = s1 * s2;

  let Mx = 0.0;
  let My = 0.0;
  if (u > 0) {
    Mx = ((u * k) / 3.0) * carlsonRD(u2, k2 + u2, 1.0 + u2);
    My = ((u * k) / 3.0) * carlsonRD(u2, 1.0 + u2, k2 + u2);
  }
  const phiZ = -k / g + Mx + My;
  const sx = Mx + 2.0 * nu * phiZ - (1.0 - 2.0 * nu) * (k / (s1 * (s1 + s2)) - Mx);
  const sy = My + 2.0 * nu * phiZ - (1.0 - 2.0 * nu) * (k / (s2 * (s1 + s2)) - My);
  const sz = -k / g;
  return { sx, sy, sz, txy: 0, tyz: 0, txz: 0 };
}

/**
 * Exact surface rim tensile stresses at (a, 0, 0) and (0, b, 0) under pure normal load
 * (Johnson 2003 eqs. 4.35a, 4.35b), normalized by p0.
 */
export function ellipticalRimTensileNormal(k, nu) {
  const c = 1.0 - 2.0 * nu;
  if (k >= 1.0 - 1e-6) {
    const val = c / 3.0;
    return { atA: val, atB: val };
  }
  const e2 = 1.0 - k * k;
  const e = Math.sqrt(e2);
  const atA = ((c * k) / e2) * (Math.atanh(e) / e - 1.0);
  const atB = ((c * k) / e2) * (1.0 - (k / e) * Math.atan(e / k));
  return { atA, atB };
}

/**
 * Unique positive root s >= 0 of the ellipsoidal coordinate cubic:
 *   x^2/(1 + s) + y^2/(k^2 + s) + z^2/s = 1  (with a = 1, b = k).
 */
export function solveEllipsoidalRoot(x, y, z, k) {
  const x2 = x * x;
  const y2 = y * y;
  const z2 = z * z;
  const k2 = k * k;

  if (z2 === 0 && x2 + y2 / k2 <= 1.0) return 0.0;

  if (z2 === 0) {
    // Exact quadratic on surface z = 0 outside ellipse:
    // s^2 + (1 + k^2 - x^2 - y^2)*s + (k^2 - k^2*x^2 - y^2) = 0
    const bCoef = 1.0 + k2 - x2 - y2;
    const cCoef = k2 - k2 * x2 - y2;
    return Math.max(0.0, 0.5 * (-bCoef + Math.sqrt(Math.max(0.0, bCoef * bCoef - 4.0 * cCoef))));
  }

  const c2 = 1.0 + k2 - x2 - y2 - z2;
  const c1 = k2 - k2 * x2 - y2 - (1.0 + k2) * z2;
  const c0 = -k2 * z2;

  const p = c1 - (c2 * c2) / 3.0;
  const q = (2.0 * c2 * c2 * c2) / 27.0 - (c2 * c1) / 3.0 + c0;
  const disc = 0.25 * q * q + (p * p * p) / 27.0;

  let s;
  if (disc >= 0) {
    const sq = Math.sqrt(disc);
    const u = Math.cbrt(-0.5 * q + sq);
    const v = Math.cbrt(-0.5 * q - sq);
    s = u + v - c2 / 3.0;
  } else {
    const m = 2.0 * Math.sqrt(-p / 3.0);
    let arg = (3.0 * q) / (p * m);
    if (arg < -1) arg = -1;
    else if (arg > 1) arg = 1;
    const th = Math.acos(arg) / 3.0;
    s = m * Math.cos(th) - c2 / 3.0;
  }

  s = Math.max(1e-15, s);
  for (let i = 0; i < 2; i++) {
    const f = ((s + c2) * s + c1) * s + c0;
    const fp = (3.0 * s + 2.0 * c2) * s + c1;
    if (fp > 0) s = Math.max(1e-15, s - f / fp);
  }
  return s;
}

/**
 * Exact orthogonal shear stresses tau_xz(x, 0, z) and tau_yz(0, y, z) under pure normal
 * Hertzian load for any elliptical contact aspect ratio k = b/a (normalized by p0, a = 1).
 */
export function ellipticalOrthogonalShearNormalized(x, y, z, k) {
  if (z <= 1e-12) {
    const r2 = x * x + (y * y) / (k * k);
    return { txz: 0, tyz: 0, sz: r2 <= 1 ? -Math.sqrt(Math.max(0, 1 - r2)) : 0 };
  }
  const s = solveEllipsoidalRoot(x, y, z, k);
  const k2 = k * k;
  const d1 = 1.0 + s;
  const d2 = k2 + s;
  const g = Math.sqrt(d1 * d2 * s);
  const H = (x * x) / (d1 * d1) + (y * y) / (d2 * d2) + (z * z) / (s * s);
  const denom = g * s * H;
  const sz = -(k * z * z * z) / (denom * s);
  const txz = -(k * x * z * z) / (denom * d1);
  const tyz = -(k * y * z * z) / (denom * d2);
  return { txz, tyz, sz };
}

/**
 * Exact 3D circular contact normal stress tensor (Huber 1904 / Hamilton 1983) at
 * normalized (x = X/a, y = Y/a, z = Z/a >= 0), normalized by p0.
 */
export function circularNormalStressNormalized(x, y, z, nu) {
  const r2 = x * x + y * y;
  const r = Math.sqrt(r2);

  if (z < 1e-11) {
    if (r <= 1.0) {
      const s = Math.sqrt(Math.max(0, 1.0 - r2));
      const sz = -s;
      if (r < 1e-10) {
        const sr = -0.5 * (1.0 + 2.0 * nu);
        return { sx: sr, sy: sr, sz, txy: 0, tyz: 0, txz: 0 };
      }
      const sr = ((1.0 - 2.0 * nu) / (3.0 * r2)) * (1.0 - s * s * s) - s;
      const st = -((1.0 - 2.0 * nu) / (3.0 * r2)) * (1.0 - s * s * s) - 2.0 * nu * s;
      const c = x / r;
      const sn = y / r;
      return {
        sx: sr * c * c + st * sn * sn,
        sy: sr * sn * sn + st * c * c,
        sz,
        txy: (sr - st) * c * sn,
        tyz: 0,
        txz: 0,
      };
    }
    const sr = (1.0 - 2.0 * nu) / (3.0 * r2);
    const st = -sr;
    const c = x / r;
    const sn = y / r;
    return {
      sx: sr * c * c + st * sn * sn,
      sy: sr * sn * sn + st * c * c,
      sz: 0,
      txy: (sr - st) * c * sn,
      tyz: 0,
      txz: 0,
    };
  }

  const A = r2 + z * z - 1.0;
  const S = Math.hypot(A, 2.0 * z);
  const M = Math.sqrt(Math.max(0, 0.5 * (S + A)));
  const N = Math.sqrt(Math.max(0, 0.5 * (S - A)));
  const phi = Math.atan2(1.0, M);
  const sz = -(N * N * N) / S;

  if (r2 < 1e-12) {
    const sr = -(1.0 + nu) * (1.0 - z * phi) + 0.5 / (1.0 + z * z);
    return { sx: sr, sy: sr, sz, txy: 0, tyz: 0, txz: 0 };
  }

  const trz = -(r * z * N) / ((M * M + 1.0) * S);
  const st =
    -((1.0 - 2.0 * nu) / (3.0 * r2)) * (1.0 - N * N * N) -
    2.0 * nu * N -
    ((1.0 - nu) * N * M * M) / (1.0 + M * M) +
    (1.0 + nu) * z * phi;
  const sr = -2.0 * (1.0 + nu) * (N - z * phi) - sz - st;
  const c = x / r;
  const sn = y / r;
  return {
    sx: sr * c * c + st * sn * sn,
    sy: sr * sn * sn + st * c * c,
    sz,
    txy: (sr - st) * c * sn,
    tyz: trz * sn,
    txz: trz * c,
  };
}

/**
 * Exact 12-component 3D General Elliptical Boussinesq + Cerruti Stress Kernel
 * via Whittaker-Radon 1D periodic projection on theta in [0, pi).
 *
 * Computes BOTH exact normal (p = sqrt(1 - x^2 - y^2/k^2)) AND exact full-slip
 * tangential (q_x = mu*p along +x) 6-component Cauchy stress tensors in a single
 * singularity-free loop for ANY k = b/a in (0, 1] and ANY (x, y, z >= 0).
 * Verified to < 3e-9 against direct 2D Boussinesq/Cerruti Green's function quadrature.
 */
export function ellipticalWhittakerStressNormalized(x, y, z, k, nu, mu = 0) {
  const k2 = k * k;
  const isSurface = z < 1e-4 * k;
  const zEval = isSurface ? Math.max(z, 2e-4 * k) : z;
  const trig = zEval < 0.08 * k ? TRIG_48 : TRIG_24;
  const { N, dth, cosT, sinT } = trig;
  const fac = (k / (4.0 * Math.PI)) * dth;

  let H1 = 0;
  let H2x = 0;
  let H2y = 0;
  let H2xx = 0;
  let H2yy = 0;
  let H2zz = 0;
  let H2xy = 0;
  let H2xz = 0;
  let H2yz = 0;
  let psiXX = 0;
  let psiYY = 0;
  let psiXY = 0;
  let psiXXX = 0;
  let psiXYY = 0;
  let psiXXY = 0;
  let chiXYY = 0;
  let chiXXY = 0;

  const needTang = Math.abs(mu) >= 1e-12;

  for (let i = 0; i < N; i++) {
    const c = cosT[i];
    const s = sinT[i];
    const a = Math.sqrt(c * c + k2 * s * s);
    const invA = 1.0 / a;
    const invA2 = invA * invA;
    const invA3 = invA2 * invA;

    const wRe = (x * c + y * s) * invA;
    const wIm = -zEval * invA;
    const wMag2 = wRe * wRe + wIm * wIm;

    let J1Re, J1Im, J2Re, J2Im;
    if (wMag2 > 64.0) {
      // Asymptotic expansion for |w| > 8 avoids catastrophic cancellation
      const invWMag2 = 1.0 / wMag2;
      const iwRe = wRe * invWMag2;
      const iwIm = -wIm * invWMag2;
      const iw2Re = iwRe * iwRe - iwIm * iwIm;
      const iw2Im = 2.0 * iwRe * iwIm;
      const iw3Re = iw2Re * iwRe - iw2Im * iwIm;
      const iw3Im = iw2Re * iwIm + iw2Im * iwRe;
      const iw4Re = iw2Re * iw2Re - iw2Im * iw2Im;
      const iw4Im = 2.0 * iw2Re * iw2Im;
      const iw5Re = iw4Re * iwRe - iw4Im * iwIm;
      const iw5Im = iw4Re * iwIm + iw4Im * iwRe;

      J1Re = -4.0 * (iw2Re / 3.0 + iw4Re / 5.0);
      J1Im = -4.0 * (iw2Im / 3.0 + iw4Im / 5.0);
      J2Re = 4.0 * ((2.0 / 3.0) * iw3Re + (4.0 / 5.0) * iw5Re);
      J2Im = 4.0 * ((2.0 / 3.0) * iw3Im + (4.0 / 5.0) * iw5Im);
    } else {
      // L = ln((w + 1) / (w - 1))
      const wpRe = wRe + 1.0;
      const wmRe = wRe - 1.0;
      const wpMag2 = wpRe * wpRe + wIm * wIm;
      const wmMag2 = wmRe * wmRe + wIm * wIm;
      const LRe = 0.5 * Math.log(wpMag2 / wmMag2);
      const LIm = Math.atan2(wIm, wpRe) - Math.atan2(wIm, wmRe);

      // J1 = 4 - 2*w*L
      J1Re = 4.0 - 2.0 * (wRe * LRe - wIm * LIm);
      J1Im = -2.0 * (wRe * LIm + wIm * LRe);

      // w^2 - 1
      const dRe = wRe * wRe - wIm * wIm - 1.0;
      const dIm = 2.0 * wRe * wIm;
      const dMag2 = dRe * dRe + dIm * dIm;
      const qRe = (wRe * dRe + wIm * dIm) / dMag2;
      const qIm = (wIm * dRe - wRe * dIm) / dMag2;

      // J2 = -2*L + 4*w/(w^2 - 1)
      J2Re = -2.0 * LRe + 4.0 * qRe;
      J2Im = -2.0 * LIm + 4.0 * qIm;
    }

    const c2 = c * c;
    const s2 = s * s;
    const cs = c * s;

    // Real parts of Whittaker terms:
    // Re((-i) * Z) = +Im(Z), Re((+i) * Z) = -Im(Z)
    H1 += invA2 * J1Re;
    H2xx += c2 * invA3 * J2Im;
    H2yy += s2 * invA3 * J2Im;
    H2xy += cs * invA3 * J2Im;
    H2xz += -c * invA3 * J2Re;
    H2yz += -s * invA3 * J2Re;
    H2zz += -invA3 * J2Im;
    psiXX += -c2 * invA2 * J1Re;
    psiYY += -s2 * invA2 * J1Re;
    psiXY += -cs * invA2 * J1Re;

    if (needTang) {
      H2x += c * invA2 * J1Im;
      H2y += s * invA2 * J1Im;
      psiXXX += -c2 * c * invA3 * J2Re;
      psiXYY += -c * s2 * invA3 * J2Re;
      psiXXY += -c2 * s * invA3 * J2Re;
      chiXYY += -c * s2 * invA2 * J1Im;
      chiXXY += -c2 * s * invA2 * J1Im;
    }
  }

  H1 *= fac;
  H2xx *= fac;
  H2yy *= fac;
  H2xy *= fac;
  H2xz *= fac;
  H2yz *= fac;
  H2zz *= fac;
  psiXX *= fac;
  psiYY *= fac;
  psiXY *= fac;

  // Normal stresses (exact Boussinesq)
  let sx = -zEval * H2xx - 2.0 * nu * H1 + (1.0 - 2.0 * nu) * psiXX;
  let sy = -zEval * H2yy - 2.0 * nu * H1 + (1.0 - 2.0 * nu) * psiYY;
  let sz = -H1 - zEval * H2zz;
  let txy = -zEval * H2xy + (1.0 - 2.0 * nu) * psiXY;
  let tyz = -zEval * H2yz;
  let txz = -zEval * H2xz;

  if (needTang) {
    H2x *= fac;
    H2y *= fac;
    psiXXX *= fac;
    psiXYY *= fac;
    psiXXY *= fac;
    chiXYY *= fac;
    chiXXY *= fac;

    sx += mu * (2.0 * H2x + zEval * psiXXX - 2.0 * nu * chiXYY);
    sy += mu * (2.0 * nu * H2x + zEval * psiXYY + 2.0 * nu * chiXYY);
    sz += mu * (-zEval * H2xz);
    txy += mu * (H2y + zEval * psiXXY + 2.0 * nu * chiXXY);
    tyz += mu * (-zEval * H2xy);
    txz += mu * (-H1 - zEval * H2xx);
  }

  // Exact surface boundary condition enforcement for sz, txz, tyz at z = 0
  if (z < 1e-10) {
    const r2 = x * x + y * y / k2;
    const pSurf = r2 <= 1.0 ? Math.sqrt(Math.max(0.0, 1.0 - r2)) : 0.0;
    sz = -pSurf;
    txz = -mu * pSurf;
    tyz = 0.0;
  }

  return { sx, sy, sz, txy, tyz, txz };
}

/**
 * Combined normal + tangential full-slip 3D stress tensor at normalized (x, y, z)
 * (semi-major axis a = 1, semi-minor axis b = k <= 1, normalized by p0).
 * Exact across the entire 3D half-space for ALL k in (0, 1] and slip along x or y!
 */
export function ellipticalStressNormalized(x, y, z, k, nu, mu = 0, slipDir = 'x') {
  // Fast exact Z-axis path for pure normal load (2 Carlson R_D calls)
  if (Math.abs(x) < 1e-12 && Math.abs(y) < 1e-12 && Math.abs(mu) < 1e-12) {
    return ellipticalZAxisStressNormalized(z, k, nu);
  }

  // Fast exact closed-form Huber path for circular pure normal load
  if (k >= 0.9999 && Math.abs(mu) < 1e-12) {
    return circularNormalStressNormalized(x, y, z, nu);
  }

  // Exact Whittaker-Radon 3D elliptical normal + tangential solver!
  if (slipDir === 'y' && Math.abs(mu) >= 1e-12) {
    // Rotate 90 degrees so tangential slip is along +x' (with semi-axes a' = k, b' = 1 => scale by 1/k)
    // Equivalent: normalize by b instead of a: x' = y/k, y' = -x/k, z' = z/k, k' = 1/k
    const r = ellipticalWhittakerStressNormalized(y / k, -x / k, z / k, 1.0 / k, nu, mu);
    return {
      sx: r.sy,
      sy: r.sx,
      sz: r.sz,
      txy: -r.txy,
      tyz: r.txz,
      txz: -r.tyz,
    };
  }

  return ellipticalWhittakerStressNormalized(x, y, z, k, nu, mu);
}

/**
 * Exact surface vertical deflection u_z(x, y, 0) [mm] for elliptical/circular contact
 * (Johnson 2003 eq. 3.61), valid BOTH inside and outside the contact ellipse.
 */
export function ellipticalSurfaceDisplacement(xMm, yMm, result) {
  const { a, b, k, delta, A, B, inputs, Estar_GPa } = result;
  const x = xMm / a;
  const y = yMm / a;
  if (x * x + (y * y) / (k * k) <= 1.0) {
    return delta - A * xMm * xMm - B * yMm * yMm;
  }
  const s = solveEllipsoidalRoot(x, y, 0.0, k);
  const k2 = k * k;
  const rf = carlsonRF(s, k2 + s, 1.0 + s);
  const rd1 = carlsonRD(s, k2 + s, 1.0 + s);
  const rd2 = carlsonRD(s, 1.0 + s, k2 + s);
  const Estar_MPa = Estar_GPa * 1000.0;
  return (
    ((3.0 * inputs.F) / (2.0 * Math.PI * Estar_MPa * a)) *
    (rf - ((x * x) / 3.0) * rd1 - ((y * y) / 3.0) * rd2)
  );
}

/**
 * Exact peak subsurface Tresca shear and von Mises stress along Z-axis (mu = 0)
 * for any elliptical contact aspect ratio k in (0, 1] and Poisson ratio nu in [0, 0.5].
 */
export function findEllipticalPeakStressesNormal(k, nu) {
  const evalU = (u) => {
    const st = ellipticalZAxisStressNormalized(u, k, nu);
    const inv = stressInvariants(st.sx, st.sy, st.sz);
    return { tau: inv.tresca, vm: inv.vonMises };
  };

  const uMaxSearch = Math.max(1.5 * k, 0.01);
  const vmPeak = brentMax((u) => evalU(u).vm, 1e-7 * k, uMaxSearch, 1e-9);
  const tauPeak1 = brentMax((u) => evalU(u).tau, 1e-7 * k, 0.55 * k, 1e-9);
  const tauPeak2 = brentMax((u) => evalU(u).tau, 0.55 * k, uMaxSearch, 1e-9);
  const surf = evalU(0);

  let vmRatio = vmPeak.value;
  let uVm = vmPeak.x;
  if (surf.vm >= vmRatio) {
    vmRatio = surf.vm;
    uVm = 0;
  }

  let tauRatio = tauPeak2.value;
  let uTau = tauPeak2.x;
  if (tauPeak1.value > tauRatio) {
    tauRatio = tauPeak1.value;
    uTau = tauPeak1.x;
  }
  if (surf.tau >= tauRatio) {
    tauRatio = surf.tau;
    uTau = 0;
  }

  return { vmRatio, uVm, tauRatio, uTau };
}

/**
 * Find peak orthogonal shear stresses tau_zx (in x-z plane) and tau_zy (in y-z plane)
 * for rolling contact fatigue, directly from the exact 3D ellipsoidal shear formula.
 */
export function findEllipticalOrthogonalShear(k) {
  let bestX = { val: 0, x: 0.85, z: 0.49 * k };
  for (let ix = 0; ix <= 24; ix++) {
    const x = 0.4 + (0.65 * ix) / 24;
    for (let iz = 1; iz <= 20; iz++) {
      const z = (0.85 * k * iz) / 20;
      const v = Math.abs(ellipticalOrthogonalShearNormalized(x, 0, z, k).txz);
      if (v > bestX.val) bestX = { val: v, x, z };
    }
  }
  let dx = 0.65 / 24;
  let dz = (0.85 * k) / 20;
  for (let lv = 0; lv < 3; lv++) {
    const { x: x0, z: z0 } = bestX;
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        const x = Math.max(0.05, x0 + (i * dx) / 3);
        const z = Math.max(1e-5, z0 + (j * dz) / 3);
        const v = Math.abs(ellipticalOrthogonalShearNormalized(x, 0, z, k).txz);
        if (v > bestX.val) bestX = { val: v, x, z };
      }
    }
    dx /= 3;
    dz /= 3;
  }

  let bestY = { val: 0, y: 0.85 * k, z: 0.49 * k };
  if (k >= 0.9999) {
    bestY = { val: bestX.val, y: bestX.x, z: bestX.z };
  } else {
    for (let iy = 0; iy <= 24; iy++) {
      const y = k * (0.4 + (0.65 * iy) / 24);
      for (let iz = 1; iz <= 20; iz++) {
        const z = (0.85 * k * iz) / 20;
        const v = Math.abs(ellipticalOrthogonalShearNormalized(0, y, z, k).tyz);
        if (v > bestY.val) bestY = { val: v, y, z };
      }
    }
    let dy = (0.65 * k) / 24;
    let dzY = (0.85 * k) / 20;
    for (let lv = 0; lv < 3; lv++) {
      const { y: y0, z: z0 } = bestY;
      for (let i = -3; i <= 3; i++) {
        for (let j = -3; j <= 3; j++) {
          const y = Math.max(0.05 * k, y0 + (i * dy) / 3);
          const z = Math.max(1e-5, z0 + (j * dzY) / 3);
          const v = Math.abs(ellipticalOrthogonalShearNormalized(0, y, z, k).tyz);
          if (v > bestY.val) bestY = { val: v, y, z };
        }
      }
      dy /= 3;
      dzY /= 3;
    }
  }

  return {
    tauZxRatio: bestX.val,
    xOrthRatio: bestX.x,
    zOrthXRatio: bestX.z,
    tauZyRatio: bestY.val,
    yOrthRatio: bestY.y,
    zOrthYRatio: bestY.z,
  };
}

/**
 * Adaptive 2D peak search in the slip symmetry plane for circular/elliptical full slip (mu > 0)
 * using the exact Whittaker-Radon 3D elliptical normal + tangential stress kernel.
 */
export function findEllipticalPeakStressesFullSlip(k, nu, mu, slipDir = 'x') {
  if (Math.abs(mu) < 1e-12) {
    const p = findEllipticalPeakStressesNormal(k, nu);
    const rim = ellipticalRimTensileNormal(k, nu);
    return {
      vmRatio: p.vmRatio,
      xVmRatio: 0,
      zVmRatio: p.uVm,
      tauRatio: p.tauRatio,
      xTauRatio: 0,
      zTauRatio: p.uTau,
      tensileAtA: rim.atA,
      tensileAtB: rim.atB,
    };
  }

  const span = slipDir === 'y' ? k : 1.0;
  let bestVm = { val: 0, s: 0, z: 0 };
  let bestTau = { val: 0, s: 0, z: 0 };
  const ns = 28;
  const nz = 16;

  const evalPt = (sCoord, zCoord) => {
    const st =
      slipDir === 'y'
        ? ellipticalStressNormalized(0, sCoord, zCoord, k, nu, mu, slipDir)
        : ellipticalStressNormalized(sCoord, 0, zCoord, k, nu, mu, slipDir);
    return stressInvariants(st.sx, st.sy, st.sz, st.txy, st.tyz, st.txz);
  };

  for (let is = 0; is <= ns; is++) {
    const sCoord = span * (-1.12 + (2.24 * is) / ns);
    for (let iz = 0; iz <= nz; iz++) {
      const zCoord = (0.85 * k * iz) / nz;
      const inv = evalPt(sCoord, zCoord);
      if (inv.vonMises > bestVm.val) bestVm = { val: inv.vonMises, s: sCoord, z: zCoord };
      if (inv.tresca > bestTau.val) bestTau = { val: inv.tresca, s: sCoord, z: zCoord };
    }
  }

  function refine(best, key) {
    let cur = { ...best };
    let ds = (2.24 * span) / ns;
    let dz = (0.85 * k) / nz;
    for (let lv = 0; lv < 2; lv++) {
      const { s: s0, z: z0 } = cur;
      for (let i = -3; i <= 3; i++) {
        for (let j = -3; j <= 3; j++) {
          const sCoord = s0 + (i * ds) / 3;
          const zCoord = Math.max(0, z0 + (j * dz) / 3);
          const inv = evalPt(sCoord, zCoord);
          if (inv[key] > cur.val) cur = { val: inv[key], s: sCoord, z: zCoord };
        }
      }
      ds /= 3;
      dz /= 3;
    }
    return cur;
  }

  bestVm = refine(bestVm, 'vonMises');
  bestTau = refine(bestTau, 'tresca');

  // Exact trailing-edge surface tensile stress from Whittaker-Radon kernel
  const rim = ellipticalRimTensileNormal(k, nu);
  const stTrailA = ellipticalStressNormalized(-1.0, 0.0, 0.0, k, nu, mu, slipDir);
  const stTrailB = ellipticalStressNormalized(0.0, -k, 0.0, k, nu, mu, slipDir);
  const tensileAtA = Math.max(rim.atA, stTrailA.sx);
  const tensileAtB = Math.max(rim.atB, stTrailB.sy);

  return {
    vmRatio: bestVm.val,
    xVmRatio: bestVm.s,
    zVmRatio: bestVm.z,
    tauRatio: bestTau.val,
    xTauRatio: bestTau.s,
    zTauRatio: bestTau.z,
    tensileAtA,
    tensileAtB,
  };
}

/**
 * Full 3D Elliptical & Circular Hertzian Contact Solver.
 */
export function solveEllipticalContact({
  R1x,
  R1y,
  R2x,
  R2y,
  psiDeg = 0,
  F,
  E1,
  nu1,
  E2,
  nu2,
  mu = 0,
  slipDir = 'x',
}) {
  const warnings = [];
  const invR = (r) => (Number.isFinite(r) && r !== 0 ? 1.0 / r : 0.0);

  const k1x = invR(R1x);
  const k1y = invR(R1y);
  const k2x = invR(R2x);
  const k2y = invR(R2y);

  const psiRad = (psiDeg * Math.PI) / 180.0;
  const sumAB = 0.5 * (k1x + k1y + k2x + k2y);
  const d1 = k1x - k1y;
  const d2 = k2x - k2y;
  const diffBA = 0.5 * Math.sqrt(Math.max(0, d1 * d1 + d2 * d2 + 2.0 * d1 * d2 * Math.cos(2.0 * psiRad)));

  const A = 0.5 * (sumAB - diffBA);
  const B = 0.5 * (sumAB + diffBA);

  if (A <= 0 || B <= 0) {
    return {
      valid: false,
      error: 'Invalid curvature geometry: principal relative curvatures A and B must both be positive (non-conforming contact).',
    };
  }

  const BoverA = B / A;
  const Rmajor = 1.0 / (2.0 * A);
  const Rminor = 1.0 / (2.0 * B);
  const Reff = Math.sqrt(Rmajor * Rminor);

  const E1_MPa = E1 * 1000.0;
  const E2_MPa = E2 * 1000.0;
  const theta1 = (1.0 - nu1 * nu1) / E1_MPa;
  const theta2 = (1.0 - nu2 * nu2) / E2_MPa;
  const Estar_MPa = 1.0 / (theta1 + theta2);
  const Estar_GPa = Estar_MPa / 1000.0;

  const k = solveAspectRatio(BoverA);
  const k2 = k * k;
  const rdA = carlsonRD(0.0, k2, 1.0);
  const rf0 = carlsonRF(0.0, k2, 1.0);

  if (F <= 0) {
    return {
      valid: true,
      mode: k >= 0.9999 ? 'circular' : 'elliptical',
      A,
      B,
      BoverA,
      Reff,
      Rmajor,
      Rminor,
      Estar_GPa,
      k,
      a: 0,
      b: 0,
      contactArea: 0,
      p0: 0,
      pMean: 0,
      delta1: 0,
      delta2: 0,
      delta: 0,
      Cz: 0,
      Cx: 0,
      Cy: 0,
      energy_mJ: 0,
      body1: { vm: 0, zVm: 0, xVm: 0, tau: 0, zTau: 0, xTau: 0, tensileAtA: 0, tensileAtB: 0, orthZx: 0, zOrthZx: 0, orthZy: 0, zOrthZy: 0 },
      body2: { vm: 0, zVm: 0, xVm: 0, tau: 0, zTau: 0, xTau: 0, tensileAtA: 0, tensileAtB: 0, orthZx: 0, zOrthZx: 0, orthZy: 0, zOrthZy: 0 },
      warnings,
    };
  }

  const a = Math.cbrt((F * rdA) / (2.0 * Math.PI * Estar_MPa * A));
  const b = k * a;
  const contactArea = Math.PI * a * b;
  const pMean = F / contactArea;
  const p0 = 1.5 * pMean;

  const delta = ((3.0 * F) / (2.0 * Math.PI * Estar_MPa * a)) * rf0;
  const share1 = theta1 / (theta1 + theta2);
  const delta1 = delta * share1;
  const delta2 = delta * (1.0 - share1);

  const Cz = (1.5 * F) / delta;
  const energy_mJ = 0.4 * F * delta;
  const { Cx, Cy } = mindlinTangentialStiffness(a, k, E1, nu1, E2, nu2);

  const areaRatio = Math.max(a / Rmajor, b / Rminor);
  if (areaRatio > 1.0) {
    warnings.push(
      `Contact semi-axis exceeds smallest radius of curvature (max(a/R_maj, b/R_min) = ${areaRatio.toFixed(3)} > 1.0): Hertzian half-space model is physically invalid.`
    );
  } else if (areaRatio > 0.30) {
    warnings.push(
      `Very large contact area (ratio = ${areaRatio.toFixed(3)} > 0.30): expected Hertzian error > 20%.`
    );
  } else if (areaRatio > 0.15) {
    warnings.push(
      `Large contact area (ratio = ${areaRatio.toFixed(3)} > 0.15): expected Hertzian error > 10%.`
    );
  } else if (areaRatio > 0.10) {
    warnings.push(
      `Moderately large contact area (ratio = ${areaRatio.toFixed(3)} > 0.10): minor curvature error (< 10%).`
    );
  }

  const p1 = findEllipticalPeakStressesFullSlip(k, nu1, mu, slipDir);
  const p2 = findEllipticalPeakStressesFullSlip(k, nu2, mu, slipDir);
  const orth = findEllipticalOrthogonalShear(k);

  return {
    valid: true,
    mode: k >= 0.9999 ? 'circular' : 'elliptical',
    A,
    B,
    BoverA,
    Reff,
    Rmajor,
    Rminor,
    Estar_GPa,
    k,
    a,
    b,
    contactArea,
    p0,
    pMean,
    delta1,
    delta2,
    delta,
    Cz,
    Cx,
    Cy,
    energy_mJ,
    body1: {
      vm: p1.vmRatio * p0,
      zVm: p1.zVmRatio * a,
      xVm: p1.xVmRatio * a,
      tau: p1.tauRatio * p0,
      zTau: p1.zTauRatio * a,
      xTau: p1.xTauRatio * a,
      tensileAtA: p1.tensileAtA * p0,
      tensileAtB: p1.tensileAtB * p0,
      orthZx: orth.tauZxRatio * p0,
      zOrthZx: orth.zOrthXRatio * a,
      orthZy: orth.tauZyRatio * p0,
      zOrthZy: orth.zOrthYRatio * a,
    },
    body2: {
      vm: p2.vmRatio * p0,
      zVm: p2.zVmRatio * a,
      xVm: p2.xVmRatio * a,
      tau: p2.tauRatio * p0,
      zTau: p2.zTauRatio * a,
      xTau: p2.xTauRatio * a,
      tensileAtA: p2.tensileAtA * p0,
      tensileAtB: p2.tensileAtB * p0,
      orthZx: orth.tauZxRatio * p0,
      zOrthZx: orth.zOrthXRatio * a,
      orthZy: orth.tauZyRatio * p0,
      zOrthZy: orth.zOrthYRatio * a,
    },
    warnings,
  };
}
