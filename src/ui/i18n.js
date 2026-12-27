/**
 * Bilingual UI localization (English / Nederlands).
 */

export const I18N = {
  en: {
    subtitle: 'FLOSS Hertzian Contact Mechanics · Circular, Elliptical & Line Contacts',
    secGeometry: '1. Contact Geometry',
    secMaterials: '2. Materials',
    secFriction: '3. Tangential Load / Full Slip (Friction μ)',
    secExtensions: '4. Roughness, Rolling Lifetime & Adhesion',
    secMatMgr: '5. Material Library Manager (Add / Edit / Delete / CSV)',
    tabResults: 'Results',
    tabPlots: 'Interactive Plots',
    tabEquations: 'Equations (LaTeX)',
    tabHelp: 'Help & Traceability',
    contactType: 'Contact Type',
    normalLoad: 'Normal Load F',
    body1Mat: 'Body 1 Material',
    body2Mat: 'Body 2 Material',
    sameMat: 'Body 2 uses the same material as Body 1',
    exportCSV: 'Export CSV',
    exportJSON: 'Export JSON',
    downloadPNG: 'Download PNG',
    darkTheme: 'Dark Theme',
    lightTheme: 'Light Theme',
    plotZProfile: '1D Subsurface Stress along Z-Axis',
    plotContour: '2D Subsurface Stress Contour (X-Z Plane)',
    plotSurfaceStress: '1D Surface Stress at z = 0 (X / Y Axis)',
    plotSurfaceDisp: '1D Surface Displacement dZ (X / Y Axis)',
    plotFD: 'Force vs Displacement F(δ)',
  },
  nl: {
    subtitle: 'FLOSS Hertz-contactmechanica · Cirkelvormig, Elliptisch & Lijncontact',
    secGeometry: '1. Contactgeometrie',
    secMaterials: '2. Materialen',
    secFriction: '3. Tangentiële belasting / Volledige slip (Wrijving μ)',
    secExtensions: '4. Ruwheid, Levensduur & Adhesie',
    secMatMgr: '5. Materiaalbibliotheek beheren (Toevoegen / Wijzigen / CSV)',
    tabResults: 'Resultaten',
    tabPlots: 'Interactieve grafieken',
    tabEquations: 'Vergelijkingen (LaTeX)',
    tabHelp: 'Help & Traceerbaarheid',
    contactType: 'Contacttype',
    normalLoad: 'Normaalkracht F',
    body1Mat: 'Materiaal lichaam 1',
    body2Mat: 'Materiaal lichaam 2',
    sameMat: 'Lichaam 2 gebruikt hetzelfde materiaal als lichaam 1',
    exportCSV: 'Exporteer CSV',
    exportJSON: 'Exporteer JSON',
    downloadPNG: 'Download PNG',
    darkTheme: 'Donker thema',
    lightTheme: 'Licht thema',
    plotZProfile: '1D Subsurface spanning langs Z-as',
    plotContour: '2D Subsurface spanningscontour (X-Z vlak)',
    plotSurfaceStress: '1D Oppervlaktespanning op z = 0 (X / Y as)',
    plotSurfaceDisp: '1D Oppervlakteverplaatsing dZ (X / Y as)',
    plotFD: 'Kracht vs indrukking F(δ)',
  },
};

export function t(lang, key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
}
