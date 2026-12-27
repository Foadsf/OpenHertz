/**
 * Curated High-Tech & Precision Engineering Material Library (82 grades)
 * Tailored for Netherlands / Western European & global semiconductor lithography,
 * analytical instruments (SEM/TEM/mass-spec/XRD), optical metrology, UHV mechanics,
 * cryogenic/cleanroom systems, and DIN/EN precision bearings & gears.
 *
 * Units:
 *   E [GPa], nu [-], yieldStrength [MPa] (tensile/flexural MOR for brittle materials),
 *   cte [ppm/K at 20 C], density [g/cm^3], k [W/(m*K)], magnetic, uhv [boolean], source.
 */

export const MATERIAL_CATEGORIES = [
  'Ultra-Low-Expansion & Optical',
  'Semiconductor & Stage Ceramics',
  'Bearing, Gear & Tool Steels (DIN/EN)',
  'UHV Stainless, Shielding & Superalloys',
  'Aluminum, Titanium & Copper Alloys',
  'Hardmetals, Refractories & Precious',
  'UHV & Cleanroom Polymers',
  'Custom',
];

export const DEFAULT_MATERIALS = [
  // 1. Ultra-Low-Expansion & Optical Glasses / Crystals (11)
  { id: 'zerodur', name: 'Zerodur (Schott)', grade: 'Expansion Class 0', category: 'Ultra-Low-Expansion & Optical', E: 90.3, nu: 0.24, yieldStrength: 55, isBrittle: true, cte: 0.02, density: 2.53, k: 1.46, magnetic: 'Non-magnetic', uhv: true, source: 'Schott TIE-37', tags: ['Ultra-low CTE', 'Optical', 'Semiconductor', 'UHV'] },
  { id: 'ule-7972', name: 'ULE 7972 (Corning)', grade: 'Ti-Silicate Glass', category: 'Ultra-Low-Expansion & Optical', E: 67.6, nu: 0.17, yieldStrength: 50, isBrittle: true, cte: 0.03, density: 2.21, k: 1.31, magnetic: 'Non-magnetic', uhv: true, source: 'Corning 7972', tags: ['Ultra-low CTE', 'Optical', 'Semiconductor', 'UHV'] },
  { id: 'clearceram-z', name: 'Clearceram-Z (Ohara)', grade: 'Regular / HS', category: 'Ultra-Low-Expansion & Optical', E: 90.0, nu: 0.25, yieldStrength: 60, isBrittle: true, cte: 0.02, density: 2.55, k: 1.52, magnetic: 'Non-magnetic', uhv: true, source: 'Ohara CCZ', tags: ['Ultra-low CTE', 'Optical', 'Semiconductor', 'UHV'] },
  { id: 'sio2-7980', name: 'Fused Silica SiO2', grade: 'Corning 7980 / Suprasil', category: 'Ultra-Low-Expansion & Optical', E: 73.1, nu: 0.17, yieldStrength: 55, isBrittle: true, cte: 0.55, density: 2.20, k: 1.38, magnetic: 'Non-magnetic', uhv: true, source: 'Corning / Heraeus', tags: ['Optical', 'Semiconductor', 'UHV'] },
  { id: 'nbk7', name: 'Optical Glass N-BK7', grade: 'Schott N-BK7', category: 'Ultra-Low-Expansion & Optical', E: 82.0, nu: 0.206, yieldStrength: 45, isBrittle: true, cte: 7.1, density: 2.51, k: 1.11, magnetic: 'Non-magnetic', uhv: true, source: 'Schott Optical', tags: ['Optical'] },
  { id: 'caf2', name: 'Calcium Fluoride CaF2', grade: 'DUV Lithography Grade', category: 'Ultra-Low-Expansion & Optical', E: 75.8, nu: 0.26, yieldStrength: 37, isBrittle: true, cte: 18.9, density: 3.18, k: 9.71, magnetic: 'Non-magnetic', uhv: true, source: 'Schott / Hellma', tags: ['DUV Optics', 'Semiconductor', 'UHV'] },
  { id: 'sapphire', name: 'Sapphire (Single-Crystal Al2O3)', grade: 'C-plane Optical', category: 'Ultra-Low-Expansion & Optical', E: 435.0, nu: 0.28, yieldStrength: 400, isBrittle: true, cte: 5.3, density: 3.98, k: 35.0, magnetic: 'Non-magnetic', uhv: true, source: 'Kyocera / Rubicon', tags: ['Optical', 'Wear', 'UHV'] },
  { id: 'ruby', name: 'Synthetic Ruby (Al2O3:Cr)', grade: 'CMM Probe Stylus', category: 'Ultra-Low-Expansion & Optical', E: 430.0, nu: 0.27, yieldStrength: 400, isBrittle: true, cte: 5.4, density: 3.99, k: 33.0, magnetic: 'Non-magnetic', uhv: true, source: 'Renishaw / Saphirwerk', tags: ['Metrology', 'CMM', 'Wear', 'UHV'] },
  { id: 'znse', name: 'Zinc Selenide (CVD ZnSe)', grade: 'IR Optical Window', category: 'Ultra-Low-Expansion & Optical', E: 67.2, nu: 0.28, yieldStrength: 55, isBrittle: true, cte: 7.1, density: 5.27, k: 18.0, magnetic: 'Non-magnetic', uhv: true, source: 'II-VI / Coherent', tags: ['IR Optics', 'Analytical'] },
  { id: 'ge-100', name: 'Germanium <100>', grade: 'Optical / X-ray Mono', category: 'Ultra-Low-Expansion & Optical', E: 102.7, nu: 0.278, yieldStrength: 93, isBrittle: true, cte: 5.9, density: 5.32, k: 60.0, magnetic: 'Non-magnetic', uhv: true, source: 'Umicore', tags: ['IR Optics', 'Analytical', 'XRD'] },
  { id: 'cvd-diamond', name: 'CVD Diamond (Polycrystalline)', grade: 'Element Six Thermal/Mech', category: 'Ultra-Low-Expansion & Optical', E: 1050.0, nu: 0.07, yieldStrength: 1200, isBrittle: true, cte: 1.0, density: 3.52, k: 2000.0, magnetic: 'Non-magnetic', uhv: true, source: 'Element Six', tags: ['Ultra-Stiff', 'Thermal', 'Wear', 'UHV'] },

  // 2. Semiconductor, Wafer Stage Ceramics & MMCs (14)
  { id: 'silicon-100', name: 'Monocrystalline Silicon <100>', grade: 'Semiconductor Wafer', category: 'Semiconductor & Stage Ceramics', E: 130.0, nu: 0.278, yieldStrength: 170, isBrittle: true, cte: 2.6, density: 2.33, k: 148.0, magnetic: 'Non-magnetic', uhv: true, source: 'SEMI / Hopcroft', tags: ['Semiconductor', 'MEMS', 'UHV'] },
  { id: 'sisic', name: 'SiSiC (Reaction-Bonded SiC)', grade: 'Schunk CarSIK / CoorsTek', category: 'Semiconductor & Stage Ceramics', E: 360.0, nu: 0.19, yieldStrength: 350, isBrittle: true, cte: 4.0, density: 3.07, k: 150.0, magnetic: 'Non-magnetic', uhv: true, source: 'Schunk / CoorsTek', tags: ['Semiconductor', 'Wafer Stage', 'High Stiffness', 'UHV'] },
  { id: 'ssic', name: 'SSiC (Sintered SiC)', grade: 'CoorsTek SC-30 / Hexoloy', category: 'Semiconductor & Stage Ceramics', E: 410.0, nu: 0.21, yieldStrength: 480, isBrittle: true, cte: 4.0, density: 3.15, k: 125.0, magnetic: 'Non-magnetic', uhv: true, source: 'CoorsTek / Saint-Gobain', tags: ['Semiconductor', 'Wafer Stage', 'Wear', 'UHV'] },
  { id: 'cvd-sic', name: 'CVD Silicon Carbide (Pure)', grade: 'CoorsTek PureSiC', category: 'Semiconductor & Stage Ceramics', E: 466.0, nu: 0.21, yieldStrength: 470, isBrittle: true, cte: 2.4, density: 3.21, k: 300.0, magnetic: 'Non-magnetic', uhv: true, source: 'CoorsTek', tags: ['Semiconductor', 'Optical Mirror', 'UHV'] },
  { id: 'si3n4', name: 'Silicon Nitride Si3N4', grade: 'CeramTec SL200 / Kyocera SN-220', category: 'Semiconductor & Stage Ceramics', E: 310.0, nu: 0.27, yieldStrength: 650, isBrittle: true, cte: 3.2, density: 3.21, k: 25.0, magnetic: 'Non-magnetic', uhv: true, source: 'CeramTec / Kyocera', tags: ['Hybrid Bearing', 'Non-magnetic', 'UHV'] },
  { id: 'al2o3-997', name: 'Alumina Al2O3 (99.7%)', grade: 'CeramTec Rubalit / Kyocera A-479', category: 'Semiconductor & Stage Ceramics', E: 370.0, nu: 0.23, yieldStrength: 360, isBrittle: true, cte: 7.2, density: 3.92, k: 30.0, magnetic: 'Non-magnetic', uhv: true, source: 'CeramTec', tags: ['Insulator', 'UHV', 'Semiconductor'] },
  { id: 'aln', name: 'Aluminum Nitride AlN', grade: 'CeramTec Alunit / Tokuyama', category: 'Semiconductor & Stage Ceramics', E: 330.0, nu: 0.24, yieldStrength: 320, isBrittle: true, cte: 4.5, density: 3.26, k: 180.0, magnetic: 'Non-magnetic', uhv: true, source: 'CeramTec', tags: ['Semiconductor', 'Thermal', 'UHV'] },
  { id: 'shapal', name: 'Shapal Hi-M Soft (Machinable AlN)', grade: 'Tokuyama AlN-BN', category: 'Semiconductor & Stage Ceramics', E: 186.0, nu: 0.24, yieldStrength: 300, isBrittle: true, cte: 4.4, density: 2.88, k: 92.0, magnetic: 'Non-magnetic', uhv: true, source: 'Tokuyama', tags: ['Machinable Ceramic', 'UHV', 'Semiconductor', 'Analytical'] },
  { id: 'zro2', name: 'Zirconia ZrO2 (Y-TZP)', grade: 'Kyocera Z-201N / CeramTec', category: 'Semiconductor & Stage Ceramics', E: 210.0, nu: 0.31, yieldStrength: 1000, isBrittle: true, cte: 10.5, density: 6.05, k: 2.5, magnetic: 'Non-magnetic', uhv: true, source: 'Kyocera', tags: ['Kinematic', 'Wear', 'Non-magnetic', 'UHV'] },
  { id: 'cordierite', name: 'Cordierite Ceramic', grade: 'Kyocera CO-220', category: 'Semiconductor & Stage Ceramics', E: 145.0, nu: 0.26, yieldStrength: 180, isBrittle: true, cte: 0.1, density: 2.50, k: 4.0, magnetic: 'Non-magnetic', uhv: true, source: 'Kyocera', tags: ['Ultra-low CTE', 'Semiconductor', 'UHV'] },
  { id: 'macor', name: 'Macor Machinable Glass-Ceramic', grade: 'Corning Macor', category: 'Semiconductor & Stage Ceramics', E: 66.9, nu: 0.29, yieldStrength: 94, isBrittle: true, cte: 9.3, density: 2.52, k: 1.46, magnetic: 'Non-magnetic', uhv: true, source: 'Corning', tags: ['Machinable Ceramic', 'UHV', 'Analytical', 'Insulator'] },
  { id: 'hbn', name: 'Hexagonal Boron Nitride (h-BN)', grade: 'Saint-Gobain Combat AX05', category: 'Semiconductor & Stage Ceramics', E: 43.0, nu: 0.23, yieldStrength: 45, isBrittle: true, cte: 1.5, density: 1.92, k: 75.0, magnetic: 'Non-magnetic', uhv: true, source: 'Saint-Gobain', tags: ['Thermal', 'Insulator', 'UHV'] },
  { id: 'alsic-9', name: 'AlSiC-9 (63% SiC / Al MMC)', grade: 'CPS Technologies', category: 'Semiconductor & Stage Ceramics', E: 190.0, nu: 0.24, yieldStrength: 400, isBrittle: true, cte: 8.4, density: 3.01, k: 180.0, magnetic: 'Non-magnetic', uhv: true, source: 'CPS Tech', tags: ['MMC', 'Wafer Stage', 'Thermal', 'Semiconductor'] },
  { id: 'albemet-162', name: 'AlBeMet AM162 (62% Be / 38% Al)', grade: 'Materion MMC', category: 'Semiconductor & Stage Ceramics', E: 193.0, nu: 0.17, yieldStrength: 276, isBrittle: false, cte: 13.9, density: 2.10, k: 210.0, magnetic: 'Non-magnetic', uhv: true, source: 'Materion', tags: ['MMC', 'Ultra-Stiff', 'Semiconductor', 'Optical'] },

  // 3. European / Dutch Bearing, Gear & Tool Steels (DIN/EN Werkstoffnummer) (14)
  { id: '100cr6', name: '100Cr6 Bearing Steel', grade: '1.3505 / AISI 52100 (62 HRC)', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 2030, isBrittle: false, cte: 11.5, density: 7.81, k: 46.0, magnetic: 'Ferromagnetic', uhv: false, source: 'ISO 683-17 / SKF', tags: ['Bearing', 'High Hardness'] },
  { id: 'm50', name: 'M50 Bearing Steel (80MoCrV42-16)', grade: '1.3551 / AMS 6491 (62 HRC)', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 2200, isBrittle: false, cte: 11.2, density: 7.87, k: 34.0, magnetic: 'Ferromagnetic', uhv: false, source: 'AMS 6491', tags: ['Spindle Bearing', 'High Temp'] },
  { id: '440c', name: 'X105CrMo17 (AISI 440C)', grade: '1.4125 / 58 HRC (HV 620)', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 200.0, nu: 0.29, yieldStrength: 1900, isBrittle: false, cte: 10.2, density: 7.70, k: 24.2, magnetic: 'Ferromagnetic', uhv: true, source: 'EN 10088', tags: ['Stainless Bearing', 'Kinematic', 'UHV'] },
  { id: 'cronidur30', name: 'Cronidur 30 (X30CrMoN15-1)', grade: '1.4108 / 60 HRC (UHV Bearing)', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 213.0, nu: 0.29, yieldStrength: 2050, isBrittle: false, cte: 10.4, density: 7.67, k: 23.0, magnetic: 'Ferromagnetic', uhv: true, source: 'Schaeffler / Energietechnik', tags: ['UHV Bearing', 'Corrosion', 'Semiconductor'] },
  { id: '420', name: 'X20Cr13 (AISI 420)', grade: '1.4021 / HV 541', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 200.0, nu: 0.24, yieldStrength: 1360, isBrittle: false, cte: 10.5, density: 7.70, k: 30.0, magnetic: 'Ferromagnetic', uhv: true, source: 'EN 10088', tags: ['Tool Steel', 'Corrosion'] },
  { id: 'stavax', name: 'Stavax ESR (Uddeholm)', grade: '1.2083 / 52 HRC', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 200.0, nu: 0.29, yieldStrength: 1500, isBrittle: false, cte: 11.0, density: 7.80, k: 16.0, magnetic: 'Ferromagnetic', uhv: true, source: 'Uddeholm', tags: ['Precision Mold', 'Optical Polish'] },
  { id: 'sverker21', name: 'Sverker 21 / D2 (X153CrMoV12)', grade: '1.2379 / 60 HRC', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 1850, isBrittle: false, cte: 10.8, density: 7.70, k: 20.0, magnetic: 'Ferromagnetic', uhv: false, source: 'Uddeholm', tags: ['Tool Steel', 'Wear'] },
  { id: 'vanadis4e', name: 'Vanadis 4 Extra (PM Steel)', grade: 'Uddeholm PM / 60 HRC', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 206.0, nu: 0.30, yieldStrength: 2150, isBrittle: false, cte: 11.0, density: 7.70, k: 30.0, magnetic: 'Ferromagnetic', uhv: false, source: 'Uddeholm', tags: ['PM Tool Steel', 'High Toughness'] },
  { id: 'toolox44', name: 'Toolox 44 (SSAB Pre-Hardened)', grade: '45 HRC / Low Residual Stress', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 1300, isBrittle: false, cte: 11.5, density: 7.80, k: 33.0, magnetic: 'Ferromagnetic', uhv: false, source: 'SSAB', tags: ['EU Standard', 'Fixtures', 'Precision'] },
  { id: '16mncr5', name: '16MnCr5 Case-Hardened Steel', grade: '1.7131 / 60 HRC Case', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 1550, isBrittle: false, cte: 11.5, density: 7.85, k: 44.0, magnetic: 'Ferromagnetic', uhv: false, source: 'EN 10084', tags: ['Gears', 'Linear Guides'] },
  { id: '42crmo4', name: '42CrMo4 (AISI 4140)', grade: '1.7225 / QT', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.29, yieldStrength: 900, isBrittle: false, cte: 11.8, density: 7.85, k: 42.6, magnetic: 'Ferromagnetic', uhv: false, source: 'EN 10083', tags: ['Gears', 'Shafts'] },
  { id: 'c45', name: 'C45 Carbon Steel', grade: '1.0503 / AISI 1045', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 490, isBrittle: false, cte: 11.5, density: 7.85, k: 49.8, magnetic: 'Ferromagnetic', uhv: false, source: 'EN 10083', tags: ['General Mech'] },
  { id: 's355', name: 'Steel S355J2', grade: '1.0577 / EN 10025', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 355, isBrittle: false, cte: 12.0, density: 7.85, k: 45.0, magnetic: 'Ferromagnetic', uhv: false, source: 'EN 10025', tags: ['Structural', 'Frames'] },
  { id: 's235', name: 'Steel S235JR', grade: '1.0038 / EN 10025', category: 'Bearing, Gear & Tool Steels (DIN/EN)', E: 210.0, nu: 0.30, yieldStrength: 235, isBrittle: false, cte: 12.0, density: 7.85, k: 50.0, magnetic: 'Ferromagnetic', uhv: false, source: 'EN 10025', tags: ['Structural'] },

  // 4. UHV Stainless, Magnetic Shielding, Flexures & Superalloys (16)
  { id: '316l', name: 'Stainless 316L (UHV)', grade: '1.4404 / X2CrNiMo17-12-2', category: 'UHV Stainless, Shielding & Superalloys', E: 193.0, nu: 0.29, yieldStrength: 240, isBrittle: false, cte: 16.0, density: 8.00, k: 15.0, magnetic: 'Non-magnetic', uhv: true, source: 'EN 10088', tags: ['UHV', 'Non-magnetic', 'Semiconductor'] },
  { id: '316lvm', name: 'Stainless 316LVM / 1.4435', grade: '1.4435 / Vacuum-Melted UHV', category: 'UHV Stainless, Shielding & Superalloys', E: 195.0, nu: 0.29, yieldStrength: 270, isBrittle: false, cte: 16.0, density: 8.00, k: 15.0, magnetic: 'Non-magnetic', uhv: true, source: 'EN 10088 / CERN', tags: ['UHV', 'Ultra-Low Permeability', 'Semiconductor', 'Analytical'] },
  { id: '316ti', name: 'Stainless 316Ti (1.4571)', grade: '1.4571 / X6CrNiMoTi17-12-2', category: 'UHV Stainless, Shielding & Superalloys', E: 200.0, nu: 0.29, yieldStrength: 250, isBrittle: false, cte: 16.5, density: 8.00, k: 15.0, magnetic: 'Non-magnetic', uhv: true, source: 'EN 10088', tags: ['UHV', 'EU Standard'] },
  { id: '304', name: 'Stainless 304', grade: '1.4301 / HV 213', category: 'UHV Stainless, Shielding & Superalloys', E: 193.0, nu: 0.29, yieldStrength: 215, isBrittle: false, cte: 17.2, density: 7.90, k: 16.2, magnetic: 'Non-magnetic', uhv: true, source: 'EN 10088', tags: ['UHV', 'General'] },
  { id: '303', name: 'Stainless 303 (Free-Machining)', grade: '1.4305 / X8CrNiS18-9', category: 'UHV Stainless, Shielding & Superalloys', E: 193.0, nu: 0.29, yieldStrength: 240, isBrittle: false, cte: 17.2, density: 7.90, k: 16.0, magnetic: 'Non-magnetic', uhv: false, source: 'EN 10088', tags: ['Machining'] },
  { id: '301', name: 'Stainless 301 (Spring Steel)', grade: '1.4310 / HV 400', category: 'UHV Stainless, Shielding & Superalloys', E: 180.0, nu: 0.29, yieldStrength: 1100, isBrittle: false, cte: 16.9, density: 7.90, k: 16.0, magnetic: 'Weakly magnetic', uhv: true, source: 'EN 10151', tags: ['Flexures', 'Springs'] },
  { id: '17-4ph', name: '17-4PH (H900)', grade: '1.4542 / X5CrNiCuNb16-4', category: 'UHV Stainless, Shielding & Superalloys', E: 196.0, nu: 0.272, yieldStrength: 1170, isBrittle: false, cte: 10.8, density: 7.80, k: 18.4, magnetic: 'Ferromagnetic', uhv: true, source: 'AMS 5643', tags: ['Precision', 'Flexures', 'Semiconductor'] },
  { id: 'maraging-300', name: 'Maraging 300 (18Ni300)', grade: '1.6358 / Aged', category: 'UHV Stainless, Shielding & Superalloys', E: 190.0, nu: 0.30, yieldStrength: 1950, isBrittle: false, cte: 10.1, density: 8.10, k: 25.0, magnetic: 'Ferromagnetic', uhv: true, source: 'AMS 6514', tags: ['Flexures', 'Ultra-High Strength'] },
  { id: 'invar-36', name: 'Invar 36 (FeNi36)', grade: '1.3912 / Pernifer 36', category: 'UHV Stainless, Shielding & Superalloys', E: 141.0, nu: 0.259, yieldStrength: 275, isBrittle: false, cte: 1.2, density: 8.05, k: 10.5, magnetic: 'Ferromagnetic', uhv: true, source: 'VDM / Aperam', tags: ['Ultra-low CTE', 'Optical', 'Analytical', 'UHV'] },
  { id: 'super-invar', name: 'Super Invar (32-5 FeNiCo)', grade: '1.3917 / Ultra-Low CTE', category: 'UHV Stainless, Shielding & Superalloys', E: 148.0, nu: 0.26, yieldStrength: 280, isBrittle: false, cte: 0.6, density: 8.15, k: 10.5, magnetic: 'Ferromagnetic', uhv: true, source: 'Aperam', tags: ['Ultra-low CTE', 'Optical', 'Metrology'] },
  { id: 'kovar', name: 'Kovar (FeNi29Co17)', grade: '1.3981 / ASTM F15', category: 'UHV Stainless, Shielding & Superalloys', E: 138.0, nu: 0.317, yieldStrength: 345, isBrittle: false, cte: 5.1, density: 8.36, k: 17.3, magnetic: 'Ferromagnetic', uhv: true, source: 'ASTM F15', tags: ['Glass-to-Metal', 'UHV', 'Analytical'] },
  { id: 'mumetal', name: 'MuMetal / Permalloy 80', grade: '1.3926 / Ni77Fe16Cu5Cr2', category: 'UHV Stainless, Shielding & Superalloys', E: 205.0, nu: 0.29, yieldStrength: 280, isBrittle: false, cte: 12.5, density: 8.70, k: 19.0, magnetic: 'High-mu Shield', uhv: true, source: 'VACUUMSCHMELZE', tags: ['SEM/TEM', 'Magnetic Shielding', 'Analytical', 'UHV'] },
  { id: 'inconel-718', name: 'Inconel 718', grade: '2.4668 / AMS 5662', category: 'UHV Stainless, Shielding & Superalloys', E: 205.0, nu: 0.29, yieldStrength: 1035, isBrittle: false, cte: 13.0, density: 8.19, k: 11.4, magnetic: 'Non-magnetic', uhv: true, source: 'Special Metals', tags: ['Non-magnetic', 'High Temp', 'Semiconductor', 'UHV'] },
  { id: 'hastelloy-c276', name: 'Hastelloy C-276', grade: '2.4819 / NiMo16Cr15W', category: 'UHV Stainless, Shielding & Superalloys', E: 205.0, nu: 0.31, yieldStrength: 355, isBrittle: false, cte: 11.2, density: 8.89, k: 10.2, magnetic: 'Non-magnetic', uhv: true, source: 'Haynes', tags: ['Corrosion', 'Process Gases', 'Semiconductor'] },
  { id: 'mp35n', name: 'MP35N (CoNiCrMo)', grade: 'AMS 5844 / Aged', category: 'UHV Stainless, Shielding & Superalloys', E: 233.0, nu: 0.226, yieldStrength: 1650, isBrittle: false, cte: 12.8, density: 8.43, k: 11.2, magnetic: 'Non-magnetic', uhv: true, source: 'SPS / Fort Wayne', tags: ['Non-magnetic', 'Flexures', 'Fasteners', 'UHV'] },
  { id: 'elgiloy', name: 'Elgiloy / Phynox (CoCrNi)', grade: '2.4711 / Spring Temper', category: 'UHV Stainless, Shielding & Superalloys', E: 190.0, nu: 0.226, yieldStrength: 1500, isBrittle: false, cte: 12.7, density: 8.30, k: 12.5, magnetic: 'Non-magnetic', uhv: true, source: 'Elgiloy', tags: ['Non-magnetic', 'Springs', 'Analytical'] },

  // 5. Aluminum, Titanium & Copper Alloys (14)
  { id: 'al-6082', name: 'Aluminum EN AW-6082-T6', grade: '3.2315 / HV 99', category: 'Aluminum, Titanium & Copper Alloys', E: 70.0, nu: 0.33, yieldStrength: 260, isBrittle: false, cte: 23.1, density: 2.70, k: 170.0, magnetic: 'Non-magnetic', uhv: true, source: 'EN 573 / EN 755', tags: ['EU Standard', 'Lightweight', 'UHV'] },
  { id: 'al-6061', name: 'Aluminum 6061-T6', grade: '3.3211 / HV 107', category: 'Aluminum, Titanium & Copper Alloys', E: 68.9, nu: 0.33, yieldStrength: 255, isBrittle: false, cte: 23.6, density: 2.70, k: 167.0, magnetic: 'Non-magnetic', uhv: true, source: 'AMS 4027', tags: ['Vacuum', 'Lightweight'] },
  { id: 'al-7075', name: 'Aluminum 7075-T651', grade: '3.4365 / HV 175', category: 'Aluminum, Titanium & Copper Alloys', E: 71.7, nu: 0.33, yieldStrength: 503, isBrittle: false, cte: 23.4, density: 2.81, k: 130.0, magnetic: 'Non-magnetic', uhv: false, source: 'AMS 4078', tags: ['High Strength', 'Stages'] },
  { id: 'al-5083', name: 'Aluminum 5083-H32', grade: '3.3547 / HV 98', category: 'Aluminum, Titanium & Copper Alloys', E: 70.3, nu: 0.33, yieldStrength: 250, isBrittle: false, cte: 23.8, density: 2.66, k: 117.0, magnetic: 'Non-magnetic', uhv: true, source: 'EN 485', tags: ['Cryo', 'UHV', 'Chambers'] },
  { id: 'alca5-mic6', name: 'Cast Tooling Plate (Alca 5 / MIC-6)', grade: 'EN AW-5083 Cast Stress-Relieved', category: 'Aluminum, Titanium & Copper Alloys', E: 71.0, nu: 0.33, yieldStrength: 135, isBrittle: false, cte: 23.8, density: 2.66, k: 120.0, magnetic: 'Non-magnetic', uhv: true, source: 'Aleris / Arconic', tags: ['Baseplates', 'Low Warp', 'EU Standard'] },
  { id: 'al-5052', name: 'Aluminum 5052-H32', grade: '3.3523 / HV 68', category: 'Aluminum, Titanium & Copper Alloys', E: 70.3, nu: 0.33, yieldStrength: 193, isBrittle: false, cte: 23.8, density: 2.68, k: 138.0, magnetic: 'Non-magnetic', uhv: true, source: 'EN 485', tags: ['Sheet Metal'] },
  { id: 'al-6063', name: 'Aluminum 6063-T6', grade: '3.3206 / HV 83', category: 'Aluminum, Titanium & Copper Alloys', E: 68.9, nu: 0.33, yieldStrength: 214, isBrittle: false, cte: 23.4, density: 2.70, k: 200.0, magnetic: 'Non-magnetic', uhv: false, source: 'EN 755', tags: ['Extrusions'] },
  { id: 'ti-6al4v', name: 'Titanium Ti-6Al-4V (Grade 5)', grade: '3.7165 / AMS 4911', category: 'Aluminum, Titanium & Copper Alloys', E: 113.8, nu: 0.34, yieldStrength: 880, isBrittle: false, cte: 8.6, density: 4.43, k: 6.7, magnetic: 'Non-magnetic', uhv: true, source: 'AMS 4911', tags: ['Non-magnetic', 'Flexures', 'UHV', 'Semiconductor'] },
  { id: 'ti-gr2', name: 'Titanium Grade 2 (CP-Ti)', grade: '3.7035 / ASTM B348', category: 'Aluminum, Titanium & Copper Alloys', E: 105.0, nu: 0.34, yieldStrength: 345, isBrittle: false, cte: 8.6, density: 4.51, k: 16.4, magnetic: 'Non-magnetic', uhv: true, source: 'ASTM B348', tags: ['Non-magnetic', 'UHV', 'Analytical'] },
  { id: 'cube2', name: 'Beryllium Copper CuBe2', grade: '2.1247 / C17200 (TH04)', category: 'Aluminum, Titanium & Copper Alloys', E: 131.0, nu: 0.285, yieldStrength: 1100, isBrittle: false, cte: 17.8, density: 8.25, k: 105.0, magnetic: 'Non-magnetic', uhv: true, source: 'Materion / Wieland', tags: ['Non-magnetic', 'Analytical', 'Kinematic', 'UHV'] },
  { id: 'cucr1zr', name: 'Copper CuCr1Zr', grade: '2.1293 / C18150', category: 'Aluminum, Titanium & Copper Alloys', E: 128.0, nu: 0.33, yieldStrength: 380, isBrittle: false, cte: 17.0, density: 8.89, k: 320.0, magnetic: 'Non-magnetic', uhv: true, source: 'EN 12163', tags: ['Thermal', 'Semiconductor', 'UHV'] },
  { id: 'ofhc-cu', name: 'OFHC Copper (C10100)', grade: '2.0040 / Half-Hard', category: 'Aluminum, Titanium & Copper Alloys', E: 117.0, nu: 0.34, yieldStrength: 220, isBrittle: false, cte: 16.5, density: 8.94, k: 391.0, magnetic: 'Non-magnetic', uhv: true, source: 'ASTM F68', tags: ['UHV', 'Thermal', 'Gaskets', 'Non-magnetic'] },
  { id: 'cusn8', name: 'Phosphor Bronze CuSn8', grade: '2.1030 / C52100', category: 'Aluminum, Titanium & Copper Alloys', E: 115.0, nu: 0.34, yieldStrength: 450, isBrittle: false, cte: 18.2, density: 8.80, k: 67.0, magnetic: 'Non-magnetic', uhv: true, source: 'Wieland', tags: ['Non-magnetic', 'Bushings', 'Anti-galling'] },
  { id: 'cusn12', name: 'Bearing Bronze CuSn12', grade: '2.1052 / CC483K', category: 'Aluminum, Titanium & Copper Alloys', E: 100.0, nu: 0.34, yieldStrength: 150, isBrittle: false, cte: 18.5, density: 8.60, k: 54.0, magnetic: 'Non-magnetic', uhv: false, source: 'EN 1982', tags: ['Worm Gears', 'Bushings'] },

  // 6. Hardmetals, Refractories & Precious Metals (8)
  { id: 'wc-co', name: 'Tungsten Carbide WC-6%Co', grade: 'ISO K10 / 92 HRA', category: 'Hardmetals, Refractories & Precious', E: 630.0, nu: 0.22, yieldStrength: 1500, isBrittle: true, cte: 4.9, density: 14.9, k: 100.0, magnetic: 'Weakly magnetic', uhv: true, source: 'Ceratizit / Sandvik', tags: ['Kinematic Balls', 'Gauge Blocks', 'Wear', 'UHV'] },
  { id: 'wc-ni', name: 'Non-Magnetic Tungsten Carbide WC-Ni', grade: 'Nickel-Binder / SEM-Safe', category: 'Hardmetals, Refractories & Precious', E: 580.0, nu: 0.22, yieldStrength: 1350, isBrittle: true, cte: 5.2, density: 14.6, k: 75.0, magnetic: 'Non-magnetic', uhv: true, source: 'Ceratizit', tags: ['Non-magnetic', 'SEM/TEM', 'Kinematic', 'UHV'] },
  { id: 'be-s200f', name: 'Beryllium (S-200F / O-30)', grade: 'Optical / X-ray Structural', category: 'Hardmetals, Refractories & Precious', E: 303.0, nu: 0.08, yieldStrength: 240, isBrittle: true, cte: 11.4, density: 1.85, k: 216.0, magnetic: 'Non-magnetic', uhv: true, source: 'Materion', tags: ['Ultra-Stiff', 'X-ray', 'EUV', 'UHV'] },
  { id: 'tzm-mo', name: 'Molybdenum TZM', grade: 'Mo-0.5Ti-0.08Zr', category: 'Hardmetals, Refractories & Precious', E: 315.0, nu: 0.31, yieldStrength: 750, isBrittle: false, cte: 5.3, density: 10.22, k: 126.0, magnetic: 'Non-magnetic', uhv: true, source: 'Plansee', tags: ['UHV', 'Analytical', 'EUV', 'High Temp'] },
  { id: 'tungsten-w', name: 'Pure Tungsten (W)', grade: 'Plansee Sintered W', category: 'Hardmetals, Refractories & Precious', E: 411.0, nu: 0.28, yieldStrength: 750, isBrittle: true, cte: 4.5, density: 19.25, k: 173.0, magnetic: 'Non-magnetic', uhv: true, source: 'Plansee', tags: ['UHV', 'X-ray', 'Analytical', 'High Temp'] },
  { id: 'tantalum-ta', name: 'Tantalum (Ta)', grade: 'Plansee Annealed Ta', category: 'Hardmetals, Refractories & Precious', E: 186.0, nu: 0.34, yieldStrength: 220, isBrittle: false, cte: 6.3, density: 16.65, k: 57.5, magnetic: 'Non-magnetic', uhv: true, source: 'Plansee', tags: ['UHV', 'Corrosion', 'Analytical'] },
  { id: 'silver-ag', name: 'Fine Silver (Ag)', grade: 'UHV Anti-Galling / Plating', category: 'Hardmetals, Refractories & Precious', E: 83.0, nu: 0.37, yieldStrength: 55, isBrittle: false, cte: 18.9, density: 10.49, k: 429.0, magnetic: 'Non-magnetic', uhv: true, source: 'ASM Handbook', tags: ['UHV', 'Anti-galling', 'Electrical'] },
  { id: 'gold-au', name: 'Fine Gold (Au)', grade: 'Electrical / UHV Contacts', category: 'Hardmetals, Refractories & Precious', E: 79.0, nu: 0.42, yieldStrength: 40, isBrittle: false, cte: 14.2, density: 19.30, k: 318.0, magnetic: 'Non-magnetic', uhv: true, source: 'ASM Handbook', tags: ['UHV', 'Electrical', 'Analytical'] },

  // 7. UHV & Cleanroom Polymers (11)
  { id: 'vespel-sp1', name: 'Vespel SP-1 (Polyimide)', grade: 'DuPont SP-1', category: 'UHV & Cleanroom Polymers', E: 2.5, nu: 0.41, yieldStrength: 86, isBrittle: false, cte: 54.0, density: 1.43, k: 0.35, magnetic: 'Non-magnetic', uhv: true, source: 'DuPont / ASTM E595', tags: ['UHV', 'Semiconductor', 'Cleanroom'] },
  { id: 'kapton-hn', name: 'Kapton HN (Polyimide Film)', grade: 'DuPont HN', category: 'UHV & Cleanroom Polymers', E: 2.5, nu: 0.34, yieldStrength: 69, isBrittle: false, cte: 20.0, density: 1.42, k: 0.12, magnetic: 'Non-magnetic', uhv: true, source: 'DuPont', tags: ['UHV', 'Insulator', 'Cleanroom'] },
  { id: 'peek-450g', name: 'PEEK (Unfilled)', grade: 'Victrex 450G', category: 'UHV & Cleanroom Polymers', E: 3.8, nu: 0.40, yieldStrength: 100, isBrittle: false, cte: 47.0, density: 1.30, k: 0.25, magnetic: 'Non-magnetic', uhv: true, source: 'Victrex / ASTM E595', tags: ['UHV', 'Cleanroom', 'Analytical'] },
  { id: 'peek-cf30', name: 'PEEK-CF30 (30% Carbon)', grade: 'Victrex 450CA30', category: 'UHV & Cleanroom Polymers', E: 22.0, nu: 0.38, yieldStrength: 230, isBrittle: false, cte: 15.0, density: 1.40, k: 0.92, magnetic: 'Non-magnetic', uhv: true, source: 'Victrex', tags: ['ESD Safe', 'Semiconductor', 'UHV'] },
  { id: 'torlon-4203', name: 'Torlon 4203 (PAI)', grade: 'Solvay PAI', category: 'UHV & Cleanroom Polymers', E: 4.9, nu: 0.42, yieldStrength: 150, isBrittle: false, cte: 31.0, density: 1.42, k: 0.26, magnetic: 'Non-magnetic', uhv: true, source: 'Solvay', tags: ['Cleanroom', 'Wear', 'UHV'] },
  { id: 'ultem-1000', name: 'Ultem 1000 (PEI)', grade: 'SABIC Unfilled PEI', category: 'UHV & Cleanroom Polymers', E: 3.3, nu: 0.36, yieldStrength: 105, isBrittle: false, cte: 56.0, density: 1.27, k: 0.22, magnetic: 'Non-magnetic', uhv: true, source: 'SABIC', tags: ['Analytical', 'Cleanroom', 'Insulator'] },
  { id: 'pctfe', name: 'PCTFE (Kel-F / Neoflon)', grade: 'Cryogenic / UHV Seals', category: 'UHV & Cleanroom Polymers', E: 1.4, nu: 0.39, yieldStrength: 38, isBrittle: false, cte: 48.0, density: 2.11, k: 0.21, magnetic: 'Non-magnetic', uhv: true, source: 'Daikin', tags: ['Cryo', 'UHV', 'Chemical'] },
  { id: 'ertalyte', name: 'Ertalyte (PET-P)', grade: 'Mitsubishi Chem / Quadrant', category: 'UHV & Cleanroom Polymers', E: 3.4, nu: 0.37, yieldStrength: 80, isBrittle: false, cte: 60.0, density: 1.39, k: 0.29, magnetic: 'Non-magnetic', uhv: false, source: 'MCAM', tags: ['Wear', 'Precision'] },
  { id: 'pom-c', name: 'POM-C (Delrin / Acetal)', grade: 'Copolymer', category: 'UHV & Cleanroom Polymers', E: 2.8, nu: 0.35, yieldStrength: 65, isBrittle: false, cte: 110.0, density: 1.41, k: 0.31, magnetic: 'Non-magnetic', uhv: false, source: 'DuPont / Ensinger', tags: ['Low Friction'] },
  { id: 'uhmwpe', name: 'UHMW-PE (Tivar 1000)', grade: 'Ultra-High Molecular Weight', category: 'UHV & Cleanroom Polymers', E: 0.75, nu: 0.46, yieldStrength: 21, isBrittle: false, cte: 150.0, density: 0.93, k: 0.42, magnetic: 'Non-magnetic', uhv: false, source: 'MCAM', tags: ['Low Friction', 'Wear'] },
  { id: 'ptfe', name: 'PTFE (Teflon)', grade: 'Virgin PTFE', category: 'UHV & Cleanroom Polymers', E: 0.5, nu: 0.46, yieldStrength: 23, isBrittle: false, cte: 120.0, density: 2.16, k: 0.25, magnetic: 'Non-magnetic', uhv: true, source: 'Chemours', tags: ['Low Friction', 'Chemical', 'UHV'] },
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
    id: 'wafer-stage-zerodur',
    label: 'Wafer Stage Pin',
    desc: 'SiSiC spherical pin (R=25 mm) on Zerodur flat, 40 N',
    state: { contactType: 'sphere-plane', R1: 25, force: 40, mat1: 'sisic', mat2: 'zerodur', sameMaterial: false, friction: 0.1 },
  },
  {
    id: 'sem-nonmag-mount',
    label: 'SEM Non-Magnetic Mount',
    desc: 'WC-Ni ball (R=6 mm) on CuBe2 flat, 60 N (zero magnetic stray field)',
    state: { contactType: 'sphere-plane', R1: 6, force: 60, mat1: 'wc-ni', mat2: 'cube2', sameMaterial: false, friction: 0.12 },
  },
  {
    id: 'hybrid-bearing',
    label: 'Hybrid Si3N4 Bearing',
    desc: 'Si3N4 ball (R=6 mm) in 100Cr6 cup (R=6.3 mm), 500 N',
    state: { contactType: 'sphere-cup', R1: 6, R2: 6.3, force: 500, mat1: 'si3n4', mat2: '100cr6', sameMaterial: false, friction: 0, cycles: 1e7 },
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
        density: null,
        k: null,
        magnetic: 'Unknown',
        uhv: false,
        source: 'User CSV',
        tags: ['Custom'],
      });
    }
  }
  return out;
}

export function exportMaterialsCSV(materials) {
  const header = 'Name,Code,Youngs modulus [GPa],Poisson ratio,Yield strength [MPa],Category,CTE [ppm/K],Density [g/cm3],Thermal k [W/mK],Magnetic,UHV,Source';
  const rows = materials.map(
    (m) =>
      `${m.name},${m.grade || ''},${m.E},${m.nu},${m.yieldStrength},${m.category || 'Custom'},${m.cte ?? ''},${m.density ?? ''},${m.k ?? ''},${m.magnetic || ''},${m.uhv ? 'Yes' : 'No'},${m.source || ''}`
  );
  return [header, ...rows].join('\n');
}
