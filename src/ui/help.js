/**
 * In-app Help, Physical Assumptions, Equation Traceability Matrix, and Literature Bibliography.
 * Supports English (en) and Dutch (nl).
 */

const TRACEABILITY_ROWS = [
  ['Contact semi-axes a, b (elliptical & circular)', 'Carlson R_D aspect ratio solver & Greenwood closed form', '[1], [11], [12], [17]'],
  ['Contact half-width b (2D line contact)', 'b = sqrt(4 F R* / (pi L E*))', '[1], [12]'],
  ['Peak & mean contact pressure p0, pm', 'p0 = 3F/(2*pi*a*b) (3D), p0 = 2F/(pi*b*L) (2D)', '[1], [12]'],
  ['Approach / compression delta (3D)', 'Carlson R_F exact integral: delta = 3F R_F(0,k^2,1)/(2*pi*E*a)', '[11], [12], [17]'],
  ['Compression delta (2D line contact)', 'Johnson finite-depth model with reference depths D1, D2', '[12] eq. (4.30)'],
  ['Local normal stiffness Cz', 'Cz = dF/d(delta) = 1.5 F / delta (3D); numerical dF/d(delta) (2D)', '[12]'],
  ['Mindlin tangential stiffness Cx, Cy', 'Mindlin no-slip compliance via AGM complete elliptic K, E', '[3] eqs. (72), (74), [12]'],
  ['Elastic strain energy U', 'U = (2/5) F delta (3D); adaptive Simpson integral (2D)', '[12] §11.4'],
  ['Z-axis subsurface stresses (circular & elliptical)', 'Singularity-free Carlson R_D Boussinesq-Love potential', '[2], [9], [18]'],
  ['Z-axis subsurface stresses & critical nu (2D line)', 'McEwen analytical formulas + Brent exact peak solver', '[4], [12], [13]'],
  ['3D off-axis elliptical normal + full-slip stress tensor', 'Whittaker-Radon exact 1D projection of Boussinesq & Cerruti', '[8], [9], [10], [16]'],
  ['2D full-slip subsurface stress tensor (line)', 'Smith & Liu complex Muskhelishvili potential Z(w)', '[4], [12]'],
  ['Surface rim tensile stress (a, 0) & (0, b)', 'Johnson eqs. (4.35a, b) + full-slip trailing edge stress', '[12]'],
  ['Surface vertical deflection dZ(x, y)', 'Exact Carlson R_F/R_D exterior + quadratic interior', '[12] eq. (3.61)'],
  ['Rolling contact orthogonal shear tau_zx, tau_zy', 'Exact 3D ellipsoidal shear tensor & 2D +/-0.25 p0', '[9], [10], [14]'],
  ['Surface roughness correction (Ra -> sigma)', 'Greenwood-Tripp / Johnson normalized roughness alpha = sigma/delta', '[5], [12] Ch. 13'],
  ['Dynamic rolling lifetime & min hardness', 'Wohler endurance factor Z_N -> HB, HV, HRC (steel/cast iron)', '[14], [15]'],
  ['Adhesion (Tabor mu_T, JKR, DMT, COS)', 'JKR, DMT pull-off force & Carpick-Ogletree-Salmeron transition', '[6], [7], [11a]'],
  ['Elastic-plastic yield & brittle rim fracture', 'Ductile von Mises SF; brittle Rankine rim tensile + Griffith crushing', '[12], [13]'],
  ['Cattaneo-Mindlin partial slip & fretting', 'Stick radius c = a(1-Q/muF)^(1/3), micro-slip delta_t, cyclic loss dW', '[3], [3a], [12]'],
];

const BENCHMARK_ROWS = [
  ['Sphere on Plane (R=10 mm, F=100 N)', 'Contact radius a [mm]', '0.186631', '0.186631', 'GNU Octave 8.4.0', '0.0000%'],
  ['Sphere on Plane (100Cr6 steel)', 'Mindlin stiffness Cx [N/mm]', '35467.30', '35467.30', 'GNU Octave 8.4.0', '0.0000%'],
  ['Partial Slip (mu=0.2, Q=10 N)', 'Stick radius c [mm] / delta_t [um]', '0.148125 / 0.3130', '0.148125 / 0.3130', 'GNU Octave 8.4.0', '0.0000%'],
  ['Elliptical (B/A=5, F=500 N)', 'Aspect k / p0 [MPa] / Cy [N/mm]', '0.3460 / 1466.39 / 85922', '0.3460 / 1466.39 / 85922', 'GNU Octave 8.4.0', '0.0000%'],
  ['2D Line (42CrMo4, F=4000 N)', 'Half-width b [mm] / vM_max [MPa]', '0.168138 / 425.19', '0.168138 / 425.19', 'GNU Octave 8.4.0', '0.0000%'],
  ['Elmer FEM P2 Axisymmetric (32a)', 'Center pressure sigma_z(0,0) [MPa]', '-1370.88', '-1371.20', 'Elmer FEM 26.2', '0.0233%'],
  ['Elmer FEM P2 Axisymmetric (32a)', 'Subsurface peak von Mises [MPa]', '850.00', '850.57', 'Elmer FEM 26.2', '0.0672%'],
  ['Elmer FEM P2 Axisymmetric (32a)', 'Subsurface peak Tresca tau_max [MPa]', '425.00', '425.29', 'Elmer FEM 26.2', '0.0680%'],
  ['Elmer FEM P2 Axisymmetric (32a)', 'Surface radial tensile sigma_r(1.25a)', '84.60', '85.07', 'Elmer FEM 26.2', '0.5462%'],
  ['Elmer FEM P2 Axisymmetric (32a)', 'Peak von Mises depth z_vM [mm]', '0.08974', '0.08900', 'Elmer FEM 26.2', '0.8333%'],
  ['Elmer FEM P2 Axisymmetric (32a)', 'Half-space deflection u_z(0,0) [mm]', '0.001741', '0.001706', 'Elmer FEM 26.2', '2.0673%'],
];

const REFERENCES = [
  ['[1]', 'H. Hertz, "Uber die Beruhrung fester elastischer Korper", J. Reine Angew. Math. 92 (1881), 156-171.'],
  ['[2]', 'M. T. Huber, "Zur Theorie der Beruhrung fester elastischer Korper", Annalen der Physik 319(6) (1904), 153-163.'],
  ['[3]', 'R. D. Mindlin, "Compliance of Elastic Bodies in Contact", J. Appl. Mech. 16 (1949), 259-268; C. Cattaneo (1938).'],
  ['[3a]', 'R. D. Mindlin & H. Deresiewicz, "Elastic Spheres in Contact Under Varying Oblique Forces", J. Appl. Mech. 20 (1953), 327-344.'],
  ['[4]', 'J. O. Smith & C. K. Liu, "Stresses due to tangential and normal loads on an elastic solid", J. Appl. Mech. 20 (1953), 157-166.'],
  ['[5]', 'J. A. Greenwood & J. H. Tripp, "The Elastic Contact of Rough Spheres", J. Appl. Mech. 34 (1967), 153-159; J. A. Greenwood, K. L. Johnson & E. Matsubara, Wear 100 (1984).'],
  ['[6]', 'K. L. Johnson, K. Kendall & A. D. Roberts, "Surface energy and the contact of elastic solids" (JKR), Proc. R. Soc. Lond. A 324 (1971), 301-313.'],
  ['[7]', 'B. V. Derjaguin, V. M. Muller & Y. P. Toporov, "Effect of contact deformations on the adhesion of particles" (DMT), J. Colloid Interface Sci. 53 (1975), 314-326.'],
  ['[8]', 'G. M. Hamilton, "Explicit equations for the stresses beneath a sliding spherical contact", Proc. IMechE Part C 197(1) (1983), 53-59.'],
  ['[9]', 'A. Sackfield & D. A. Hills, "Some useful results in the classical Hertz contact problem", J. Strain Analysis 18(2) (1983), 101-105.'],
  ['[10]', 'D. A. Hills, D. Nowell & A. Sackfield, "Mechanics of Elastic Contacts", Butterworth-Heinemann (1993).'],
  ['[11]', 'B. C. Carlson, "Numerical Computation of Real or Complex Elliptic Integrals", Numerical Algorithms 10 (1995), 13-26 (arXiv:math/9409227).'],
  ['[11a]', 'R. W. Carpick, D. F. Ogletree & M. Salmeron, "A general equation for fitting contact area and friction vs load measurements", J. Colloid Interface Sci. 211 (1999), 395-400.'],
  ['[12]', 'K. L. Johnson, "Contact Mechanics", Cambridge University Press (2003).'],
  ['[13]', 'I. Green, "Poisson ratio effects and critical values in spherical and cylindrical Hertzian contacts", Int. J. Appl. Mech. Eng. 10(3) (2005), 451-462.'],
  ['[14]', 'T. A. Harris & M. N. Kotzalas, "Essential Concepts of Bearing Technology", 5th ed., CRC Press (2007).'],
  ['[15]', 'G. Niemann & H. Winter, "Maschinenelemente"; Dubbel "Taschenbuch fur den Maschinenbau" (rolling contact fatigue & steel hardness correlations).'],
  ['[16]', 'J. R. Barber, "Contact Mechanics", Springer (2018).'],
  ['[17]', 'J. A. Greenwood, "Hertz Theory and Carlson Elliptic Integrals", J. Mech. Phys. Solids 119 (2018), 240-249.'],
  ['[18]', 'J. A. Greenwood, "Subsurface stresses in an elliptical Hertzian contact", J. Strain Analysis (2022).'],
];

export function renderHelpPanel(container, lang = 'en') {
  const isNL = lang === 'nl';
  const introTitle = isNL ? 'Aannames & Geldigheid van de Hertz-theorie' : 'Assumptions & Validity Limits of Hertzian Theory';
  const introBullets = isNL
    ? [
        'Beide lichamen zijn homogeen, isotroop en lineair elastisch (kleine vervormingen).',
        'De contactafmetingen a en b zijn klein ten opzichte van de kromtestralen R (a/R < 0.1; OpenHertz waarschuwt automatisch boven 0.1).',
        'Negatieve kromtestralen beschrijven holle (concave) oppervlakken zoals een kom of cilindrische groef; de resulterende relatieve krommingen A en B moeten positief blijven.',
        'Voor lijncontact hangt de verplaatsing delta af van de referentiediepten D1 en D2 (standaard D1 = R1, D2 = R2 volgens Johnson).',
        'Minimale hardheid (HB/HV/HRC) geldt uitsluitend voor staal en gietijzer (waarschuwing bij E < 140 GPa).',
      ]
    : [
        'Both bodies are homogeneous, isotropic, linear-elastic half-spaces undergoing small strains.',
        'Contact dimensions a and b are small compared to principal radii of curvature (a/R < 0.1; OpenHertz automatically warns above 0.1).',
        'Negative radii represent concave internal surfaces (cup or cylindrical groove); combined principal curvatures A and B must remain positive.',
        'For 2D line contacts, compression delta depends on body dimensions via reference depths D1 and D2 (defaults D1 = R1, D2 = R2 per Johnson).',
        'Minimum required hardness correlations (HB, HV, HRC) apply to through-hardened steel and cast iron only (warning issued when E < 140 GPa).',
      ];

  const benchTitle = isNL
    ? 'Virtuele Experimenten: CI-Validatie (GNU Octave 8.4.0 & Elmer FEM 26.2)'
    : 'Virtual Experiments: Automated CI Validation (GNU Octave 8.4.0 & Elmer FEM 26.2)';
  const benchDesc = isNL
    ? 'Elke commit wordt automatisch gevalideerd in GitHub Actions tegen onafhankelijke GNU Octave scripts (ellipke/fzero/fminbnd) en een axisymmetrische P2 lineaire-elasticiteit FEM-simulatie in Gmsh 4.12.1 + Elmer FEM 26.2.'
    : 'Every commit is verified in GitHub Actions against independent GNU Octave scripts (ellipke/fzero/fminbnd) and an axisymmetric quadratic P2 continuum elasticity PDE simulation in Gmsh 4.12.1 + Elmer FEM 26.2.';
  const traceTitle = isNL ? 'Traceerbaarheidsmatrix (Berekening -> Methode -> Referentie)' : 'Equation & Algorithm Traceability Matrix';
  const refTitle = isNL ? 'Literatuurreferenties' : 'Peer-Reviewed Literature References';

  container.innerHTML = `
    <div class="help-stack">
      <div class="res-card">
        <h3>${benchTitle}</h3>
        <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">${benchDesc}</p>
        <div class="table-scroll">
          <table class="trace-table">
            <thead>
              <tr>
                <th>${isNL ? 'Testgeval' : 'Benchmark Case'}</th>
                <th>${isNL ? 'Grootheid' : 'Quantity'}</th>
                <th style="text-align:right">OpenHertz</th>
                <th style="text-align:right">${isNL ? 'Referentie' : 'Reference'}</th>
                <th>Solver</th>
                <th style="text-align:right">${isNL ? 'Afwijking' : 'Rel. Diff'}</th>
              </tr>
            </thead>
            <tbody>
              ${BENCHMARK_ROWS.map(
                ([c, q, oh, ref, solver, err]) =>
                  `<tr><td>${c}</td><td>${q}</td><td class="num-col">${oh}</td><td class="num-col">${ref}</td><td>${solver}</td><td class="num-col"><span class="badge badge-ok">${err}</span></td></tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="res-card">
        <h3>${introTitle}</h3>
        <ul class="help-list">
          ${introBullets.map((b) => `<li>${b}</li>`).join('')}
        </ul>
      </div>

      <div class="res-card">
        <h3>${traceTitle}</h3>
        <div class="table-scroll">
          <table class="trace-table">
            <thead>
              <tr>
                <th>${isNL ? 'Grootheid / Module' : 'Quantity / Module'}</th>
                <th>${isNL ? 'Numerieke / Analytische Methode' : 'Numerical / Analytical Formulation'}</th>
                <th>${isNL ? 'Bronnen' : 'Refs'}</th>
              </tr>
            </thead>
            <tbody>
              ${TRACEABILITY_ROWS.map(
                ([q, m, r]) => `<tr><td>${q}</td><td>${m}</td><td>${r}</td></tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="res-card">
        <h3>${refTitle}</h3>
        <ol class="ref-list">
          ${REFERENCES.map(([id, text]) => `<li><strong>${id}</strong> ${text}</li>`).join('')}
        </ol>
      </div>
    </div>
  `;
}
