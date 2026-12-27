/**
 * Bilingual UI localization (English / Nederlands).
 */

export const I18N = {
  en: {
    subtitle: 'Precision Hertzian Contact Mechanics · Circular, Elliptical & Line',
    secGeometry: '1. Geometry & Load',
    secMaterials: '2. Materials',
    secAdvanced: '+ Advanced Physics (Slip · Roughness · Lifetime · Adhesion)',
    tabResults: 'Results',
    tabPlots: 'Plots',
    tabEquations: 'Equations',
    tabMaterials: 'Materials',
    tabHelp: 'Validation & Help',
    contactType: 'Contact Type',
    normalLoad: 'Normal Load F',
    body1Mat: 'Body 1 Material',
    body2Mat: 'Body 2 Material',
    sameMat: 'Same material for Body 2',
    exportCSV: 'CSV',
    exportJSON: 'JSON',
    downloadPNG: 'Download PNG',
    darkTheme: 'Dark',
    lightTheme: 'Light',
    plotZProfile: '1D Subsurface Stress along Z-Axis',
    plotContour: '2D Subsurface Stress Contour (X-Z Plane)',
    plotSurfaceStress: '1D Surface Stress at z = 0 (X / Y Axis)',
    plotSurfaceDisp: '1D Surface Displacement dZ (X / Y Axis)',
    plotFD: 'Force vs Displacement F(δ)',
    plotSweep: 'Parametric Design Sweep (R₁ / F)',
  },
  nl: {
    subtitle: 'Precisie Hertz-contactmechanica · Cirkelvormig, Elliptisch & Lijn',
    secGeometry: '1. Geometrie & Belasting',
    secMaterials: '2. Materialen',
    secAdvanced: '+ Geavanceerde fysica (Slip · Ruwheid · Levensduur · Adhesie)',
    tabResults: 'Resultaten',
    tabPlots: 'Grafieken',
    tabEquations: 'Vergelijkingen',
    tabMaterials: 'Materialen',
    tabHelp: 'Validatie & Help',
    contactType: 'Contacttype',
    normalLoad: 'Normaalkracht F',
    body1Mat: 'Materiaal lichaam 1',
    body2Mat: 'Materiaal lichaam 2',
    sameMat: 'Zelfde materiaal voor lichaam 2',
    exportCSV: 'CSV',
    exportJSON: 'JSON',
    downloadPNG: 'Download PNG',
    darkTheme: 'Donker',
    lightTheme: 'Licht',
    plotZProfile: '1D Subsurface spanning langs Z-as',
    plotContour: '2D Subsurface spanningscontour (X-Z vlak)',
    plotSurfaceStress: '1D Oppervlaktespanning op z = 0 (X / Y as)',
    plotSurfaceDisp: '1D Oppervlakteverplaatsing dZ (X / Y as)',
    plotFD: 'Kracht vs indrukking F(δ)',
    plotSweep: 'Parametrische ontwerpsweep (R₁ / F)',
  },
};

export function t(lang, key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
}
