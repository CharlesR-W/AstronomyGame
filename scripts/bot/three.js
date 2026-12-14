// Plays chapter III the way a keeper would, using only what the page shows.
// Evaluated in the page by scripts/bot/play.mjs.  `upto` stops after a named step.
async function play(game, upto) {
  const { G, act } = game;
  const DEG = Math.PI / 180;
  const log = [];
  const fits = () => Object.fromEntries(Object.entries(G.fit?.per || {}).map(([k, v]) => [k, +(v / DEG).toFixed(3)]));
  const step = (name) => { log.push([name, fits(), Object.keys(G.done).filter((k) => G.done[k]).join(',')]); return name === upto; };
  const at = (id) => { const tr = G.byId[id]; let k = 0; for (let i = 0; i < tr.t.length; i++) if (Math.abs(tr.t[i] - G.t) < Math.abs(tr.t[k] - G.t)) k = i; return tr.y[k]; };
  const scan = (key, lo, hi, n) => {
    let best = [Infinity, lo];
    for (let i = 0; i <= n; i++) { const v = lo * Math.pow(hi / lo, i / n); act.setKnob(key, v); if (G.fit.rms < best[0]) best = [G.fit.rms, v]; }
    act.setKnob(key, best[1]);
  };
  document.querySelector('[data-close]')?.click();
  if (step('start')) return log;
  // 1. a wheel for Hearth about the eye
  const hearth = act.addWheel(G.machine.eye, 1, at('hearth'));
  act.hang(hearth.id, 'hearth');
  if (step('hearth-hung')) return log;
  act.trueUp();
  if (step('hearth')) return log;
  // 2. look at Sabeth's machine
  act.selectLight('tansy');
  act.setView({ who: 'rival' });
  if (step('school')) return log;
  act.setView({ who: 'mine' });
  // 3. a second arm on Hearth's wheel, opposite Hearth, and the eye on it
  const eye = act.addArm(hearth.wheel, 0.5, at('hearth') + Math.PI);
  act.hang(eye.id, 'eye');
  if (step('eye-hung')) return log;
  scan(`${eye.id}.r`, 0.02, 2, 60);
  if (step('eye-length')) return log;
  act.trueUp();
  if (step('one')) return log;
  act.selectLight('brine');
  act.setView({ lens: 'follow', x: [G.span[1] - 4, G.span[1]] });
  if (step('forecast')) return log;
  act.commit();
  if (step('trial')) return log;
  await new Promise((r) => setTimeout(r, 6000));
  document.querySelector('[data-trial-close]').click();
  if (step('outro')) return log;
  return { log, done: G.done, finished: G.finished, trial: G.trials?.at?.(-1)?.rows, numbers: G.machine.spokes.map((s) => [s.carries || (G.machine.eye === s.id ? 'eye' : '-'), +s.r.toFixed(3)]) };
}
