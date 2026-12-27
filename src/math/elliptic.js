/**
 * Special functions, Carlson symmetric elliptic integrals, root finding,
 * 1D optimization, adaptive quadrature, and 3D stress tensor invariants.
 *
 * References:
 * - B. C. Carlson, "Numerical Computation of Real or Complex Elliptic Integrals",
 *   Numerical Algorithms 10 (1995), 13-26 (arXiv:math/9409227).
 * - R. P. Brent, "Algorithms for Minimization without Derivatives", Prentice-Hall (1973).
 */

/**
 * Carlson symmetric elliptic integral of the first kind R_F(x, y, z).
 * Valid for x, y, z >= 0 with at most one argument zero.
 */
export function carlsonRF(x, y, z, tol = 1e-13) {
  let xt = x;
  let yt = y;
  let zt = z;
  let mu, X, Y, Z;

  for (let iter = 0; iter < 60; iter++) {
    const sx = Math.sqrt(xt);
    const sy = Math.sqrt(yt);
    const sz = Math.sqrt(zt);
    const lam = sx * sy + sx * sz + sy * sz;
    xt = 0.25 * (xt + lam);
    yt = 0.25 * (yt + lam);
    zt = 0.25 * (zt + lam);
    mu = (xt + yt + zt) / 3.0;
    X = (mu - xt) / mu;
    Y = (mu - yt) / mu;
    Z = (mu - zt) / mu;
    if (Math.max(Math.abs(X), Math.abs(Y), Math.abs(Z)) < tol) break;
  }

  const e2 = X * Y - Z * Z;
  const e3 = X * Y * Z;
  return (
    (1.0 - e2 / 10.0 + e3 / 14.0 + (e2 * e2) / 24.0 - (3.0 * e2 * e3) / 44.0) /
    Math.sqrt(mu)
  );
}

/**
 * Carlson symmetric elliptic integral of the second kind R_D(x, y, z).
 * Valid for x, y >= 0 (at most one zero) and z > 0.
 */
export function carlsonRD(x, y, z, tol = 1e-13) {
  let xt = x;
  let yt = y;
  let zt = z;
  let sum = 0.0;
  let fac = 1.0;
  let mu, X, Y, Z;

  for (let iter = 0; iter < 60; iter++) {
    const sx = Math.sqrt(xt);
    const sy = Math.sqrt(yt);
    const sz = Math.sqrt(zt);
    const lam = sx * sy + sx * sz + sy * sz;
    sum += fac / (sz * (zt + lam));
    fac *= 0.25;
    xt = 0.25 * (xt + lam);
    yt = 0.25 * (yt + lam);
    zt = 0.25 * (zt + lam);
    mu = 0.2 * (xt + yt + 3.0 * zt);
    X = (mu - xt) / mu;
    Y = (mu - yt) / mu;
    Z = (mu - zt) / mu;
    if (Math.max(Math.abs(X), Math.abs(Y), Math.abs(Z)) < tol) break;
  }

  const ea = X * Y;
  const eb = Z * Z;
  const ec = ea - eb;
  const ed = ea - 6.0 * eb;
  const ee = ed + 2.0 * ec;
  const poly =
    1.0 +
    ed * (-3.0 / 14.0 + (9.0 * ed) / 88.0 - (4.5 * Z * ee) / 13.0) +
    Z * (ee / 6.0 + Z * ((-9.0 * ec) / 22.0 + (3.0 * Z * ea) / 26.0));
  return 3.0 * sum + (fac * poly) / (mu * Math.sqrt(mu));
}

/**
 * Complete elliptic integrals K(m) and E(m) where parameter m = e^2 in [0, 1).
 * Uses the Arithmetic-Geometric Mean (AGM) for ~15-digit accuracy in ~5 iterations.
 */
export function completeEllipticKE(m) {
  if (m <= 0) {
    return { K: Math.PI / 2, E: Math.PI / 2 };
  }
  if (m >= 1) {
    return { K: Infinity, E: 1.0 };
  }
  let a = 1.0;
  let b = Math.sqrt(1.0 - m);
  let cSum = m;
  let pow2 = 1.0;

  for (let iter = 0; iter < 30; iter++) {
    const aNext = 0.5 * (a + b);
    const bNext = Math.sqrt(a * b);
    const c = 0.5 * (a - b);
    pow2 *= 2.0;
    cSum += pow2 * c * c;
    a = aNext;
    b = bNext;
    if (Math.abs(c) < 1e-15 * a) break;
  }

  const K = Math.PI / (2.0 * a);
  const E = K * (1.0 - 0.5 * cSum);
  return { K, E };
}

/**
 * Brent's root-finding algorithm on bracket [a, b] with f(a) * f(b) <= 0.
 */
export function brentRoot(f, aIn, bIn, tol = 1e-13, maxIter = 100) {
  let a = aIn;
  let b = bIn;
  let fa = f(a);
  let fb = f(b);

  if (Math.abs(fa) === 0) return a;
  if (Math.abs(fb) === 0) return b;
  if (fa * fb > 0) {
    return Math.abs(fa) < Math.abs(fb) ? a : b;
  }

  let c = a;
  let fc = fa;
  let d = b - a;
  let e = d;

  for (let iter = 0; iter < maxIter; iter++) {
    if ((fb > 0 && fc > 0) || (fb < 0 && fc < 0)) {
      c = a;
      fc = fa;
      d = b - a;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b;
      b = c;
      c = a;
      fa = fb;
      fb = fc;
      fc = fa;
    }
    const tol1 = 2.0 * Number.EPSILON * Math.abs(b) + 0.5 * tol;
    const xm = 0.5 * (c - b);
    if (Math.abs(xm) <= tol1 || fb === 0.0) {
      return b;
    }
    if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p, q;
      if (a === c) {
        p = 2.0 * xm * s;
        q = 1.0 - s;
      } else {
        q = fa / fc;
        const r = fb / fc;
        p = s * (2.0 * xm * q * (q - r) - (b - a) * (r - 1.0));
        q = (q - 1.0) * (r - 1.0) * (s - 1.0);
      }
      if (p > 0) q = -q;
      p = Math.abs(p);
      if (2.0 * p < Math.min(3.0 * xm * q - Math.abs(tol1 * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = xm;
        e = d;
      }
    } else {
      d = xm;
      e = d;
    }
    a = b;
    fa = fb;
    if (Math.abs(d) > tol1) {
      b += d;
    } else {
      b += xm > 0 ? tol1 : -tol1;
    }
    fb = f(b);
  }
  return b;
}

/**
 * Golden-section + parabolic Brent maximizer on [a, b].
 * Returns { x, value }.
 */
export function brentMax(f, aIn, bIn, tol = 1e-9, maxIter = 80) {
  const CGOLD = 0.3819660112501051;
  let a = Math.min(aIn, bIn);
  let b = Math.max(aIn, bIn);
  let x = a + CGOLD * (b - a);
  let w = x;
  let v = x;
  let fx = -f(x);
  let fw = fx;
  let fv = fx;
  let d = 0.0;
  let e = 0.0;

  for (let iter = 0; iter < maxIter; iter++) {
    const xm = 0.5 * (a + b);
    const tol1 = tol * Math.abs(x) + 1e-12;
    const tol2 = 2.0 * tol1;
    if (Math.abs(x - xm) <= tol2 - 0.5 * (b - a)) break;

    let useGolden = true;
    let u;
    if (Math.abs(e) > tol1) {
      const r = (x - w) * (fx - fv);
      let q = (x - v) * (fx - fw);
      let p = (x - v) * q - (x - w) * r;
      q = 2.0 * (q - r);
      if (q > 0.0) p = -p;
      q = Math.abs(q);
      const etemp = e;
      e = d;
      if (
        Math.abs(p) < Math.abs(0.5 * q * etemp) &&
        p > q * (a - x) &&
        p < q * (b - x)
      ) {
        d = p / q;
        u = x + d;
        if (u - a < tol2 || b - u < tol2) {
          d = xm >= x ? tol1 : -tol1;
        }
        useGolden = false;
      }
    }
    if (useGolden) {
      e = x >= xm ? a - x : b - x;
      d = CGOLD * e;
    }
    u = Math.abs(d) >= tol1 ? x + d : x + (d > 0 ? tol1 : -tol1);
    const fu = -f(u);
    if (fu <= fx) {
      if (u >= x) a = x;
      else b = x;
      v = w;
      fv = fw;
      w = x;
      fw = fx;
      x = u;
      fx = fu;
    } else {
      if (u < x) a = u;
      else b = u;
      if (fu <= fw || w === x) {
        v = w;
        fv = fw;
        w = u;
        fw = fu;
      } else if (fu <= fv || v === x || v === w) {
        v = u;
        fv = fu;
      }
    }
  }
  return { x, value: -fx };
}

/**
 * Adaptive Simpson's 1/3 quadrature on [a, b].
 */
export function adaptiveSimpson(f, a, b, tol = 1e-8, maxDepth = 12) {
  const m = 0.5 * (a + b);
  const fa = f(a);
  const fm = f(m);
  const fb = f(b);
  const whole = ((b - a) / 6.0) * (fa + 4.0 * fm + fb);

  function recurse(x0, x2, f0, f1, f2, S, eps, depth) {
    const xm = 0.5 * (x0 + x2);
    const xL = 0.5 * (x0 + xm);
    const xR = 0.5 * (xm + x2);
    const fL = f(xL);
    const fR = f(xR);
    const h = xm - x0;
    const SL = (h / 6.0) * (f0 + 4.0 * fL + f1);
    const SR = (h / 6.0) * (f1 + 4.0 * fR + f2);
    const S2 = SL + SR;
    if (depth <= 0 || Math.abs(S2 - S) <= 15.0 * eps) {
      return S2 + (S2 - S) / 15.0;
    }
    return (
      recurse(x0, xm, f0, fL, f1, SL, 0.5 * eps, depth - 1) +
      recurse(xm, x2, f1, fR, f2, SR, 0.5 * eps, depth - 1)
    );
  }

  return recurse(a, b, fa, fm, fb, whole, tol, maxDepth);
}

/**
 * Analytical eigenvalues and stress invariants for a 3D symmetric Cauchy stress tensor:
 *   [ sx   txy  txz ]
 *   [ txy  sy   tyz ]
 *   [ txz  tyz  sz  ]
 * Returns { s1, s2, s3, vonMises, tresca } with s1 >= s2 >= s3.
 */
export function stressInvariants(sx, sy, sz, txy = 0, tyz = 0, txz = 0) {
  const vonMises = Math.sqrt(
    Math.max(
      0,
      0.5 * ((sx - sy) * (sx - sy) + (sy - sz) * (sy - sz) + (sz - sx) * (sz - sx)) +
        3.0 * (txy * txy + tyz * tyz + txz * txz)
    )
  );

  // Fast path when off-diagonal shear components are negligible
  const p1 = txy * txy + txz * txz + tyz * tyz;
  if (p1 < 1e-28 * (sx * sx + sy * sy + sz * sz + 1.0)) {
    let s1 = sx;
    let s2 = sy;
    let s3 = sz;
    if (s1 < s2) [s1, s2] = [s2, s1];
    if (s2 < s3) [s2, s3] = [s3, s2];
    if (s1 < s2) [s1, s2] = [s2, s1];
    return { s1, s2, s3, vonMises, tresca: 0.5 * (s1 - s3) };
  }

  // Exact trigonometric eigensolver for 3x3 symmetric matrix (Smith 1961)
  const q = (sx + sy + sz) / 3.0;
  const bxx = sx - q;
  const byy = sy - q;
  const bzz = sz - q;
  const p2 = bxx * bxx + byy * byy + bzz * bzz + 2.0 * p1;
  const p = Math.sqrt(p2 / 6.0);
  if (p === 0) {
    return { s1: q, s2: q, s3: q, vonMises: 0, tresca: 0 };
  }
  const invP = 1.0 / p;
  const B00 = bxx * invP;
  const B11 = byy * invP;
  const B22 = bzz * invP;
  const B01 = txy * invP;
  const B02 = txz * invP;
  const B12 = tyz * invP;
  const detB =
    B00 * (B11 * B22 - B12 * B12) -
    B01 * (B01 * B22 - B12 * B02) +
    B02 * (B01 * B12 - B11 * B02);
  let r = 0.5 * detB;
  if (r <= -1.0) r = -1.0;
  else if (r >= 1.0) r = 1.0;
  const phi = Math.acos(r) / 3.0;

  const s1 = q + 2.0 * p * Math.cos(phi);
  const s3 = q + 2.0 * p * Math.cos(phi + (2.0 * Math.PI) / 3.0);
  const s2 = 3.0 * q - s1 - s3;
  return { s1, s2, s3, vonMises, tresca: 0.5 * (s1 - s3) };
}
