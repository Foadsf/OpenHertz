/**
 * Curated High-Tech & Precision Engineering Material Library
 * Focused on Netherlands / Western European & global semiconductor lithography,
 * analytical instruments (SEM/TEM/mass-spec), UHV mechanics, optics, and bearings.
 *
 * Units: E [GPa], nu [-], yieldStrength [MPa] (tensile/flexural strength for brittle materials),
 * cte [ppm/K] (20 C nominal).
 */

export const MATERIAL_CATEGORIES = [
  'Ultra-Low-Expansion & Optical',
  'Semiconductor & Stage Ceramics',
  'Bearing & Tool Steels (DIN/EN)',
  'UHV Stainless & Superalloys',
  'Aluminum, Titanium & Copper Alloys',
  'Hardmetals & Refractories',
  'UHV & Cleanroom Polymers',
  'Custom',
];

export const DEFAULT_MATERIALS = [
  // 1. Ultra-Low-Expansion & Optical Glasses / Glass-Ceramics
  { id: 'zerodur', name: 'Zerodur (Schott)', grade: 'Expansion Class 0', category: 'Ultra-Low-Expansion & Optical', E: 90.3, nu: 0.24, yieldStrength: 55, isBrittle: true, cte: 0.02, tags: ['Ultra-low CTE', 'Optical', 'Semiconductor', 'UHV'] },
  { id: 'ule-7972', name: 'ULE 7972 (Corning)', grade: 'Ti-Silicate Glass', category: 'Ultra-Low-Expansion & Optical', E: 67.6, nu: 0.17, yieldStrength: 50, isBrittle: true, cte: 0.03, tags: ['Ultra-low CTE', 'Optical', 'Semiconductor', 'UHV'] },
  { id: 'clearceram-z', name: 'Clearceram-Z (Ohara)', grade: 'Regular / HS', category: 'Ultra-Low-Expansion & Optical', E: 90.0, nu: 0.25, yieldStrength: 60, isBrittle: true, cte: 0.02, tags: ['Ultra-low CTE', 'Optical', 'Semiconductor'] },
  { id: 'sio2-7980', name: 'Fused Silica SiO2', grade: 'Corning 7980 / Suprasil', category: 'Ultra-Low-Expansion & Optical', E: 73.1, nu: 0.17, yieldStrength: 55, isBrittle: true, cte: 0.55, tags: ['Optical', 'Semiconductor', 'UHV'] },
  { id: 'nbk7', name: 'Optical Glass N-BK7', grade: 'Schott N-BK7', category: 'Ultra-Low-Expansion & Optical', E: 82.0, nu: 0.206, yieldStrength: 45, isBrittle: true, cte: 7.1, tags: ['Optical'] },
  { id: 'sapphire', name: 'Sapphire (Single-Crystal Al2O3)', grade: 'C-plane Optical', category: 'Ultra-Low-Expansion & Optical', E: 435.0, nu: 0.28, yieldStrength: 400, isBrittle: true, cte: 5.3, tags: ['Optical', 'Wear', 'UHV'] },

  // 2. Semiconductor & Precision Stage Ceramics
  { id: 'silicon-100', name: 'Monocrystalline Silicon <100>', grade: 'Semiconductor Wafer', category: 'Semiconductor & Stage Ceramics', E: 130.0, nu: 0.278, yieldStrength: 170, isBrittle: true, cte: 2.6, tags: ['Semiconductor', 'MEMS', 'UHV'] },
  { id: 'sisic', name: 'SiSiC (Reaction-Bonded SiC)', grade: 'Schunk CarSIK / CoorsTek', category: 'Semiconductor & Stage Ceramics', E: 360.0, nu: 0.19, yieldStrength: 350, isBrittle: true, cte: 4.0, tags: ['Semiconductor', 'Wafer Stage', 'High Stiffness'] },
  { id: 'ssic', name: 'SSiC (Sintered SiC)', grade: 'CoorsTek SC-30 / Hexoloy', category: 'Semiconductor & Stage Ceramics', E: 410.0, nu: 0.21, yieldStrength: 480, isBrittle: true, cte: 4.0, tags: ['Semiconductor', 'Wafer Stage', 'Wear'] },
  { id: 'si3n4', name: 'Silicon Nitride Si3N4', grade: 'CeramTec SL200 / Kyocera SN-220', category: 'Semiconductor & Stage Ceramics', E: 310.0, nu: 0.27, yieldStrength: 650, isBrittle: true, cte: 3.2, tags: ['Hybrid Bearing', 'Non-magnetic', 'UHV'] },
  { id: 'al2o3-997', name: 'Alumina Al2O3 (99.7%)', grade: 'CeramTec Rubalit / Kyocera A-479SS', category: 'Semiconductor & Stage Ceramics', E: 370.0, nu: 0.23, yieldStrength: 360, isBrittle: true, cte: 7.2, tags: ['Insulator', 'UHV', 'Semiconductor'] },
  { id: 'aln', name: 'Aluminum Nitride AlN', grade: 'High Thermal Cond.', category: 'Semiconductor & Stage Ceramics', E: 330.0, nu: 0.24, yieldStrength: 320, isBrittle: true, cte: 4.5, tags: ['Semiconductor', 'Thermal'] },
  { id: 'zro2', name: 'Zirconia ZrO2 (Y-TZP)', grade: 'Kyocera Z-201N / CeramTec', category: 'Semiconductor & Stage Ceramics', E: 210.0, nu: 0.31, yieldStrength: 1000, isBrittle: true, cte: 10.5, tags: ['Kinematic', 'Wear', 'Non-magnetic'] },
  { id: 'cordierite', name: 'Cordierite Ceramic', grade: 'Kyocera CO-220', category: 'Semiconductor & Stage Ceramics', E: 145.0, nu: 0.26, yieldStrength: 180, isBrittle: true, cte: 0.1, tags: ['Ultra-low CTE', 'Semiconductor'] },
  { id: 'macor', name: 'Macor Machinable Ceramic', grade: 'Corning Macor', category: 'Semiconductor & Stage Ceramics', E: 66.9, nu: 0.29, yieldStrength: 94, isBrittle: true, cte: 9.3, tags: ['UHV', 'Analytical', 'Insulator'] },

  // 3. European / Dutch Bearing, Gear & Tool Steels (DIN/EN Werkstoffnummer)
  { id: '100cr6', name: '100Cr6 Bearing Steel', grade: '1.3505 / AISI 52100 (62 HRC)', category: 'Bearing & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 2030, isBrittle: false, cte: 11.5, tags: ['Bearing', 'High Hardness'] },
  { id: '440c', name: 'X105CrMo17 (AISI 440C)', grade: '1.4125 / HV 620', category: 'Bearing & Tool Steels (DIN/EN)', E: 200.0, nu: 0.29, yieldStrength: 1900, isBrittle: false, cte: 10.2, tags: ['Stainless Bearing', 'Kinematic'] },
  { id: '420', name: 'X20Cr13 (AISI 420)', grade: '1.4021 / HV 541', category: 'Bearing & Tool Steels (DIN/EN)', E: 200.0, nu: 0.24, yieldStrength: 1360, isBrittle: false, cte: 10.5, tags: ['Tool Steel', 'Corrosion'] },
  { id: 'stavax', name: 'Stavax ESR (Uddeholm)', grade: '1.2083 / 52 HRC', category: 'Bearing & Tool Steels (DIN/EN)', E: 200.0, nu: 0.29, yieldStrength: 1500, isBrittle: false, cte: 11.0, tags: ['Precision Mold', 'Optical Polish'] },
  { id: '42crmo4', name: '42CrMo4 (AISI 4140)', grade: '1.7225 / QT', category: 'Bearing & Tool Steels (DIN/EN)', E: 210.0, nu: 0.29, yieldStrength: 900, isBrittle: false, cte: 11.8, tags: ['Gears', 'Shafts'] },
  { id: 'c45', name: 'C45 Carbon Steel', grade: '1.0503 / AISI 1045', category: 'Bearing & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 490, isBrittle: false, cte: 11.5, tags: ['General Mech'] },
  { id: 's355', name: 'Steel S355J2', grade: '1.0577 / EN 10025', category: 'Bearing & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 355, isBrittle: false, cte: 12.0, tags: ['Structural'] },
  { id: 's275', name: 'Steel S275JR', grade: '1.0044 / EN 10025', category: 'Bearing & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 275, isBrittle: false, cte: 12.0, tags: ['Structural'] },
  { id: 's235', name: 'Steel S235JR', grade: '1.0038 / EN 10025', category: 'Bearing & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 235, isBrittle: false, cte: 12.0, tags: ['Structural'] },

  // 4. UHV Stainless, Flexures & Low-CTE Superalloys
  { id: '316l', name: 'Stainless 316L (UHV)', grade: '1.4404 / X2CrNiMo17-12-2', category: 'UHV Stainless & Superalloys', E: 193.0, nu: 0.29, yieldStrength: 240, isBrittle: false, cte: 16.0, tags: ['UHV', 'Non-magnetic', 'Semiconductor'] },
  { id: '304', name: 'Stainless 304', grade: '1.4301 / HV 213', category: 'UHV Stainless & Superalloys', E: 193.0, nu: 0.29, yieldStrength: 215, isBrittle: false, cte: 17.2, tags: ['UHV', 'General'] },
  { id: '301', name: 'Stainless 301 (Spring)', grade: '1.4310 / HV 400', category: 'UHV Stainless & Superalloys', E: 180.0, nu: 0.29, yieldStrength: 1100, isBrittle: false, cte: 16.9, tags: ['Flexures', 'Springs'] },
  { id: '314', name: 'Stainless 314', grade: '1.4841 / HV 180', category: 'UHV Stainless & Superalloys', E: 200.0, nu: 0.29, yieldStrength: 300, isBrittle: false, cte: 16.0, tags: ['High Temp'] },
  { id: '17-4ph', name: '17-4PH (H900)', grade: '1.4542 / X5CrNiCuNb16-4', category: 'UHV Stainless & Superalloys', E: 196.0, nu: 0.272, yieldStrength: 1170, isBrittle: false, cte: 10.8, tags: ['Precision', 'Flexures', 'Semiconductor'] },
  { id: 'maraging-300', name: 'Maraging 300 (18Ni300)', grade: '1.6358 / Aged', category: 'UHV Stainless & Superalloys', E: 190.0, nu: 0.30, yieldStrength: 1950, isBrittle: false, cte: 10.1, tags: ['Flexures', 'Ultra-High Strength'] },
  { id: 'invar-36', name: 'Invar 36 (FeNi36)', grade: '1.3912 / Pernifer 36', category: 'UHV Stainless & Superalloys', E: 141.0, nu: 0.259, yieldStrength: 275, isBrittle: false, cte: 1.2, tags: ['Ultra-low CTE', 'Optical', 'Analytical'] },
  { id: 'kovar', name: 'Kovar (FeNi29Co17)', grade: '1.3981 / ASTM F15', category: 'UHV Stainless & Superalloys', E: 138.0, nu: 0.317, yieldStrength: 345, isBrittle: false, cte: 5.1, tags: ['Glass-to-Metal', 'UHV', 'Analytical'] },
  { id: 'inconel-718', name: 'Inconel 718', grade: '2.4668 / AMS 5662', category: 'UHV Stainless & Superalloys', E: 205.0, nu: 0.29, yieldStrength: 1035, isBrittle: false, cte: 13.0, tags: ['Non-magnetic', 'High Temp', 'Semiconductor'] },

  // 5. Aluminum, Titanium & Copper Alloys
  { id: 'al-6082', name: 'Aluminum EN AW-6082-T6', grade: '3.2315 / HV 99', category: 'Aluminum, Titanium & Copper Alloys', E: 70.0, nu: 0.33, yieldStrength: 260, isBrittle: false, cte: 23.1, tags: ['EU Standard', 'Lightweight'] },
  { id: 'al-6061', name: 'Aluminum 6061-T6', grade: '3.3211 / HV 107', category: 'Aluminum, Titanium & Copper Alloys', E: 68.9, nu: 0.33, yieldStrength: 255, isBrittle: false, cte: 23.6, tags: ['Vacuum', 'Lightweight'] },
  { id: 'al-7075', name: 'Aluminum 7075-T651', grade: '3.4365 / HV 175', category: 'Aluminum, Titanium & Copper Alloys', E: 71.7, nu: 0.33, yieldStrength: 503, isBrittle: false, cte: 23.4, tags: ['High Strength', 'Stages'] },
  { id: 'al-5083', name: 'Aluminum 5083-H32', grade: '3.3547 / HV 98', category: 'Aluminum, Titanium & Copper Alloys', E: 70.3, nu: 0.33, yieldStrength: 250, isBrittle: false, cte: 23.8, tags: ['Cryo', 'UHV'] },
  { id: 'al-5052', name: 'Aluminum 5052-H32', grade: '3.3523 / HV 68', category: 'Aluminum, Titanium & Copper Alloys', E: 70.3, nu: 0.33, yieldStrength: 193, isBrittle: false, cte: 23.8, tags: ['Sheet Metal'] },
  { id: 'al-6063', name: 'Aluminum 6063-T6', grade: '3.3206 / HV 83', category: 'Aluminum, Titanium & Copper Alloys', E: 68.9, nu: 0.33, yieldStrength: 214, isBrittle: false, cte: 23.4, tags: ['Extrusions'] },
  { id: 'ti-6al4v', name: 'Titanium Ti-6Al-4V', grade: '3.7165 / Grade 5', category: 'Aluminum, Titanium & Copper Alloys', E: 113.8, nu: 0.34, yieldStrength: 880, isBrittle: false, cte: 8.6, tags: ['Non-magnetic', 'Flexures', 'UHV'] },
  { id: 'cube2', name: 'Beryllium Copper CuBe2', grade: '2.1247 / C17200 (TH04)', category: 'Aluminum, Titanium & Copper Alloys', E: 131.0, nu: 0.285, yieldStrength: 1100, isBrittle: false, cte: 17.8, tags: ['Non-magnetic', 'Analytical', 'Kinematic'] },
  { id: 'cucr1zr', name: 'Copper CuCr1Zr', grade: '2.1293 / C18150', category: 'Aluminum, Titanium & Copper Alloys', E: 128.0, nu: 0.33, yieldStrength: 380, isBrittle: false, cte: 17.0, tags: ['Thermal', 'Semiconductor'] },
  { id: 'ofhc-cu', name: 'OFHC Copper (C10100)', grade: '2.0040 / Half-Hard', category: 'Aluminum, Titanium & Copper Alloys', E: 117.0, nu: 0.34, yieldStrength: 220, isBrittle: false, cte: 16.5, tags: ['UHV', 'Thermal', 'Non-magnetic'] },
  { id: 'cusn8', name: 'Phosphor Bronze CuSn8', grade: '2.1030 / C52100', category: 'Aluminum, Titanium & Copper Alloys', E: 115.0, nu: 0.34, yieldStrength: 450, isBrittle: false, cte: 18.2, tags: ['Non-magnetic', 'Bushings'] },

  // 6. Hardmetals & Refractories
  { id: 'wc-co', name: 'Tungsten Carbide WC-6%Co', grade: 'ISO K10 / 92 HRA', category: 'Hardmetals & Refractories', E: 630.0, nu: 0.22, yieldStrength: 1500, isBrittle: true, cte: 4.9, tags: ['Kinematic Balls', 'Gauge Blocks', 'Wear'] },
  { id: 'tzm-mo', name: 'Molybdenum TZM', grade: 'Mo-0.5Ti-0.08Zr', category: 'Hardmetals & Refractories', E: 315.0, nu: 0.31, yieldStrength: 750, isBrittle: false, cte: 5.3, tags: ['UHV', 'Analytical', 'EUV'] },

  // 7. UHV & Cleanroom Polymers
  { id: 'vespel-sp1', name: 'Vespel SP-1 (Polyimide)', grade: 'DuPont SP-1', category: 'UHV & Cleanroom Polymers', E: 2.5, nu: 0.41, yieldStrength: 86, isBrittle: false, cte: 54.0, tags: ['UHV', 'Semiconductor', 'Cleanroom'] },
  { id: 'peek-450g', name: 'PEEK (Unfilled)', grade: 'Victrex 450G', category: 'UHV & Cleanroom Polymers', E: 3.8, nu: 0.40, yieldStrength: 100, isBrittle: false, cte: 47.0, tags: ['UHV', 'Cleanroom', 'Analytical'] },
  { id: 'peek-cf30', name: 'PEEK-CF30 (30% Carbon)', grade: 'Victrex 450CA30', category: 'UHV & Cleanroom Polymers', E: 22.0, nu: 0.38, yieldStrength: 230, isBrittle: false, cte: 15.0, tags: ['ESD Safe', 'Semiconductor'] },
  { id: 'torlon-4203', name: 'Torlon 4203 (PAI)', grade: 'Solvay PAI', category: 'UHV & Cleanroom Polymers', E: 4.9, nu: 0.42, yieldStrength: 150, isBrittle: false, cte: 31.0, tags: ['Cleanroom', 'Wear'] },
  { id: 'pom-c', name: 'POM-C (Delrin / Acetal)', grade: 'Copolymer', category: 'UHV & Cleanroom Polymers', E: 2.8, nu: 0.35, yieldStrength: 65, isBrittle: false, cte: 110.0, tags: ['Low Friction'] },
  { id: 'ptfe', name: 'PTFE (Teflon)', grade: 'Virgin PTFE', category: 'UHV & Cleanroom Polymers', E: 0.5, nu: 0.46, yieldStrength: 23, isBrittle: false, cte: 120.0, tags: ['Low Friction', 'Chemical'] },
];

/**
 * Curated Precision Engineering Quick-Start Presets.
 */
export const ENGINEERING_PRESETS = [
  {
    id: 'kinematic-wc-440c',
    label: 'Kinematic Ball-on-Flat',
    desc: 'WC-6%Co sphere (R=5 mm) on 440C flat, 100 N',
    state: { contactType: 'sphere-plane', R1: 5, force: 100, mat1: 'wc-co', mat2: '440c', sameMaterial: false, friction: 0.15 },
  },
  {
    id: 'hybrid-bearing',
    label: 'Hybrid Si3N4 Bearing',
    desc: 'Si3N4 ball (R=6 mm) in 100Cr6 cup (R=6.3 mm), 500 N',
    state: { contactType: 'sphere-cup', R1: 6, R2: 6.3, force: 500, mat1: 'si3n4', mat2: '100cr6', sameMaterial: false, friction: 0, cycles: 1e7 },
  },
  {
    id: 'wafer-stage-zerodur',
    label: 'Wafer Stage Pin',
    desc: 'SiSiC spherical pin (R=25 mm) on Zerodur flat, 40 N',
    state: { contactType: 'sphere-plane', R1: 25, force: 40, mat1: 'sisic', mat2: 'zerodur', sameMaterial: false, friction: 0.1 },
  },
  {
    id: 'gear-line',
    label: 'Gear Tooth Line',
    desc: '42CrMo4 parallel cylinders (R1=20, R2=35, L=20 mm), 4000 N',
    state: { contactType: 'cylinder-parallel', R1: 20, R2: 35, L: 20, force: 4000, mat1: '42crmo4', mat2: '42crmo4', sameMaterial: true, friction: 0.08, cycles: 5e6 },
  },
  {
    id: 'crossed-rollers',
    label: 'Crossed Rollers 90°',
    desc: '100Cr6 perpendicular cylinders (R1=8, R2=20 mm), 800 N',
    state: { contactType: 'cylinder-perp', R1: 8, R2: 20, force: 800, mat1: '100cr6', mat2: '100cr6', sameMaterial: true, friction: 0 },
  },
];

export function parseMaterialsCSV(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const header = lines[0].toLowerCase();
  const sep = header.includes(';') && !header.includes(',') ? ';' : ',';
  const cols = header.split(sep).map((s) => s.trim());
  const hasCodeCol = cols.length >= 5 && (cols[1].includes('code') || cols[1].includes('grade'));

  const out = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(sep).map((s) => s.trim());
    if (parts.length < 4) continue;
    const name = parts[0];
    const grade = hasCodeCol ? parts[1] : '';
    const E = parseFloat(hasCodeCol ? parts[2] : parts[1]);
    const nu = parseFloat(hasCodeCol ? parts[3] : parts[2]);
    const yieldStrength = parseFloat(hasCodeCol ? parts[4] : parts[3]);
    if (name && Number.isFinite(E) && E > 0 && Number.isFinite(nu) && nu >= 0 && nu < 0.5 && Number.isFinite(yieldStrength)) {
      out.push({
        id: 'custom-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + i,
        name,
        grade: grade || 'Custom CSV',
        category: 'Custom',
        E,
        nu,
        yieldStrength,
        isBrittle: false,
        cte: null,
        tags: ['Custom'],
      });
    }
  }
  return out;
}

export function exportMaterialsCSV(materials) {
  const header = 'Name,Code,Youngs modulus [GPa],Poisson ratio,Yield strength [MPa],Category,CTE [ppm/K]';
  const rows = materials.map(
    (m) => `${m.name},${m.grade || ''},${m.E},${m.nu},${m.yieldStrength},${m.category || 'Custom'},${m.cte ?? ''}`
  );
  return [header, ...rows].join('\n');
}
