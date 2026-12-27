% Green, Itzhak. "Poisson ratio effects and critical values in spherical and
% cylindrical Hertzian contacts." International Journal of Applied Mechanics
% and Engineering 10.3 (2005): 451-462.
%
% Exact subsurface principal stresses, Tresca maximum shear stress, and
% von Mises equivalent stress along the z-axis (zeta = z / b) for 2D
% cylindrical (line) Hertzian contact, together with exact critical Poisson
% ratios and least-squares polynomial fits.

clear; close all; clc;

function s = sigma_x(zeta)
  r = sqrt(1 + zeta.^2);
  s = -((1 + 2 * zeta.^2) ./ r - 2 * zeta);
end

function s = sigma_z(zeta)
  s = -1 ./ sqrt(1 + zeta.^2);
end

function s = sigma_y(zeta, nu)
  % Plane-strain longitudinal stress
  s = -2 * nu .* (sqrt(1 + zeta.^2) - zeta);
end

function t = tau_max_line(zeta, nu)
  sx = sigma_x(zeta);
  sy = sigma_y(zeta, nu);
  sz = sigma_z(zeta);
  t = 0.5 * max(max(abs(sx - sy), abs(sy - sz)), abs(sz - sx));
end

function vm = mises_line(zeta, nu)
  sx = sigma_x(zeta);
  sy = sigma_y(zeta, nu);
  sz = sigma_z(zeta);
  vm = sqrt(0.5 * ((sx - sy).^2 + (sy - sz).^2 + (sz - sx).^2));
end

opts = optimset('TolX', 1e-12);

% 1. Constant shear branch (sigma_z - sigma_x)/2, independent of nu
[zeta_tau_const, neg_tau_const] = fminbnd(@(z) -0.5 * abs(sigma_z(z) - sigma_x(z)), 0, 3, opts);
tau_const = -neg_tau_const;

% 2. Exact critical Poisson ratio for Tresca shear (tau_yz_max == tau_const)
f_crit_tau = @(nu) (-nthargout(2, @fminbnd, @(z) -0.5 * abs(sigma_y(z, nu) - sigma_z(z)), 0, 3, opts)) - tau_const;
nu_crit_tau = fzero(f_crit_tau, [0.20, 0.28]);

% 3. Exact critical Poisson ratio for von Mises (subsurface peak == surface |1 - 2*nu|)
f_crit_vm = @(nu) (-nthargout(2, @fminbnd, @(z) -mises_line(z, nu), 1e-4, 3, opts)) - (1 - 2 * nu);
nu_crit_vm = fzero(f_crit_vm, [0.15, 0.24]);

fprintf('Line contact exact constants (Green 2005):\n');
fprintf('  Constant Tresca branch (nu >= %.10f): zeta = %.10f, tau_max/p0 = %.10f\n', ...
        nu_crit_tau, zeta_tau_const, tau_const);
fprintf('  von Mises critical nu: %.10f (surface vm/p0 = 1 - 2*nu for nu < nu_crit)\n', nu_crit_vm);

% 4. Sweep Poisson ratio and compute exact maxima
nu_all = linspace(0, 0.5, 501);
zeta_tau = zeros(size(nu_all));
tau_peak = zeros(size(nu_all));
zeta_vm  = zeros(size(nu_all));
vm_peak  = zeros(size(nu_all));

for i = 1:length(nu_all)
  nu = nu_all(i);
  [zt, nt] = fminbnd(@(z) -tau_max_line(z, nu), 0, 3, opts);
  t0 = tau_max_line(0, nu);
  if t0 >= -nt
    zeta_tau(i) = 0; tau_peak(i) = t0;
  else
    zeta_tau(i) = zt; tau_peak(i) = -nt;
  end

  [zv, nv] = fminbnd(@(z) -mises_line(z, nu), 1e-5, 3, opts);
  v0 = mises_line(0, nu);
  if v0 >= -nv
    zeta_vm(i) = 0; vm_peak(i) = v0;
  else
    zeta_vm(i) = zv; vm_peak(i) = -nv;
  end
end

% 5. Polynomial fits over active non-trivial regimes
idx_tau_low = nu_all <= nu_crit_tau;
p_tau_low   = polyfit(nu_all(idx_tau_low), tau_peak(idx_tau_low), 2);
p_ztau_low  = polyfit(nu_all(idx_tau_low), zeta_tau(idx_tau_low), 3);

idx_vm_high = nu_all >= nu_crit_vm;
p_vm_high   = polyfit(nu_all(idx_vm_high), vm_peak(idx_vm_high), 2);
p_zvm_high  = polyfit(nu_all(idx_vm_high), zeta_vm(idx_vm_high), 2);

fprintf('\nPolynomial fits:\n');
fprintf('  tau_max/p0 (nu < %.6f): [%.8f, %.8f, %.8f]\n', nu_crit_tau, p_tau_low);
fprintf('  zeta_tau   (nu < %.6f): [%.8f, %.8f, %.8f, %.8f]\n', nu_crit_tau, p_ztau_low);
fprintf('  vm_max/p0  (nu >= %.6f): [%.8f, %.8f, %.8f]\n', nu_crit_vm, p_vm_high);
fprintf('  zeta_vm    (nu >= %.6f): [%.8f, %.8f, %.8f]\n', nu_crit_vm, p_zvm_high);

if ~strcmp(graphics_toolkit(), 'gnuplot') || exist('DISPLAY', 'var')
  figure('Name', 'Line Contact Critical Stresses (Green 2005)');
  subplot(2, 1, 1);
  plot(nu_all, tau_peak, 'b-', 'LineWidth', 1.5, nu_all, vm_peak, 'r-', 'LineWidth', 1.5);
  grid on; xlabel('\nu'); ylabel('Stress / p_0');
  legend('\tau_{max} / p_0', '\sigma_{vM,max} / p_0');
  title('2D Line Contact Subsurface Peak Stresses vs Poisson Ratio');

  subplot(2, 1, 2);
  plot(nu_all, zeta_tau, 'b-', 'LineWidth', 1.5, nu_all, zeta_vm, 'r-', 'LineWidth', 1.5);
  grid on; xlabel('\nu'); ylabel('Depth z / b');
  legend('z_\tau / b', 'z_{vM} / b');
  title('2D Line Contact Peak Stress Depth vs Poisson Ratio');
end
