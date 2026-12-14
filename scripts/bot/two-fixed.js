// Chapter II solved the other way: the eye left at rest, and the slow wheels
// hung on the tip of Rook's arm.  Checks that the game accepts it and says so.
async function play(game, upto) {
  const { G, act } = game;
  const DEG = Math.PI / 180;
  const log = [];
  const fits = () => Object.fromEntries(Object.entries(G.fit?.per || {}).map(([k, v]) => [k, +(v / DEG).toFixed(2)]));
  const step = (name) => { log.push([name, fits(), Object.keys(G.done).filter((k) => G.done[k]).join(',')]); return name === upto; };
  const at = (id) => { const tr = G.byId[id]; let k = 0; for (let i = 0; i < tr.t.length; i++) if (Math.abs(tr.t[i] - G.t) < Math.abs(tr.t[k] - G.t)) k = i; return tr.y[k]; };
  document.querySelector('[data-close]')?.click();
  const rook = act.addWheel('origin', 1, at('rook'));
  act.hang(rook.id, 'rook');
  act.trueUp();
  const tansy = act.addWheel('origin', 3, at('tansy'));
  act.hang(tansy.id, 'tansy');
  act.trueUp();
  act.setView({ who: 'rival' }); act.setView({ who: 'mine' });
  if (step('corvane')) return log;
  // take Tansy's wheel off the ground and build it again on Rook's tip
  act.remove({ kind: 'spoke', id: tansy.id });
  const t2 = act.addWheel(rook.id, 8, at('tansy'));
  act.hang(t2.id, 'tansy');
  if (step('tansy-hung')) return log;
  act.trueUp();
  if (step('tansy')) return log;
  const b2 = act.addWheel(rook.id, 30, at('brine'));
  act.hang(b2.id, 'brine');
  act.trueUp();
  if (step('one')) return log;
  act.commit();
  await new Promise((r) => setTimeout(r, 6000));
  document.querySelector('[data-trial-close]').click();
  return { log, done: G.done, finished: G.finished, numbers: G.machine.spokes.map((s) => [s.carries || '-', +s.r.toFixed(2)]) };
}
