# Codex review of the 2026-11-23 studies

Independent review by GPT-6.2 Astra (through Codex) of the studies written by
agents during the unattended session of 2026-11-23: the identifiability study
(`analysis/identifiability/`, summarised in `04-identifiability.md`), the
rung 3 document (`05-rung3-rival-classes.md` with `analysis/rung3/`), and the
tight-pair claim in `refs/physics-claims.md`.  The reviewer was given the code
and outputs, not the authors' conclusions, and did not open `world/`.
Reproduced verbatim below.  A separate code review of `sim/`, `proto0/` and
`search/` is summarised at the end with what was done about it.

**Spoiler note for the blind player: this review discusses the reduction
method for rungs 0 and 1 in detail.**  The safe summary is Part 1 of
`04-identifiability.md`.

---

**The strongest result survives:** in the open study worlds, several objects have bearing wobbles whose periods and phases can be predicted from their smooth sweeps, and the intensity modulation helps estimate a distance exponent. That is evidence for a compact geometric description. It is not yet a validated player-side discriminator. The bearing score accepts a sky in which half the objects violate its predicted sign; the strength study's OLS "classification" uses the generating hypothesis to decide what counts as success; and the rung-3 table reports an integration failure for a forecast that actually completed. By contrast, the central fourth-order tight-pair result checks out against both the primary source and an independent calculation.

All repository paths below are relative to `/home/ubuntu/code/AstronomyGame`. All numerical examples are from open study worlds or synthetic controls, not the game.

## Material findings, in order of consequence

### 1. The bearing verdict can pass when there is no single observer circle of the claimed kind

`analysis/identifiability/geometry/core.py:119-128, 199-205, 229-237, 259-275`; `analysis/identifiability/scoring_contract.md:18-38, 73-91`.

The physical hypothesis predicts a **common sign**: if the centre is toward the partner, every $a/D_k$ is positive. The code fits an unrestricted signed `eps` independently to every object. Its "lock set" requires a frequency match, not a phase or sign match. Fisher's statistic rejects the null that *all* the phases are independent and uniform; it does not test whether *all*, or even a specified fraction, agree with one predicted phase.

I combined two of the study's existing controls: three partner-aligned targets and three antiphase targets, all at the same frequency, with the baseline cadence and noise. `assess` returned:

| Period-matched | Fitted `eps` | Phase offsets, approximately | log10 p | Delta BIC, B - A1 | Verdict |
|---|---|---|---:|---:|---|
| 6/6 | +.137, +.147, +.129, -.114, -.066, -.070 | 0, 0, 0, -pi, -pi, +pi | -5.43 | +634 | prefers observer motion |

Choosing the centre on the other side flips **every** sign, not just three. The pure-antiphase control in the report misses this failure. The correct conclusion from this score is "there is evidence against independent uniform phases." To score one common geometry, fit one sign convention, check phase and residual agreement object by object against uncertainty, and specify beforehand how many genuine exceptions the claim allows. A separately enforced withheld-phase requirement might catch this example; `prefers_observer_motion` does not enforce it.

### 2. Neither the advertised withheld-object prediction nor the full scoring contract was validated

`analysis/identifiability/geometry/run_quick.py:30-39, 48-80, 89-99, 110-129`; `geometry/README.md:74-95, 105-115`; `scoring_contract.json:27-45`; `docs/01-first-decisions.md:173-181`.

- **Withheld phase:** the reported 0.017 rad is an in-sample agreement. The object's trend, free sinusoid frequency and free phase are jointly fitted to its **entire** series; the phase difference is evaluated near the middle of that series. No object is predicted from the contract's three early epochs. This is a useful test of a fitted restriction, not a forecast of a newly catalogued object.
- **Withheld amplitude:** the other objects determine the coefficient $c$, but the held-out object's rate comes from its own full A1 fit, jointly with its amplitude. The near and far groups are selected from simulator class labels. This is a leave-one-object-out **calibration of $c$** with a retrospectively measured predictor, not a blind short-history amplitude forecast. The roughly 1% agreement in the one clean world is real.
- **Withheld interval:** this split is genuine. But on the entire baseline catalogue A1 forecasts at **0.02489 rad**, worse than the contract limit $4\hat\sigma=0.01975$. It passes on the five truth-labelled near objects, at 0.0137 rad. These are different results. If the intended score is on a selected set, that set must be defined using training observations alone. The full-catalogue in-sample comparison also prefers the *mixed* C model over A1 by about **1,159 BIC units**, with C residual RMS 0.00496. That is good evidence for an observer term **plus** other motions, not an all-object A1 fit.
- **Budget:** the quoted 24/24 cells at two or four periods are reproduced, but each cell tested only `assess`, not the forecasts, controls and eligibility requirements together. It used one world, truth-selected near objects and one noise realisation per cell. At the reported two-period, 15-epoch, 0.03-rad setting, changing just the noise seed made one of my six runs fail, despite five period matches in that run. Conversely the saved map has six one-period passes. Two periods are neither a demonstrated guarantee nor a fundamental no-discriminator boundary.

**Correct statement:** there is a promising retrospective lock diagnostic and a successful interval forecast on selected clean near objects. There is no demonstrated end-to-end pass rate for the stated player commitment, minimum budget, or new-object forecast.

### 3. The fitted bearing rival is not the circular epicycle that generates the controls

`analysis/identifiability/geometry/core.py:19-26, 46-69, 340-383`; `geometry/README.md:24-39, 43-52, 68-79`; `scoring_contract.json:48-62`.

B adds one sinusoid **to the angle**. A spatial circular epicycle, viewed from a fixed station, instead adds a term of the form

$$\arg[1+\rho e^{i(\nu t+\chi)}]$$

to a smooth bearing, with $\rho$ the epicycle-to-distance ratio. These agree to first order, not exactly. B lacks the tied second and higher harmonics that A1 gets for free. An exact angular projection still takes only five parameters per object and contains A1 when its frequency and phase are locked.

This makes a large quantitative difference. On the aligned "conspiracy" control the reported BIC advantage is **632**. An exact five-parameter epicycle fitted at least as well as its nested A1 special case could lose by **at most $2(6)\log(720)=79$** under the study's own BIC formula. The excess is not evidence of observational power to distinguish observer motion from that rival. The spatial degeneracy is exact; the comparison actually run is with a single-harmonic approximation. Simplicity can still favour A1.

Also, a calibrated scalar range law, listed among possible remedies in `scoring_contract.json:62`, does **not** break the exact common-translation degeneracy, even with noiseless ranges: subtract the observer's trajectory from every position and all relative vectors, bearings and ranges are unchanged. It can reject fixed-range or otherwise restricted rivals. The player can discover locking and favour a common cause by economy; the data do not establish that cause uniquely.

### 4. The strength study's OLS pair counts are powers of two different tests, not accuracy of one classifier; four saved counts also disagree with the README

`analysis/identifiability/intensity/strength_slope.py:13-23, 50-84`; `intensity/README.md:54-75`; `intensity/contract_inputs.md:12-18`; `intensity/results/strength_slope.json:9,29,69,109`.

When the simulator generates induced data, the code counts "reject slope 0" as correct. When it generates independent data, it counts "reject slope 1" as correct. A player does not know which test to score. A data set rejecting **both** counts as a success under either truth. This matters in the reported regime: in 2,000 fresh induced trials at $K=250$, factor-two strength range and $\sigma_x=\sigma_y=0.05$, **100% rejected slope 0 and 77.05% also rejected slope 1**. Attenuation is not merely a warning about what a future player might do; it invalidates the interpretation of these very counts as unambiguous classifications.

I reran the current `k_needed`. It reproduces the README's eight OLS thresholds, including 28, 250, 70 and 270. The saved JSON has `null` for those four, not those numbers. The discrepancy is consistent with a stricter earlier success rule; the file alone does not establish its provenance. The trusted-budget column is a genuine common rule, and its printed counts agree with the saved results.

**Correct statement:** the OLS numbers are sample sizes at which the two specified marginal rejection powers both exceeded 90% on the searched grid. To report classification performance, apply the same decision rule to every trial, including what happens on both/neither rejection, and report its confusion matrix. The Gaussian error-budget test can retain its narrower interpretation: compatibility with an assumed unit-slope relation and *known* error variance, not proof of the induced-speed mechanism.

### 5. Rung 3 rules out too large a class of second-order laws, and the demo supplies more information than the player has

`docs/05-rung3-rival-classes.md:15-31, 149-182, 193-215, 264-267`; `analysis/rung3/demo.py:26-29, 39-59, 120-159`.

The chain rule $x''=DF(x)F(x)$ is correct. For the plain vortex kernel it generally produces cross-terms involving third bodies. But the document asserts that **no** pairwise central class can equal it for $N\ge3$, with an unspecified radial function. There is an exact counterexample in the stated class. Set $g(d)=k d$, $G=\sum_j\Gamma_j$, $P=\sum_j\Gamma_j r_j$. Then

$$\dot r_i=kR(G r_i-P),\qquad \ddot r_i=-k^2G\sum_j\Gamma_j(r_i-r_j).$$

This is exactly B1 with $\phi(d)=k^2Gd$ for the same objects, on the A initial-velocity manifold. More generally, observing particular trajectories is weaker than identifying a vector field on open configuration space. The defensible target is predictive sufficiency and economy versus **specified** rivals over sampled configurations, not exclusion of pairwise second-order laws in general.

The numerical comparison fixes the true signed strengths for both classes and supplies noisy **Cartesian positions in an inertial frame**. A single station supplies neither the moving origin nor the time-dependent orientation from bearings and scalar ranges alone. Within-pair centre location yields signed strength ratios *under A*; a central-force model with independent charges and masses attributes its centre to inertias. Cross-pair strength calibration is an additional assumption, as the document itself notes at lines 285-288. An isolated dipole's common acceleration versus uniform translation is also not visible from its internal separation alone. A reference supplied by other objects or a tested frame reconstruction matters.

Finally, a genuinely new initial configuration and a later interval of one continuous trajectory are not equivalent. On the latter, B can propagate its previous state; it need not purchase $2N$ independent velocities at every new arrangement. The demo is a legitimate **reset, oracle-frame, known-strength** comparison. It is not a demonstration of those same information costs in a one-sky player experiment.

### 6. The rung-3 table reports the wrong outcome; the optimization failures are not impossibility results

`docs/05-rung3-rival-classes.md:298-340`; `analysis/rung3/demo.py:62-102, 125-159`; `analysis/rung3/results/demo_full_altstart.json:12-25`.

The full B1 table row mixes two runs. The weaker start actually gives **0.3303 fit RMS, 2.449 configuration-1 forecast RMS, and 3.381 configuration-2 forecast RMS**. The final forecast did **not** fail. The other start gives nonfinite scores. Also, `fit_rms` is distance to **noiseless truth**, not the optimized residual against observations; it is a two-coordinate Euclidean RMS, whereas 0.01 is noise SD **per coordinate**. And `pa`/`pb` are integrated over the *whole* interval before slicing out the fit score: a late failure can erase a valid training-window trajectory.

On solver failure the optimizer gets a constant residual vector; local finite differences on that plateau provide no direction. Optimizer status is not saved. On the same full data two extra starts I tried produced finite training RMS **0.1733 and 0.1741**, materially better than 0.3303, although their forecasts were still poor, about 3.94 and 3.96 in configuration 1. A third start timed out. This supports "the B1 fits tried forecast badly," not "B1 cannot fit at all." The isolated equal-opposite runaway derivation is not a theorem about this five-body encounter with external forces.

The no-Q comparison is much cleaner: I reproduced the fitted exponent **2.889** and the reported configuration-1 contrast. The B1 pair-centre forecast RMS was only **0.028**, versus **0.541** for one member's displacement relative to that centre, supporting the interpretation that the internal orbit dominates the error. The factor of roughly 100 is for configuration 1 ($0.446/0.00383$); it is roughly 18 in configuration 2. A itself transfers with finite, superior error, not uniformly to within the coordinate noise.

### 7. The massive-vortex rival does not preserve zero slip, and non-observation of loops does not alone bound inertia

`docs/05-rung3-rival-classes.md:105-124, 134-142, 205-211, 225-229`.

For $w_i=v_i-u_i(r)$, the exact equation is

$$\dot w_i=(\Gamma_i/m_i)R^T w_i-\frac{d}{dt}u_i(r(t)).$$

The omitted forcing is decisive at zero slip. Initialize $v_i=u_i$ on an A circular orbit: D gives **zero acceleration at that instant**; A gives centripetal acceleration. Thus "predicts if slip is zero" is false for finite $m$. A is a singular limit or boundary of D, not generally an exact finite-mass subset. For existing $O(1)$ slip one gets fast leading gyration, but neither constant slip amplitude through an encounter nor a detectable loop after every passage follows.

A non-detection constrains the **resolved displacement** for the actual forcing, initial conditions, cadence and noise. It does not alone imply $m/|\Gamma|<\tau$. A bound would require a forward calculation showing that larger ratios, after fitting the allowed nuisance parameters, would have produced a detectable departure. The broader claim that arbitrarily small inertia can be hard to distinguish is sound.

### 8. The intensity-strength calibration is conditional on exponent, kernel and distance errors; the within-pair intensity ratio is wrong as written

`analysis/identifiability/intensity/strength_slope.py:3-11, 37-47, 63-68`; `intensity/README.md:45-52, 99-112`; `intensity/contract_inputs.md:12-18`.

For the plain kernel and an isolated same-sign pair, the intended identity works with **magnitudes**:

$$2\pi\sum_i I_i r_i=\kappa\sum_i|\Gamma_i|,\qquad \sum_i|\Gamma_i|=2\pi d^2|\omega|.$$

But raw $I_1/I_2=(|\Gamma_1|/|\Gamma_2|)(r_2/r_1)$. It is the **range-corrected** intensity ratio that equals the inverse ratio of the members' orbital radii. Raw intensities have that ratio only to the extent that the two observer distances coincide.

Likewise $y=\log\sum I_i r_i$ gives a distance-independent luminosity statistic only for $p=1$. Under brightness with $p\ne1$, $I_i r_i=L_i r_i^{1-p}$; even independent luminosities need not give the proposed comparison. Use $I_i r_i^p$ for a known power law. For a general positive speed kernel use $I_i/g(r_i)$, and pair strength is $d|\omega|/g(d)$, not generically $2\pi d^2|\omega|$.

The regression simulation explicitly starts **after** reconstruction. Its independent Gaussian $x,y$ errors do not model a shared parallax distance entering both separation and luminosity. In that case even the variance of the budget residual is $\sigma_y^2+\sigma_x^2-2\operatorname{Cov}(x,y)$. Also the simulated scatter is on an aggregate pair luminosity, not independently on its two members. "3-11 pairs" is a valid result for the stated synthetic regression; it is not evidence that this many observable pairs break the game's strength-distance circularity.

### 9. The exponent estimator works in the tested world, but several accuracy and prerequisite claims do not

`analysis/identifiability/intensity/exponent.py:51-53, 67-93, 96-111, 123-135`; `intensity/README.md:17-43`; `intensity/results/exponent_grid.json:130,147,436`; `intensity/contract_inputs.md:5-11`.

- "Every mean lies within 2%" is false. The stored means include **0.9644** and **1.0268** for truth 1, and **1.4587** for truth 1.5. These noisy deviations do **not** by themselves establish systematic bias. Conversely, a small high-precision bias should not be dismissed on the basis of the noisy cells.
- "Omega ... to within about $10^{-5}$" confuses grid refinement with accuracy. In fresh runs the median estimate was about **0.318038**; the simulated partner's fitted mean angular speed over the interval was **0.318089**, and the nominal isolated rate is **0.318310**. The script also hardcodes the identities of three far objects and the target. Crucially, once unwrapping is correct, changing $\Omega$ merely adds a constant times $t$ to the response. The fitted polynomial already includes $t$, so the estimated sine coefficient and $p$ are unchanged. Far objects can help resolve wraps; this estimator does not establish three far references as an accuracy prerequisite.
- The first-order **relative** SD expression is reasonable for good phase coverage and independent small errors. Its implied *absolute* SD is proportional to $\sqrt{\sigma_I^2+p^2\sigma_b^2}$, **not** independent of $p$. Brightness and induced runs with the same seed do not even use identical measurement noise: the former first draws luminosities. The two brightness exponents do share those draws.
- The 1.5 inflation factor bounds the observed scatter ratios in the saved grid, not across worlds, schedules or target distances. In 25 new seeds at $p=1,N=100,\sigma_I=.03$, I got mean **0.992**, SD **0.073**, versus saved mean **0.993**, SD **0.057**. Both support useful exponent recovery in this world. Neither establishes a universal planning bound. The fit also uses noisy bearing in both its response and regressors, and a ratio of fitted coefficients; its reported standard error is a local approximation, not a coverage result.

### 10. Several "analytic" or "measured" eligibility thresholds are design choices, not deductions

`analysis/identifiability/scoring_contract.md:42-69, 98-105`; `scoring_contract.json:14-32, 54-62`; `geometry/run_quick.py:82-95, 110-124`; `intensity/contract_inputs.md:5-18`.

The crowded run changes **both** the external pair's distance and near-object strengths; it also uses a different noise draw. The input distance is measured from the **home centre**, not each lock-set object. The results show one bad forecast in a crowded variant, not a measured exclusion radius of 20. Likewise, there is no derivation making 1.5 rad of bearing spread, a 20% distance-change cutoff, 0.1 rad clock error, or a fixed 20% period exclusion necessary. Frequency resolvability depends on span, amplitudes, sampling and the relevant *relative* frequencies. Four matched objects for a proposed holdout is bookkeeping, not an identifiability theorem.

The map measured noise **0.002, 0.01 and 0.03**, not a minimum of 0.001. Its weakest nominal object SNR being about 5 does not establish a per-object detection threshold: a cell can pass with only a subset matched. The 15 samples on a closed interval of four periods have **14 spacings**, or 3.5 sampling intervals per period. And the doubled-harmonic eligibility criterion exists in the JSON but not the Markdown table or implementation. Label these as provisional design margins or untested proposals; reserve "measured" for the particular operating points and outcomes.

### 11. Some of the rung-3 rival table's qualitative predictions need restrictions

`docs/05-rung3-rival-classes.md:70-90, 126-145, 166-189`.

- A finite pair's centre velocity is the **strength-weighted average of the external velocities at its two members**, not exactly the field evaluated at the centre. The latter is a tight-pair approximation. A passing single does not generically execute a circle; a pair returns to its previous drift only if the relevant remaining configuration and field also return. A first-order law has no independent velocity memory, but its **positions** can retain the effects of the encounter.
- B1's circular-orbit condition is $\omega^2=(\Gamma_1+\Gamma_2)\phi(d)/d$. Rejecting negative-total and positive-total circular pairs together needs overlapping separations or a sign restriction on $\phi$. An equal-opposite isolated pair in B1 translates inertially if $\phi(d)=0$ and the right common velocity is supplied; "fails outright" drops the table's own exception. For B2 the prefactor involves charges and inertias, not generically $\Gamma_1+\Gamma_2$.
- A hidden-centre law needs the **same value of $\phi_h(r)/r$** at the two radii of a particular unequal circular pair to give both members the same angular speed. Discrete observations do not require a globally linear law. An epicycle expansion can also approximate a one-off event on a finite interval; its weakness is parameter cost and out-of-sample transfer, not an inability to describe the observed arc.

## Tight-pair averaging: the main result is sound

`docs/refs/physics-claims.md:298-400, 410-416, 546-550`; `docs/00-original-spec.md:234`; `docs/01-first-decisions.md:82-84, 115, 212-216`.

I checked the [Smith-Boghosian primary source](https://arxiv.org/abs/1011.4493), including the displayed averaged Hamiltonian and angle equation. The note transcribes the coefficient correctly. At **fixed transformed action** $J'$, with $d'^2=2J'$, the fractional correction to the fast spin magnitude is

$$-\frac32\frac{d'^4}{\Gamma_R^2}\left|\sum_j\frac{\Gamma_j e^{2i\theta_j}}{D_j^2}\right|^2 .$$

The modulus-square proof is valid for mixed-sign perturbers too. It establishes **non-increase through this order**, not a strict slowdown in every geometry: the strain contributions can cancel. The $\epsilon^4$ in the paper's ordered expansion is bookkeeping; do not multiply the physical $d'^4/D^4$ by a further fourth power. The expansion requires weak strain relative to spin and slow exterior geometry, not just a geometric distance ratio if strengths can be arbitrarily large.

I also checked the coefficient by an independent frozen-strain action integral. In normalized variables use $H=\log J+hJ\cos2\theta$, compute the contour action $I=\langle J\rangle_\theta$, and weight a *time* mean by $1/\dot\theta$. At $h=0.003$ the normalized frequency-shift coefficients were **-1.50002 at fixed action** and **-0.50001 at fixed time-mean $J$**. This supports the distinction the note makes; the frozen problem is not a replication of its moving three-vortex simulation. Fixing initial separation instead generically changes the action at first order in strain, hence at order $(d/D)^2$, with orientation-dependent sign and possible zeros.

Two wording changes matter for the proposed correction. The area interpretation is the fast action of the **frozen or averaged cycle** with the stated normalization, not literally the area enclosed by an arbitrary nonclosed relative trajectory in an evolving many-body sky. And the result is a correction to **docs/00's** specific fourth-order sentence; docs/01:115 merely says there is an averaging problem. For docs/01, the useful addition is what a player would have to hold fixed or estimate before claiming a fourth-order clock anomaly, and that the coefficient is for the plain kernel. Describing the Smith-Boghosian method as a tight-dimer averaging transform rather than a generic alternative time-stepper is appropriate. The scripts and raw trajectories for the two numerical checks quoted in the note are not in the reviewed results, so their individual reported ratios remain unverified.

## Other claims checked and found sound

- The exact partner-relative bearing formula, its sign for a centre toward the partner, and its Fourier expansion for $|a/D|<1$ follow directly from adding the baseline vector to the target vector. Uniform concentric target drift changes the object's own sweep and preserves the geometric lock. The plain equal-pair weak-tracer rate-deficit coefficient **4** is the leading monopole prediction, not an exact law for perturbed finite systems.
- The saved quick stdout, baseline summaries, negative-control outcomes and budget-map cell counts agree on the principal quoted geometry numbers. Shared-rate static targets are a poor fit in this example: near-only RMS **0.220 rad**, against **0.0062** for independent smooth rates.
- To first order with constant luminosity and a circular baseline, bearing and log-intensity modulations are in quadrature; their fundamental coefficient ratio estimates $p$. A genuinely fixed-range rival cannot produce the intensity modulation under that law. The saved $p=1$, 3%-noise, 100-epoch SD **0.0567** is correctly reported.
- The OLS attenuation factor $\operatorname{Var}(x_\mathrm{true})/[\operatorname{Var}(x_\mathrm{true})+\sigma_x^2]$ is correct for the simulated error model. So is the $K-1$ chi-square reference for the centred unit-slope residual with independent Gaussian errors of known variance. The tabulated correlated-scatter detection fractions agree with the saved results.
- The isolated-pair A rotation and equal-opposite translation equations, and B1's isolated equal-opposite common acceleration along the pair line for nonzero $\phi$, follow from the displayed laws. The rung-3 smoke test does recover the generating A power law to the quoted precision.

## Lesser issues

- `geometry/core.py:186-196` takes `abs(nu)` without flipping the fitted sine coefficient when the optimizer returns negative frequency. Equivalent representations $(s,\nu)$ and $(-s,-\nu)$ can therefore receive different lock phases. This is a code bug; I did not establish that it affected a published baseline number.
- `geometry/core.py:174-175, 219-230, 259-265`: the amplitude SE assumes a well-resolved sinusoid at approximately known frequency. A frequency search at low SNR, short arcs, same-data selection and fitted phases are not automatically calibrated by that SE or by Fisher's ideal independent-uniform reference. Nor is a post-selection BIC difference a calibrated false-positive rate. The controls are informative examples, not a null distribution.
- `intensity/README.md:19-25, 83-95`: "intensity alone gives only $p\epsilon$" is a **first-order** statement. For a clean circular geometry, $\log I=\mathrm{const}-p\log|1+\epsilon e^{i\beta}|$; its second-to-first harmonic ratio can in principle identify $\epsilon$. The additional $2N-1$ first-harmonic constraints are relative to *unrestricted intensity amplitudes and phases*, not $2N-1$ independent discriminators against a physical circular epicycle, which already ties range to bearing. A common direction error cancels from simultaneous inter-target bearing differences; ruling it out requires actual differential signal and restrictions on target trends.
- `intensity/README.md:34-37`: the default design has **eight**, not nine, regression columns. The cited 1,000-epoch standard-error check is not in `exponent_grid.json`; the two quoted smaller-$N$ comparisons correspond to the noisy 10% induced case.
- `geometry/results/quick.json:437` and `analysis/rung3/results/demo_full.json:15-25` contain `-Infinity` or `Infinity`, which are not standard JSON. A missing/failed metric plus an explicit reason would distinguish no matched objects, solver failure and a measured large error. `run_quick.py` prints summaries but does not itself write `quick_stdout.txt`.
- For the nearby docs/01 correction about strengths, $T/d^2$ measures **inverse absolute total strength** in the plain law, not signed strength; a rotation sense supplies the sign given a handedness convention. For the proposed symmetry correction, losing the logarithmic kernel does not *necessarily* lose scale symmetry: other homogeneous power-law kernels have their own time-length scaling. An authored length scale is the relevant distinction.

## Limits and open decisions

I used the existing environment with bytecode writing disabled and in-memory calculations rather than invoking entry points that write results. I did not open the sealed directory, modify repository files, run tests that write caches, or run git write commands. An initial PDF-text extraction could not run because `pdftotext` was absent; I checked the paper's TeX source instead. The third extra B1 optimization reached its time limit. I did not establish global best fits for the nonlinear rivals, reproduce the unavailable moving-dimer scripts, or test actual play, imperfect clocks or the sealed instance.

Three design decisions remain consequential:

1. **Rung 1:** Is success a prediction of bearing and intensity locking, or an assertion of observer motion? The former can be scored; the latter needs an explicitly restricted rival or additional non-equivalent information.
2. **Contract:** Is the prediction for all targets, a subset selected from training rows, or a new object after a fixed number of early rows? These are different experiments. The existing results should not be used interchangeably to set their budgets.
3. **Rung 3:** Does the player inherit an independently justified inertial reconstruction and cross-pair strength calibration, and are configurations genuine resets? If not, the fair comparison is forecasting **observable logs along one history**, allowing both classes the same calibration and state information. That experiment has not yet been done.

---

## Code review of `sim/`, `proto0/`, `search/` (GPT-6.2 Sol, same night)

Four findings, all confirmed by the reviewer with a reproduction:

1. **High, fixed.**  A failed save could leave observations in `log.csv` that
   were never charged to the budget.  `proto0/game.py` now commits
   `state.json` first and adopts new state only after each write succeeds;
   regression test `test_failed_save_never_leaves_uncharged_rows`.
2. **High, fixed.**  `sim.observer.Clock.true_time` used unbracketed Newton
   iteration with a batch-wide tolerance, so a valid clock could return a
   wrong time and a row could depend on what else was in the batch.  It is
   now bracketed bisection, solved element by element; regression test
   `test_clock_inversion_is_exact_and_batch_independent`.
3. **Medium.**  `search/metrics.py` checked the distance-change limit over an
   incomplete set of windows, so a candidate could pass the implemented check
   and fail the documented one.
4. **Medium.**  `search/run.py --quiet` leaked tracebacks from start-up
   failures (for example a kernel factory that raises).

Status of 3 and 4 is recorded in `HANDOFF.md`.
