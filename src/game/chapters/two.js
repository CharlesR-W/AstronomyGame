// Chapter II.  The rocking, Corvane's machine, and the wheel under the eye.
// (Reading a chapter file ahead of playing it spoils that chapter.)

import { lightsAt } from '../../world/observe.js';
import { takeMeans, DEG } from '../data.js';
import * as M from '../../machine/model.js';
import { inheritFirst, dancers } from './common.js';

const SIGMA = 0.25 * DEG, PER = 12;
const FROM = 200, BINS = 90, SEASON = 45, TREF = 245;
const TARGETS = ['rook', 'tansy', 'brine'];
const lights = () => lightsAt(0).filter((l) => l.id !== 'hearth');
const ids = () => lights().map((l) => l.id);
const carries = (G, id) => G.machine.spokes.some((s) => s.carries === id);
const per = (G, id) => (carries(G, id) ? G.fit.per[id] ?? 9 : 9);
// wheels that turn at anything like Rook's pace
const quick = (m) => m.wheels.filter((w) => w.period !== null && Math.abs(w.period) < 80).length;
const NEED = { rook: 1.3 * DEG, tansy: 1.0 * DEG, brine: 0.6 * DEG };
const allHeld = (G) => TARGETS.every((id) => per(G, id) < NEED[id]);
const eyeArm = (m) => (m.eye === 'origin' ? null : M.spokeOf(m, m.eye));
const armOf = (m, id) => m.spokes.find((s) => s.carries === id);
const fmt = (v) => (v / DEG).toFixed(1);

// Corvane's machine: the eye at rest; Rook on a wheel about it; Tansy and Brine
// each on a slow wheel with a small quick wheel riding its tip.  He sets every
// light at the same distance, as on a vault.  It is trued on whatever the log holds.
let cache = { key: '', m: null };
function corvane(G) {
  if (G.frame.kind !== 'canon') return null;
  const key = `${G.rec.t.length}|${G.frame.prime}|${Object.keys(G.frame.places).length}`;
  if (cache.key !== key) cache = { key, m: dancers(G.tracks, TREF) };
  return cache.m;
}

export default {
  id: 'two', numeral: 'II', title: 'Two Machines, One Sky',
  who: 'The Keeper of the Means. Twelve sightings to a place: a fifteenth of a degree.',
  sigma: SIGMA / Math.sqrt(PER), speed: 5,
  rivalName: 'Corvane', rivalShort: 'Corvane',

  intro: [
    'Three keepers have held the log since the round was found. The watch has grown. Every light is now sighted twelve times a turn, and the log keeps one place for each light for each turn: the mean of the twelve. A mean place is good to a fifteenth of a degree.',
    'Hearth has its wheel. The other wanderers had none until <b>Corvane</b>, who keeps the instruments, built a machine for three of them: Rook, Tansy and Brine. It works. It is also the most intricate thing in the settlement, and nobody but Corvane can say why it is made the way it is.',
    'You have the last ninety turns of the log, the canon that was handed down to you, and a bench of wheels and arms. Corvane\'s machine stands beside yours. Look at it whenever you like.',
  ],
  kitText: 'On the table: ninety turns of mean places; wheels, arms, and wheels on arms.',
  brief: [
    'Hearth is left out of this log. Bearings are counted from the canon.',
    'A new wheel takes its pace from the first light you hang on it.',
  ],

  kit: { wheel: true, arm: true, post: true, eye: true, nest: true, defaultPeriod: 30, pace: true, trueUp: () => true },

  load(G) {
    const ls = lights();
    const rec = takeMeans({ ids: ids(), from: FROM, bins: BINS, per: PER, sigma: SIGMA, salt: 2 });
    const inh = G.legacy?.canon ? G.legacy : inheritFirst();
    const tags = { ...inh.tags }, hues = { ...inh.hues };
    delete tags.hearth; delete hues.hearth;
    return { rec, names: Object.fromEntries(ls.map((l) => [l.id, l.name])), frame: inh.canon, canon: inh.canon, tags, hues, tref: TREF, t0: FROM };
  },
  season(k) {
    return takeMeans({ ids: ids(), from: FROM + BINS + SEASON * k, bins: SEASON, per: PER, sigma: SIGMA, salt: 2 });
  },
  rival: corvane,

  boardHint(G) {
    if (!G.machine.spokes.length) return 'Choose Wheel, then click the eye. Drag a light from the ring onto the tip of the arm.';
    if (G.done.corvane && !G.done.one && G.machine.eye === 'origin') return 'The eye can be hung on an arm like anything else: drag it there, or select an arm and choose The eye.';
    return '';
  },

  objectives: [
    {
      id: 'rook', short: 'a wheel for Rook',
      text: 'Give Rook a wheel. Bring what is left over under 2°.',
      how: 'Choose <i>Wheel</i>, click the eye, and drag Rook from the ring onto the tip of the arm. The wheel takes Rook\'s mean pace. <i>True up</i> settles the rest.',
      hints: ['If the arm points the wrong way, drag its tip round to Rook, or press <i>True up</i>.'],
      check: (G) => per(G, 'rook') < 2 * DEG,
    },
    {
      id: 'tansy', short: 'a wheel for Tansy',
      text: 'Give Tansy a wheel of its own, and look at what the wheel leaves over.',
      how: 'Tansy goes round very slowly. Hang it on a second wheel about the eye, true up, then select Tansy and read the strip under the chart.',
      hints: ['One wheel cannot bring Tansy under about four degrees. That is expected. Look at the shape of what is left.'],
      check: (G) => per(G, 'tansy') < 5.5 * DEG,
    },
    {
      id: 'corvane', short: 'Corvane\'s machine, looked at',
      text: 'Tansy rocks back and forth as it goes. See how Corvane\'s machine deals with that.',
      how: 'Choose <i>Corvane</i> at the top of the board, and press play. Watch the small wheels.',
      check: (G) => !!G.sawRival,
    },
    {
      id: 'one', short: 'one wheel for the rocking',
      text: 'Corvane spends three quick wheels on Rook, Tansy and Brine, and all three turn together. Carry the same three lights as well as he does with <b>one</b> quick wheel.',
      how: `Rook within ${fmt(NEED.rook)}°, Tansy within ${fmt(NEED.tansy)}°, Brine within ${fmt(NEED.brine)}°, and only one wheel in the machine that turns in less than eighty turns.`,
      hints: [
        'In the first log, twenty lights streamed round together, and it was one motion, not twenty. Here three lights keep time together.',
        'What do every one of those sightings have in common? Not the lights.',
        'Suppose the eye is carried on a wheel. Give Rook\'s wheel a second arm, opposite Rook, and hang the eye on it: select the arm and choose <i>The eye</i>.',
        'Now the length of the eye\'s arm matters, set against the length of Tansy\'s. Drag one of them, and watch Tansy\'s rocking in the strip shrink, vanish, and come back the other way up.',
      ],
      check: (G) => allHeld(G) && quick(G.machine) <= 1,
    },
    {
      id: 'trial', short: 'the trial',
      text: 'Stand trial against Corvane.',
      how: 'Both machines say where Rook, Tansy and Brine will be for the next forty-five turns. Then the turns are lived.',
      check: (G) => G.finished,
    },
  ],

  trial: {
    title: 'Forty-five turns of three wanderers',
    targets: () => TARGETS,
    tol: 1.6 * DEG,
    ready: (G) => !!G.done.one && TARGETS.every((id) => carries(G, id)) && G.frame.kind === 'canon',
    notReady: 'The settlement will hear a challenge to Corvane only from a machine that does with one quick wheel what his does with three.',
    won(t, G) {
      const mine = M.economy(t.machine).numbers, his = t.rival ? M.economy(t.rival).numbers : 0;
      const wins = t.rows.filter((r) => r.verdict === 'win').length;
      if (wins) return `Your machine kept all three lights. Corvane's lost ${wins === 1 ? 'one' : wins === 2 ? 'two' : 'all three'}.`;
      return `Both machines kept all three lights. Yours has ${mine} chosen numbers in it; Corvane's has ${his}. The log cannot choose between them.`;
    },
    lost: (t, G) => `Your machine lost ${t.rows.filter((r) => r.verdict === 'miss' || r.verdict === 'none').map((r) => G.names[r.id]).join(' and ')}.`,
  },

  outro(G) {
    const m = G.machine, e = eyeArm(m);
    const far = (id) => { const s = armOf(m, id); return e && s ? (s.r / e.r).toFixed(1) : '?'; };
    const quickW = m.wheels.find((w) => w.period !== null && Math.abs(w.period) < 80);
    const riding = !!e;
    // the eye at rest, and the slow wheels carried round on the quick one
    const carried = !riding && ['tansy', 'brine'].every((id) => { const s = armOf(m, id); return s && M.wheelOf(m, s.wheel).pivot !== 'origin'; });
    return {
      title: 'The log cannot choose',
      text: [
        riding
          ? 'In your machine the eye rides a wheel, and the rocking of Tansy and Brine is nothing but the eye being carried from side to side. In Corvane\'s the eye is at rest and three lights dance in step. Both machines put every light where the log found it.'
          : carried
            ? 'In your machine the eye is at rest, and the wheels of Tansy and Brine are carried round on the quick wheel. In Corvane\'s every light has a small wheel of its own. Both machines put every light where the log found it.'
            : 'Your machine and Corvane\'s are built differently, and both put every light where the log found it.',
        riding
          ? 'Corvane has said so, loudly. "A machine is for forecasting. Mine forecasts. The ground is not moving under us; I would have noticed." Nobody has an answer that the log will back.'
          : 'A keeper down the valley has built a third: the slow wheels left on the ground, and the eye itself hung on the quick wheel, opposite Rook. It says, light for light and turn for turn, exactly what yours says. Corvane laughs at it. "The ground is not moving under us; I would have noticed." Nobody has an answer that the log will back.',
      ],
      won: [
        `<b>The quick wheel.</b> Once round in ${quickW ? Math.abs(quickW.period).toFixed(2) : '?'} turns: Rook's time, and the time of every rocking.`,
        riding
          ? `<b>Distances.</b> If the eye is what moves, the size of a light's rocking says how far off it is. Counted in lengths of the eye's arm: Tansy ${far('tansy')}, Brine ${far('brine')}. Corvane's machine has no opinion about distance.`
          : carried
            ? '<b>One motion, shared.</b> Whatever carries Tansy\'s wheel round carries Brine\'s by the same amount. In the valley keeper\'s machine that amount is the length of the eye\'s arm, and the slow lights\' distances can be counted in it. The settlement keeps that copy beside yours.'
            : '<b>Three lights carried</b> with one quick wheel.',
      ],
      open: [
        'Two machines, one sky. Nothing a naked eye can measure tells them apart.',
        'Rook is still left over by most of a degree, in both machines, and not at random.',
        'Moth has no wheel at all. It keeps close to Brine and will not be forecast by anything on the bench.',
      ],
    };
  },

  legacy(G) {
    const m = G.machine, e = eyeArm(m);
    const quickW = m.wheels.find((w) => w.period !== null && Math.abs(w.period) < 80);
    const dist = {};
    if (e) for (const id of TARGETS) { const s = armOf(m, id); if (s) dist[id] = s.r / e.r; }
    return { sway: quickW ? Math.abs(quickW.period) : null, dist, riding: !!e, machineTwo: M.clone(m) };
  },
};
