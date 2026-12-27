/**
 * Built-in engineering material library (SI base units: E in GPa, nu dimensionless, yield in MPa).
 * Combines OpenHertz Library.csv with standard precision-engineering steels, alloys, and ceramics.
 */

export const DEFAULT_MATERIALS = [
  { id: 'steel-s235', name: 'Steel S235', category: 'Steel', E: 210, nu: 0.30, yieldStrength: 235 },
  { id: 'steel-s275', name: 'Steel S275', category: 'Steel', E: 210, nu: 0.30, yieldStrength: 275 },
  { id: 'steel-s355', name: 'Steel S355', category: 'Steel', E: 210, nu: 0.30, yieldStrength: 355 },
  { id: 'bearing-52100', name: 'Bearing Steel 100Cr6 / AISI 52100', category: 'Steel', E: 210, nu: 0.30, yieldStrength: 2030 },
  { id: 'tool-420', name: 'Tool Steel AISI 420 (HV 541)', category: 'Steel', E: 200, nu: 0.24, yieldStrength: 1360 },
  { id: 'tool-440c', name: 'Tool Steel AISI 440C (HV 620)', category: 'Steel', E: 200, nu: 0.29, yieldStrength: 1900 },
  { id: 'ss-301', name: 'Stainless Steel AISI 301 (HV 400)', category: 'Stainless', E: 180, nu: 0.29, yieldStrength: 1100 },
  { id: 'ss-304', name: 'Stainless Steel AISI 304 (HV 213)', category: 'Stainless', E: 193, nu: 0.29, yieldStrength: 215 },
  { id: 'ss-314', name: 'Stainless Steel AISI 314 (HV 180)', category: 'Stainless', E: 200, nu: 0.29, yieldStrength: 300 },
  { id: 'ti-6al4v', name: 'Titanium Ti-6Al-4V (Grade 5)', category: 'Titanium', E: 113.8, nu: 0.34, yieldStrength: 880 },
  { id: 'al-5052', name: 'Aluminum 5052-H32 (HV 68)', category: 'Aluminum', E: 70.3, nu: 0.33, yieldStrength: 193 },
  { id: 'al-5083', name: 'Aluminum 5083-H32 (HV 98)', category: 'Aluminum', E: 70.3, nu: 0.33, yieldStrength: 250 },
  { id: 'al-6061', name: 'Aluminum 6061-T6 (HV 107)', category: 'Aluminum', E: 68.9, nu: 0.33, yieldStrength: 255 },
  { id: 'al-6063', name: 'Aluminum 6063-T6 (HV 83)', category: 'Aluminum', E: 68.9, nu: 0.33, yieldStrength: 214 },
  { id: 'al-6082', name: 'Aluminum 6082-T6 (HV 99)', category: 'Aluminum', E: 70.0, nu: 0.33, yieldStrength: 260 },
  { id: 'al-7075', name: 'Aluminum 7075-T6 (HV 175)', category: 'Aluminum', E: 71.7, nu: 0.33, yieldStrength: 503 },
  { id: 'si3n4', name: 'Silicon Nitride Si3N4', category: 'Ceramic', E: 290, nu: 0.28, yieldStrength: 610 },
  { id: 'al2o3', name: 'Aluminum Oxide Al2O3', category: 'Ceramic', E: 370, nu: 0.23, yieldStrength: 360 },
  { id: 'sic', name: 'Silicon Carbide SiC', category: 'Ceramic', E: 410, nu: 0.21, yieldStrength: 480 },
  { id: 'zro2', name: 'Zirconia ZrO2', category: 'Ceramic', E: 200, nu: 0.31, yieldStrength: 1000 },
  { id: 'sio2', name: 'Fused Silica SiO2', category: 'Glass', E: 73.1, nu: 0.17, yieldStrength: 55 },
  { id: 'wc', name: 'Tungsten Carbide WC-Co', category: 'Carbide', E: 600, nu: 0.22, yieldStrength: 1500 },
  { id: 'peek', name: 'PEEK (Unfilled)', category: 'Polymer', E: 3.8, nu: 0.40, yieldStrength: 100 },
];

export function parseMaterialsCSV(csvText) {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map((s) => s.trim());
    if (parts.length < 4) continue;
    const name = parts[0];
    const E = parseFloat(parts[1]);
    const nu = parseFloat(parts[2]);
    const yieldStrength = parseFloat(parts[3]);
    if (name && Number.isFinite(E) && Number.isFinite(nu) && Number.isFinite(yieldStrength)) {
      out.push({
        id: 'custom-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name,
        category: 'Custom',
        E,
        nu,
        yieldStrength,
      });
    }
  }
  return out;
}

export function exportMaterialsCSV(materials) {
  const header = 'Name,Elasticity_GPa,Poisson,Yield_MPa';
  const rows = materials.map((m) => `${m.name},${m.E},${m.nu},${m.yieldStrength}`);
  return [header, ...rows].join('\n');
}
