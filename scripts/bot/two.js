// Plays chapter II the way a keeper would, using only what the page shows.
// Evaluated in the page by scripts/bot/play.mjs.  `upto` stops after a named step.
async function play(game, upto) {
  const { G, act } = game;
  const DEG = Math.PI / 180;
  const log = [];
  const fits = () => Object.fromEntries(Object.entries(G.fit?.per || {}).map(([k, v]) => [k, +(v / DEG).toFixed(2)]));
  const step = (name) => { log.push([name, fits(), Object.keys(G.done).filter((k) => G.done[k]).join(',')]); return name === upto; };
  const at = (id) => { const tr = G.byId[id]; let k = 0; for (let i = 0; i < tr.t.length; i++) if (Math.abs(tr.t[i] - G.t) < Math.abs(tr.t[k] - G.t)) k = i; return tr.y[k]; };
  const scan = (key, lo, hi, n) => {
    let best = [Infinity, lo];
    for (let i = 0; i <= n; i++) { const v = lo * Math.pow(hi / lo, i / n); act.setKnob(key, v); if (G.fit.rms < best[0]) best = [G.fit.rms, v]; }
    act.setKnob(key, best[1]);
  };
  document.querySelector('[data-close]')?.click();
  // 1. a wheel for Rook
  const rook = act.addWheel('origin', 1, at('rook'));
  act.hang(rook.id, 'rook');
  if (step('rook-hung')) return log;
  act.trueUp();
  if (step('rook')) return log;
  // 2. a wheel for Tansy
  const tansy = act.addWheel('origin', 3, at('tansy'));
  act.hang(tansy.id, 'tansy');
  act.trueUp();
  act.selectLight('tansy');
  if (step('tansy')) return log;
  // 3. look at Corvane's machine
  act.setView({ who: 'rival' });
  if (step('corvane')) return log;
  act.setView({ who: 'mine' });
  // 4. a second arm on Rook's wheel, opposite Rook, and the eye on it
  const eye = act.addArm(rook.wheel, 1, at('rook') + Math.PI);
  act.hang(eye.id, 'eye');
  if (step('eye-hung')) return log;
  // 5. by hand: lengthen Tansy's arm until the rocking in the strip is gone
  scan(`${tansy.id}.r`, 2, 200, 60);
  if (step('tansy-length')) return log;
  act.trueUp();
  if (step('eye')) return log;
  // 6. Brine the same way
  const brine = act.addWheel('origin', 10, at('brine'));
  act.hang(brine.id, 'brine');
  scan(`${brine.id}.r`, 2, 400, 60);
  act.trueUp();
  act.selectLight('brine');
  if (step('one')) return log;
  act.commit();
  if (step('trial')) return log;
  await new Promise((r) => setTimeout(r, 6000));
  document.querySelector('[data-trial-close]').click();
  if (step('outro')) return log;
  return { log, done: G.done, finished: G.finished, numbers: G.machine.spokes.map((s) => [s.carries || (G.machine.eye === s.id ? 'eye' : '-'), +s.r.toFixed(2)]) };
}
