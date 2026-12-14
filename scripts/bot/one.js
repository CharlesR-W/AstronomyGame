// Plays chapter I the way a keeper would, using only what the page shows.
// Evaluated in the page by scripts/bot/play.mjs.  `upto` stops after a named step.
async function play(game, upto) {
  const { G, act } = game;
  const DEG = Math.PI / 180;
  const log = [];
  const step = (name) => { log.push(name); return name === upto; };
  document.querySelector('[data-close]')?.click();
  // 1. try lights, brightest first, until the sky stands still
  const order = [...G.tracks].sort((a, b) => G.bright[b.id] - G.bright[a.id]).map((t) => t.id);
  for (const id of order) { if (id === 'hearth') continue; act.pin(id); if (G.done.frame) break; }
  if (step('frame')) return log;
  // 2. the canon: whatever strays less than twice the eye's error
  for (const id of Object.keys(G.stats)) if (G.stats[id] < 0.6 * DEG && !G.tags[id]) act.tag(id, 'fixed');
  act.useCanon();
  if (step('canon')) return log;
  // 3. the wanderers
  for (const id of Object.keys(G.stats)) if (G.stats[id] > 1 * DEG && G.tags[id] !== 'wander') act.tag(id, 'wander');
  if (step('wanderers')) return log;
  // 4. a wheel for Hearth, its arm laid on Hearth at this moment
  act.setTime(20);
  const s = act.addWheel('origin', 1, G.byId.hearth.y[240]);
  act.hang(s.id, 'hearth');
  act.selectLight('hearth');
  if (step('machine')) return log;
  // 5. by hand: nudge the period the way that flattens the strip, then true up
  const w = G.machine.wheels[1];
  let best = [Infinity, 1];
  for (let P = 0.99; P <= 1.02; P += 0.0005) { act.setKnob(`${w.id}.period`, P); if (G.fit.rms < best[0]) best = [G.fit.rms, P]; }
  act.setKnob(`${w.id}.period`, best[1]);
  if (step('byhand')) return log;
  act.trueUp();
  if (step('round')) return log;
  act.commit();
  if (step('trial')) return log;
  await new Promise((r) => setTimeout(r, 3600));
  document.querySelector('[data-trial-close]').click();
  if (step('outro')) return log;
  return { log, done: G.done, finished: G.finished, fit: G.fit.rms / DEG, period: w.period };
}
