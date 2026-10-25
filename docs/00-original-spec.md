# Original spec (reference, not a goal sheet)

Written with GPT before the project started.  Kept verbatim as the source of the
goals in section 1 and the candidate ideas in section 3.  See
`01-first-decisions.md` for what was kept, deferred, and dropped.

---

# Project: a game about discovering an alien astronomy

Help me develop this concept as a critical collaborator in physics, scientific pedagogy, and game design. I want to iterate on the underlying science, measurement problems, narrative structure, and gameplay.

**Please preserve the distinction between my stated goals, my unresolved preferences, and an earlier assistant's proposed implementations. The proposals below are material to critique and develop, not settled requirements. You should be willing to replace them.**

## 1. My stated goals and motivations

### The central experience

When reading *The Three-Body Problem*, I found the initial encounter with the Santi world especially promising: people were making astronomical observations and trying to reconcile them with theories. I wanted the story to continue much further down that path.

I want to create a game or experience in which the player genuinely develops **an alien analogue of astronomy**:

- The laws and even the relevant objects should be substantially unfamiliar.
- Scientific inquiry should nevertheless work: observations, hypotheses, experimental discrimination, mathematical modelling, and increasingly powerful theories.
- The player should make real quantitative and conceptual progress.

The reference points are:

- **Outer Wilds**: exploration and discovery.
- **Michael Nielsen's "discovery fiction"**: a sequence of motivated questions and insights through which a result becomes discoverable.
- **Shenzhen I/O and TIS-100**: substantial technical engagement and the satisfaction of making something intellectually demanding work.

I want an experience extended to game length, with considerably more intellectual alienness than an ordinary astronomy simulator.

### Technical ambition

I am comfortable with physics and orbital mechanics. The experience should respect that background and remain engaging at that level.

Ideally, the scientific journey would reach an analogue of **mature pre-GR classical science**, including things such as:

- Effective descriptions and their domains of validity.
- Secular perturbation theory.
- Resonance and stability.
- Poincaré-level dynamical reasoning and the limits of prediction.

"Pre-GR" describes the intended depth and maturity. The alien science need not reproduce the historical sequence or exact subject divisions of terrestrial physics.

### Narrative structure

I want the narrative to consist of **vignettes across scientific roles or eras**, analogous to acting as Brahe in one episode, Galileo in another, Newton in another, and so on.

This is a preference for different kinds of scientific work and historically situated discovery. It does not require literal historical characters or a reskin of European astronomy.

### Measurement and instruments

The development of measurement should be central:

- Some technologies can be inherited from the surrounding civilization.
- Others should be developed specifically for astronomical investigation.
- Astronomical phenomena should themselves become **clocks, rulers, calibration references, or other instruments**.
- I am particularly interested in a genuinely alien **measurement ladder**, not just increasingly powerful versions of familiar telescopes.

### Pedagogy

The game should teach me to **think like a scientist**, while respecting my existing scientific and mathematical knowledge.

I am interested in the reasoning involved in constructing observables, choosing comparisons, evaluating explanations, developing models, and recognizing what evidence does or does not establish.

### Scientific achievement

I want a sense of **scientific debate and identifiable triumph**. Merely improving a prediction-error score does not capture the experience I have in mind.

## 2. Preferences and possibilities that remain unresolved

Please do not silently convert these into requirements.

### Progression and gates

One idea I considered was having each stage gated by a prediction, or a small handful of predictions, that demonstrate possession of the appropriate effective theory.

However, I am unsure about this. It may miss the experience of scientific controversy, persuasion through evidence, and a recognizable intellectual victory.

Help determine what a stage should require the player to accomplish and how the game should recognize it.

### The role of mathematics

I have not decided how much mathematics should be explicitly performed by the player.

Possibilities include:

- Substantial mathematical modelling.
- Geometric studies and constructions, especially in earlier eras.
- Formulae becoming more prominent around a Newton-like stage.
- Abstracting some calculations for accessibility.

These are open design questions. Do not assume that equations should be forbidden early, or that every player must write code. Equally, do not remove the technical substance in the name of accessibility.

### The underlying physics

A civilization governed by something inspired by the strong or weak nuclear force was an initial illustrative possibility. It is not a selected premise.

The earlier assistant's vortex and field-defect ideas "sound basically good" to me. This is tentative approval of a direction, not adoption of a particular model.

### LLMs

I am open to using LLMs, but I do not know whether they are necessary or desirable. Their role is unresolved.

### Project scope

No platform, engine, budget, exact duration, dimensionality, or production scope has been selected.

## 3. Earlier assistant proposals: candidates to critique

Everything in this section was proposed by an assistant. Treat it as a collection of hypotheses about a good design.

### A. Vortex mechanics as a tractable starting point

The assistant suggested point-vortex dynamics as an alternative to ordinary celestial mechanics:

$$
\dot{\mathbf r}_i
=
\frac{1}{2\pi}
\sum_{j\ne i}
\Gamma_j
\frac{R(\mathbf r_i-\mathbf r_j)}
{|\mathbf r_i-\mathbf r_j|^2},
$$

where $\mathbf r_i$ is position, $\Gamma_i$ is signed strength, and $R$ rotates a vector through $90^\circ$.

The attraction was a different dynamical ontology: transverse first-order motion, rotating same-sign pairs, translating opposite-sign pairs, and analytically tractable limits supporting perturbation theory.

The concern was that a physicist might identify the equations quickly, leaving a conventional vortex-dynamics exercise rather than a long alien-science discovery experience.

### B. Coupled fields underlying the apparent objects

A more ambitious proposal was a world of classical complex fields whose defects, waves, and connecting walls supply the apparent celestial objects.

One specific, speculative model used two fields,
$\psi_a=\sqrt{n_a}e^{i\theta_a}$, with dimensionless energy

$$
H=
\int d^2x\left[
\frac{\kappa}{2}\sum_{a=1}^{2}|\nabla\psi_a|^2
+
\frac{g}{2}\sum_{a=1}^{2}(n_a-1)^2
+
\lambda|\psi_1^2-\psi_2^3|^2
\right],
$$

and dynamics

$$
i\partial_t\psi_a=\frac{\delta H}{\delta\psi_a^*}.
$$

Here $\kappa,g,\lambda>0$.

The proposed $2{:}3$ coupling locks $2\theta_1-3\theta_2$. If $w_1,w_2$ are winding numbers around an assembly, avoiding net relative-phase winding requiring outgoing strings gives

$$
2w_1-3w_2=0.
$$

The primitive positive solution is $(3,2)$, suggesting an unfamiliar arithmetic of possible composites.

**This is an unvalidated candidate game model.** The arithmetic does not establish that a stable five-core molecule exists. A bounded energy and stable homogeneous background do not establish long-lived astronomical systems, useful scale separation, or enjoyable gameplay.

Related coupled-condensate research was suggested as a source of mechanisms such as confinement and string breaking. The proposed model is not a claim about the exact equations or conclusions of those papers.

Other possibilities mentioned included soliton astronomy and objects with evolving internal states.

### C. A measurement ladder based on new observables

The assistant proposed a progression approximately like:

1. Event order, recurrence, and ratios of celestial cycles.
2. Intensity measurements that distinguish previously conflated appearances.
3. Relative-phase comparisons revealing information absent from intensity images.
4. Closed-contour measurements of winding.
5. Measurements of hidden connections between defects.
6. Astronomical systems used as transferable clocks and rulers.
7. Environmental and secular corrections to those standards.

Some useful qualifications were identified:

- Apparatus need explicit response laws and calibration procedures; they are not automatically supplied by the field equations.
- A final phase reading modulo $2\pi$ cannot count winding. Sequential phase increments must be retained and resolved.
- Zero net winding does not imply that no defects are present.
- For the $2{:}3$ model, the relevant cross-field phase is $2\theta_1-3\theta_2$.
- Celestial standards establish ratios and depend on assumptions about species, strength, isolation, and environment.

The precise instruments and ordering are not settled.

### D. A vignette structure based on inherited achievements

The assistant suggested that each vignette could contain:

- An inherited instrument, catalogue, or successful theory.
- A live disagreement.
- A new measurement or representation.
- A prediction or other commitment made before decisive evidence.
- A lasting consequence inherited by the next protagonist.

Possible triumphs included establishing an observation's credibility, discovering a missing state variable, excluding a class of explanations, unifying phenomena, creating a standard, or identifying a predictive limit.

One attractive suggestion was that **the player's earlier achievement becomes the next generation's ordinary tool or questionable assumption**.

### E. Executable geometry

The assistant proposed geometric constructions as a modelling interface:

- Superpose traces under translations, rotations, and rescalings.
- Compare equal-time or equal-phase samples.
- Construct moving frames.
- Build and combine directional contributions.
- Accumulate comparisons around contours.
- Apply a construction to unfamiliar configurations.

An expert might enter equivalent equations or code. The intended common denominator would be the model's predictions and uses.

This has not been worked out mechanically. Please examine whether it can support genuine discovery without becoming an awkward visual programming language or revealing the intended theory through overly specific tools.

### F. A possible two-vignette prototype

The assistant proposed:

1. **An astronomical ruler:** discover that sufficiently isolated, equal-strength rotating pairs obey $T\propto d^2$; use cycle ratios to transfer a length calibration.
2. **Disputed clocks:** a later protagonist inherits that standard, encounters disagreement between observatories, and distinguishes instrumental problems from environmental perturbations before developing a correction.

The exact point-vortex literature contains a tight-pair averaging problem whose mean frequency correction occurs at fourth order in the pair-size-to-perturber-distance ratio, in the appropriate averaged variables.

That result must not simply be transferred to the proposed coupled-field world: finite cores, waves, coupling, and confinement introduce other effects.

## 4. What I want you to do

Begin by critically developing the concept. Small calculations or simulations are welcome when they resolve a concrete uncertainty; do not assume the next step is building a polished full game.

Please address the following.

### Critique the premise and the proposals

Identify the strongest aspects, the most serious failure modes, and tensions that cannot be resolved merely by adding features.

In particular:

- What would make this feel like scientific discovery rather than solving authored textbook exercises?
- What supplies game-length depth after a physicist recognizes the basic mathematical structure?
- Which proposed physical models actually support a succession of useful effective theories?
- Which claims require derivation, numerical investigation, or playtesting?
- How do we make the measurement problems intellectually alien but experimentally intelligible?

Consider alternatives seriously before refining the earlier assistant's preferred design.

### Develop a coherent narrative and measurement structure

Propose a sequence of vignettes. For each, explain:

- The player's role and inherited knowledge.
- The observations and apparatus available.
- The live disagreement or unresolved question.
- What the player actually does.
- The measurement or conceptual advance.
- The identifiable triumph.
- What survives into the next vignette.

Prefer a coherent progression over a catalogue of unrelated interesting ideas.

### Work out progression and scientific debate

Explain how a stage recognizes success while permitting different theories, representations, or investigative routes.

Distinguish identifying a model within a specified class from uniquely establishing a theory against arbitrary alternatives.

Make debate operational: what credible objections can another scientist raise, and what evidence would address them? Consider whether some vignettes should end with a limited claim established and a broader dispute still open.

### Work out the mathematics mechanically

Show how at least one substantive investigation could be performed:

- Through geometric or directly manipulable representations.
- Through explicit mathematics or code by an expert.

Identify which scientific decisions remain the player's responsibility and which routine operations can be automated. Explain how the interface avoids giving away the discovery.

### Recommend a discriminating prototype

Specify the smallest prototype that would test whether the central experience works.

State:

- What it needs to simulate.
- What the player can observe and control.
- What reasoning the investigation should invite.
- What we would learn from a successful or unsuccessful playtest.
- Which unresolved question should be investigated next.

Keep established results, your derivations, speculative design proposals, and untested assumptions clearly distinguished. Link primary sources when making claims about the supporting physics.

## 5. Reference starting points

These are research leads, not an instruction to adopt their models.

- Michael Nielsen, *Discovery fiction*:
  https://michaelnotebook.com/df/index.html

- Modin and Viviani, *Integrability of point-vortex dynamics via symplectic reduction*:
  https://arxiv.org/abs/2003.00716

- Smith and Boghosian, *A Robust Numerical Method for Integration of Point-Vortex Trajectories in Two Dimensions*:
  https://arxiv.org/abs/1011.4493

- Eto and Nitta, *Confinement of Half-quantized Vortices in Coherently Coupled Bose-Einstein Condensates*:
  https://arxiv.org/abs/1702.04892

- Tylutki et al., *Confinement and precession of vortex pairs in coherently coupled Bose-Einstein condensates*:
  https://arxiv.org/abs/1601.03695

Start with your strongest recommendation and your most important objections. Make reasonable provisional assumptions where needed, label them, and give me something concrete enough to critique and iterate.
