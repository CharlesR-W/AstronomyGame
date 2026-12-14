"""Core of the rung 1 bearing identifiability study.

Everything here works on a *log*: arrays t (N,) and b (N, K) of bearings
relative to the partner, in radians, for K catalogued objects.  No fit uses
simulator truth.  All rival models are written directly in the
partner-relative observable.

Notation.  beta_k(t) = m_k + n_k t is the smooth ("secular") bearing of
object k.  For an observer on a circle of radius a whose centre lies on the
line to the partner, and a target at fixed distance D from that centre,

    b = beta + arg(1 + eps * exp(-i beta)),   eps = a / D          (exact)
      = beta - eps sin(beta) + (eps^2 / 2) sin(2 beta) - ...

so the wobble is phase-locked to the object's own smooth bearing, has the
object's own sweep frequency |n_k|, and a fixed sign (pulled towards the
partner direction).  One free number per object (eps_k) beyond the trend.

Restricted model classes (parameters per object unless noted):

    A   observer circle + static targets:   n shared;  1 + 2K
    A1  observer circle + targets drifting on concentric circles: 3K
    B   static observer, each target on its own epicycle:
        b = m + n t + c cos(nu t) + s sin(nu t);  5K
    B2  static observer, quadratic drift + one periodic term;  6K
    C   mixed: observer circle + one own periodic term per target;  6K
"""

from __future__ import annotations

import numpy as np
from scipy.optimize import least_squares
from scipy.stats import chi2

from sim.dynamics import PointVortexKernel, integrate
from sim.observer import true_observables

TWO_PI = 2 * np.pi


def wrap(a):
    return (np.asarray(a) + np.pi) % TWO_PI - np.pi


# ---------------------------------------------------------------- models
def parallax_term(beta, eps):
    return np.angle(1.0 + eps * np.exp(-1j * beta))


def model_A1(t, p):
    m, n, eps = p
    beta = m + n * t
    return beta + parallax_term(beta, eps)


def model_B(t, p):
    m, n, c, s, nu = p
    return m + n * t + c * np.cos(nu * t) + s * np.sin(nu * t)


def model_B2(t, p):
    m, n, q, c, s, nu = p
    return m + n * t + q * t * t + c * np.cos(nu * t) + s * np.sin(nu * t)


def model_C(t, p):
    m, n, eps, c, s, nu = p
    beta = m + n * t
    return beta + parallax_term(beta, eps) + c * np.cos(nu * t) + s * np.sin(nu * t)


MODELS = {"A1": (model_A1, 3), "B": (model_B, 5), "B2": (model_B2, 6), "C": (model_C, 6)}


# ---------------------------------------------------------------- fitting
def trend_init(t, b):
    """Initial (m, n) from the peak of |sum exp(i (b - n t))| over a rate grid.

    Uses only the log.  The grid stops at the Nyquist rate of the median
    cadence; beyond it uniform sampling cannot tell n from n + 2 pi / dt.
    """
    T = t[-1] - t[0]
    dt = np.median(np.diff(t))
    nmax = np.pi / dt
    grid = np.arange(-nmax, nmax, TWO_PI / (16 * T))
    z = np.exp(1j * (b[None, :] - grid[:, None] * t[None, :])).sum(axis=1)
    j = int(np.argmax(np.abs(z)))
    return float(np.angle(z[j])), float(grid[j])


def _ls(fun, t, b, p0):
    r = least_squares(lambda p: wrap(b - fun(t, p)), p0, x_scale="jac", max_nfev=200)
    return r.x, float(np.sum(r.fun**2))


def _periodogram_init(t, r, n_best=3, extra=None):
    """Best frequencies for one sinusoid in residual r (linear LSQ per frequency)."""
    T = t[-1] - t[0]
    dt = np.median(np.diff(t))
    nus = np.arange(TWO_PI / (4 * T), np.pi / dt, TWO_PI / (10 * T))
    out = []
    for nu in nus:
        cols = [np.ones_like(t), t - t.mean(), np.cos(nu * t), np.sin(nu * t)]
        if extra is not None:
            cols.append(extra)
        X = np.stack(cols, axis=1)
        coef, *_ = np.linalg.lstsq(X, r, rcond=None)
        out.append((float(np.sum((r - X @ coef) ** 2)), nu, coef[2], coef[3]))
    out.sort(key=lambda x: x[0])
    picks = []
    for rss, nu, c, s in out:
        if all(abs(nu - q[0]) > TWO_PI / T for q in picks):
            picks.append((nu, c, s))
        if len(picks) == n_best:
            break
    return picks


def fit_object(t, b, name):
    """Fit one restricted model to one object's bearing series.  Returns (params, rss)."""
    m0, n0 = trend_init(t, b)
    if name == "A1":
        best = None
        for e0 in (0.02, 0.2):
            p, rss = _ls(model_A1, t, b, [m0, n0, e0])
            if best is None or rss < best[1]:
                best = (p, rss)
        return best
    r = wrap(b - m0 - n0 * t)
    if name == "C":
        pa, _ = fit_object(t, b, "A1")
        r = wrap(b - model_A1(t, pa))
    best = None
    for nu, c, s in _periodogram_init(t, r):
        if name == "B":
            p0 = [m0, n0, c, s, nu]
        elif name == "B2":
            p0 = [m0, n0, 0.0, c, s, nu]
        else:
            p0 = [pa[0], pa[1], pa[2], c, s, nu]
        p, rss = _ls(MODELS[name][0], t, b, p0)
        if best is None or rss < best[1]:
            best = (p, rss)
    return best


def fit_all(t, B, name):
    """Fit model `name` independently to every column of B (N, K)."""
    ps, rss = [], []
    for k in range(B.shape[1]):
        p, r = fit_object(t, B[:, k], name)
        ps.append(p)
        rss.append(r)
    return np.array(ps), np.array(rss)


def fit_A_shared(t, B):
    """Model A: one shared sweep rate (static targets).  1 + 2K parameters."""
    K = B.shape[1]
    pa, _ = fit_all(t, B, "A1")
    p0 = np.concatenate([[np.median(pa[:, 1])], pa[:, 0], pa[:, 2]])

    def res(p):
        out = []
        for k in range(K):
            out.append(wrap(B[:, k] - model_A1(t, [p[1 + k], p[0], p[1 + K + k]])))
        return np.concatenate(out)

    r = least_squares(res, p0, x_scale="jac", max_nfev=300)
    rk = r.fun.reshape(K, -1)
    return r.x, (rk**2).sum(axis=1)


def bic(rss_total, n_total, k_total):
    return n_total * np.log(rss_total / n_total) + k_total * np.log(n_total)


# ------------------------------------------------- lock diagnostics
def lock_stats(t, pB):
    """Compare a free epicycle fit (model B) with the observer-motion lock.

    Returns amplitude, frequency ratio nu/|n| and phase offset dchi (rad) from
    the phase the observer-motion account predicts given only (m, n).
    dchi = 0 is a perfect lock; dchi = pi is the right period, wrong sign.
    """
    m, n, c, s, nu = pB
    nu = abs(nu)
    tm = 0.5 * (t[0] + t[-1])
    # fitted: c cos(nu t) + s sin(nu t) = A sin(nu (t - tm) + chi_f)
    cc = c * np.cos(nu * tm) + s * np.sin(nu * tm)
    ss = -c * np.sin(nu * tm) + s * np.cos(nu * tm)
    A = float(np.hypot(cc, ss))
    chi_f = np.arctan2(cc, ss)
    beta_m = m + n * tm
    chi_lock = -beta_m if n < 0 else beta_m + np.pi
    return A, float(nu / abs(n)) if n != 0 else np.inf, float(wrap(chi_f - chi_lock))


def fisher_log10p(dchis):
    """log10 p that K independent uniform phases all land this close to lock."""
    d = np.clip(np.abs(np.asarray(dchis)) / np.pi, 1e-12, 1.0)
    if len(d) == 0:
        return 0.0
    stat = -2 * np.sum(np.log(d))
    return float(chi2.logsf(stat, 2 * len(d)) / np.log(10))


def assess(t, B, sigma_hint=None, amp_snr=4.0, freq_tol=0.1):
    """The player-side procedure.  Uses the log only.

    1. Fit A1, B and C to each object.
    2. Objects with a detected wobble: model-B amplitude above amp_snr times
       its standard error (noise estimated from model-C residuals).
    3. Among those, 'locked' objects have nu/|n| within freq_tol of 1.
       Fisher-combine their phase offsets against the uniform-phase null.
    4. Compare BIC of A1 against B and C, and goodness of fit of A1 against
       the noise floor.
    """
    N, K = B.shape
    pA, rA = fit_all(t, B, "A1")
    pB, rB = fit_all(t, B, "B")
    pC, rC = fit_all(t, B, "C")
    sig = np.sqrt(np.median(rC / max(N - 6, 1))) if sigma_hint is None else sigma_hint
    amp_se = sig * np.sqrt(2.0 / N)
    stats = [lock_stats(t, p) for p in pB]
    amp = np.array([s[0] for s in stats])
    fr = np.array([s[1] for s in stats])
    dchi = np.array([s[2] for s in stats])
    detected = amp > amp_snr * amp_se
    matched = detected & (np.abs(fr - 1) < freq_tol)
    out = {
        "n_obj": K,
        "n_epochs": N,
        "sigma_est": float(sig),
        "n_detected": int(detected.sum()),
        "n_period_matched": int(matched.sum()),
        "lock_log10p": fisher_log10p(dchi[matched]),
        "max_abs_dchi_matched": float(np.max(np.abs(dchi[matched]))) if matched.any() else None,
        "bic_A1": float(bic(rA.sum(), N * K, 3 * K)),
        "bic_B": float(bic(rB.sum(), N * K, 5 * K)),
        "bic_C": float(bic(rC.sum(), N * K, 6 * K)),
        "rms_A1": float(np.sqrt(rA.sum() / (N * K))),
        "rms_B": float(np.sqrt(rB.sum() / (N * K))),
        "rms_C": float(np.sqrt(rC.sum() / (N * K))),
        "rms_A1_detected": float(np.sqrt(rA[detected].sum() / (N * max(detected.sum(), 1)))),
        "per_object": {
            "amp_B": amp.tolist(),
            "freq_ratio": fr.tolist(),
            "dchi": dchi.tolist(),
            "eps_A1": pA[:, 2].tolist(),
            "rate_A1": pA[:, 1].tolist(),
            "rms_A1": np.sqrt(rA / N).tolist(),
            "rms_B": np.sqrt(rB / N).tolist(),
            "rms_C": np.sqrt(rC / N).tolist(),
        },
    }
    out["dBIC_B_minus_A1"] = out["bic_B"] - out["bic_A1"]
    out["dBIC_C_minus_A1"] = out["bic_C"] - out["bic_A1"]
    # Same comparison restricted to the lock set (period-matched objects), so
    # that objects with a real own period (pair members) do not decide it.
    nm = int(matched.sum())
    if nm:
        out["dBIC_B_minus_A1_lockset"] = float(
            bic(rB[matched].sum(), N * nm, 5 * nm) - bic(rA[matched].sum(), N * nm, 3 * nm)
        )
    else:
        out["dBIC_B_minus_A1_lockset"] = float("-inf")
    out["lock_set"] = np.flatnonzero(matched).tolist()
    # Verdict rule (provisional; see scoring_contract.md).
    out["prefers_observer_motion"] = bool(
        nm >= 3
        and out["lock_log10p"] < -3
        and nm >= 0.6 * max(out["n_detected"], 1)
        and out["dBIC_B_minus_A1_lockset"] > 10
    )
    return out


# ---------------------------------------------------------------- worlds
HOME_D = 1.0


def home_period(g_obs=1.0, g_par=1.0, d=HOME_D):
    return 4 * np.pi**2 * d**2 / (g_obs + g_par)


def make_study_world(seed, n_near=5, n_far=4, perturber=False, g_par=1.0,
                     pair_dist=(30.0, 40.0), near_gamma=(0.002, 0.01)):
    """An open study world under the plain kernel (not the game).

    Index 0 = observer, 1 = partner.  Then n_near weak near singles, one
    other pair (two members), one mid single, n_far far singles.
    Returns (pos0, gammas, classes) with classes a list of labels per target.
    """
    rng = np.random.default_rng(seed)
    a_obs = HOME_D * g_par / (1.0 + g_par)
    pos = [[a_obs, 0.0], [a_obs - HOME_D, 0.0]]
    gam = [1.0, g_par]
    cls = []
    for D in np.sort(rng.uniform(3.0, 9.0, n_near)):
        ph = rng.uniform(0, TWO_PI)
        pos.append([D * np.cos(ph), D * np.sin(ph)])
        gam.append(rng.uniform(*near_gamma) * rng.choice([-1, 1]))
        cls.append("near")
    Dp, php, sep = rng.uniform(*pair_dist), rng.uniform(0, TWO_PI), rng.uniform(0.9, 1.5)
    cp = np.array([Dp * np.cos(php), Dp * np.sin(php)])
    u = np.array([np.cos(php + 1.0), np.sin(php + 1.0)])
    for sgn in (+1, -1):
        pos.append(list(cp + sgn * 0.5 * sep * u))
        gam.append(0.4)
        cls.append("pair")
    D, ph = rng.uniform(10, 14), php + np.pi + rng.uniform(-1, 1)
    pos.append([D * np.cos(ph), D * np.sin(ph)])
    gam.append(0.05)
    cls.append("mid")
    for _ in range(n_far):
        D, ph = rng.uniform(40, 120), rng.uniform(0, TWO_PI)
        pos.append([D * np.cos(ph), D * np.sin(ph)])
        gam.append(rng.uniform(0.02, 0.1) * rng.choice([-1, 1]))
        cls.append("far")
    if perturber:
        ph = rng.uniform(0, TWO_PI)
        pos.append([4.0 * np.cos(ph), 4.0 * np.sin(ph)])
        gam.append(0.5)
        cls.append("perturber")
    return np.array(pos), np.array(gam), cls


def simulate(pos0, gammas, t_end):
    return integrate(pos0, gammas, PointVortexKernel(), (0.0, t_end), rtol=1e-9, atol=1e-11)


def log_from_positions(pos, sigma, rng, observer=0, partner=1):
    """Bearings (N, K) for all targets, through the simulator's observation model."""
    bear, _ = true_observables(pos, observer, partner)
    keep = [j for j in range(pos.shape[1]) if j not in (observer, partner)]
    B = bear[:, keep]
    return wrap(B + sigma * rng.standard_normal(B.shape))


def kinematic_positions(t, kind, seed, K=6, omega=None):
    """Negative-control worlds, built kinematically (no dynamics).

    Observer static at the origin; partner circles it at the home rate (the
    common rotation is unobservable).  Each target sits at D_k e(phi_k) plus
    an epicycle rho_k e(w_k t + chi_k).

    kind = 'independent'   : w_k random (not near the home rate), chi_k random
           'matched_random': w_k = home rate, chi_k random
           'conspiracy'    : w_k = home rate, chi_k = 0 (every epicycle aligned
                             with the partner direction): the exactly
                             degenerate rival
           'antiphase'     : w_k = home rate, chi_k = pi: locked to the partner
                             line with the opposite sign (equivalent to an
                             observer circling a centre on the side away from
                             the partner)
    """
    rng = np.random.default_rng(seed)
    om = TWO_PI / home_period() if omega is None else omega
    N = len(t)
    pos = np.zeros((N, K + 2, 2))
    pos[:, 1, 0] = HOME_D * np.cos(om * t)
    pos[:, 1, 1] = HOME_D * np.sin(om * t)
    D = np.sort(rng.uniform(3, 9, K))
    phi = rng.uniform(0, TWO_PI, K)
    rho = rng.uniform(0.35, 0.65, K)
    if kind == "independent":
        w = om * rng.choice([0.45, 0.6, 0.75, 1.3, 1.6, 2.1], K) * rng.choice([-1, 1], K)
        chi = rng.uniform(0, TWO_PI, K)
    elif kind == "matched_random":
        w = np.full(K, om)
        chi = rng.uniform(0, TWO_PI, K)
    elif kind == "conspiracy":
        w = np.full(K, om)
        chi = np.zeros(K)
    elif kind == "antiphase":
        w = np.full(K, om)
        chi = np.full(K, np.pi)
    else:
        raise ValueError(kind)
    for k in range(K):
        pos[:, k + 2, 0] = D[k] * np.cos(phi[k]) + rho[k] * np.cos(w[k] * t + chi[k])
        pos[:, k + 2, 1] = D[k] * np.sin(phi[k]) + rho[k] * np.sin(w[k] * t + chi[k])
    return pos
