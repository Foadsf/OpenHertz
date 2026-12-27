% Green, Itzhak. "Poisson ratio effects and critical values in spherical and
% cylindrical Hertzian contacts." International Journal of Applied Mechanics
% and Engineering 10.3 (2005): 451-462.
%
% Exact subsurface principal stresses, Tresca maximum shear stress, and
% von Mises equivalent stress along the z-axis (zeta = z / a) for 3D
% axisymmetric spherical (point) Hertzian contact, together with least-squares
% polynomial fits. Note that on the axis of symmetry sigma_r == sigma_theta,
% so sigma_vM / p0 = |sigma_r - sigma_z| / p0 = 2 * tau_max / p0, and both
% criteria share the exact same peak depth z / a.

clear; close all; clc;

function s = sigma_z_point(zeta)
  s = -1 ./ (1 + zeta.^2);
end

function s = sigma_r_point(zeta, nu)
  s = -(1 + nu) .* (1 - zeta .* acot(zeta)) + 0.5 ./ (1 + zeta.^2);
end

function d = dtau_dzeta(zeta, nu)
  % Derivative of tau_1(zeta) = 0.5 * (sigma_r - sigma_z) with respect to zeta
  d = 0.5 * ((1 + nu) * (acot(zeta) - zeta ./ (1 + zeta.^2)) - 3 * zeta ./ (1 + zeta.^2).^2);
end

nu_array = linspace(0, 0.5, 501);
zeta_m   = zeros(size(nu_array));
tau_m    = zeros(size(nu_array));
vm_m     = zeros(size(nu_array));

for i = 1:length(nu_array)
  nu = nu_array(i);
  zeta_m(i) = fzero(@(z) dtau_dzeta(z, nu), [0.2, 0.8]);
  sr = sigma_r_point(zeta_m(i), nu);
  sz = sigma_z_point(zeta_m(i));
  tau_m(i) = 0.5 * abs(sr - sz);
  vm_m(i)  = abs(sr - sz); % = 2 * tau_m(i)
end

% Polynomial fits
p_zeta = polyfit(nu_array, zeta_m, 2);
p_tau  = polyfit(nu_array, tau_m, 2);
p_vm   = polyfit(nu_array, vm_m, 2);
p_inv_tau = polyfit(nu_array, 1 ./ tau_m, 2);

fprintf('Point contact exact fits (Green 2005):\n');
fprintf('  z/a         = %.6f*nu^2 + %.6f*nu + %.6f  (max err = %.2e)\n', ...
        p_zeta(1), p_zeta(2), p_zeta(3), max(abs(polyval(p_zeta, nu_array) - zeta_m)));
fprintf('  tau_max/p0  = %.6f*nu^2 + %.6f*nu + %.6f  (max err = %.2e)\n', ...
        p_tau(1), p_tau(2), p_tau(3), max(abs(polyval(p_tau, nu_array) - tau_m)));
fprintf('  vm_max/p0   = %.6f*nu^2 + %.6f*nu + %.6f  (max err = %.2e)\n', ...
        p_vm(1), p_vm(2), p_vm(3), max(abs(polyval(p_vm, nu_array) - vm_m)));
fprintf('  p0/tau_max  = %.6f*nu^2 + %.6f*nu + %.6f  (max err = %.2e)\n', ...
        p_inv_tau(1), p_inv_tau(2), p_inv_tau(3), max(abs(polyval(p_inv_tau, nu_array) - 1 ./ tau_m)));

if ~strcmp(graphics_toolkit(), 'gnuplot') || exist('DISPLAY', 'var')
  figure('Name', 'Point Contact Critical Stresses (Green 2005)');
  subplot(2, 1, 1);
  plot(nu_array, tau_m, 'b-', 'LineWidth', 1.5, nu_array, vm_m, 'r-', 'LineWidth', 1.5);
  grid on; xlabel('\nu'); ylabel('Stress / p_0');
  legend('\tau_{max} / p_0', '\sigma_{vM,max} / p_0');
  title('3D Circular Point Contact Peak Stresses vs Poisson Ratio');

  subplot(2, 1, 2);
  plot(nu_array, zeta_m, 'k-', 'LineWidth', 1.5);
  grid on; xlabel('\nu'); ylabel('Depth z / a');
  title('3D Circular Point Contact Peak Stress Depth vs Poisson Ratio');
end
