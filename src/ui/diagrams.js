/**
 * 3D Isometric CAD Contact Visualizations.
 * Uses Foad's original FreeCAD + Inkscape renders for the 6 core contact types
 * and style-matched 3D CAD renders for the 6 extended geometries.
 * Color key: Body 1 = magenta (#C80064), Body 2 = cerulean blue (#0077B6).
 */

const CONTACT_MEDIA = {
  'sphere-plane': {
    src: 'pics/SpherePlane.PNG',
    label: 'Sphere (1) on Flat Plane (2) · Circular Contact',
  },
  'sphere-sphere': {
    src: 'pics/SphereSphere.PNG',
    label: 'Sphere (1) on Sphere (2) · Circular Contact',
  },
  'sphere-cup': {
    src: 'pics/SphereCup.png',
    label: 'Sphere (1) in Concave Cup (2) · Internal Circular Contact',
  },
  'sphere-cylinder': {
    src: 'pics/SphereCylinder.png',
    label: 'Sphere (1) on Cylinder (2) · Elliptical Contact',
  },
  'sphere-pipe': {
    src: 'pics/SpherePipe.png',
    label: 'Sphere (1) in Concave Pipe (2) · Internal Elliptical Contact',
  },
  'torus-plane': {
    src: 'pics/TorusPlane.png',
    label: 'Torus / O-Ring (1) on Flat Plane (2) · Elliptical Contact',
  },
  'cylinder-plane': {
    src: 'pics/CylinderPlane.PNG',
    label: 'Cylinder (1) on Flat Plane (2) · 2D Line Contact',
  },
  'cylinder-parallel': {
    src: 'pics/CylinderCylinderParallel.PNG',
    label: 'Parallel Cylinders (1 & 2) · 2D Line Contact',
  },
  'cylinder-groove': {
    src: 'pics/CylinderGroove.png',
    label: 'Cylinder (1) in Concave Groove (2) · Internal 2D Line Contact',
  },
  'cylinder-perp': {
    src: 'pics/CylinderCylinderPerpendicular.PNG',
    label: 'Perpendicular Cylinders (90°) · Elliptical Contact',
  },
  'cylinder-angled': {
    src: 'pics/CylinderCylinderAngled.png',
    label: 'Crossed Cylinders at Skew Angle ψ · Elliptical Contact',
  },
  elliptical: {
    src: 'pics/Elliptical.PNG',
    label: 'General 3D Elliptical Bodies (1 & 2)',
  },
};

export function renderContactDiagram(contactType) {
  const item = CONTACT_MEDIA[contactType] || CONTACT_MEDIA['sphere-plane'];
  return `
    <figure class="cad-figure">
      <div class="cad-stage">
        <img src="${item.src}" alt="${item.label}" class="cad-img" loading="eager">
      </div>
      <figcaption class="cad-caption">
        <span>${item.label}</span>
        <span class="cad-legend">
          <span class="dot-b1"></span>Body 1
          <span class="dot-b2"></span>Body 2
        </span>
      </figcaption>
    </figure>
  `;
}
