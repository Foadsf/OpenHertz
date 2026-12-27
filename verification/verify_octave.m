% OpenHertz Independent Verification Suite in GNU Octave
% Uses Octave's built-in ellipke() (AGM), fzero(), and fminbnd() completely
% independently of OpenHertz's JavaScript Carlson RF/RD implementation.
%
% Run: octave --no-gui --quiet verification/verify_octave.m

clear; clc;

% --- Case 1: Sphere on Plane (100Cr6 Bearing Steel, R=10 mm, F=100 N) ---
R1 = 10.0; F = 100.0; E = 210e3; nu = 0.30; % E in MPa (N/mm^2)
Estar = 1 / (2 * (1 - nu^2) / E);
a1 = (3 * F * R1 / (4 * Estar))^(1/3);
delta1 = a1^2 / R1;
p0_1 = 3 * F / (2 * pi * a1^2);
Cz_1 = 1.5 * F / delta1;
G = E / (2 * (1 + nu));
Cx_1 = 8 * a1 / (2 * (2 - nu) / G);
% Exact subsurface Z-axis von Mises / Tresca peak
sz_pt = @(u) -1 ./ (1 + u.^2);
sr_pt = @(u) -(1 + nu) * (1 - u .* acot(u)) + 0.5 ./ (1 + u.^2);
vm_pt = @(u) abs(sr_pt(u) - sz_pt(u));
[u_vm1, neg_vm1] = fminbnd(@(u) -vm_pt(u), 0.1, 1.5, optimset('TolX', 1e-12));
vm1 = -neg_vm1 * p0_1;
z_vm1 = u_vm1 * a1;
rim1 = ((1 - 2 * nu) / 3) * p0_1;

% --- Case 2: General Elliptical Contact (R1x=10, R1y=50 on flat plane, F=500 N) ---
% Independently solved via complete elliptic integrals K(e), E(e) using ellipke()
A_el = 0.5 / 50.0;  % smaller curvature (1/(2*Rmajor))
B_el = 0.5 / 10.0;  % larger curvature (1/(2*Rminor)), B/A = 5
F_el = 500.0;
ratio_eq = @(k) (((1 / k^2) * nthargout(2, @ellipke, 1 - k^2) - nthargout(1, @ellipke, 1 - k^2)) / ...
                 (nthargout(1, @ellipke, 1 - k^2) - nthargout(2, @ellipke, 1 - k^2))) - (B_el / A_el);
k_el = fzero(ratio_eq, [0.1, 0.9]);
[K_el, E_el] = ellipke(1 - k_el^2);
% Johnson (2003) eq. (4.32)-(4.34):
% a*b = c^2; a = (3*F*E(e) / (2*pi*Estar*k^2*(A+B)))^(1/3)
a_el = (3 * F_el * E_el / (2 * pi * Estar * k_el^2 * (A_el + B_el)))^(1/3);
b_el = k_el * a_el;
p0_el = 3 * F_el / (2 * pi * a_el * b_el);
delta_el = (3 * F_el * K_el) / (2 * pi * Estar * a_el);
Cz_el = 1.5 * F_el / delta_el;
% Mindlin (1949) elliptical Cx, Cy:
e2 = 1 - k_el^2;
B0 = (K_el - E_el) / e2;
D0 = (E_el - k_el^2 * K_el) / e2;
Cx_el = 4 * a_el / (2 * ((2/pi)*(K_el - nu*D0)) / G);
Cy_el = 4 * a_el / (2 * ((2/pi)*(K_el - nu*B0)) / G);

% --- Case 3: 2D Line Contact (42CrMo4 parallel cylinders, R1=20, R2=35, L=20, F=4000 N) ---
R_l1 = 20.0; R_l2 = 35.0; L_l = 20.0; F_l = 4000.0; E_l = 210e3; nu_l = 0.29;
Reff_l = 1 / (1/R_l1 + 1/R_l2);
Estar_l = 1 / (2 * (1 - nu_l^2) / E_l);
b_l = sqrt(4 * F_l * Reff_l / (pi * L_l * Estar_l));
p0_l = 2 * F_l / (pi * b_l * L_l);
sx_l = @(z) -((1 + 2*z.^2)./sqrt(1+z.^2) - 2*z);
sz_l = @(z) -1 ./ sqrt(1 + z.^2);
sy_l = @(z) -2 * nu_l * (sqrt(1 + z.^2) - z);
vm_l_fn = @(z) sqrt(0.5 * ((sx_l(z)-sy_l(z)).^2 + (sy_l(z)-sz_l(z)).^2 + (sz_l(z)-sx_l(z)).^2));
[z_vm_l_rat, neg_vm_l] = fminbnd(@(z) -vm_l_fn(z), 0.1, 2.0, optimset('TolX', 1e-12));
vm_l = -neg_vm_l * p0_l;
z_vm_l = z_vm_l_rat * b_l;

% --- Case 4: Cattaneo-Mindlin Partial Slip (Case 1 + mu=0.2, Q=10 N) ---
mu_ps = 0.2; Q_ps = 10.0;
c_ps = a1 * (1 - Q_ps / (mu_ps * F))^(1/3);
dt_ps = (1.5 * mu_ps * F / Cx_1) * (1 - (1 - Q_ps / (mu_ps * F))^(2/3)) * 1000; % um

% --- Case 5: Bidirectional Inverse delta -> F (Target delta = 0.010 mm on Elliptical Case 2) ---
delta_target_el = 0.010; % mm
F_inv_el = F_el * (delta_target_el / delta_el)^(1.5);

% Emit JSON for automated comparison with OpenHertz JS
fid = fopen('verification/octave_results.json', 'w');
fprintf(fid, '{\n');
fprintf(fid, '  "sphere": {"a_mm": %.12f, "delta_mm": %.12f, "p0_MPa": %.12f, "Cz_Nmm": %.12f, "Cx_Nmm": %.12f, "vm_MPa": %.12f, "z_vm_mm": %.12f, "rim_MPa": %.12f},\n', ...
        a1, delta1, p0_1, Cz_1, Cx_1, vm1, z_vm1, rim1);
fprintf(fid, '  "elliptical": {"k": %.12f, "a_mm": %.12f, "b_mm": %.12f, "delta_mm": %.12f, "p0_MPa": %.12f, "Cz_Nmm": %.12f, "Cx_Nmm": %.12f, "Cy_Nmm": %.12f},\n', ...
        k_el, a_el, b_el, delta_el, p0_el, Cz_el, Cx_el, Cy_el);
fprintf(fid, '  "line": {"b_mm": %.12f, "p0_MPa": %.12f, "vm_MPa": %.12f, "z_vm_mm": %.12f},\n', ...
        b_l, p0_l, vm_l, z_vm_l);
fprintf(fid, '  "partialSlip": {"stickRadius_mm": %.12f, "deltaT_um": %.12f},\n', c_ps, dt_ps);
fprintf(fid, '  "inverseApproach": {"targetDelta_mm": %.12f, "F_elliptical_N": %.12f}\n', delta_target_el, F_inv_el);
fprintf(fid, '}\n');
fclose(fid);

printf('GNU Octave independent verification complete -> verification/octave_results.json\n');
printf('  Sphere:     a=%.5f mm, delta=%.6f mm, p0=%.3f MPa, vm=%.3f MPa @ z=%.5f mm, Cx=%.2f N/mm\n', a1, delta1, p0_1, vm1, z_vm1, Cx_1);
printf('  Elliptical: k=%.6f, a=%.5f mm, b=%.5f mm, p0=%.3f MPa, Cx=%.2f, Cy=%.2f N/mm\n', k_el, a_el, b_el, p0_el, Cx_el, Cy_el);
printf('  Line:       b=%.5f mm, p0=%.3f MPa, vm=%.3f MPa @ z=%.5f mm\n', b_l, p0_l, vm_l, z_vm_l);
printf('  PartialSlip: c=%.5f mm, delta_t=%.5f um\n', c_ps, dt_ps);
