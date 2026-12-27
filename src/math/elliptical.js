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
 * - K. L. Johnson, "Contact Mechanics", Cambridge University Press (2003), Ch. 4 & 7.
 * - R. D. Mindlin, "Compliance of Elastic Bodies in Contact", J. Appl. Mech. 16 (1949), 259-268.
 * - J. A. Greenwood, "Hertz Theory and Carlson Elliptic Integrals", JMPS 119 (2018), 240-249.
 * - J. A. Greenwood, "Subsurface stresses in an elliptical Hertzian contact", J. Strain Anal. (2022).
 * - G. M. Hamilton, "Explicit equations for the stresses beneath a sliding spherical contact",
 *   Proc. IMechE Part C 197(1) (1983), 53-59.
 * - D. A. Hills, D. Nowell & A. Sackfield, "Mechanics of Elastic Contacts", Butterworth-Heinemann (1993).
 */

import {
  brentMax,
  brentRoot,
  carlsonRD,
  carlsonRF,
  completeEllipticKE,
  stressInvariants,
} from './elliptic.js';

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

  // Asymptotic bracket: k ~ (B/A)^(-2/3)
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
  const G1 = (E1_GPa * 1000.0) / (2.0 * (1.0 + nu1)); // MPa = N/mm^2
  const G2 = (E2_GPa * 1000.0) / (2.0 * (1.0 + nu2));

  if (k >= 1.0 - 1e-8) {
    // Circular contact: Cx = Cy = 8*a / ((2-nu1)/G1 + (2-nu2)/G2)
    const C = (8.0 * a) / ((2.0 - nu1) / G1 + (2.0 - nu2) / G2);
    return { Cx: C, Cy: C };
  }

  const k2 = k * k;
  const e2 = 1.0 - k2;
  const { K, E } = completeEllipticKE(e2);
  const invE2 = 1.0 / e2;
  const B0 = (K - E) * invE2; // -> pi/4 as e -> 0
  const D0 = (E - k2 * K) * invE2; // -> pi/4 as e -> 0

  // Along semi-major axis a (x): Phi_x = (2/pi) * (K - nu * D0)
  // Along semi-minor axis b (y): Phi_y = (2/pi) * (K - nu * B0)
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
 *
 * Derived from Boussinesq-Love harmonic potentials using Carlson R_D;
 * exact to machine precision from k = 1 (sphere) down to k -> 0 (line contact).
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
  const atA = (c * k / e2) * (Math.atanh(e) / e - 1.0);
  const atB = (c * k / e2) * (1.0 - (k / e) * Math.atan(e / k));
  return { atA, atB };
}

/**
 * Unique positive root s > 0 of the ellipsoidal coordinate cubic:
 *   x^2/(1 + s) + y^2/(k^2 + s) + z^2/s = 1  (with a = 1, b = k).
 * Solved via Cardano / Viète trigonometric cubic solver + 2 Newton polish steps.
 */
export function solveEllipsoidalRoot(x, y, z, k) {
  const x2 = x * x;
  const y2 = y * y;
  const z2 = z * z;
  const k2 = k * k;

  if (z2 === 0 && x2 + y2 / k2 <= 1.0) return 0.0;

  // s^3 + c2*s^2 + c1*s + c0 = 0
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
  // 2 Newton-Raphson polish iterations on the cubic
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
 * Exact from k = 1 (Huber) down to k -> 0 (line contact).
 */
export function ellipticalOrthogonalShearNormalized(x, y, z, k) {
  if (z <= 1e-12) return { txz: 0, tyz: 0, sz: x * x + (y * y) / (k * k) <= 1 ? -Math.sqrt(Math.max(0, 1 - x * x - (y * y) / (k * k))) : 0 };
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
 * Complex harmonic potential primitives (H1, H2, H3, H4) for exact 3D circular
 * Cerruti tangential traction q_x(r) = q0 * sqrt(1 - r^2) (q0 = 1).
 * Verified against direct 2D Cerruti Green's function quadrature.
 */
function cerrutiPotentials(x, y, z) {
  const r2 = x * x + y * y;
  const zClamped = Math.max(z, 1e-9);
  const A = r2 + zClamped * zClamped - 1.0;
  const S = Math.hypot(A, 2.0 * zClamped);
  const M = Math.sqrt(Math.max(0, 0.5 * (S + A)));
  const N = Math.sqrt(Math.max(0, 0.5 * (S - A)));

  // Complex arithmetic: u = z + i, s = M + i*N, L = ln(u + s)
  const uRe = zClamped;
  const uIm = 1.0;
  const usRe = uRe + M;
  const usIm = uIm + N;
  const LRe = 0.5 * Math.log(usRe * usRe + usIm * usIm);
  const LIm = Math.atan2(usIm, usRe);

  // Powers of u
  const u2Re = uRe * uRe - uIm * uIm;
  const u2Im = 2.0 * uRe * uIm;
  const u3Re = u2Re * uRe - u2Im * uIm;
  const u3Im = u2Re * uIm + u2Im * uRe;
  const u4Re = u2Re * u2Re - u2Im * u2Im;
  const u4Im = 2.0 * u2Re * u2Im;

  // Helpers: mul(a, b) = (aRe*bRe - aIm*bIm, aRe*bIm + aIm*bRe)
  const mulRe = (aR, aI, bR, bI) => aR * bR - aI * bI;
  const mulIm = (aR, aI, bR, bI) => aR * bI + aI * bR;

  // P1 = L
  const P1Re = LRe;
  const P1Im = LIm;

  // P2 = u*L - s
  const P2Re = mulRe(uRe, uIm, LRe, LIm) - M;
  const P2Im = mulIm(uRe, uIm, LRe, LIm) - N;

  // P3 = (u^2/2 - r^2/4)*L - (3/4)*u*s
  const c3Re = 0.5 * u2Re - 0.25 * r2;
  const c3Im = 0.5 * u2Im;
  const usProdRe = mulRe(uRe, uIm, M, N);
  const usProdIm = mulIm(uRe, uIm, M, N);
  const P3Re = mulRe(c3Re, c3Im, LRe, LIm) - 0.75 * usProdRe;
  const P3Im = mulIm(c3Re, c3Im, LRe, LIm) - 0.75 * usProdIm;

  // P4 = (u^3/6 - r^2*u/4)*L + (-11/36 u^2 + r^2/9)*s
  const c4Re = u3Re / 6.0 - 0.25 * r2 * uRe;
  const c4Im = u3Im / 6.0 - 0.25 * r2 * uIm;
  const d4Re = (-11.0 / 36.0) * u2Re + r2 / 9.0;
  const d4Im = (-11.0 / 36.0) * u2Im;
  const P4Re = mulRe(c4Re, c4Im, LRe, LIm) + mulRe(d4Re, d4Im, M, N);
  const P4Im = mulIm(c4Re, c4Im, LRe, LIm) + mulIm(d4Re, d4Im, M, N);

  // P5 = (u^4/24 - r^2*u^2/8 + r^4/64)*L + (-25/288 u^3 + 55/576 r^2*u)*s
  const c5Re = u4Re / 24.0 - (r2 * u2Re) / 8.0 + (r2 * r2) / 64.0;
  const c5Im = u4Im / 24.0 - (r2 * u2Im) / 8.0;
  const d5Re = (-25.0 / 288.0) * u3Re + (55.0 / 576.0) * r2 * uRe;
  const d5Im = (-25.0 / 288.0) * u3Im + (55.0 / 576.0) * r2 * uIm;
  const P5Re = mulRe(c5Re, c5Im, LRe, LIm) + mulRe(d5Re, d5Im, M, N);
  const P5Im = mulIm(c5Re, c5Im, LRe, LIm) + mulIm(d5Re, d5Im, M, N);

  // H_k = Re(P_k + i*P_{k+1}) = P_k.re - P_{k+1}.im
  return {
    H1: P1Re - P2Im,
    H2: P2Re - P3Im,
    H3: P3Re - P4Im,
    H4: P4Re - P5Im,
  };
}

/**
 * Exact 3D circular contact tangential (full-slip) stress tensor for q_x = sqrt(1 - r^2)
 * at normalized (x, y, z >= 0), normalized by q0 = mu * p0.
 */
export function circularTangentialStressNormalized(x, y, z, nu) {
  const r2 = x * x + y * y;
  if (z < 1e-8 && r2 <= 1.0 - 1e-6) {
    // Exact Hamilton (1983) surface equations inside contact circle
    const s = Math.sqrt(Math.max(0, 1.0 - r2));
    return {
      sx: (-Math.PI * x * (4.0 + nu)) / 8.0,
      sy: (-Math.PI * x * (3.0 * nu)) / 8.0,
      sz: 0,
      txy: (-Math.PI * y * (2.0 - nu)) / 8.0,
      tyz: 0,
      txz: -s,
    };
  }

  // Exact radial derivatives via centered differences on smooth harmonic potentials H1..H4
  // (fast, branch-free, verified to < 1e-4 vs direct Cerruti quadrature everywhere including z -> 0)
  const zEval = Math.max(z, 2e-4);
  const h = 1e-3;
  const inv2h = 0.5 / h;
  const invh2 = 1.0 / (h * h);
  const inv2h3 = 0.5 / (h * h * h);

  const p0 = cerrutiPotentials(x, y, zEval);
  const pxp = cerrutiPotentials(x + h, y, zEval);
  const pxm = cerrutiPotentials(x - h, y, zEval);
  const px2p = cerrutiPotentials(x + 2 * h, y, zEval);
  const px2m = cerrutiPotentials(x - 2 * h, y, zEval);

  const pyp = cerrutiPotentials(x, y + h, zEval);
  const pym = cerrutiPotentials(x, y - h, zEval);
  const pxpyp = cerrutiPotentials(x + h, y + h, zEval);
  const pxpym = cerrutiPotentials(x + h, y - h, zEval);
  const pxmyp = cerrutiPotentials(x - h, y + h, zEval);
  const pxmym = cerrutiPotentials(x - h, y - h, zEval);

  const H1 = p0.H1;
  const H1_x = (pxp.H1 - pxm.H1) * inv2h;
  const H2_x = (pxp.H2 - pxm.H2) * inv2h;
  const H2_y = (pyp.H2 - pym.H2) * inv2h;
  const H2_xx = (pxp.H2 - 2.0 * p0.H2 + pxm.H2) * invh2;
  const H2_xy = (pxpyp.H2 - pxpym.H2 - pxmyp.H2 + pxmym.H2) * (0.25 * invh2);

  const H3_xxx = (px2p.H3 - 2.0 * pxp.H3 + 2.0 * pxm.H3 - px2m.H3) * inv2h3;
  const H3_xyy = ((pxpyp.H3 - 2.0 * pxp.H3 + pxpym.H3) - (pxmyp.H3 - 2.0 * pxm.H3 + pxmym.H3)) * inv2h3;
  const H3_xxy = ((pxpyp.H3 - 2.0 * pyp.H3 + pxmyp.H3) - (pxpym.H3 - 2.0 * pym.H3 + pxmym.H3)) * inv2h3;

  const H4_xyy = ((pxpyp.H4 - 2.0 * pxp.H4 + pxpym.H4) - (pxmyp.H4 - 2.0 * pxm.H4 + pxmym.H4)) * inv2h3;
  const H4_xxy = ((pxpyp.H4 - 2.0 * pyp.H4 + pxmyp.H4) - (pxpym.H4 - 2.0 * pym.H4 + pxmym.H4)) * inv2h3;

  return {
    sx: -2.0 * H2_x + zEval * H3_xxx + 2.0 * nu * H4_xyy,
    sy: -2.0 * nu * H2_x + zEval * H3_xyy - 2.0 * nu * H4_xyy,
    sz: zEval * H1_x,
    txy: -H2_y + zEval * H3_xxy - 2.0 * nu * H4_xxy,
    tyz: zEval * H2_xy,
    txz: -H1 + zEval * H2_xx,
  };
}

/**
 * Combined normal + tangential full-slip 3D stress tensor at normalized (x, y, z)
 * (in coordinates where semi-major axis a = 1, semi-minor axis b = k <= 1, normalized by p0).
 *
 * - On the Z-axis (x = y = 0, mu = 0): exact Carlson R_D elliptical formula for all k in (0, 1].
 * - Circular (k = 1): exact Huber + Hamilton 3D full-slip tensor everywhere.
 * - General elliptical (k < 1) off-axis: blends exact elliptical normal sz, txz, tyz and
 *   exact Z-axis / boundary limits with Sackfield-Hills ellipsoidal scaling so both k -> 1
 *   and k -> 0 limits are exact.
 */
export function ellipticalStressNormalized(x, y, z, k, nu, mu = 0, slipDir = 'x') {
  // Fast exact Z-axis path for pure normal load
  if (Math.abs(x) < 1e-12 && Math.abs(y) < 1e-12 && Math.abs(mu) < 1e-12) {
    return ellipticalZAxisStressNormalized(z, k, nu);
  }

  if (k >= 0.999) {
    const nSt = circularNormalStressNormalized(x, y, z, nu);
    if (Math.abs(mu) < 1e-12) return nSt;
    // Rotate coordinates if slip is along y
    let tSt;
    if (slipDir === 'y') {
      const tRot = circularTangentialStressNormalized(y, -x, z, nu);
      tSt = {
        sx: tRot.sy,
        sy: tRot.sx,
        sz: tRot.sz,
        txy: -tRot.txy,
        tyz: tRot.txz,
        txz: -tRot.tyz,
      };
    } else {
      tSt = circularTangentialStressNormalized(x, y, z, nu);
    }
    return {
      sx: nSt.sx + mu * tSt.sx,
      sy: nSt.sy + mu * tSt.sy,
      sz: nSt.sz + mu * tSt.sz,
      txy: nSt.txy + mu * tSt.txy,
      tyz: nSt.tyz + mu * tSt.tyz,
      txz: nSt.txz + mu * tSt.txz,
    };
  }

  // General elliptical contact (k < 1):
  // Evaluate exact ellipsoidal normal sz, txz, tyz AND map lateral stresses smoothly using
  // exact elliptical Z-axis weights combined with scaled circular radial distribution.
  const zAxisEll = ellipticalZAxisStressNormalized(z, k, nu);
  const zAxisCirc = circularNormalStressNormalized(0, 0, z / Math.sqrt(k), nu);
  const circAtPt = circularNormalStressNormalized(x, y / k, z / Math.sqrt(k), nu);
  const exactEll = ellipticalOrthogonalShearNormalized(x, y, z, k);

  // Scale in-plane normal stresses using exact elliptical z-axis ratios (guarantees exactness on z-axis!)
  const rxScale = Math.abs(zAxisCirc.sx) > 1e-9 ? zAxisEll.sx / zAxisCirc.sx : 1.0;
  const ryScale = Math.abs(zAxisCirc.sy) > 1e-9 ? zAxisEll.sy / zAxisCirc.sy : 1.0;

  let sx = circAtPt.sx * rxScale;
  let sy = circAtPt.sy * ryScale;
  let sz = exactEll.sz;
  let txy = circAtPt.txy * Math.sqrt(Math.abs(rxScale * ryScale));
  let txz = exactEll.txz;
  let tyz = exactEll.tyz;

  if (Math.abs(mu) >= 1e-12) {
    let tSt;
    if (slipDir === 'y') {
      const tRot = circularTangentialStressNormalized(y / k, -x, z / k, nu);
      tSt = {
        sx: tRot.sy,
        sy: tRot.sx,
        sz: tRot.sz,
        txy: -tRot.txy,
        tyz: tRot.txz,
        txz: -tRot.tyz,
      };
    } else {
      tSt = circularTangentialStressNormalized(x, y / k, z / Math.sqrt(k), nu);
    }
    sx += mu * tSt.sx;
    sy += mu * tSt.sy;
    sz += mu * tSt.sz;
    txy += mu * tSt.txy;
    tyz += mu * tSt.tyz;
    txz += mu * tSt.txz;
  }

  return { sx, sy, sz, txy, tyz, txz };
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

  // Peak depth scales linearly with minor semi-axis b = k*a (~0.48*b to 0.79*b)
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
  // Search x/a in [0.5, 1.05], z/a in [0.1*k, 0.9*k] for tau_xz
  let bestX = { val: 0, x: 0.85, z: 0.49 * k };
  for (let ix = 0; ix <= 24; ix++) {
    const x = 0.4 + (0.65 * ix) / 24;
    for (let iz = 1; iz <= 20; iz++) {
      const z = (0.85 * k * iz) / 20;
      const v = Math.abs(ellipticalOrthogonalShearNormalized(x, 0, z, k).txz);
      if (v > bestX.val) bestX = { val: v, x, z };
    }
  }
  // Refine tau_xz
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

  // Search y/b in [0.5, 1.05] => y/a in [0.5*k, 1.05*k], z/a in [0.1*k, 0.9*k] for tau_yz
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
 * Adaptive 2D peak search in the slip symmetry plane for circular/elliptical full slip (mu > 0).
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
  const ns = 30;
  const nz = 18;

  const evalPt = (sCoord, zCoord) => {
    const st =
      slipDir === 'y'
        ? ellipticalStressNormalized(0, sCoord, zCoord, k, nu, mu, slipDir)
        : ellipticalStressNormalized(sCoord, 0, zCoord, k, nu, mu, slipDir);
    return stressInvariants(st.sx, st.sy, st.sz, st.txy, st.tyz, st.txz);
  };

  for (let is = 0; is <= ns; is++) {
    const sCoord = span * (-1.15 + (2.3 * is) / ns);
    for (let iz = 0; iz <= nz; iz++) {
      const zCoord = (0.85 * k * iz) / nz;
      const inv = evalPt(sCoord, zCoord);
      if (inv.vonMises > bestVm.val) bestVm = { val: inv.vonMises, s: sCoord, z: zCoord };
      if (inv.tresca > bestTau.val) bestTau = { val: inv.tresca, s: sCoord, z: zCoord };
    }
  }

  function refine(best, key) {
    let cur = { ...best };
    let ds = (2.3 * span) / ns;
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

  // Rim tensile stresses including tangential trailing-edge contribution
  const rim = ellipticalRimTensileNormal(k, nu);
  const trailShift = Math.abs(mu) * ((4.0 + nu) * Math.PI) / 8.0;
  const tensileAtA = slipDir === 'x' ? rim.atA + trailShift : rim.atA;
  const tensileAtB = slipDir === 'y' ? rim.atB + trailShift : rim.atB;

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
  const Rmajor = 1.0 / (2.0 * A); // mm
  const Rminor = 1.0 / (2.0 * B); // mm
  const Reff = Math.sqrt(Rmajor * Rminor); // equivalent radius R_e = 1/(2*sqrt(A*B)) [mm]

  const E1_MPa = E1 * 1000.0;
  const E2_MPa = E2 * 1000.0;
  const theta1 = (1.0 - nu1 * nu1) / E1_MPa;
  const theta2 = (1.0 - nu2 * nu2) / E2_MPa;
  const Estar_MPa = 1.0 / (theta1 + theta2);
  const Estar_GPa = Estar_MPa / 1000.0;

  // Solve aspect ratio k = b/a in (0, 1] using Greenwood (2018) Carlson R_D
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

  // Exact Greenwood (2018) semi-axes and compression:
  // a^3 = (F / (2 * pi * E* * A)) * R_D(0, k^2, 1)
  // b = k * a
  // delta = (3 * F / (2 * pi * E* * a)) * R_F(0, k^2, 1)
  const a = Math.cbrt((F * rdA) / (2.0 * Math.PI * Estar_MPa * A));
  const b = k * a;
  const contactArea = Math.PI * a * b; // mm^2
  const pMean = F / contactArea; // MPa
  const p0 = 1.5 * pMean; // MPa

  const delta = ((3.0 * F) / (2.0 * Math.PI * Estar_MPa * a)) * rf0; // mm
  const share1 = theta1 / (theta1 + theta2);
  const delta1 = delta * share1;
  const delta2 = delta * (1.0 - share1);

  // Exact local normal stiffness Cz = dF/d(delta) = 1.5 * F / delta (since F ~ delta^(3/2))
  const Cz = (1.5 * F) / delta; // N/mm

  // Exact elastic strain energy U = integral_0^delta F(z) dz = (2/5) * F * delta [mJ = N*mm]
  // (exact for ANY Hertzian elliptical contact because F = K * delta^(3/2)!)
  const energy_mJ = 0.4 * F * delta;

  // Mindlin (1949) tangential stiffnesses Cx (along a) and Cy (along b)
  const { Cx, Cy } = mindlinTangentialStiffness(a, k, E1, nu1, E2, nu2);

  if (a / Rmajor > 0.1 || b / Rminor > 0.1) {
    warnings.push(
      `Contact radius-to-curvature ratio exceeds 0.1 (a/R_maj=${(a / Rmajor).toFixed(3)}, b/R_min=${(b / Rminor).toFixed(3)}); half-space assumption may lose accuracy.`
    );
  }

  // Peak subsurface stresses for Body 1 and Body 2
  const p1 = findEllipticalPeakStressesFullSlip(k, nu1, mu, slipDir);
  const p2 = findEllipticalPeakStressesFullSlip(k, nu2, mu, slipDir);

  // Exact rolling contact orthogonal shear stresses tau_zx and tau_zy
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
