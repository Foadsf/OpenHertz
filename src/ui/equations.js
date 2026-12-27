/**
 * Native browser LaTeX equation renderer using KaTeX.
 * Eliminates static equation PNG/SVG files and dynamically reflects the active contact mode.
 */

function renderKatex(tex, displayMode = true) {
  if (typeof window !== 'undefined' && window.katex) {
    try {
      return window.katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return `<code>${tex}</code>`;
    }
  }
  return `<code class="tex-fallback">${tex}</code>`;
}

export function buildEquationsList(result) {
  const mode = result?.mode || 'circular';
  const items = [];

  items.push({
    title: 'Effective Elastic Modulus',
    ref: 'Hertz (1881) / Johnson (2003)',
    tex: String.raw`\frac{1}{E^*} = \frac{1 - \nu_1^2}{E_1} + \frac{1 - \nu_2^2}{E_2}`,
  });

  if (mode === 'line') {
    items.push(
      {
        title: 'Equivalent Radius & Contact Half-Width',
        ref: 'Johnson (2003) §4.2',
        tex: String.raw`\frac{1}{R_*} = \frac{1}{R_1} + \frac{1}{R_2}, \qquad b = \sqrt{\frac{4 F R_*}{\pi L E^*}}`,
      },
      {
        title: 'Peak & Mean Contact Pressure',
        ref: 'Hertz (1881)',
        tex: String.raw`p_0 = \frac{2 F}{\pi b L}, \qquad p_m = \frac{F}{2 b L} = \frac{\pi}{4} p_0`,
      },
      {
        title: 'Finite-Depth Compression & Local Stiffness',
        ref: 'Johnson (2003) eq. (4.30)',
        tex: String.raw`\delta_i = \frac{F (1-\nu_i^2)}{\pi L E_i}\!\left(2\ln\frac{4 D_i}{b} - 1\right), \qquad C_z = \frac{\mathrm{d}F}{\mathrm{d}\delta}`,
      },
      {
        title: 'Subsurface Principal Stresses along Z-Axis',
        ref: 'McEwen (1949) / Green (2005)',
        tex: String.raw`\frac{\sigma_z}{p_0} = -\frac{1}{\sqrt{1+\zeta^2}}, \quad \frac{\sigma_x}{p_0} = -\frac{1+2\zeta^2}{\sqrt{1+\zeta^2}} + 2\zeta, \quad \frac{\sigma_y}{p_0} = -2\nu\!\left(\sqrt{1+\zeta^2}-\zeta\right), \quad \zeta = \frac{z}{b}`,
      },
      {
        title: 'Combined Normal + Full-Slip Complex Potential',
        ref: 'Smith & Liu (1953)',
        tex: String.raw`Z(w) = i\!\left(w - \sqrt{w^2 - 1}\right), \quad w = \frac{x + i z}{b}, \quad q(x) = \mu\,p(x)`,
      }
    );
  } else {
    items.push(
      {
        title: 'Principal Relative Curvatures (Arbitrary Skew Angle ψ)',
        ref: 'Johnson (2003) §4.2',
        tex: String.raw`A + B = \frac{1}{2}\!\left(\frac{1}{R_{1x}}+\frac{1}{R_{1y}}+\frac{1}{R_{2x}}+\frac{1}{R_{2y}}\right), \qquad B - A = \frac{1}{2}\sqrt{\left(\frac{1}{R_{1x}}-\frac{1}{R_{1y}}\right)^2 + \left(\frac{1}{R_{2x}}-\frac{1}{R_{2y}}\right)^2 + 2\left(\frac{1}{R_{1x}}-\frac{1}{R_{1y}}\right)\left(\frac{1}{R_{2x}}-\frac{1}{R_{2y}}\right)\cos 2\psi}`,
      },
      {
        title: 'Aspect Ratio via Carlson Symmetric Elliptic Integrals',
        ref: 'Carlson (1994) / Greenwood (2018)',
        tex: String.raw`\frac{R_D(0, 1, k^2)}{R_D(0, k^2, 1)} = \frac{B}{A}, \qquad k = \frac{b}{a} \in (0, 1]`,
      },
      {
        title: 'Contact Semi-Axes, Pressure, Compression & Stiffness',
        ref: 'Greenwood (2018)',
        tex: String.raw`a = \left(\frac{F\,R_D(0, k^2, 1)}{2\pi E^* A}\right)^{1/3}, \quad p_0 = \frac{3 F}{2\pi a b}, \quad \delta = \frac{3 F\,R_F(0, k^2, 1)}{2\pi E^* a}, \quad C_z = \frac{3 F}{2\delta}, \quad U = \frac{2}{5}F\delta`,
      },
      {
        title: 'Mindlin Tangential Stiffness (No-Slip)',
        ref: 'Mindlin (1949) eqs. (72), (74)',
        tex: String.raw`C_x = \frac{4 a}{\dfrac{\Phi_x(\nu_1, e)}{G_1} + \dfrac{\Phi_x(\nu_2, e)}{G_2}}, \qquad C_y = \frac{4 a}{\dfrac{\Phi_y(\nu_1, e)}{G_1} + \dfrac{\Phi_y(\nu_2, e)}{G_2}}, \qquad C_{\text{circ}} = \frac{8 a}{\dfrac{2-\nu_1}{G_1} + \dfrac{2-\nu_2}{G_2}}`,
      },
      {
        title: 'Singularity-Free Z-Axis Elliptical Subsurface Stresses',
        ref: 'Sackfield & Hills (1983) / Greenwood (2022)',
        tex: String.raw`\frac{\sigma_z}{p_0} = -\frac{k}{\sqrt{(1+u^2)(k^2+u^2)}}, \qquad M_x = \frac{u k}{3} R_D(u^2, k^2+u^2, 1+u^2), \qquad u = \frac{z}{a}`,
      },
      {
        title: 'Surface Rim Tensile Stress',
        ref: 'Johnson (2003) eqs. (4.35a, b)',
        tex: String.raw`\frac{\sigma_x(a,0)}{p_0} = (1-2\nu)\frac{k}{e^2}\!\left(\frac{\operatorname{artanh} e}{e} - 1\right), \qquad \frac{\sigma_y(0,b)}{p_0} = (1-2\nu)\frac{k}{e^2}\!\left(1 - \frac{k}{e}\arctan\frac{e}{k}\right)`,
      }
    );
  }

  // Always include extension formulas (Cattaneo-Mindlin, ductile/brittle failure, roughness/adhesion)
  items.push(
    {
      title: 'Cattaneo-Mindlin Partial Slip & Cyclic Fretting Dissipation',
      ref: 'Cattaneo (1938) / Mindlin (1949) / Mindlin & Deresiewicz (1953)',
      tex: String.raw`\frac{c}{a} = \left(1 - \frac{Q}{\mu F}\right)^{1/3}, \quad \delta_t = \frac{3\mu F}{2 C_t}\!\left[1 - \left(1 - \frac{Q}{\mu F}\right)^{2/3}\right], \quad \Delta W = \frac{9\mu^2 F^2}{5 C_t}\!\left[1 - (1-r)^{5/3} - \frac{5}{6}r\!\left(1 + (1-r)^{2/3}\right)\right]`,
    },
    {
      title: 'Ductile Yield (von Mises) & Brittle Rim Fracture (Rankine / Griffith)',
      ref: 'Johnson (2003) / Green (2005)',
      tex: String.raw`\mathrm{SF}_{\text{ductile}} = \frac{\sigma_Y}{\sigma_{\text{vM,max}}}, \qquad \mathrm{SF}_{\text{brittle}} = \min\!\left(\frac{\sigma_t}{\sigma_{\text{rim,max}}},\; \frac{8\,\sigma_t}{\sigma_{\text{vM,max}}}\right), \qquad F_{\max} = F \cdot \mathrm{SF}^{3}\;\text{(3D)}\;\big/\;F \cdot \mathrm{SF}^{2}\;\text{(2D)}`,
    },
    {
      title: 'Surface Roughness (Greenwood-Tripp), Lifetime & Adhesion',
      ref: 'Greenwood & Tripp (1967) / JKR (1971) / DMT (1975)',
      tex: String.raw`\alpha = \frac{\sigma_{\text{rms}}}{\delta}, \qquad Z_N = \left(\frac{10^7}{N}\right)^{1/6}, \qquad \mu_T = \left(\frac{R_* \Delta\gamma^2}{E^{*2} z_0^3}\right)^{1/3}`,
    }
  );

  return items;
}

export function renderEquationsPanel(container, result) {
  const items = buildEquationsList(result);
  container.innerHTML = items
    .map(
      (item) => `
      <div class="eq-card">
        <div class="eq-header">
          <span class="eq-title">${item.title}</span>
          <span class="eq-ref">${item.ref}</span>
        </div>
        <div class="eq-body">${renderKatex(item.tex, true)}</div>
      </div>`
    )
    .join('');
}
