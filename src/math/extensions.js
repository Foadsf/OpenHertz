/**
 * Tribology & Mechanics Extensions + SI/Imperial Unit System:
 * - Surface roughness correction (Greenwood & Tripp 1967 / Greenwood, Johnson & Matsubara 1984 / Johnson 2003)
 * - Dynamic rolling-contact lifetime & minimum required hardness (Wöhler endurance, Niemann / Dubbel)
 * - Adhesion modeling: Tabor parameter, JKR, DMT, and Carpick-Ogletree-Salmeron (COS) transition
 * - Elastic-plastic onset & safety factor
 * - Full bidirectional SI <-> Imperial unit conversions
 */

/**
 * Surface roughness correction (Greenwood-Tripp / Johnson 2003 Ch. 13).
 * Inputs: Ra1, Ra2 [um], smooth indentation delta [mm].
 */
export function computeRoughnessCorrection(Ra1_um, Ra2_um, delta_mm) {
  const ra1 = Math.max(0, Ra1_um || 0);
  const ra2 = Math.max(0, Ra2_um || 0);
  if (ra1 === 0 && ra2 === 0) {
    return {
      active: false,
      sigma_um: 0,
      alpha: 0,
      radiusFactor: 1.0,
      pressureFactor: 1.0,
      outOfRange: false,
    };
  }

  // Gaussian surface: RMS roughness sigma ~ 1.25 * Ra
  const s1 = 1.25 * ra1;
  const s2 = 1.25 * ra2;
  const sigma_um = Math.hypot(s1, s2);
  const delta_um = delta_mm * 1000.0;

  if (delta_um <= 0) {
    return {
      active: true,
      sigma_um,
      alpha: Infinity,
      radiusFactor: 1.0,
      pressureFactor: 1.0,
      outOfRange: true,
    };
  }

  // Normalized roughness parameter alpha = sigma / delta
  const alpha = sigma_um / delta_um;
  const outOfRange = alpha > 1.0;

  // Effective contact patch expansion & peak pressure attenuation (Johnson 2003 Fig. 13.12-13.13)
  const alphaClamped = Math.min(alpha, 1.5);
  const radiusFactor = (sigma_um + delta_um) / delta_um;
  // Greenwood-Tripp normalized contact radius broadening & peak pressure factor
  const widthFactor = 1.0035 + 0.616 * alphaClamped - 0.167 * alphaClamped * alphaClamped;
  const pressureFactor = 1.0 / Math.max(1.0, widthFactor);

  return {
    active: true,
    sigma_um,
    alpha,
    radiusFactor,
    widthFactor,
    pressureFactor,
    outOfRange,
  };
}

/**
 * Dynamic lifetime & minimum required hardness for steel / cast iron rolling contacts.
 * Based on Wöhler rolling contact endurance (N0 = 1e7 cycles, exponent 1/6, S = 0.95).
 */
export function computeMinimumHardness(p0_MPa, cycles, E1_GPa, E2_GPa, safetyFactor = 0.95) {
  if (!cycles || cycles <= 0 || p0_MPa <= 0) {
    return { active: false };
  }

  const N0 = 1e7;
  const ZN = cycles <= N0 ? Math.pow(N0 / Math.max(1, cycles), 1.0 / 6.0) : 1.0;
  const sigmaHLim = p0_MPa / (ZN * safetyFactor);
  const HB = sigmaHLim / 2.7;
  const HV = 1.05 * HB;

  let HRC = null;
  let hrcText = 'N/A';
  if (HB < 230) {
    hrcText = '< 20 HRC';
  } else if (HB > 618) {
    hrcText = '> 60 HRC';
  } else {
    HRC = ((1.074e-7 * HB - 2.744e-4) * HB + 0.2663) * HB - 28.74;
    hrcText = `${Math.round(HRC)} HRC`;
  }

  const nonSteelWarning = E1_GPa < 140 || E2_GPa < 140;
  return {
    active: true,
    ZN,
    sigmaHLim,
    HB,
    HV,
    HRC,
    hrcText,
    nonSteelWarning,
  };
}

/**
 * Adhesion analysis for 3D point/elliptical contacts:
 * Tabor parameter mu_T, JKR & DMT pull-off forces, Carpick-Ogletree-Salmeron (COS) transition.
 * workOfAdhesion in J/m^2 (= N/m), Reff in mm, Estar in GPa.
 */
export function computeAdhesion(workOfAdhesion, Reff_mm, Estar_GPa, F_N, isPoint) {
  if (!isPoint || !workOfAdhesion || workOfAdhesion <= 0 || !Number.isFinite(Reff_mm) || Reff_mm <= 0) {
    return {
      active: false,
      taborParameter: 0,
      model: 'None (dry Hertz)',
      pullOffJKR: 0,
      pullOffDMT: 0,
      pullOffCOS: 0,
      aZeroLoad_um: 0,
    };
  }

  const z0 = 1.65e-10; // equilibrium atomic separation [m]
  const R_m = Reff_mm * 1e-3;
  const E_Pa = Estar_GPa * 1e9;
  const w = workOfAdhesion;

  const taborParameter = Math.cbrt((R_m * w * w) / (E_Pa * E_Pa * z0 * z0 * z0));

  const pullOffJKR = -1.5 * Math.PI * R_m * w; // N
  const pullOffDMT = -2.0 * Math.PI * R_m * w; // N

  // Carpick-Ogletree-Salmeron (1999) smooth interpolation between DMT (mu_T -> 0) and JKR (mu_T -> inf)
  const lambda = 1.157 * taborParameter;
  const pullOffCOS = -Math.PI * R_m * w * (1.5 + 0.5 / (1.0 + 0.58 * Math.pow(lambda, 0.72)));

  let model = 'Intermediate (Maugis-Dugdale)';
  if (taborParameter < 0.1) model = 'DMT (Derjaguin-Muller-Toporov)';
  else if (taborParameter > 5.0) model = 'JKR (Johnson-Kendall-Roberts)';

  // JKR zero-load contact radius a0 = (6 * pi * R^2 * w / E*)^(1/3)
  const aZeroLoad_m = Math.cbrt((6.0 * Math.PI * R_m * R_m * w) / E_Pa);

  // JKR effective contact radius under load F_N (when F >= pullOffJKR)
  let aJKR_mm = null;
  const disc = F_N + 3.0 * Math.PI * R_m * w;
  if (F_N >= pullOffJKR && disc >= 0) {
    const fEff = F_N + 3.0 * Math.PI * R_m * w + Math.sqrt(Math.max(0, 6.0 * Math.PI * R_m * w * F_N + Math.pow(3.0 * Math.PI * R_m * w, 2)));
    aJKR_mm = Math.cbrt((3.0 * R_m * fEff) / (4.0 * E_Pa)) * 1000.0;
  }

  return {
    active: true,
    taborParameter,
    model,
    pullOffJKR,
    pullOffDMT,
    pullOffCOS,
    aZeroLoad_um: aZeroLoad_m * 1e6,
    aJKR_mm,
  };
}

/**
 * Cattaneo-Mindlin (1938 / 1949) Partial-Slip Tangential Contact Analysis.
 * Applies when tangential force Q satisfies 0 < |Q| <= mu * F.
 * Computes stick-zone radius c, slip annulus width (a - c), nonlinear micro-slip
 * displacement delta_t, and cyclic fretting energy dissipation per full cycle (-Q -> +Q -> -Q).
 */
export function computePartialSlip(F_N, Q_N, mu, a_mm, b_mm, Ct_Nmm, mode) {
  const Q = Math.abs(Q_N || 0);
  if (F_N <= 0 || mu <= 0 || Q <= 0) {
    return { active: false };
  }
  const Qmax = mu * F_N;
  const ratio = Q / Qmax;
  const isGrossSlip = ratio >= 1.0;

  if (mode === 'line') {
    const stickRatio = isGrossSlip ? 0 : Math.sqrt(Math.max(0, 1.0 - ratio));
    return {
      active: true,
      isGrossSlip,
      Q_N: Q,
      Qmax_N: Qmax,
      ratio,
      stickRadius_mm: b_mm * stickRatio,
      slipAnnulus_mm: b_mm * (1.0 - stickRatio),
      stickRatio,
      deltaT_um: null,
      dissipation_uJ: null,
    };
  }

  // 3D circular / elliptical Cattaneo-Mindlin:
  // c / a = (1 - Q/(mu*F))^(1/3)
  // delta_t = (3 * mu * F / (2 * Ct)) * [1 - (1 - Q/(mu*F))^(2/3)]
  // Cyclic fretting energy loss per full symmetric cycle (Mindlin & Deresiewicz 1953):
  // dW = (9 * mu^2 * F^2 / (5 * Ct)) * [ 1 - (1 - r)^(5/3) - (5/6)*r*(1 + (1 - r)^(2/3)) ]  (with r = Q/(mu*F))
  const r = Math.min(1.0, ratio);
  const oneMinusR = Math.max(0.0, 1.0 - r);
  const stickRatio = Math.cbrt(oneMinusR);
  const deltaT_mm = Ct_Nmm > 0 ? ((1.5 * Qmax) / Ct_Nmm) * (1.0 - Math.pow(oneMinusR, 2.0 / 3.0)) : 0;
  // Energy in uJ (1 N*mm = 1 mJ = 1000 uJ)
  const psi = 1.0 - Math.pow(oneMinusR, 5.0 / 3.0) - (5.0 / 6.0) * r * (1.0 + Math.pow(oneMinusR, 2.0 / 3.0));
  const dissipation_mJ = Ct_Nmm > 0 ? ((1.8 * Qmax * Qmax) / Ct_Nmm) * Math.max(0, psi) : 0;

  return {
    active: true,
    isGrossSlip,
    Q_N: Q,
    Qmax_N: Qmax,
    ratio,
    stickRadius_mm: a_mm * stickRatio,
    slipAnnulus_mm: a_mm * (1.0 - stickRatio),
    stickRatio,
    deltaT_um: deltaT_mm * 1000.0,
    dissipation_uJ: dissipation_mJ * 1000.0,
  };
}

/**
 * Elastic-Plastic onset + Brittle Rim Fracture analysis for both bodies.
 * For brittle materials (glass, Zerodur, SiC, Si, Al2O3, WC), compares surface rim
 * tensile stress against tensile/flexural strength in addition to subsurface von Mises.
 */
export function computePlasticity(
  vm1_MPa,
  vm2_MPa,
  sy1_MPa,
  sy2_MPa,
  F_N,
  delta_mm,
  mode,
  { tensile1_MPa = 0, tensile2_MPa = 0, isBrittle1 = false, isBrittle2 = false } = {}
) {
  // Ductile bodies fail by subsurface von Mises yield at sigma_y.
  // Brittle glasses/ceramics (sigma_y = tensile/flexural strength) resist hydrostatic compression
  // up to Griffith's ~8*sigma_t limit and fail primarily by surface rim tensile ring-cracking.
  const syComp1 = isBrittle1 ? 8.0 * sy1_MPa : sy1_MPa;
  const syComp2 = isBrittle2 ? 8.0 * sy2_MPa : sy2_MPa;
  const sfDuctile1 = vm1_MPa > 0 && syComp1 > 0 ? syComp1 / vm1_MPa : Infinity;
  const sfDuctile2 = vm2_MPa > 0 && syComp2 > 0 ? syComp2 / vm2_MPa : Infinity;
  const sfBrittle1 = isBrittle1 && tensile1_MPa > 0 && sy1_MPa > 0 ? sy1_MPa / tensile1_MPa : Infinity;
  const sfBrittle2 = isBrittle2 && tensile2_MPa > 0 && sy2_MPa > 0 ? sy2_MPa / tensile2_MPa : Infinity;

  const sf1 = Math.min(sfDuctile1, sfBrittle1);
  const sf2 = Math.min(sfDuctile2, sfBrittle2);
  const minSF = Math.min(sf1, sf2);

  let failureMode = 'Subsurface von Mises Yield';
  if (minSF === sfBrittle1 || minSF === sfBrittle2) {
    failureMode = 'Brittle Rim Tensile Fracture';
  }

  let yieldForce_N = Infinity;
  let yieldDelta_mm = Infinity;
  if (Number.isFinite(minSF) && F_N > 0) {
    if (mode === 'line') {
      yieldForce_N = F_N * minSF * minSF;
      yieldDelta_mm = delta_mm * minSF * minSF;
    } else {
      yieldForce_N = F_N * minSF * minSF * minSF;
      yieldDelta_mm = delta_mm * minSF * minSF;
    }
  }

  let regime = 'Elastic (Safe)';
  if (failureMode === 'Brittle Rim Tensile Fracture') {
    if (minSF < 1.0) regime = 'Brittle Fracture Risk';
    else if (minSF < 2.0) regime = 'Low Brittle Margin';
  } else {
    if (minSF < 1.0 / 2.8) regime = 'Fully Plastic';
    else if (minSF < 1.0) regime = 'Elastic-Plastic (Yielding)';
    else if (minSF < 1.25) regime = 'Near Yield';
  }

  return {
    sf1,
    sf2,
    sfDuctile1,
    sfDuctile2,
    sfBrittle1,
    sfBrittle2,
    minSF,
    failureMode,
    yieldForce_N,
    yieldDelta_mm,
    regime,
    governingBody: sf1 <= sf2 ? 1 : 2,
  };
}

/**
 * SI <-> Imperial conversion factors (internal solver always uses SI: mm, N, GPa, MPa, mJ, um).
 */
export const UNITS = {
  si: {
    length: { label: 'mm', fromSI: 1, toSI: 1 },
    microLength: { label: 'µm', fromSI: 1000, toSI: 0.001 }, // mm <-> µm
    roughness: { label: 'µm', fromSI: 1, toSI: 1 },
    area: { label: 'mm²', fromSI: 1, toSI: 1 },
    force: { label: 'N', fromSI: 1, toSI: 1 },
    modulus: { label: 'GPa', fromSI: 1, toSI: 1 },
    stress: { label: 'MPa', fromSI: 1, toSI: 1 },
    stiffness: { label: 'N/mm', fromSI: 1, toSI: 1 },
    energy: { label: 'mJ', fromSI: 1, toSI: 1 }, // N*mm = mJ
  },
  imperial: {
    length: { label: 'in', fromSI: 1 / 25.4, toSI: 25.4 },
    microLength: { label: 'mil', fromSI: 1000 / 25.4, toSI: 25.4 / 1000 }, // 1 mil = 0.001 in
    roughness: { label: 'µin', fromSI: 1 / 0.0254, toSI: 0.0254 },
    area: { label: 'in²', fromSI: 1 / (25.4 * 25.4), toSI: 25.4 * 25.4 },
    force: { label: 'lbf', fromSI: 1 / 4.4482216152605, toSI: 4.4482216152605 },
    modulus: { label: 'ksi', fromSI: 1000 / 6.894757293168361, toSI: 6.894757293168361 / 1000 },
    stress: { label: 'psi', fromSI: 1000 / 6.894757293168361, toSI: 6.894757293168361 / 1000 },
    stiffness: { label: 'lbf/in', fromSI: 25.4 / 4.4482216152605, toSI: 4.4482216152605 / 25.4 },
    energy: { label: 'in·lbf', fromSI: 1 / (4.4482216152605 * 25.4), toSI: 4.4482216152605 * 25.4 },
  },
};
