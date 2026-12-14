# Physics claims behind the design: sources, derivations, status

Written 2026-11-23 for the request in docs/00, end of section 4: link claims
about the supporting physics to primary sources and keep established results,
derivations and untested assumptions apart.  Everything here is about the
**plain 1/r law** (point vortices in the unbounded plane) unless a section
says it holds for a general radial kernel.  It says nothing about the game
world.

Status labels used below:

- **Established**: stated in a primary source that was opened and read at
  the place cited.
- **Derived here**: a short derivation is given in this note.  Check it.
- **Cited, not opened**: a standard attribution we could not open tonight;
  treat as unverified until someone reads it.
- **Unverified**: neither of the above.

Conventions.  `R` rotates a vector by +90 degrees, `R(x, y) = (-y, x)`.  The
law is

    dr_i/dt = sum_{j != i} Gamma_j f(r_ij) R(r_i - r_j) / r_ij,
    r_ij = |r_i - r_j|,   f(r) = G'(r),

so that `dr_i/dt = sum_j Gamma_j R grad_i G(r_ij)`.  Plain point vortices:
`G = (1/2pi) ln r`, `f = 1/(2 pi r)`.  This is the convention of
`sim/dynamics.py`.  A positive `Gamma` turns its neighbours anticlockwise.

## Summary

| # | Claim (docs/00, docs/01) | Status | Change to wording |
|---|---|---|---|
| 1 | Pair rotation `(G1+G2)/(2 pi d^2)`; equal-opposite pair translates at `|G|/(2 pi d)`; unequal opposite pair rotates about an outside centre | Derived here, textbook; checked numerically | None needed; centre is beyond the stronger vortex |
| 2 | Conservation of `H`, `P`, `I` and Hamiltonian structure for any radial `G` | Derived here; integrability theorems for invariant Hamiltonians established (Modin and Viviani) | Add: 3-vortex integrability also survives; scale invariance does not |
| 3 | 3 integrable; 4+ generically non-integrable; integrable cases "regular polygons, zero circulation and impulse" | Established with corrections | Polygons are relative equilibria, not integrable cases; "generically" overstated; 4-vortex case is zero circulation and zero linear impulse.  Polygon threshold: stable N <= 7, unstable N >= 8 |
| 4 | Tight-pair mean frequency correction at fourth order "in the appropriate averaged variables" | **Established**: Smith and Boghosian 2011, eqs. 105-107; coefficient re-derived and checked numerically | Name the source; say "at fixed averaged action"; correction is always a slowdown; referred to initial separation it is second order |
| 5 | Three-vortex collapse | Established (Aref 2010) | Needs `sigma_2 = 0` and `L = 0`, mixed signs; non-generic, so it appears only if authored |
| 6 | Smith and Boghosian as the integration scheme | Established (paper read) | It is a canonical averaging transform for tight like-signed pairs, not a general integrator; DOP853 with invariant checks is adequate except for very tight long-lived pairs |
| 7 | Hierarchical configurations | Sources found, mixed depth of reading | New: Ibrahim and Shen (2026) long-time stability of hierarchical configurations |

Not done tonight: Newton's and Saffman's books were not opened (no
accessible full text); claims attributed to them below are marked.  No
independent second-model review of this note was run.  Every DOI in this
note was checked against Crossref, and every arXiv ID against arXiv, on
2026-11-23; all resolve to the cited work.

General references used throughout:

- H. Aref, "Point vortex dynamics: A classical mathematics playground",
  J. Math. Phys. 48, 065401 (2007), https://doi.org/10.1063/1.2425103 .
- P. K. Newton, *The N-Vortex Problem: Analytical Techniques*, Springer
  (2001), https://doi.org/10.1007/978-1-4684-9290-3 (not opened).
- P. G. Saffman, *Vortex Dynamics*, Cambridge University Press (1992),
  https://doi.org/10.1017/CBO9780511624063 (not opened).
- K. Modin and M. Viviani, "Integrability of point-vortex dynamics via
  symplectic reduction: a survey", Arnold Math. J. 7, 357-385 (2021),
  https://arxiv.org/abs/2003.00716 (v3 read in full, HTML version).

---

## 1. Two vortices

**Status: derived here (elementary); textbook result (Aref 2007, section on
two vortices; Saffman 1992, section 2.2), not re-read tonight.**

Statement.  For two vortices at separation `d` the separation vector
`s = r_1 - r_2` keeps its length and rotates at

    omega = (Gamma_1 + Gamma_2) / (2 pi d^2),

anticlockwise if positive.  The centre of vorticity
`c = (Gamma_1 r_1 + Gamma_2 r_2) / (Gamma_1 + Gamma_2)` is fixed, and both
vortices circle it with the same angular velocity.  If
`Gamma_1 + Gamma_2 = 0` the pair translates rigidly, perpendicular to `s`, at
speed `|Gamma| / (2 pi d)`.

Derivation.

    dr_1/dt = Gamma_2 R s / (2 pi d^2),   dr_2/dt = -Gamma_1 R s / (2 pi d^2)
    =>  ds/dt = (Gamma_1 + Gamma_2) R s / (2 pi d^2)   (so |s| is constant)
    and Gamma_1 dr_1/dt + Gamma_2 dr_2/dt = 0          (so c is fixed).

From the definition of `c`,

    r_1 - c = Gamma_2 s / (Gamma_1 + Gamma_2),
    r_2 - c = -Gamma_1 s / (Gamma_1 + Gamma_2).

If the strengths have opposite signs and are unequal in magnitude, the two
coefficients have the same sign, so both vortices lie on the same side of
`c`: the centre lies on the line through the pair, **outside** the segment,
beyond the stronger vortex.  Its distance from the stronger vortex is
`d |Gamma_weak| / |Gamma_1 + Gamma_2|`, which grows without bound as the pair
approaches equal-and-opposite (translation is the limit of rotation about a
centre at infinity).

Numerical check (this note, `sim/dynamics.py`, study world): `Gamma =
(1, -1/2)` at `(0,0)` and `(1,0)`; predicted centre `(-1, 0)`, beyond the
stronger vortex; the stronger vortex stayed at distance 1.0000000000 from
it over the run.

Period: `T = 2 pi / |omega| = 4 pi^2 d^2 / |Gamma_1 + Gamma_2|`; for equal
strengths `T = 2 pi^2 d^2 / |Gamma|`.

General radial kernel (derived here, same three lines with `f` in place of
`1/(2 pi r)`): the separation rotates at `(Gamma_1 + Gamma_2) f(d) / d` and an
equal-and-opposite pair translates at `|Gamma| f(d)`.  `T proportional to
d^2` is special to `f proportional to 1/r`.

Corrections to docs/01 (D1, "What this buys").  The wording is correct.
Two small additions are worth making: "outside the pair" can be sharpened to
"on the line of the pair, beyond the stronger vortex", and "T/d^2 measures
the total strength only" is exactly right (it measures `|Gamma_1 + Gamma_2|`
and nothing else).  The observer rides one vortex, so the vortex it rides
circles `c` at radius `d |Gamma_partner| / |Gamma_1 + Gamma_2|`, which is
`d/2` only for equal strengths.

---

## 2. Conservation laws and Hamiltonian structure, for any radial kernel

**Status: derived here; the Hamiltonian form for the log kernel is
established (Modin and Viviani, section 2.2, eqs. 12-14; Aref 2007); the
statement that the symmetry-based integrability theorems hold for any
invariant Hamiltonian is established (Modin and Viviani, section 3
introduction and Theorems 3 and 4, read).**

Hamiltonian structure.  The phase space is the plane itself, one copy per
vortex, with symplectic form `sum_i Gamma_i dx_i ^ dy_i`; the positions are
their own conjugate variables (no inertia, no momenta).  Hamilton's equations
read `Gamma_i dx_i/dt = dH/dy_i`, `Gamma_i dy_i/dt = -dH/dx_i`, that is,
`Gamma_i dr_i/dt = -R grad_i H`.  With

    H = - sum_{i<j} Gamma_i Gamma_j G(r_ij)

one has `-grad_i H = Gamma_i sum_j Gamma_j grad_i G(r_ij)`, which gives the
law above.  For `G = (1/2pi) ln r` this is the classical
`H = -(1/2pi) sum_{i<j} Gamma_i Gamma_j ln r_ij`, which agrees with Aref
2007, section II, eqs. 3-4 (canonical form `Gamma_i dx_i/dt = dH/dy_i`;
`H = -(1/4pi) sum_{i != j} Gamma_i Gamma_j ln r_ij`).  Modin and Viviani's
displayed Hamiltonian is off by a factor of 2 relative to their own
equation of motion; use Aref's normalisation, or check against the
equation of motion as here.  Aref 2007 eqs. 5-10 give the impulses, the
Poisson bracket and their conservation; eq. 14 gives
`sum_{i<j} Gamma_i Gamma_j r_ij^2 = (sum Gamma) I - |P|^2`.

Conserved quantities, any radial `G`, all `Gamma_i` nonzero:

1. Energy.  `dH/dt = sum_i grad_i H . dr_i/dt
   = -sum_i (1/Gamma_i) grad_i H . R grad_i H = 0`, because `v . Rv = 0`.
2. Linear impulse `P = sum_i Gamma_i r_i`.  `dP/dt = sum_{i,j} Gamma_i
   Gamma_j R grad_i G(r_ij) = 0`, because `grad_i G(r_ij) = -grad_j G(r_ij)`.
   This needs only translation invariance, not radial symmetry.
3. Angular impulse `L = sum_i Gamma_i |r_i|^2`.
   `dL/dt = 2 sum_{i,j} Gamma_i Gamma_j (f(r_ij)/r_ij) r_i . R(r_i - r_j)
   = -2 sum_{i,j} Gamma_i Gamma_j (f(r_ij)/r_ij) r_i . R r_j = 0`, because
   the weight is symmetric in `i, j` and `a . Rb = -b . Ra`.  This needs
   rotation invariance, which is where "radial" is used.

The three quantities `H`, `L` and `|P|^2` Poisson-commute for any such `H`;
that is kinematic (it uses only the symplectic form and the Euclidean
symmetry).  Modin and Viviani prove their integrability theorems for "all
invariant Hamiltonian systems on the respective phase spaces" (section 3,
introduction; Theorem 3 for `SO(2) x K`-invariant Hamiltonians, Theorem 4 for
`SO(2) x| R^2`-invariant ones).  A Hamiltonian built from a radial `G` of the
mutual distances is invariant under rotations and translations, so:

- three vortices are integrable for **any** radial kernel (Theorem 3), and
- four vortices with zero total circulation and zero linear impulse are
  integrable for any radial kernel (Theorem 4).

(The paper does not itself discuss radial kernels; the step from "invariant
Hamiltonian" to "any radial `G`" is ours, and it is immediate.  Its N = 2
argument, Theorem 2, uses the explicit vortex equation, but N = 2 is trivial
for any radial kernel by section 1.)

What a general kernel does **not** keep (derived here).  For the log kernel
there is one more identity:

    sum_i Gamma_i (r_i x dr_i/dt) = sum_{i<j} Gamma_i Gamma_j r_ij f(r_ij),

(`x` the scalar cross product; derived by `r x Rv = r . v` and symmetrising).
With `f = 1/(2 pi r)` the right side is the constant
`(1/2pi) sum_{i<j} Gamma_i Gamma_j`.  For other kernels it is not constant.
This identity, together with the scale invariance of the log kernel (`H`
changes only by a constant under `r -> lambda r`), is what allows
self-similar expanding or collapsing solutions (section 5).  A non-scale-free
kernel removes self-similar collapse as an exact solution family and removes
`T proportional to d^2`.

Numerical check (this note, study world, an arbitrary smooth test kernel
`G = ln(r^2 + 0.1)/(4 pi)` chosen only to exercise the claim, five
vortices of mixed sign, 50 time units, DOP853 at default `sim` tolerances):
relative drift of `H` 7e-11, of `L` 3e-9, of `P` 1e-14; the sum
`sum_{i<j} Gamma_i Gamma_j r_ij f(r_ij)` changed by about 12 %.  Under the
log kernel the same sum stayed at `(1/2pi) sum_{i<j} Gamma_i Gamma_j` to 10
digits.

Correction to docs/01 D1.  "Keeps the Hamiltonian structure and the
conservation laws of point vortices for any radial G" is correct.  Suggested
additions: (a) linear impulse needs only translation invariance, angular
impulse needs radial symmetry; (b) integrability of three vortices, and of
four with zero circulation and impulse, also survives (Modin and Viviani's
theorems are symmetry statements); (c) what does not survive is scale
invariance and the results that rest on it.

---

## 3. Integrability: three, four and more vortices; regular polygons

**Status: mostly established; the docs/01 wording needs three corrections.**

Three vortices: integrable for any strengths.  **Established** (H. Aref,
J. Math. Phys. 48, 065401 (2007), section III, eqs. 12-13, read; H. Aref
and N. Pomphrey, "Integrable and chaotic motions of four vortices. I. The
case of identical vortices", Proc. R. Soc. A 380, 359 (1982),
https://doi.org/10.1098/rspa.1982.0047 , section 2, eqs. 2.13-2.14, read;
Modin and Viviani, Theorem 3, read).  `H`, the angular impulse `I` and
`P_x^2 + P_y^2` are three independent integrals in involution on a
six-dimensional phase space.  The history (Grobli 1877, Poincare 1893,
Novikov 1975, Aref 1979, Phys. Fluids 22, 393,
https://doi.org/10.1063/1.862605 ) was not opened tonight.

Four or more: non-integrable in general, but what is proved is narrower
than "generically".

- Proofs of non-integrability exist for particular four-vortex systems:
  S. L. Ziglin, Dokl. Akad. Nauk SSSR 250, 1296-1300 (1980),
  https://mathnet.ru/eng/dan43376 (not opened; described by secondary
  sources as a semi-analytic argument, a Melnikov integral evaluated
  numerically, for particular strengths), and J. Koiller and S. P.
  Carvalho, Commun. Math. Phys. 120, 643-652 (1989),
  https://doi.org/10.1007/BF01260390 (not opened).  Modin and Viviani,
  section 6, Theorem 12 (read) restate this: for N = 4 non-integrable
  configurations exist.
- For four identical vortices the evidence is numerical (Aref and
  Pomphrey 1982, read).
- Aref 2007, section III (read): the restricted four-vortex problem (three
  vortices plus a passive tracer) is non-integrable.
- No proof covers all strengths and all N >= 4.

The integrable special case for four vortices.  **Established**
(B. Eckhardt, "Integrable four vortex motion", Phys. Fluids 31, 2796-2801
(1988), https://doi.org/10.1063/1.867025 , abstract only; Modin and
Viviani, Theorem 4, read; Aref 2007, section III, read).  Total circulation
zero **and** the system on the invariant set where the linear impulse is
zero.  Then the components of the linear impulse Poisson-commute
(`{P_x, P_y} = sum Gamma = 0`), and `P_x, P_y, I, H` are four integrals in
involution for four degrees of freedom.  The angular impulse is not part of
the condition.  By section 2 this survives any radial kernel.

Regular polygons.  **Established**, with care over what "stable" means.

- N identical vortices of strength `Gamma` on a regular N-gon of
  circumradius `a` rotate rigidly at `Omega = (N - 1) Gamma / (4 pi a^2)`.
  Derived here: in complex form the velocity of the vortex at `z = a` is
  `conj(u + iv) = (Gamma / (2 pi i a)) sum_{k=1}^{N-1} 1/(1 - w^k)` with
  `w = exp(2 pi i / N)`, and the sum is `(N - 1)/2`.  Checked numerically
  by a separate agent for N = 2, 3, 5, 7 and 12.  N = 2 gives section 1.
- Linear stability: stable for N <= 6, linear analysis inconclusive
  (degenerate) at N = 7, unstable for N >= 8.  Read in G. E. Roberts,
  "Stability of relative equilibria in the planar n-vortex problem",
  https://arxiv.org/abs/1301.6194 , section 1, which cites J. J. Thomson
  (1883) and T. H. Havelock, Phil. Mag. (7) 11, 617-633 (1931),
  https://doi.org/10.1080/14786443109461714 (Havelock not opened).
- Nonlinear (orbital) stability: proved for N <= 6 by Kurakin (1994,
  cited via Roberts) and for N = 7 by L. G. Kurakin and V. I. Yudovich,
  "The stability of stationary rotation of a regular vortex polygon",
  Chaos 12, 574-595 (2002), https://doi.org/10.1063/1.1482175 (abstract
  read: "stable at n <= 7, while at n >= 8 it is unstable").  Cabral and
  Schmidt (SIAM J. Math. Anal. 31, 231 (1999)) also treat the heptagon
  (cited via Roberts, not opened).
- So the classical threshold: the identical-vortex ring is stable for
  N <= 7 and unstable for N >= 8, with N = 7 decided only beyond linear
  order.

Corrections to docs/01 D1.

1. A regular polygon is a relative equilibrium (one rigidly rotating
   solution), not an integrable special case.  Remove it from that list
   (docs/02 used it correctly, as a counterexample to "four or more is
   chaotic").
2. "Generically non-integrable" overstates what is proved.  Say
   "non-integrable in general: proved for particular four-vortex systems,
   and seen numerically for four identical vortices".
3. The four-vortex integrable case is total circulation zero together with
   linear impulse zero.

Suggested replacement: "Three vortices are integrable for any strengths.
Four or more are in general not: non-integrability is proved for
particular four-vortex systems, and four identical vortices behave
chaotically in simulations.  Four vortices with zero total circulation are
integrable on the invariant set where the linear impulse is zero.  N
identical vortices on a regular polygon rotate rigidly, stably for N <= 7
(N = 7 only nonlinearly), unstably for N >= 8."

---

## 4. Tight pair in a distant field: the fourth-order frequency correction

**Status: established (source found and read); coefficient re-derived here
and checked numerically in two independent ways.  The docs/00 wording is
right but needs its source and a sharper statement.**

Source.  S. A. Smith and B. M. Boghosian, "Robust numerical method for
integration of point-vortex trajectories in two dimensions", Phys. Rev. E
83, 056702 (2011), https://doi.org/10.1103/PhysRevE.83.056702 ,
https://arxiv.org/abs/1011.4493 .  Read in full from the arXiv version;
equation numbers below are the arXiv ones and may differ in the journal.
This is the same paper the spec lists for numerics (section 6): its
numerical method is built on exactly this averaging problem.

Setup (their sections III-V).  Two vortices `m, n` with
`Gamma_R = Gamma_m + Gamma_n != 0` (they treat like-signed pairs, which they
call a "dimer"), reduced strength `Gamma_r = Gamma_m Gamma_n / Gamma_R`
(eqs. 26-27), centre of vorticity `R`, separation vector `r = r_n - r_m`
(eq. 20), action-angle variables `J = |r|^2 / 2 = d^2/2` and `theta` the
angle of `r` (eq. 42).  The unperturbed pair rotates at
`Omega = Gamma_R / (4 pi J) = (Gamma_m + Gamma_n)/(2 pi d^2)` (eq. 55),
which agrees with section 1.  The other vortices enter through a multipole
expansion in `epsilon = |r| / |R - r_j|`, that is pair size over distance
to each other vortex (eqs. 46-52).  Each term `H_l` with `l >= 2` is a pure
harmonic `cos[l (theta - theta_j)]` and averages to zero (eq. 60).  The
monopole part `H02` (eq. 51) does not depend on `J`, so it moves the pair's
centre but does not change its spin rate.

Result (their section VI.B.5, eqs. 105-107).  After Lie-transform
(Dragt-Finn) averaging, orders 2 and 3 are removed by near-identity
canonical changes of variable.  At order 4 an averaged term survives:

    <H4> = (3 Gamma_r J^2 / (4 pi Gamma_R))
           sum_j sum_k Gamma_j Gamma_k cos(2 theta_j - 2 theta_k)
                       / (|R - r_j|^2 |R - r_k|^2),           (105)

    d theta/dt = -Omega + epsilon^4 (3 J / (2 pi Gamma_R)) (same double sum),   (107)

with the sums over all vortices other than the pair, `theta_j` the bearing
of vortex `j` from `R`, and `J` constant through this order (their words:
"Only the angle variable of the dimer, theta, is affected at fourth order.
In particular, J remains a constant of the motion").  Their angle runs
backwards for positive strength, so the positive term slows the pair: "the
rotational frequency of the dimer decreases at fourth order".

What is fourth order in what (precise statement).  For a pair whose
separation `d` is small compared with the distance `D_j` to every other
vortex, and with the other vortices' positions treated as slow (they enter
the average as parameters), the mean spin rate of the pair, expressed as a
function of the **transformed action** `J'` (the adiabatic invariant, equal
to `1/(2pi)` times the area enclosed by the relative orbit, not the
instantaneous `d^2/2`), is

    omega = Omega(J') [1 - (3/2) |S|^2 d'^4 / Gamma_R^2 + O(epsilon^5)],
    S = sum_j Gamma_j exp(2 i theta_j) / D_j^2,   d'^2 = 2 J'.

For one perturber of strength `Gamma_3` at distance `D`:
`delta omega / Omega = -(3/2) (Gamma_3 / (Gamma_1 + Gamma_2))^2 (d/D)^4`.
There are no terms at order `(d/D)^2` or, for unequal strengths, `(d/D)^3`.
(The rewriting with `S` is ours, from eq. 107 with `J = d^2/2`; `|S|` is
`2 pi` times the external strain rate at the pair.)

Derived here: the correction always slows the pair.  The double sum in
eqs. 105 and 107 equals `|S|^2 >= 0`, because
`sum_j sum_k a_j a_k cos(phi_j - phi_k) = |sum_j a_j exp(i phi_j)|^2`.  So
the decrease holds for any number of perturbers, with equality only when
the strain contributions cancel.  The paper states this for one or two
extra vortices and leaves more than two as an observation from simulations
("we have not seen a counter example"); the identity settles it.

Why "in the appropriate averaged variables" matters.  The instantaneous
separation oscillates at second order: to leading order
`J = J'[1 - (e/Omega) sin(alpha - 2 theta)]`, with `e` the strain rate.
So the answer depends on which "size" of the pair the frequency is
referred to:

| frequency compared at fixed ... | leading correction | coefficient | status |
|---|---|---|---|
| transformed action `J'` (adiabatic invariant) | `(d/D)^4` | `-3/2 (Gamma_3/Gamma_R)^2` | established (eq. 107), re-derived, numerically checked |
| time-mean `<d^2>` | `(d/D)^4` | about `-1/2 (Gamma_3/Gamma_R)^2` | measured numerically only |
| initial separation `d_0` | `(d/D)^2`, sign set by the pair's initial orientation to the strain axes | - | derived (first-order averaging), not checked |

Numerical checks (study worlds under the plain law, not the game).

- A separate agent integrated equal pairs with one perturber
  (`Gamma_3 = 1` or `3`, `D/d = 4` to `12`) and compared with `-3/2` at
  fixed `J'`: measured/predicted = 1.28, 1.13, 1.10, 1.05 for increasing
  `D/d`, tending to 1.  It also checked the frozen-strain action integral
  against `-1.5 (e/Omega)^2` to 0.1 %.  The approach to 1 is slower than
  the expected `O((d/D)^2)` relative error; that is unexplained.
- This note's own check
  (`Gamma_1 = Gamma_2 = Gamma_3 = 1`, `D = 1`, `d = 0.05` to `0.3`, 300
  pair periods, DOP853 at `rtol 1e-12`; script kept outside the repo)
  referred the frequency to the time-mean `<d^2>` and found
  measured/(`3/2` prediction) = 0.34, 0.33, 0.37, 0.45, that is a
  coefficient near `-1/2`, consistent with the table.

Assumptions and limits.  Asymptotic perturbation theory (no convergence
claim); like-signed pair (`Gamma_R != 0`; for an equal-and-opposite pair
the construction breaks, eq. 19); the perturbers are far from the pair and
from each other relative to `d`; the result is the averaged spin at the
current perturber geometry, which itself evolves on the slow timescale.
Plain 1/r law only: under another kernel the strain field and the
unperturbed `Omega(J)` both change and nothing here carries over.

Other sources on this problem, not read in full tonight: D. Blackmore,
L. Ting and O. Knio, "Studies of perturbed three vortex dynamics",
J. Math. Phys. 48, 065402 (2007), https://arxiv.org/abs/math/0609427
(abstract only; about persistence of periodic orbits, not this frequency
shift); A. Vainchtein and I. Mezic, Physica D (2004), averaging for a
co-rotating pair under control (page returned 403, not opened).

Suggested replacement for the docs/00 sentence: "Smith and Boghosian
(Phys. Rev. E 83, 056702, 2011, section VI.B.5, eqs. 105-107) show by
Lie-transform averaging that a tight like-signed point-vortex pair of size
`d` in the field of vortices at distances `D` keeps its averaged action
through fourth order and that its mean spin rate, at fixed averaged action,
is first corrected at order `(d/D)^4`, always downward.  Referred to the
initial separation instead, a phase-dependent `(d/D)^2` correction appears."

---

## 5. Three-vortex collapse

**Status: established (H. Aref, "Self-similar motion of three point
vortices", Phys. Fluids 22, 057104 (2010),
https://doi.org/10.1063/1.3425649 ; full text read from the Virginia Tech
repository copy,
https://vtechworks.lib.vt.edu/items/1d5d974a-cce6-43cb-a72d-efe48746c818 ).
The result goes back to W. Grobli's 1877 thesis (cited by Aref, not
opened); Y. Kimura (1987, 1988) gave further analysis (cited, not opened).**

Notation (Aref eqs. 4a, 5b): sides `s_1 = |z_2 - z_3|` and cyclic,

    sigma_2 = Gamma_1 Gamma_2 + Gamma_2 Gamma_3 + Gamma_3 Gamma_1,
    L = Gamma_2 Gamma_3 s_1^2 + Gamma_3 Gamma_1 s_2^2 + Gamma_1 Gamma_2 s_3^2
      = (sum Gamma) (angular impulse) - |linear impulse|^2.

Statement (section II).  Three vortices move self-similarly (the triangle
keeps its shape and changes size) **if and only if** `sigma_2 = 0` and
`L = 0`: "The conditions sigma_2 = 0 and L = 0 are, thus, both necessary
and sufficient for three vortices to evolve in a self-similar motion."
Necessity is quick: under scaling by `f(t)`, `H` changes by
`-(sigma_2/2pi) ln f` and `L` by the factor `f^2`, and both are conserved.
The sides then scale as `f(t) = sqrt(1 - t/tau)` (eq. 7), and the positions
about the centre of vorticity as `z(t) = z(0) (1 - t/tau)^(1/2 - i Omega tau)`
(eqs. 9, 11).

Which of these collapse.  For given strengths with `sigma_2 = 0`, put
vortices 1 and 2 on the x-axis about their own centre of vorticity; `L = 0`
then puts vortex 3 on a circle through the two equilateral points (eq. 8,
Fig. 1).  The four points where that circle meets the axis or the
equilateral positions are relative equilibria (two collinear, two
equilateral).  Every other point on the circle gives self-similar
**collapse** (`tau > 0`) on two of the four arcs and self-similar
**expansion** (`tau < 0`) on the other two; reflecting a collapsing
configuration gives an expanding one.  The relative equilibria between the
arcs are therefore marginally stable along the circle.

Consequences (derived from the above).

- `sigma_2 = 0` is impossible if all three strengths have the same sign,
  so collapse needs mixed signs.  It is also a codimension-one condition on
  the strengths and `L = 0` a codimension-one condition on the positions:
  exact collapse is non-generic and will not occur in a randomly drawn
  configuration.
- The collapse time is finite and set by the initial geometry:
  `tau = -pi s_1^2 s_2^2 s_3^2 / [2 Gamma_3 Delta (s_2^2 - s_1^2)]` at
  `t = 0`, with `Delta` the signed area of the triangle (from Aref eq. 2);
  the rotation rate is `Omega = (1/4pi) sum (Gamma_j + Gamma_k)/s_i^2`
  (eq. 25a).  A separate agent checked `tau` numerically for
  `Gamma = (1, 1, -1/2)`: the side ratios followed `sqrt(1 - t/tau)` to
  about `1e-9`.
- The `L = 0` circle has radius `d sqrt(sigma_1 / (Gamma_1 + Gamma_2))`
  about the centre of vorticity of vortices 1 and 2, with
  `sigma_1 = Gamma_1 + Gamma_2 + Gamma_3` (eq. 8).
- The rotation phase `-Omega tau ln(1 - t/tau)` diverges: the triangle
  turns infinitely many times before it vanishes (from eq. 9).
- For N >= 4, `sum_{i<j} Gamma_i Gamma_j = 0` and `L = 0` are still
  necessary but no longer sufficient (Aref 2010, section II.D; Aref 2007,
  section III, eqs. 35-36).
- Under a kernel that is not scale-free, the scaling argument fails and
  self-similar collapse is not a solution family (section 2).

Correction to docs/01.  Docs/01 (rung list) says a player might recognise
"three-vortex collapse from the sky".  Exact collapse requires two
fine-tuned conditions, so it will only appear in the sky if it is put
there deliberately; near-collapse transients are the generic version.
Also see A. Leoncini, L. Kuznetsov and G. M. Zaslavsky, "Motion of three
vortices near collapse", Phys. Fluids 12, 1911 (2000),
https://arxiv.org/abs/physics/9908055 (found, not read).

---

## 6. Numerical integration: what Smith and Boghosian propose

**Status: established (paper read in full, arXiv v1).**

What it is (their sections I.B and VII).  Not a new time-stepper.  The
problem they address is a tight **like-signed** pair: it spins at a rate
proportional to `1/d^2` (eqs. 54-55), an adaptive integrator must shrink
its step to follow it, and loosening the tolerance instead makes the pair
drift apart and the total `H` drift steadily.  Their fix is a change of
variables: replace the pair by its centre of vorticity plus action-angle
variables for the separation (eqs. 19-27, 42), expand in
`epsilon = d / D` (eqs. 46-52), and remove the oscillating terms order by
order with Lie transforms in Dragt-Finn product form (eqs. 70-72;
generators eqs. 97, 98, 104).  The transformed pair is advanced
analytically in its angle, so the remaining system is effectively
`N - 1` bodies.  The transformation is canonical, so the Hamiltonian
structure is preserved by construction; the time-stepper itself (RKF45 in
their tests) is not symplectic.  In practice the transform is switched on
when `epsilon` falls below one threshold and off above another
(section VII.D).  Nesting (pairs of pairs) is possible in principle; they
work it to third order only for that.

Tests (section VII).  Three equal vortices, two of them close; base
stepper RKF45.  The step-count saving grows roughly as `epsilon^-1.8`
(Fig. 1).  Errors per unit time scale as expected with the truncation
order (Figs. 2-3).  With the plain method the energy drift rate grows like
`epsilon^-3` (Fig. 4); with the transform the mean energy is constant and
only oscillates, with amplitude `epsilon^2, epsilon^4, epsilon^6` at
orders 0, 2, 4.  The drift numbers are for RKF45 at loose tolerance, not
for a high-order scheme at tight tolerance.

When it matters compared with `sim/dynamics.py` (SciPy `solve_ivp`,
DOP853, `rtol 1e-10`, `atol 1e-12`, dense output, invariant checks).  This
comparison is a judgement, not a measurement:

- It matters for a **long-lived tight like-signed pair** with `d/D` below
  roughly 0.05: step count per unit time grows roughly as `(D/d)^2`, and
  dense output memory with it.  A slow `H` drift would show up in
  `Trajectory.invariant_drift`.
- It does not apply to close **opposite-sign** pairs (the construction
  needs `Gamma_m + Gamma_n != 0`), nor to **near-collapse** (all
  separations shrink together, so there is no small ratio), and it gains
  little for brief close passes or `d/D` above about 0.2.
- For `N` of 6 to 12 and pairs at moderate `d/D`, a tight-tolerance
  DOP853 run with invariant monitoring is adequate; the practical cost is
  step count, not accuracy.  For very long runs, a symplectic scheme
  (Gauss-Legendre collocation or implicit midpoint; E. Hairer, C. Lubich
  and G. Wanner, *Geometric Numerical Integration*, 2nd ed., Springer
  2006, https://doi.org/10.1007/3-540-30666-8 , page not opened tonight)
  would bound the energy error; DOP853 does not, and its drift has to be
  monitored instead.  Point-vortex equations are canonical after scaling
  each vortex's coordinates by `sqrt(|Gamma_j|)` (Smith and Boghosian,
  section II.B).

Correction to docs/01 D1: "the Smith and Boghosian scheme or simply a
high-order adaptive integrator" should say what the scheme is for:
removing the fast spin of tight like-signed pairs by a canonical
averaging transform.  It is also the source of the fourth-order result in
section 4, which is a more important reason to cite it.

---

## 7. Hierarchical configurations: pairs as composite objects

**Status: one derivation here; sources listed with how much of each was
read.  "Full" means the full text was read tonight, "abstract" means only
the abstract or a catalogue record, "metadata" means only the citation and
link were confirmed.**

Far field of a cluster (derived here; we did not find a source we could
open that states it, though Saffman 1992 and Newton 2001 almost certainly
do).  With complex positions `z`, a cluster of vortices with total
strength `Gamma_R != 0` and centre of vorticity `c` has stream function,
outside a disc containing it,

    psi(z) = -(1/2pi) sum_i Gamma_i ln|z - z_i|
           = -(Gamma_R/2pi) ln|z - c|
             + (1/2pi) Re sum_{k>=2} Q_k / (k (z - c)^k),
    Q_k = sum_i Gamma_i (z_i - c)^k .

The dipole term `k = 1` vanishes by the definition of `c`.  For a pair,
`Q_2 = Gamma_r s^2` with `Gamma_r = Gamma_1 Gamma_2 / Gamma_R` and `s` the
complex separation, so `Q_2` turns with the pair (its phase advances at
twice the pair's spin rate, as a two-fold pattern does).  The quadrupole
correction to the velocity a distant vortex feels is smaller than the
monopole one by about `(Gamma_r/Gamma_R)(d/D)^2` and averages to zero over a
pair revolution.  So a tight pair looks from afar like one vortex of
strength `Gamma_1 + Gamma_2` at `c`, with an oscillating `(d/D)^2`
correction; this is the expansion that Smith and Boghosian use (their
eqs. 46-52, read).  An equal-and-opposite pair (`Gamma_R = 0`) has no
monopole and its leading far field is a dipole, which is why it translates.

Sources, most useful first:

1. S. Ibrahim and S. Shen, "Long-time stability of hierarchical point
   vortex configurations", arXiv preprint (2026),
   https://arxiv.org/abs/2609.23719 .  **Full.**  Planar configurations
   nested by scale, described in Jacobi coordinates, keep their hierarchy
   for times at least a negative power of the scale ratio (Corollary 1.2),
   by a modified Birkhoff normal form, without a KAM non-resonance
   condition.  Needs every partial sum of strengths nonzero; signs may be
   mixed.  Remark 1.3: a tight pair "acts as an effective point vortex" at
   its centre of vorticity.  Section 6 works two-cluster cases, including
   a pair of pairs and a pair replacing one vortex of an equilateral
   triangle (leading dynamics: the three-vortex problem with strengths
   1, 1, 2).  New and not peer reviewed.  This is the closest thing to a
   theorem behind "long-lived hierarchical sky".
2. Smith and Boghosian (2011), section 4 above.  **Full.**  The dimer as a
   point vortex plus `epsilon^2` multipole corrections, and a Lie-transform
   template for the perturbation rungs.
3. K. M. Khanin, "Quasi-periodic motions of vortex systems", Physica D 4,
   261-269 (1982), https://doi.org/10.1016/0167-2789(82)90067-7 .
   **Metadata.**  KAM result for hierarchical vortex systems.
4. M. V. Melander, N. J. Zabusky and A. S. Styczek, "A moment model for
   vortex interactions of the two-dimensional Euler equations", J. Fluid
   Mech. 167, 95-115 (1986), https://doi.org/10.1017/S0022112086002744 .
   **Abstract.**  Moment hierarchy for well-separated vortex regions; the
   second-order truncation is Hamiltonian.
5. B. Eckhardt and H. Aref, "Integrable and chaotic motions of four
   vortices II. Collision dynamics of vortex pairs", Phil. Trans. R. Soc.
   A 326, 655-696 (1988), https://doi.org/10.1098/rsta.1988.0117 .
   **Abstract.**  Two interacting pairs; integrable cases and chaotic
   collisions.
6. T. J. Price, "Chaotic scattering of two identical point vortex pairs",
   Phys. Fluids A 5, 2479 (1993), https://doi.org/10.1063/1.858761
   (DOI from a catalogue record), and L. Tophoj and H. Aref, "Chaotic
   scattering of two identical point vortex pairs revisited", Phys. Fluids
   20, 093605 (2008), https://doi.org/10.1063/1.2974830 .  **Abstracts.**
   The second explains a chaotic mechanism by merging the two like-signed
   vortices into one of double strength, the same coarse-graining move.
7. A. Anurag, R. H. Goodman and E. K. O'Grady, arXiv:2403.10383 (2024),
   https://arxiv.org/abs/2403.10383 .  **Abstract.**  Dipole scattering off
   a third vortex; direct versus exchange scattering separated by
   invariant manifolds.
8. E. A. Ryzhov and K. V. Koshel, "Dynamics of a vortex pair interacting
   with a fixed point vortex", EPL 102, 44004 (2013),
   https://doi.org/10.1209/0295-5075/102/44004 .  **Abstract.**  Capture
   versus escape of an opposite-sign pair.
9. G. Maze, X. Carton and G. Lapeyre, "Dynamics of a 2D vortex doublet
   under external deformation", Regul. Chaotic Dyn. 9, 477-497 (2004),
   https://doi.org/10.1070/RD2004v009n04ABEH000291 .  **Abstract.**  Two
   identical point vortices in strain or shear either co-rotate or separate
   irreversibly; the critical strain depends on separation.  Directly
   relevant to how wide a pair can be and survive its neighbours.  (Our
   own estimate, not from the paper: the relevant ratio is
   `e/Omega ~ (Gamma_ext/Gamma_R)(d/D)^2`, so wide pairs near strong
   neighbours are the ones at risk.)
10. A. Hernandez-Garduno and E. A. Lacomba, "Collisions of four point
    vortices in the plane", https://arxiv.org/abs/math-ph/0609016 .
    **Abstract.**  Canonical transformation and averaging near a binary
    close approach.
11. H. Aref, P. K. Newton, M. A. Stremler, T. Tokieda and D. L.
    Vainchtein, "Vortex crystals", Adv. Appl. Mech. 39, 1-79 (2003),
    https://doi.org/10.1016/S0065-2156(02)39001-X (**metadata**; repository
    PDF returned 403); P. K. Newton and G. Chamoun, "Vortex lattice theory:
    a particle interaction perspective", SIAM Rev. 51, 501-542 (2009),
    https://doi.org/10.1137/07068597X (**abstract**; an SVD method for
    finding relative equilibria, usable as a search seed); T. Dirksen and
    H. Aref, "Close pairs of relative equilibria for identical point
    vortices", Phys. Fluids 23, 051706 (2011),
    https://doi.org/10.1063/1.3590740 (**abstract**; nearly coincident
    equilibria near marginal stability, a warning for numerical searches).
12. J. Tavantzis and L. Ting, "The dynamics of three vortices revisited",
    Phys. Fluids 31, 1392 (1988), https://doi.org/10.1063/1.866732 .
    **Metadata.**  Classification of three-vortex motions.

Not checked: D. Barry, G. Hall and C. E. Wayne, "Relative equilibria of the
(1+n)-vortex problem", J. Nonlinear Sci. 22, 63 (2012).  No paper found
uses the term "vortex binary".

What this suggests for the configuration search (our reading, not a
result): build the sky as a hierarchy in which each tight pair has
`d/D` small and `e/Omega` well below the doublet break-up threshold, keep
all partial strength sums nonzero (the Ibrahim and Shen hypothesis), and
check survival numerically rather than trusting the asymptotic theorems at
the actual scale ratios.
