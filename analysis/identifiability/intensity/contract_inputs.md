# Contract inputs for the intensity channel

Numbers from `README.md` (Q1 and Q2 measured in a study world, Q3 derived).

- At least 3 near objects with bearing wobble eps = a/D large enough that
  sigma_p/p = 1.5 sqrt(2/N) sqrt((sigma_I/(p eps))^2 + (sigma_b/eps)^2) <= 0.1
  for the planned epoch count N.  The factor 1.5 is the measured excess over the
  first-order formula.
- Near pairs' own periods not within about 20 % of the home period or half of it,
  so their own-orbit terms separate from parallax.  This is derived; it was not tested.
- At least 3 distant objects, for the home sweep rate Omega.
- Strength coupling test: at least 6 same-sign pairs with parallax distances and a
  spread of x4 or more in total strength.  With per-pair log error of 0.2 or less,
  that is enough if the player trusts their error budget.  Without that trust,
  about 13 pairs are needed if independent luminosities scatter by 0.3 in ln,
  and about 70 if they scatter by 1.0.
- If luminosity is tied to strength with scatter sigma_c: making sigma_c detectable
  needs sigma_c of at least 2 times the per-pair log error, and at least 10 pairs.
- State intensity noise as a fraction and bearing noise in radians in the sealed
  world's noise model.
