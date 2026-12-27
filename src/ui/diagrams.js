/**
 * Crisp inline vector SVG schematics for all 9 Hertzian contact types.
 * Uses CSS currentColor / theme variables so diagrams adapt automatically to light & dark themes.
 */

const COMMON_DEFS = `
  <defs>
    <marker id="arrowF" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-amber, #b86e18)"/>
    </marker>
    <marker id="arrowDim" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--text-muted, #5b6e82)"/>
    </marker>
    <pattern id="hatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="6" stroke="var(--border-strong, #94a3b8)" stroke-width="1"/>
    </pattern>
  </defs>
`;

export function renderContactDiagram(contactType) {
  const wrap = (body, subtitle) => `
    <svg viewBox="0 0 260 155" class="contact-svg" role="img" aria-label="${subtitle}">
      ${COMMON_DEFS}
      ${body}
      <text x="130" y="148" text-anchor="middle" font-size="10.5" fill="var(--text-muted, #5b6e82)" font-weight="600">${subtitle}</text>
    </svg>
  `;

  switch (contactType) {
    case 'sphere-plane':
      return wrap(`
        <line x1="130" y1="8" x2="130" y2="30" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="21" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <circle cx="130" cy="68" r="34" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <line x1="130" y1="68" x2="155" y2="46" stroke="var(--brand-primary, #123a63)" stroke-width="1.3" marker-end="url(#arrowDim)"/>
        <text x="150" y="65" font-size="11" font-weight="600" fill="var(--brand-primary, #123a63)">R₁</text>
        <rect x="40" y="102" width="180" height="24" fill="url(#hatch)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <line x1="112" y1="102" x2="148" y2="102" stroke="var(--accent-amber, #b86e18)" stroke-width="3.2"/>
        <text x="130" y="118" text-anchor="middle" font-size="10" fill="var(--brand-teal, #0c7a6b)" font-weight="600">Body 2 (Plane, R₂ = ∞)</text>
      `, 'Sphere on Flat Plane (Circular)');

    case 'sphere-sphere':
      return wrap(`
        <line x1="130" y1="6" x2="130" y2="22" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="18" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <circle cx="130" cy="51" r="26" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <text x="130" y="55" text-anchor="middle" font-size="11" font-weight="600" fill="var(--brand-primary, #123a63)">R₁</text>
        <circle cx="130" cy="107" r="30" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <text x="130" y="111" text-anchor="middle" font-size="11" font-weight="600" fill="var(--brand-teal, #0c7a6b)">R₂</text>
        <line x1="116" y1="77" x2="144" y2="77" stroke="var(--accent-amber, #b86e18)" stroke-width="3"/>
      `, 'Sphere on Sphere (Circular)');

    case 'sphere-cup':
      return wrap(`
        <line x1="130" y1="6" x2="130" y2="24" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="18" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <path d="M 55 78 A 75 56 0 0 0 205 78 L 205 130 L 55 130 Z" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <circle cx="130" cy="69" r="35" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <text x="130" y="73" text-anchor="middle" font-size="11" font-weight="600" fill="var(--brand-primary, #123a63)">R₁</text>
        <text x="176" y="122" font-size="10.5" font-weight="600" fill="var(--brand-teal, #0c7a6b)">Cup (−R₂)</text>
        <path d="M 110 100 A 36 36 0 0 0 150 100" fill="none" stroke="var(--accent-amber, #b86e18)" stroke-width="3"/>
      `, 'Sphere in Concave Cup (Internal Circular)');

    case 'sphere-cylinder':
      return wrap(`
        <line x1="130" y1="5" x2="130" y2="21" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="17" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <circle cx="130" cy="48" r="24" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <text x="130" y="52" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--brand-primary, #123a63)">R₁</text>
        <rect x="60" y="74" width="140" height="48" rx="12" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <ellipse cx="60" cy="98" rx="10" ry="24" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <text x="135" y="102" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--brand-teal, #0c7a6b)">Cylinder R₂</text>
        <ellipse cx="130" cy="73" rx="14" ry="4" fill="var(--accent-amber, #b86e18)"/>
      `, 'Sphere on Cylinder (Elliptical)');

    case 'sphere-pipe':
      return wrap(`
        <line x1="130" y1="5" x2="130" y2="21" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="17" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <path d="M 48 64 L 212 64 L 212 128 L 48 128 Z" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <path d="M 62 64 A 68 42 0 0 0 198 64" fill="var(--bg-surface, #ffffff)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <circle cx="130" cy="67" r="32" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <text x="130" y="71" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--brand-primary, #123a63)">R₁</text>
        <text x="166" y="121" font-size="10" font-weight="600" fill="var(--brand-teal, #0c7a6b)">Pipe (−R₂)</text>
        <ellipse cx="130" cy="99" rx="16" ry="3.5" fill="var(--accent-amber, #b86e18)"/>
      `, 'Sphere in Concave Pipe (Elliptical)');

    case 'torus-plane':
      return wrap(`
        <line x1="130" y1="6" x2="130" y2="24" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="18" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <ellipse cx="130" cy="65" rx="60" ry="34" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <ellipse cx="130" cy="65" rx="28" ry="13" fill="var(--bg-surface, #ffffff)" stroke="var(--brand-primary, #123a63)" stroke-width="1.6"/>
        <text x="130" y="69" text-anchor="middle" font-size="10" font-weight="600" fill="var(--brand-primary, #123a63)">R₁, R₂</text>
        <rect x="40" y="99" width="180" height="24" fill="url(#hatch)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <line x1="108" y1="99" x2="152" y2="99" stroke="var(--accent-amber, #b86e18)" stroke-width="3.2"/>
      `, 'Torus / O-Ring on Plane (Elliptical)');

    case 'cylinder-plane':
      return wrap(`
        <line x1="130" y1="6" x2="130" y2="26" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="20" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <rect x="65" y="34" width="130" height="66" rx="16" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <ellipse cx="65" cy="67" rx="12" ry="33" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <text x="135" y="71" text-anchor="middle" font-size="11" font-weight="600" fill="var(--brand-primary, #123a63)">Cylinder R₁, L</text>
        <rect x="35" y="100" width="190" height="24" fill="url(#hatch)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <line x1="65" y1="100" x2="195" y2="100" stroke="var(--accent-amber, #b86e18)" stroke-width="3.2"/>
      `, 'Cylinder on Flat Plane (2D Line)');

    case 'cylinder-parallel':
      return wrap(`
        <line x1="130" y1="5" x2="130" y2="21" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="17" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <rect x="65" y="26" width="130" height="44" rx="10" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <ellipse cx="65" cy="48" rx="9" ry="22" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <text x="134" y="52" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--brand-primary, #123a63)">R₁, L</text>
        <rect x="65" y="72" width="130" height="52" rx="12" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <ellipse cx="65" cy="98" rx="10" ry="26" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <text x="134" y="102" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--brand-teal, #0c7a6b)">R₂, L</text>
        <line x1="65" y1="71" x2="195" y2="71" stroke="var(--accent-amber, #b86e18)" stroke-width="3"/>
      `, 'Parallel Cylinders (2D Line)');

    case 'cylinder-groove':
      return wrap(`
        <line x1="130" y1="6" x2="130" y2="24" stroke="var(--accent-amber, #b86e18)" stroke-width="2.2" marker-end="url(#arrowF)"/>
        <text x="140" y="18" font-size="11" font-weight="700" fill="var(--accent-amber, #b86e18)">F</text>
        <path d="M 55 76 A 75 56 0 0 0 205 76 L 205 128 L 55 128 Z" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2"/>
        <circle cx="130" cy="68" r="34" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <text x="130" y="72" text-anchor="middle" font-size="11" font-weight="600" fill="var(--brand-primary, #123a63)">R₁, L</text>
        <text x="168" y="120" font-size="10" font-weight="600" fill="var(--brand-teal, #0c7a6b)">Groove (−R₂)</text>
        <path d="M 106 96 A 36 36 0 0 0 154 96" fill="none" stroke="var(--accent-amber, #b86e18)" stroke-width="3"/>
      `, 'Cylinder in Cylindrical Groove (Internal Line)');

    case 'cylinder-perp':
      return wrap(`
        <rect x="45" y="42" width="170" height="40" rx="12" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2" opacity="0.85"/>
        <rect x="108" y="16" width="44" height="114" rx="12" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2" opacity="0.8"/>
        <ellipse cx="130" cy="62" rx="16" ry="12" fill="var(--accent-amber, #b86e18)" opacity="0.75"/>
        <text x="68" y="66" font-size="10.5" font-weight="600" fill="var(--brand-primary, #123a63)">R₁</text>
        <text x="130" y="120" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--brand-teal, #0c7a6b)">R₂ (90°)</text>
      `, 'Crossed Perpendicular Cylinders (Elliptical)');

    case 'cylinder-angled':
      return wrap(`
        <g transform="rotate(-22 130 70)">
          <rect x="42" y="52" width="176" height="36" rx="12" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2" opacity="0.85"/>
        </g>
        <g transform="rotate(28 130 70)">
          <rect x="42" y="52" width="176" height="36" rx="12" fill="var(--body2-fill, #ccfbf1)" stroke="var(--brand-teal, #0c7a6b)" stroke-width="2" opacity="0.75"/>
        </g>
        <ellipse cx="130" cy="70" rx="19" ry="9" transform="rotate(4 130 70)" fill="var(--accent-amber, #b86e18)" opacity="0.8"/>
        <text x="166" y="74" font-size="11" font-weight="700" fill="var(--brand-primary, #123a63)">ψ</text>
      `, 'Crossed Cylinders at Skew Angle ψ (Elliptical)');

    case 'elliptical':
    default:
      return wrap(`
        <ellipse cx="130" cy="68" rx="72" ry="40" fill="var(--body1-fill, #dbeafe)" stroke="var(--brand-primary, #123a63)" stroke-width="2"/>
        <line x1="58" y1="68" x2="202" y2="68" stroke="var(--brand-primary, #123a63)" stroke-width="1.3" stroke-dasharray="4 3"/>
        <line x1="130" y1="28" x2="130" y2="108" stroke="var(--brand-teal, #0c7a6b)" stroke-width="1.3" stroke-dasharray="4 3"/>
        <ellipse cx="130" cy="68" rx="36" ry="18" fill="var(--accent-amber, #b86e18)" opacity="0.3" stroke="var(--accent-amber, #b86e18)" stroke-width="2"/>
        <text x="168" y="63" font-size="11" font-weight="700" fill="var(--brand-primary, #123a63)">2a (x)</text>
        <text x="135" y="45" font-size="11" font-weight="700" fill="var(--brand-teal, #0c7a6b)">2b (y)</text>
        <text x="58" y="126" font-size="10" fill="var(--text-muted, #5b6e82)">R₁ₓ, R₁ᵧ, R₂ₓ, R₂ᵧ, ψ</text>
      `, 'General 3D Elliptical Contact');
  }
}
