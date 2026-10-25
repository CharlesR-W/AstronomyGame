# Codex critique of 01-first-decisions (2026-10-25)

Adversarial review by GPT (Codex) of the first draft of `01-first-decisions.md`.
Prompt asked for the weakest claim, a physics audit, whether rung 3 is well
posed, the right first experiment, and any unresolved preferences quietly made
into requirements.  Reproduced verbatim.  Responses and the resulting edits to
01 are in `01-first-decisions.md` section 8.

---

## 1. Weakest claim and strongest objections

**D2's distance ladder "for free" is the weakest claim.** It assumes the observational access needed to discover the dynamics without establishing that the proposed measurements provide it. Consequently, fixing D1–D3 together risks scripting discoveries that the player cannot justify.

Replace the single observer with **synchronized observatories on both home vortices**, permitting triangulation in baseline units. This also creates meaningful instrument development.

Exact vortices are a useful prototype substrate, but the recognition objection remains serious: recognizing them supplies the transverse interaction, strength dependence, and superposition—the intended scientific discoveries. Outer Wilds is a poor analogy because discovering gravity's equation is not its central challenge. Benchmark exact vortices against a **finite-core particle model** before selecting the substrate; an unexplained final twist does not establish game-length depth.

The universal anomaly ladder is unnecessarily restrictive: cataloguing, calibration, and unification need not overthrow preceding theories. Use dependencies between questions and instruments, with alternative routes.

D4's hybrid preserves unknown parameters, not "most" conceptual surprise: the designer already knows what rungs 1, 2, and 4 reveal. Recruit a blind physicist playtester immediately.

D5 risks becoming a scheduled multiple-choice examination. Filing a prediction is not success; neither is one lucky hit. Prefer a **player-chosen discriminating observation, an answered objection, and transfer to another case**, allowing calibration or exclusion to count as victories.

## 2. Physics audit

**Pairs.** Subtracting the two equations, with $\mathbf q=\mathbf r_1-\mathbf r_2$, gives

$$
\dot{\mathbf q}=\frac{\Gamma_1+\Gamma_2}{2\pi d^2}R\mathbf q,
\qquad
T=\frac{4\pi^2d^2}{|\Gamma_1+\Gamma_2|}.
$$

Thus the equal-pair period is correct for positive $\Gamma$; generally use $|\Gamma|$. Translation occurs **only for equal-and-opposite strengths**, with speed $|\Gamma|/(2\pi d)$. Unequal opposite-sign pairs rotate about their circulation-weighted centre.

**Integrability.** Three planar vortices are integrable; "four or more chaotic" is false. Independently, equal vortices on a regular polygon rotate rigidly, furnishing counterexamples for every $N$. Four-vortex systems also have integrable cases with vanishing total circulation and linear impulse. Chaos requires a demonstrated configuration, and prediction horizons require specified uncertainty and tolerance. [Modin–Viviani](https://arxiv.org/html/2003.00716v3)

**Parallax.** The measured angle is

$$
\theta_j=\arg(\mathbf r_j-\mathbf r_o)-\phi_{\rm home}.
$$

Any common, time-dependent rotation leaves these measurements unchanged. At a single station, arbitrary target motion can also mimic parallax. Reconstruction therefore needs restrictions on target motion and knowledge of the observer's trajectory. For an isolated equal home pair, orbital radius is $d_{\rm home}/2$, so small parallax amplitude is approximately $d_{\rm home}/(2D)$—conditional on separating proper motion. The sky has a common rotational *component*, not necessarily one complete apparent revolution per home period. Conjunction times are rotation-invariant and cannot decide rung 1's stated dispute.

**Ruler.** $T/d^2$ measures inverse **total strength**, not inequality between partners. Unequal pairs with the same total strength have identical periods at fixed separation. Period alone cannot determine an unknown distant pair's separation without an independently justified strength classification. Equality within pairs does not establish equality across pairs.

**Intensity.** Speed is $|\Gamma_j|/(2\pi r_j)$; it cannot reverse a bearing. A vector reading is transverse to the geometric bearing and reverses with circulation sign. Resolve whether this is scalar brightness, a signed channel, or a vector. Source-resolved vectors already expose the individual contributions to the velocity law; summing them nearly hands over superposition. Such source separation requires an explicit sensor model.

**Screening.** The superconducting analogy conflates kernels: bulk London interactions are exponentially screened, whereas thin-film Pearl interactions have an algebraic far tail. Specify the actual kernel and dynamics. [Brandt](https://arxiv.org/html/0904.1436v1)

## 3. Is rung 3 well posed?

**No.** "A central-force story" is not a specified rival: define its centre, force law, parameters, and allowed initial velocities.

Moreover, trajectories satisfying $\dot x=F(x)$ also satisfy $\ddot x=DF(x)F(x)$. Observing them cannot establish first-order ontology against unrestricted second-order alternatives. Test a bounded model class across configurations; claim predictive sufficiency, not unique metaphysics.

There is an ordering gap: rung 2 inherits distances that rung 1 has not established and exports strengths whose calibration remains unspecified. Establish geometry, then empirical pair families, then interaction laws and transferable standards.

Rung 4 also compresses perturbation, resonance, chaos, and model breakdown into one rung. These require distinct evidence; chaotic forecast failure is not evidence that the law fails.

## 4. Most important first experiment

**Test identifiability through the proposed observation channel.** Generate one small synthetic dataset and attempt to reconstruct geometry while fitting competing observer-motion, target-motion, and intensity models. Exhibit observationally indistinguishable alternatives; then determine which additional measurement separates them.

01 chose the wrong first calculation. A long-lived configuration proves that a world exists, not that its science is discoverable. Its "one-afternoon" estimate is unsupported. Search for stable configurations only after defining measurable discrimination criteria.

## 5. Unresolved preferences converted into requirements

Despite the draft disclaimer:

- **Gates:** "Keep" promotes commitment-before-evidence from an assistant proposal into the universal triumph mechanism.
- **Scope:** four-to-six text-and-plot vignettes become "the target," although duration and production scope remain open.
- **Mathematics:** notebook-first testing biases conclusions about play toward external computational tools; it cannot settle geometric interaction's value.
- **Physics:** "pre-GR" becomes a prohibition on a field substrate, although the spec explicitly defines it as intellectual maturity. Classical fields are not inherently beyond that horizon.
