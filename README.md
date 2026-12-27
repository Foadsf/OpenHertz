# OpenHertz

[![Test and Deploy GitHub Pages](https://github.com/Foadsf/OpenHertz/actions/workflows/pages.yml/badge.svg)](https://github.com/Foadsf/OpenHertz/actions/workflows/pages.yml)
[![Virtual Experiments (GNU Octave & Elmer FEM)](https://github.com/Foadsf/OpenHertz/actions/workflows/verify-fem.yml/badge.svg)](https://github.com/Foadsf/OpenHertz/actions/workflows/verify-fem.yml)

**OpenHertz** is a cross-platform Free, Libre, and Open Source Software (FLOSS) web application and ES6 JavaScript library for precision Hertzian contact mechanics and tribology. It runs 100% client-side in any modern desktop or mobile browser with zero installation or server backend, and is named after [Heinrich Rudolf Hertz (1857-1894)](https://en.wikipedia.org/wiki/Heinrich_Hertz) to honor his pioneering work in contact mechanics.

Try it live at **[foadsf.github.io/OpenHertz](https://foadsf.github.io/OpenHertz/)**.

---

## Capabilities

### Contact Geometries (12 Built-In Types)
- **Circular contacts**: Sphere on Flat Plane, Sphere on Sphere, Sphere in Concave Cup (internal)
- **2D Line contacts**: Cylinder on Flat Plane, Parallel Cylinders, Cylinder in Concave Groove (internal)
- **3D Elliptical contacts**: Sphere on Cylinder, Sphere in Concave Pipe, Torus / O-Ring on Plane, Perpendicular Cylinders ($90^\circ$), Crossed Cylinders at arbitrary skew angle $\psi$, and General 3D Elliptical Contact ($R_{1x}, R_{1y}, R_{2x}, R_{2y}, \psi$ with flat-plane $\infty$ toggles and negative concave radii)
- **Bidirectional `F ↔ δ` Loading**: Solve either Normal Load $F \to \delta$ or Target Approach $\delta \to F$ (exact analytical scaling for 3D elliptical, Brent root-finding for nonlinear 2D Johnson line contacts)

### Physics & Numerical Solvers
- **Exact Elliptical Geometry**: Greenwood (2018) formulation using Carlson symmetric elliptic integrals ($R_F, R_D$) solved via Brent's method to machine precision (`< 1e-12`).
- **Stiffness & Energy**: Local normal stiffness $C_z = \mathrm{d}F/\mathrm{d}\delta$, Mindlin (1949) no-slip tangential stiffnesses $C_x, C_y$ (circular and elliptical via AGM complete elliptic integrals $K, E$), Johnson finite-depth line compression ($D_1, D_2$), and elastic strain energy $U$.
- **Exact Subsurface Stress Fields (Body 1 & Body 2)**:
  - Singularity-free Carlson $R_D$ Z-axis stresses for arbitrary aspect ratio $k = b/a \in (0, 1]$ and Poisson's ratio $\nu \in [0, 0.5)$
  - Exact 3D off-axis elliptical normal + full-slip tangential stress tensor via Whittaker-Radon projection (verified against 2D Boussinesq/Cerruti quadrature)
  - Exact 2D line normal + full-slip tangential stress tensor (Smith & Liu 1953)
  - Surface rim tensile stresses at $(a, 0)$ and $(0, b)$ and rolling-contact orthogonal shear stresses $\tau_{zx}, \tau_{zy}$
- **Tribology & Beyond-Hertz Extensions**:
  - **Cattaneo-Mindlin Partial Slip & Fretting**: Stick-zone radius $c$, slip annulus $a-c$, tangential micro-displacement $\delta_t$, and Mindlin-Deresiewicz cyclic fretting energy dissipation $\Delta W$
  - **Surface Roughness**: Greenwood-Tripp / Johnson normalized roughness parameter $\alpha = \sigma/\delta$ correction and validity alerts
  - **Rolling Lifetime & Minimum Hardness**: Wöhler endurance derating $Z_N$ and minimum required hardness in Brinell (HB), Vickers (HV), and Rockwell C (HRC)
  - **Adhesion**: Tabor parameter $\mu_T$, JKR, DMT, and Carpick-Ogletree-Salmeron pull-off forces and zero-load JKR contact radius
  - **Ductile Yield & Brittle Rim Fracture**: Per-body safety factor, inverse maximum safe load $F_{\max}$, ductile subsurface von Mises yield, and Rankine/Griffith rim tensile ring-cracking checks for brittle glasses and ceramics

### Interactive UI/UX & Engineering Tools
- **Clean Engineering Notebook Layout**: Centered single-column workflow following the natural calculation sequence (1. Geometry & 3D CAD Render -> 2. Load & Collapsible Advanced Physics -> 3. Body 1 vs Body 2 Materials Table -> 4. Results & Inline Exact Equations -> 5. Interactive Plots -> 6. Collapsible 88-Grade Material Library -> 7. Collapsible Validation & References), with 6 quick-start precision presets, **Pin A** live snapshot comparison deltas, shareable URL permalinks, and 1-page **Print / PDF** output
- **12 Unified 3D CAD Contact Visuals (`pics/`)**: High-contrast FreeCAD-style 3D renders with magenta Body 1 (`1`) and cerulean blue Body 2 (`2`) color coding carried directly into the Materials table, Stress table, and Plots
- **Offline Native Browser LaTeX Equations**: Self-hosted KaTeX (`vendor/katex/`) renders all Hertz, Mindlin, Cattaneo-Mindlin partial-slip, brittle rim fracture, roughness, and adhesion equations inline right beside each computed value, 100% offline with zero CDN dependency
- **6 Interactive High-DPI Canvas Plots (with PNG & CSV Data Export)**:
  - 1D Z-axis subsurface stress depth profile ($\sigma_x, \sigma_y, \sigma_z, \tau_{\max}, \sigma_{\text{vM}}$) with hover crosshair readout
  - 2D $X$-$Z$ and $Y$-$Z$ subsurface stress contour heatmaps with selectable resolution (`Low` / `Std` / `High`), marching-squares iso-stress lines, perceptual colormap, live cursor stress probe, and peak marker
  - 1D Surface stress distribution along $X$ or $Y$ axis at $z = 0$ (compressive core + rim tensile peaks)
  - 1D Surface vertical displacement profile $dZ(x)$ / $dZ(y)$ inside and outside the contact zone
  - Force-displacement $F(\delta)$ curve with elastic strain energy shading
  - Parametric Design Sweep ($p_0$ and Safety Factor vs Radius $R_1$ or Load $F$)
- **In-App Validation, Traceability & Literature Drawer**: Live GNU Octave + Elmer FEM CI benchmark table, equation-to-reference traceability matrix, and 20 peer-reviewed citations
- **Bilingual UI (EN / NL) & SI / Imperial Units**: Instant English/Dutch switch and bidirectional SI/Imperial conversion
- **88-Material High-Tech Precision Library**: Searchable collapsible Materials drawer with UHV, Non-Magnetic, Ultra-Low CTE, and Brittle filter pills, density $\rho$, thermal conductivity $k$, magnetic state, UHV rating, datasheet references, inline Edit/Add/Delete/Reset, and CSV import/export (covering Zerodur, ULE 7972, Clearceram-Z, Fused Silica, CaF2, Sapphire, Ruby, ZnSe, Ge, CVD Diamond, Silicon `<100>`, SiSiC, SSiC, CVD SiC, Si3N4, Al2O3, AlN, Shapal Hi-M Soft, ZrO2, Cordierite, Macor, h-BN, AlSiC-9, AlBeMet AM162, Beryllium, 100Cr6/1.3505, M50, 440C/1.4125, Cronidur 30, Stavax ESR, Sverker 21, Vanadis 4E, Toolox 44, 16MnCr5, 42CrMo4, 316L/1.4404, 316LVM/1.4435, 17-4PH, Maraging 300, Invar 36, Super Invar, Kovar, MuMetal/Permalloy 80, Inconel 718, Hastelloy C-276, MP35N, Elgiloy, EN AW-6082, Alca 5/MIC-6, Ti-6Al-4V, Ti Gr.2, CuBe2, CuCr1Zr, OFHC Cu, WC-6%Co, Non-magnetic WC-Ni, TZM Mo, W, Ta, Ag, Au, Vespel SP-1, Kapton, PEEK, PEEK-CF30, Torlon, Ultem, PCTFE, Ertalyte, POM-C, UHMW-PE, PTFE)
- **Export**: One-click JSON, CSV, Plot CSV, PNG plot, shareable URL link, and printable PDF report; responsive light/dark desktop and mobile layout

---

## Virtual Experiment Validation (GNU Octave & Elmer FEM CI)

Every push to `main` runs `.github/workflows/verify-fem.yml` on Ubuntu 24.04 with **GNU Octave 8.4.0**, **Gmsh 4.12.1**, and **Elmer FEM 26.2**, cross-checking OpenHertz JS against independent analytical Octave solvers (`ellipke`, `fzero`, `fminbnd`) and an axisymmetric quadratic P2 linear-elasticity PDE simulation (`verification/elmer_hertz_sphere/`):

| Benchmark Case | Quantity | OpenHertz JS | Reference | Engine | Rel. Diff |
| :--- | :--- | ---: | ---: | :--- | ---: |
| Sphere on Plane ($R=10$ mm, $F=100$ N) | Contact radius $a$ [mm] | `0.186631` | `0.186631` | GNU Octave 8.4.0 | `0.0000%` |
| Sphere on Plane (100Cr6 steel) | Mindlin stiffness $C_x$ [N/mm] | `35467.30` | `35467.30` | GNU Octave 8.4.0 | `0.0000%` |
| Partial Slip ($\mu=0.2, Q=10$ N) | Stick radius $c$ [mm] / $\delta_t$ [$\mu$m] | `0.148125` / `0.3130` | `0.148125` / `0.3130` | GNU Octave 8.4.0 | `0.0000%` |
| Elliptical ($B/A=5, F=500$ N) | Aspect $k$ / $p_0$ [MPa] / $C_y$ [N/mm] | `0.3460` / `1466.39` / `85922` | `0.3460` / `1466.39` / `85922` | GNU Octave 8.4.0 | `0.0000%` |
| 2D Line (42CrMo4, $F=4000$ N) | Half-width $b$ [mm] / $\sigma_{\text{vM,max}}$ [MPa] | `0.168138` / `425.19` | `0.168138` / `425.19` | GNU Octave 8.4.0 | `0.0000%` |
| Elmer FEM Axisymmetric P2 ($32a$ domain) | Center pressure $\sigma_z(0,0)$ [MPa] | `-1370.88` | `-1371.20` | Elmer FEM 26.2 | `0.0233%` |
| Elmer FEM Axisymmetric P2 ($32a$ domain) | Subsurface $\sigma_{\text{vM,max}}$ [MPa] | `850.00` | `850.57` | Elmer FEM 26.2 | `0.0672%` |
| Elmer FEM Axisymmetric P2 ($32a$ domain) | Subsurface $\tau_{\max}$ (Tresca) [MPa] | `425.00` | `425.29` | Elmer FEM 26.2 | `0.0680%` |
| Elmer FEM Axisymmetric P2 ($32a$ domain) | Exterior rim $\sigma_r(1.25a)$ [MPa] | `84.60` | `85.07` | Elmer FEM 26.2 | `0.5462%` |
| Elmer FEM Axisymmetric P2 ($32a$ domain) | Peak depth $z_{\text{vM}}$ [mm] | `0.08974` | `0.08900` | Elmer FEM 26.2 | `0.8333%` |
| Elmer FEM Axisymmetric P2 ($32a$ domain) | Half-space deflection $u_z(0,0)$ [mm] | `0.001741` | `0.001706` | Elmer FEM 26.2 | `2.0673%` |

---

## Project Structure

```text
OpenHertz/
├── index.html                  # Main single-page web application
├── package.json                # Zero-dependency ES module test runner
├── src/
│   ├── math/
│   │   ├── elliptic.js         # Carlson RF/RD, AGM K/E, Brent root/max, 3D stress invariants
│   │   ├── elliptical.js       # 3D circular & elliptical Hertz, Mindlin Cx/Cy, Hamilton/Sackfield-Hills
│   │   ├── line.js             # 2D line contact, Johnson compression, Smith-Liu full slip
│   │   ├── extensions.js       # Roughness, hardness/lifetime, JKR/DMT adhesion, plasticity, SI/Imperial
│   │   ├── materials.js        # Built-in material database + CSV helpers
│   │   └── calculator.js       # Unified calculation facade & 1D/2D field generators
│   ├── ui/
│   │   ├── app.js              # Interactive UI controller, inline KaTeX, state & exports
│   │   ├── plots.js            # High-DPI Canvas 1D/2D/F-delta/sweep plotters
│   │   ├── diagrams.js         # 12 unified 3D CAD contact visuals loader (pics/)
│   │   ├── help.js             # Validation benchmarks, traceability & literature references
│   │   └── i18n.js             # Bilingual EN / NL dictionary
│   └── styles/
│       └── main.css            # Responsive light/dark stylesheet
├── calculations/               # GNU Octave & wxMaxima reference derivations (Green 2005)
├── verification/               # Automated GNU Octave & Elmer FEM / Gmsh virtual experiments
├── vendor/katex/               # Self-hosted offline KaTeX math renderer (fonts + JS/CSS)
└── tests/
    └── calculator.test.js      # Automated unit tests & performance benchmarks
```

---

## Local Development & Verification

No build step or external packages are required.

```bash
# Run the automated physics unit tests and performance benchmarks (Node >= 18)
npm test

# Serve the web application locally
npm run serve
# Open http://localhost:8080
```

---

## Contribution

The original roadmap items (SI/Imperial units, modular JS/CSS architecture, mobile responsiveness, hover tooltips, elliptical contact, perpendicular/angled cylinders, internal cups/grooves, offline KaTeX equations, adhesion, plasticity, Cattaneo-Mindlin partial slip, brittle rim fracture, and automated GNU Octave + Elmer FEM CI validation) are now implemented on `main`.

Contributions are welcome in these next-phase areas:

- **Layered / coated contacts**: Thin elastic coatings (DLC, TiN, optical AR) on dissimilar substrates
- **Thermal contact & flash temperature**: Blok / Jaeger sliding interface temperature rise
- **Offline PWA support**: Service worker + manifest for installable air-gapped use
- **Additional UI languages**: German (`de`), French (`fr`), and Chinese (`zh`) i18n packs
- **3D elliptical & frictional Elmer FEM cases**: Additional automated FEM benchmarks for elliptical and tangential contacts

## Support & Citation

- Star this repository and share it with engineers, researchers, and students
- Developed following research published in [Rapid Prototyping Journal (2019)](https://www.emerald.com/insight/content/doi/10.1108/rpj-06-2019-0171/full/html)
- Report bugs or propose features by [opening an issue](https://github.com/Foadsf/OpenHertz/issues)
- Sponsor open-source development via [GitHub Sponsors](https://github.com/sponsors/Foadsf)

## License

MIT License. See [LICENSE](LICENSE).
