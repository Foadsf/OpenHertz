// Axisymmetric elastic half-space under Hertzian circular pressure distribution:
// Sphere-on-plane (100Cr6 steel, R = 10 mm, F = 100 N, E = 210 GPa, nu = 0.30)
// Contact radius a = 0.186631 mm, p0 = 1370.896 MPa.
// Domain: r in [0, 3.0 mm] (> 16*a), z in [0, 3.0 mm] (> 16*a).
// Graded mesh refined heavily in contact zone r <= 0.30 mm, z <= 0.30 mm.

a = 0.186630956;
Rdom = 6.0;
Hdom = 6.0;

lc_fine = 0.006;   // ~31 P2 elements across contact radius a
lc_mid  = 0.030;
lc_far  = 0.400;

// Contact patch & top surface (z = 0)
Point(1) = {0,     0, 0, lc_fine};
Point(2) = {a,     0, 0, lc_fine};
Point(3) = {2*a,   0, 0, lc_mid};
Point(4) = {Rdom,  0, 0, lc_far};

// Bottom boundary (z = Hdom, depth positive downward -> y = -z in 2D or y = +z)
// Use y = z >= 0 (depth downward) so z-axis is r = 0, y >= 0
Point(5) = {Rdom, Hdom, 0, lc_far};
Point(6) = {0,    Hdom, 0, lc_far};
Point(7) = {0,    2*a,  0, lc_mid};

// Subsurface refinement point along axis
Point(8) = {0,    0.5*a, 0, lc_fine};

Line(1) = {1, 2}; // Loaded contact patch: r in [0, a], z = 0
Line(2) = {2, 3}; // Free surface near rim
Line(3) = {3, 4}; // Free surface far
Line(4) = {4, 5}; // Outer radius r = Rdom
Line(5) = {5, 6}; // Bottom z = Hdom
Line(6) = {6, 7}; // Symmetry axis far
Line(7) = {7, 8}; // Symmetry axis mid
Line(8) = {8, 1}; // Symmetry axis fine

Curve Loop(1) = {1, 2, 3, 4, 5, 6, 7, 8};
Plane Surface(1) = {1};

Physical Surface("HalfSpace", 10) = {1};
Physical Curve("ContactPatch", 1) = {1};
Physical Curve("FreeSurface", 2)  = {2, 3};
Physical Curve("OuterFixed", 3)   = {4, 5};
Physical Curve("SymmetryAxis", 4) = {6, 7, 8};

Mesh.ElementOrder = 2; // Quadratic P2 triangles for high-accuracy stress recovery!
Mesh 2;
