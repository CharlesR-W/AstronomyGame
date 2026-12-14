"""Q2 Monte Carlo: does intensity track dynamical strength?

Per same-sign pair k the player can form
    y_k = ln(sum_members I r)   (intensity times parallax distance)
    x_k = ln S_k,  S_k = 2 pi d_k^2 omega_k   (period and separation)
Induced speed predicts y = ln(kappa/2pi) + x (slope 1).  Independent
luminosity predicts y = c + ln L with L unrelated to S (slope 0).

Noise model (per pair, Gaussian in logs): sig_y for y, sig_x for x.  Strength
design: total strengths log-uniform over a factor `ratio`.  No dynamics are
integrated; this is the regression step only.

Two tests:
  ols:    OLS slope with its own residual scatter (error budget NOT trusted).
          H1 (induced) is "found" if slope 0 is rejected; H0 (independent)
          is "found" if slope 1 is rejected.  (Requiring also "slope 1 not
          rejected" under H1 fails at large K: errors in x attenuate the OLS
          slope by var(x)/(var(x)+sig_x^2), e.g. 0.94 for ratio 2.  Recorded
          separately as `ols_attenuation`.)
  budget: chi-square of the slope-1 model with the stated sig_y, sig_x
          (error budget trusted).  Pass at the 95% level = induced.
Reported: smallest number of pairs K where both hypotheses are classified
correctly in at least 90% of trials.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from scipy import stats

OUT = Path(__file__).parent / "results"


def simulate(K, hyp, sig_y, sig_x, ratio, sig_L, rng, trials):
    x_true = rng.uniform(0, np.log(ratio), (trials, K))
    if hyp == "induced":
        y = x_true.copy()
    elif hyp == "independent":
        y = sig_L * rng.standard_normal((trials, K))
    else:  # correlated: slope 1 with intrinsic scatter sig_L
        y = x_true + sig_L * rng.standard_normal((trials, K))
    y = y + sig_y * rng.standard_normal((trials, K))
    x = x_true + sig_x * rng.standard_normal((trials, K))
    return x, y


def ols_decision(x, y):
    K = x.shape[1]
    xm, ym = x.mean(1, keepdims=True), y.mean(1, keepdims=True)
    sxx = ((x - xm) ** 2).sum(1)
    b = ((x - xm) * (y - ym)).sum(1) / sxx
    res = y - ym - b[:, None] * (x - xm)
    se = np.sqrt((res**2).sum(1) / (K - 2) / sxx)
    tc = stats.t.ppf(0.975, K - 2)
    rej0 = np.abs(b) / se > tc
    rej1 = np.abs(b - 1) / se > tc
    return rej0, rej1


def budget_pass(x, y, sig_y, sig_x):
    K = x.shape[1]
    r = y - x
    r = r - r.mean(1, keepdims=True)
    chi2 = (r**2).sum(1) / (sig_y**2 + sig_x**2)
    return chi2 < stats.chi2.ppf(0.95, K - 1)


def k_needed(sig_y, sig_x, ratio, sig_L, test, trials=2000, seed=0):
    rng = np.random.default_rng(seed)
    for K in list(range(3, 21)) + list(range(22, 81, 2)) + list(range(90, 301, 10)):
        x1, y1 = simulate(K, "induced", sig_y, sig_x, ratio, sig_L, rng, trials)
        x0, y0 = simulate(K, "independent", sig_y, sig_x, ratio, sig_L, rng, trials)
        if test == "ols":
            ok1 = ols_decision(x1, y1)[0].mean()
            ok0 = ols_decision(x0, y0)[1].mean()
        else:
            ok1 = budget_pass(x1, y1, sig_y, sig_x).mean()
            ok0 = 1 - budget_pass(x0, y0, sig_y, sig_x).mean()
        if ok1 >= 0.9 and ok0 >= 0.9:
            return K, float(ok1), float(ok0)
    return None, float(ok1), float(ok0)


def corr_scatter_detect(K, sig_y, sig_x, ratio, sig_c, trials=2000, seed=1):
    """Fraction of trials where the budget test flags slope-1-with-scatter sig_c."""
    rng = np.random.default_rng(seed)
    x, y = simulate(K, "correlated", sig_y, sig_x, ratio, sig_c, rng, trials)
    return float(1 - budget_pass(x, y, sig_y, sig_x).mean())


def main():
    OUT.mkdir(exist_ok=True)
    out = []
    for sig_y in [0.05, 0.2]:
        for ratio in [2.0, 4.0]:
            for sig_L in [0.3, 1.0]:
                for test in ["ols", "budget"]:
                    K, a1, a0 = k_needed(sig_y, 0.05, ratio, sig_L, test)
                    rec = dict(sig_y=sig_y, sig_x=0.05, strength_ratio=ratio, sig_lnL=sig_L, test=test,
                               K_needed=K, frac_induced_ok=a1, frac_independent_ok=a0)
                    print(rec, flush=True)
                    out.append(rec)
    att = []
    for ratio in [2.0, 4.0]:
        rng = np.random.default_rng(2)
        x, y = simulate(200, "induced", 0.05, 0.05, ratio, 0.0, rng, 500)
        xm, ym = x.mean(1, keepdims=True), y.mean(1, keepdims=True)
        b = ((x - xm) * (y - ym)).sum(1) / ((x - xm) ** 2).sum(1)
        vx = np.log(ratio) ** 2 / 12
        att.append(dict(strength_ratio=ratio, sig_x=0.05, mean_ols_slope=float(b.mean()),
                        predicted=float(vx / (vx + 0.05**2))))
        print(att[-1], flush=True)
    corr = []
    for sig_y in [0.05, 0.2]:
        for K in [5, 10, 20]:
            for sig_c in [0.05, 0.1, 0.2, 0.4]:
                rec = dict(sig_y=sig_y, sig_x=0.05, strength_ratio=4.0, K=K, sig_c=sig_c,
                           frac_flagged=corr_scatter_detect(K, sig_y, 0.05, 4.0, sig_c))
                print(rec, flush=True)
                corr.append(rec)
    (OUT / "strength_slope.json").write_text(json.dumps(dict(k_needed=out, ols_attenuation=att, correlated_scatter=corr), indent=1))


if __name__ == "__main__":
    main()
