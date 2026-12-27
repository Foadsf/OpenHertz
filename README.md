# OpenHertz

**OpenHertz** is a cross-platform Free, Libre, and Open Source Software (FLOSS) web application and ES6 JavaScript library for Hertzian contact mechanics and tribology. It runs 100% client-side in any modern desktop or mobile browser with zero installation or server backend, and is named after [Heinrich Rudolf Hertz (1857-1894)](https://en.wikipedia.org/wiki/Heinrich_Hertz) to honor his pioneering work in contact mechanics.

Try it live at **[foadsf.github.io/OpenHertz](https://foadsf.github.io/OpenHertz/)**.

---

## Capabilities

### Contact Geometries
- **Circular contacts**: Sphere on Flat Plane, Sphere on Sphere, Sphere in Concave Cup (internal)
- **2D Line contacts**: Cylinder on Flat Plane, Parallel Cylinders, Cylinder in Concave Groove (internal)
- **3D Elliptical contacts**: Perpendicular Cylinders ($90^\circ$), Crossed Cylinders at arbitrary skew angle $\psi$, and General 3D Elliptical Contact ($R_{1x}, R_{1y}, R_{2x}, R_{2y}, \psi$ with flat-plane $\infty$ toggles and negative concave radii)

### Physics & Numerical Solvers
- **Exact Elliptical Geometry**: Greenwood (2018) formulation using Carlson symmetric elliptic integrals ($R_F, R_D$) solved via Brent's method to machine precision (`< 1e-12`).
- **Stiffness & Energy**: Local normal stiffness $C_z = \mathrm{d}F/\mathrm{d}\delta$, Mindlin (1949) no-slip tangential stiffnesses $C_x, C_y$ (circular and elliptical via AGM complete elliptic integrals $K, E$), Johnson finite-depth line compression ($D_1, D_2$), and elastic strain energy $U$.
- **Exact Subsurface Stress Fields (Body 1 & Body 2)**:
  - Singularity-free Carlson $R_D$ Z-axis stresses for arbitrary aspect ratio $k = b/a \in (0, 1]$ and Poisson's ratio $\nu \in [0, 0.5)$
  - Exact 3D off-axis elliptical normal + full-slip tangential stress tensor via Whittaker-Radon projection (verified against 2D Boussinesq/Cerruti quadrature)
  - Exact 2D line normal + full-slip tangential stress tensor (Smith & Liu 1953)
  - Surface rim tensile stresses at $(a, 0)$ and $(0, b)$ and rolling-contact orthogonal shear stresses $\tau_{zx}, \tau_{zy}$
- **Tribology & Beyond-Hertz Extensions**:
  - **Surface Roughness**: Greenwood-Tripp / Johnson normalized roughness parameter $\alpha = \sigma/\delta$ correction and validity alerts
  - **Rolling Lifetime & Minimum Hardness**: Wöhler endurance derating $Z_N$ and minimum required hardness in Brinell (HB), Vickers (HV), and Rockwell C (HRC)
  - **Adhesion**: Tabor parameter $\mu_T$, JKR, DMT, and Carpick-Ogletree-Salmeron pull-off forces and zero-load JKR contact radius
  - **Elastic-Plastic Onset**: von Mises yield safety factor per body, critical yield load $F_y$, and regime classification

### Interactive UI/UX & Engineering Tools
- **Offline Native Browser LaTeX Equations**: Self-hosted KaTeX (`vendor/katex/`) renders crisp equations 100% offline with zero external CDN dependency
- **5 Interactive High-DPI Canvas Plots**:
  - 1D Z-axis subsurface stress depth profile ($\sigma_x, \sigma_y, \sigma_z, \tau_{\max}, \sigma_{\text{vM}}$) with hover crosshair readout
  - 2D $X$-$Z$ subsurface stress contour heatmap with perceptual colormap, live cursor stress probe, and peak marker
  - 1D Surface stress distribution along $X$ or $Y$ axis at $z = 0$ (compressive core + rim tensile peaks)
  - 1D Surface vertical displacement profile $dZ(x)$ / $dZ(y)$ inside and outside the contact zone
  - Force-displacement $F(\delta)$ curve with elastic strain energy shading
- **In-App Help, Traceability Matrix & Literature Tab**: Complete equation-to-reference traceability table and 19 peer-reviewed citations
- **Bilingual UI (EN / NL) & SI / Imperial Units**: Instant English/Dutch switch and bidirectional SI/Imperial conversion
- **Material Library Manager**: 23 built-in industrial materials with manufacturer/standard grade codes + Add, Update, Delete, Reset, CSV import, and CSV export
- **Export**: One-click JSON, CSV, and PNG plot export; responsive light/dark desktop and mobile layout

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
│   │   ├── app.js              # Interactive UI controller, state, exports
│   │   ├── plots.js            # High-DPI Canvas 1D/2D/F-delta plotters
│   │   ├── equations.js        # Live KaTeX LaTeX renderer
│   │   └── diagrams.js         # Parametric inline SVG contact schematics
│   └── styles/
│       └── main.css            # Responsive light/dark stylesheet
├── calculations/               # GNU Octave & wxMaxima reference derivations (Green 2005)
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

The original roadmap items (SI/Imperial units, modular JS/CSS architecture, mobile responsiveness, hover tooltips, elliptical contact, perpendicular/angled cylinders, internal cups/grooves, native LaTeX equations, adhesion, and plasticity) are now implemented on `main`.

Contributions are welcome in these next-phase areas:

- **Partial-slip tangential contact**: Cattaneo-Mindlin stick-slip annulus and fretting hysteresis loops
- **Layered / coated contacts**: Thin elastic coatings on dissimilar substrates
- **Thermal contact & flash temperature**: Blok / Jaeger sliding interface temperature rise
- **Offline PWA support**: Service worker + local KaTeX bundle for air-gapped use
- **Internationalization (i18n)**: Additional UI language packs
- **FEM cross-validation benchmarks**: Automated comparison cases against CalculiX / Elmer / Code_Aster

## Support & Citation

- Star this repository and share it with engineers, researchers, and students
- Developed following research published in [Rapid Prototyping Journal (2019)](https://www.emerald.com/insight/content/doi/10.1108/rpj-06-2019-0171/full/html)
- Report bugs or propose features by [opening an issue](https://github.com/Foadsf/OpenHertz/issues)
- Sponsor open-source development via [GitHub Sponsors](https://github.com/sponsors/Foadsf)

## License

MIT License. See [LICENSE](LICENSE).
