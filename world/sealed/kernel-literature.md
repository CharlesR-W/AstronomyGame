# Radial kernels for first-order transverse point dynamics: literature note

Neutral survey, 2026-11-23.  "Checked" means I opened the source and read the formula there.  "Derived" means I worked it out from a checked formula.  "Not opened" means I confirmed at most the bibliographic details.

## Conventions

dr_i/dt = sum_j Gamma_j f(r_ij) R(r_i - r_j)/r_ij, with f = G' and R the rotation by +90 degrees.  This is Hamilton's equations, Gamma_i dx_i/dt = dH/dy_i and Gamma_i dy_i/dt = -dH/dx_i, with H = -sum_{i<j} Gamma_i Gamma_j G(r_ij).  Every kernel below is normalised so that, where a log near field exists, G -> (1/2pi) ln r + const.  A source's repulsive pair energy U(r) maps to G = -c U for some positive constant c.

Pair formulas for any kernel (derived):

- Like-sign pair at separation d: rigid rotation at Omega(d) = (Gamma_1 + Gamma_2) f(d)/d.
- Opposite pair (Gamma, -Gamma): translation at speed V(d) = Gamma f(d).
- Regular N-gon of identical Gamma at radius R: Omega_N = (Gamma/(2R^2)) sum_{k=1}^{N-1} f(d_k) d_k, with d_k = 2R sin(pi k/N).  For the log kernel this gives Gamma (N-1)/(4 pi R^2).

## General facts for any radial G

- **Invariants.**  H depends only on the |r_i - r_j|, so it is unchanged by translations and rotations.  Hence H, P = sum Gamma_i r_i and I = sum Gamma_i |r_i|^2 are conserved for any G (checked: Godard-Cadillac, eqs. (4), (7)-(17), https://arxiv.org/abs/2101.11258; his sign convention for G is opposite).  H, I and |P|^2 commute, so the three-body problem is integrable for any radial G.
- **Scaling.**  Only homogeneous kernels are scale invariant.  For G proportional to r^{alpha-2}, rescaling lengths by lambda rescales time by lambda^{4-alpha} (Badin & Barry eq. (35), section 5).  So "period proportional to d^2" holds only for log.  A kernel with a built-in length (lambda, delta, Lambda) has no exact self-similar collapse.  My inference: configurations much smaller than that length behave like those of the short-range kernel.
- **Angular-momentum-type invariant.**  Badin & Barry's V_alpha = sum Gamma_i z.(r_i x dr_i/dt) equals -H_alpha for power laws, and for log it equals the constant sum Gamma_i Gamma_j/(2 pi) (eqs. (37), (39)).
- **Decoupling.**  For screened (K_0-type) kernels, groups separated by many screening lengths move almost independently.  The coupling between them is of order exp(-distance/lambda).

## 1. Euler point vortices (log)

- G = (1/2pi) ln r and f = 1/(2pi r).
- Checked: Badin & Barry eqs. (22), (26), (27), (32), https://arxiv.org/abs/1805.10127, Phys. Rev. E 98, 023110 (2018).
- Pairs: Omega = (Gamma_1 + Gamma_2)/(2 pi d^2) and V = Gamma/(2 pi d).
- Thomson N-gon: stable for N <= 6 (linear analysis); N = 7 needs nonlinear analysis and is stable; N >= 8 is unstable.  Checked as stated in Kurakin & Ostrovskaya's review, Russ. J. Nonlin. Dyn. 15, 533 (2019), DOI 10.20537/nd190412, Sec. 1.  The N = 7 result is credited there to Kurakin & Yudovich (Chaos 12, 574, 2002; not opened).
- Collapse: three-vortex collapse needs a strict relation among the circulations and is always self-similar (Badin & Barry, Sec. I).  Under conditions on the circulations, collapsing initial data have measure zero (Godard-Cadillac, Theorems 2.5 and 2.7).

## 2. Quasi-geostrophic Bessel vortices (finite deformation radius lambda)

- G = -(1/2pi) K_0(r/lambda) and f = K_1(r/lambda)/(2 pi lambda).
- Near field (r << lambda): Euler.
- Far field: G is approximately -(1/2pi) sqrt(pi lambda/2r) e^{-r/lambda}.
- Checked: Kurakin & Ostrovskaya review, eq. (1.3), V = -K_0(gamma xi) with 1/gamma the Rossby deformation radius; it reduces to ln xi (eq. (1.2)) as gamma -> 0.  Their primary paper is Regular Chaotic Dyn. 22, 865 (2017), DOI 10.1134/S1560354717070085 (abstract only).
- Pairs: Omega = (Gamma_1 + Gamma_2) K_1(d/lambda)/(2 pi lambda d) and V = Gamma K_1(d/lambda)/(2 pi lambda) (derived).
- N-gon stability (review Sec. 1.1, lambda = 1, R the polygon radius):
  - N = 2, 3, 4: stable for all R.
  - N = 5: nonlinearly stable for R < 3.76; linearly stable above, with nonlinear analysis still needed.
  - N = 6: stable for R < 1.288 and exponentially unstable above.  Morikawa & Swenson's correction of Stewart.
  - Odd N >= 7: unstable below a threshold R*(N) and linearly stable above it.  R*(7) is about 71.53.
  - Even N >= 8: unstable for every R.
- Primary source for the thresholds: Morikawa & Swenson, Phys. Fluids 14, 1058 (1971), DOI 10.1063/1.1693564 (not opened).  Its results are reported in the review and in Laurent-Polz, https://arxiv.org/abs/math/0301360, Sec. 1.  Morikawa (1960) and Gryanik (1983) are the usual origin citations; not opened.

**Two layers and hetons.**  For equal layers, q_i = lap psi_i + (-1)^i lambda^{-2}(psi_1 - psi_2) (checked: Jamal, https://arxiv.org/abs/1711.11254, eq. (15), a secondary source).  Mode splitting, with kappa = sqrt(2)/lambda, gives (derived):

- Same-layer kernel: G_s = (1/4pi)[ln r - K_0(kappa r)].  Euler at short range, half-strength log at long range.
- Cross-layer kernel: G_x = (1/4pi)[ln r + K_0(kappa r)].  Regular at r = 0, with f_x = (1/4pi)[1/r - kappa K_1(kappa r)].  This is the Euler-alpha form of section 6 with a factor 1/2.
- Hetons: a heton (+Gamma and -Gamma in different layers) translates at Gamma f_x(d).  This speed vanishes as d -> 0 and goes as Gamma/(4 pi d) at large d.
- Two-layer N-gons (review Sec. 1): N = 2, 3, 4 are stable for all R and layer asymmetry, and even N >= 8 are always unstable.
- Sources: Hogg & Stommel, Proc. R. Soc. A 397, 1 (1985), DOI 10.1098/rspa.1985.0001; Polvani, Zabusky & Flierl, J. Fluid Mech. 205, 215 (1989).  Bibliographic details only; not opened, and I found no DOI for the latter.

## 3. London vortices (bulk type-II superconductors)

- U = (phi_0^2/(2 pi lambda^2 mu_0)) K_0(r/lambda) per unit length, for B << B_c2.  The kernel is the K_0 of section 2.
- Checked: Brandt, https://arxiv.org/abs/supr-con/9506003 (Rep. Prog. Phys. 1995), eq. (2.5).  That equation subtracts a core term K_0(r/xi'), which makes the kernel finite at r = 0.  The K_0 limits are given after eq. (1.3).
- Dynamics are first order but mostly dissipative: M dV/dt + eta V = {kappa_H V_T - gamma V} x z, with inter-vortex forces added to the right-hand side.  Checked: van Otterlo et al., https://arxiv.org/abs/supr-con/9507004, display before eq. (1).
- The Kirchhoff form is only the Hall limit (M and eta negligible compared with gamma).  Lin et al. (section 7) note that the Magnus force is "negligibly small for superconducting vortices in most cases".  So this is an analogue, not a typical regime.  In that limit every |Gamma| is equal and the sign follows the flux direction.

## 4. Pearl vortices (thin films)

- Brandt's notation: Lambda = lambda^2/d; the Pearl length is Lambda_P = 2 lambda^2/d.
- V(r) = (phi_0^2/(4 Lambda mu_0)) [H_0(r/2Lambda) - Y_0(r/2Lambda)], with H_0 a Struve function and Y_0 a Bessel function of the second kind.
  - Near field: V is approximately (phi_0^2/mu_0) ln(2.27 Lambda/r)/(2 pi Lambda).
  - Far field: V is approximately phi_0^2/(mu_0 pi r).
  - Checked: Brandt, https://arxiv.org/abs/0904.1436, Phys. Rev. B 79, 134526 (2009), eqs. (2)-(8).
- Pearl, Appl. Phys. Lett. 5, 65 (1964), DOI 10.1063/1.1754056.  Checked (scan): eq. (12), sheet current in Struve and Neumann functions S_1 and N_1, with a 1/r^2 long-range force.
- Normalised kernel (derived, x = r/Lambda_P):
  - G = -(1/4)[H_0(x) - Y_0(x)] and f = [H_1(x) - Y_1(x) - 2/pi]/(4 Lambda_P).
  - Near field: Euler.
  - Far field: G is approximately -Lambda_P/(2 pi r) and f approximately Lambda_P/(2 pi r^2).  This is the SQG form, so the Pearl kernel interpolates from Euler to SQG.
- Pairs: Omega is approximately (Gamma_1 + Gamma_2)/(2 pi d^2) for d << Lambda_P and (Gamma_1 + Gamma_2) Lambda_P/(2 pi d^3) for d >> Lambda_P (derived).  The dynamics caveat of section 3 applies.

## 5. SQG and generalised alpha-models

- -zeta = (-lap)^{alpha/2} psi, with G = Psi(alpha) r^{alpha-2} and Psi(alpha) = -{2^alpha [Gamma(alpha/2)]^2 sin(alpha pi/2)}^{-1} for alpha != 2.
- alpha = 2 is Euler and alpha = 1 is SQG; the paper treats alpha in (0, 3].
- Checked: Badin & Barry eqs. (2), (18), (20)-(21), (24)-(25), (28).  Their (24)-(25) print the sum as i<j; it should be read as j != i.  Godard-Cadillac eq. (3) gives the same constant in terms of s = alpha/2.
- SQG: G = -1/(2 pi r) and f = 1/(2 pi r^2).  Pairs: Omega = (Gamma_1 + Gamma_2)/(2 pi d^3) and V = Gamma/(2 pi d^2).
- General alpha: f = (alpha-2) Psi(alpha) r^{alpha-3} (derived).  For 0 < alpha < 2, f > 0, so the rotation sense is the same as Euler.
- Collapse:
  - SQG three-vortex collapse is possible for any circulations in an interval.  It is self-similar only when H = 0 and non-self-similar for H != 0 (Badin & Barry, Sec. IV).
  - Collapse needs initial data of measure zero for s in (0, 1] (Godard-Cadillac, Theorem 2.7).
- Origin of the alpha family: Pierrehumbert, Held & Swanson, Chaos Solitons Fractals 4, 1111 (1994), DOI 10.1016/0960-0779(94)90140-6.  SQG: Held, Pierrehumbert, Garner & Swanson, J. Fluid Mech. 282, 1 (1995).  Neither was opened.
- Power-law polygon thresholds: I found none that I could check.

## 6. Euler-alpha and vortex blobs

- Euler-alpha:
  - G = (1/2pi)[ln r + K_0(r/alpha)] and f = (1/2pi)[1/r - K_1(r/alpha)/alpha].
  - Bounded near field; Euler far field.
  - Checked: Bardos, Linshiz & Titi, https://arxiv.org/abs/0709.4626, eq. (3) and the display after eq. (4).
  - Near field (derived): f is approximately (r/(4 pi alpha^2)) ln(2 alpha/r), so Omega(d) grows only like ln(1/d).
- Krasny blob:
  - f = (1/2pi) r/(r^2 + delta^2) and G = (1/4pi) ln(r^2 + delta^2).
  - Close pairs rotate at the finite rate (Gamma_1 + Gamma_2)/(2 pi delta^2).
  - Checked: same paper, after eq. (7), citing Krasny, J. Fluid Mech. 167, 65 (1986).
- Comparison: Holm, Nitsche & Putkaradze, J. Fluid Mech. 555, 149 (2006), DOI 10.1017/S0022112006008846 (DOI seen on a mirror listing; not opened).
- Alpha-vortex triple collapse followed by expansion, with enstrophy dissipation as alpha -> 0: Sakajo (J. Fluid Mech. 702, 2012), Gotoda & Sakajo (2016, 2018), and Gotoda, https://arxiv.org/abs/2410.14973 (4-5 vortices).  Search snippets only; not opened.

## 7. Magnetic skyrmions (Thiele equation)

- (4 pi alpha/gamma) v_i = F_M + F_L + sum F_d + sum F_ss, with Magnus force F_M = 4 pi gamma^{-1} z x v_i.
- With damping alpha -> 0 the motion is first order and transverse.
- The pair force fits F_ss proportional to K_1(r/xi) (numerical, Fig. 3), so the potential goes as K_0 with an exponential tail.  The fit is not valid once the cores overlap.
- Checked: Lin, Reichhardt, Batista & Saxena, https://arxiv.org/abs/1302.6205, Phys. Rev. B 87, 214419 (2013), eq. (5) and Sec. III.
- All skyrmions in a material share one topological charge.  So all Gamma have one sign, the interaction is repulsive and there are no translating pairs.

## 8. Coherently coupled two-component BECs

- Rabi coupling creates a domain wall between vortices in different components, with energy linear in separation, U_SG = T_SG R.  This adds to the log same-component interaction and the weak (log rho)/rho^2 cross-component interaction.
- Checked: Eto & Nitta, https://arxiv.org/abs/1702.04892, Phys. Rev. A 97, 023613 (2018), Sec. II.
- A linear G gives a constant f:
  - A vortex-antivortex "meson" translates at a speed that tends to a constant.
  - A displaced "baryon" rotates.
  - Beyond a critical length the wall breaks and new pairs appear, so the kernel is not fixed.
- Tylutki et al., https://arxiv.org/abs/1601.03695, Phys. Rev. A 93, 043623 (2016), eqs. (3), (5) (checked): Magnus force balanced against wall tension gives Omega_prec = -sigma/(pi hbar n d) + E_V/hbar.  That is Omega proportional to 1/d, as expected for constant f.

## 9. Brief: non-planar or non-radial settings

- Sphere: G = (1/4pi) ln(1 - x.x'), a log of the chord length (checked: Laurent-Polz, https://arxiv.org/abs/math/0301360, Sec. 2).
- Bounded domains: G is not a function of |r_i - r_j| alone (images and a self-interaction term).  Angular impulse survives only for a disc, and linear impulse is lost.  Not surveyed.
- Neutral superfluid films of finite thickness: I found and checked no source for a non-log in-plane kernel.
