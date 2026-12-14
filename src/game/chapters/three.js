// Chapter III.  The glass, the nod, and a second wheel under the eye.
// (Reading a chapter file ahead of playing it spoils that chapter.)

import { lightsAt } from '../../world/observe.js';
import { takeRecord, takeMeans, inFrame, pace, DEG } from '../data.js';
import * as M from '../../machine/model.js';
import { trueUp } from '../../machine/fit.js';
import { inheritFirst, dancers, riders, addSmallWheel, aim } from './common.js';

const SIGMA = 0.03 * DEG, PER = 12;
const FROM = 335, TURNS = 30, SEASON = 12, TREF = 350;
const LOG_FROM = 200, LOG_BINS = 135;          // the mean log, as it stands when the glass arrives
const SLOW = ['brine', 'moth'];                // sighted once a turn, at the same hour
const all = () => lightsAt(0);
const carries = (G, id) => G.machine.spokes.some((s) => s.carries === id);
const per = (G, id) => (carries(G, id) ? G.fit.per[id] ?? 9 : 9);
const NEED = { tansy: 0.1 * DEG, rook: 1.0 * DEG, hearth: 1.0 * DEG };
const allHeld = (G) => Object.keys(NEED).every((id) => per(G, id) < NEED[id]);
// wheels that turn at anything like Hearth's pace
const quick = (m) => m.wheels.filter((w) => w.period !== null && Math.abs(w.period) < 3);
const fmt = (v, n = 1) => (v / DEG).toFixed(n);

// the arms that carry the eye, from the eye down to the ground
function chain(m) {
  const out = [];
  let s = m.eye === 'origin' ? null : M.spokeOf(m, m.eye);
  for (let guard = 0; s && guard < 16; guard++) {
    out.push(s);
    const w = M.wheelOf(m, s.wheel);
    s = w.pivot === 'origin' ? null : M.spokeOf(m, w.pivot);
  }
  return out;
}

let logCache = { key: '', tracks: null };
function meanLog(canon) {
  const key = `${canon.prime}|${Object.keys(canon.places).length}`;
  if (logCache.key !== key) {
    const ids = all().map((l) => l.id).filter((id) => id !== 'hearth');
    const rec = takeMeans({ ids, from: LOG_FROM, bins: LOG_BINS, per: 12, sigma: 0.25 * DEG, salt: 2 });
    logCache = { key, tracks: inFrame(rec, canon).filter((t) => ['rook', 'tansy', 'brine'].includes(t.id)) };
  }
  return logCache.tracks;
}

// What the last keeper left: their own machine if it carried the eye and still
// holds the three lights on the longer log; otherwise the settlement's copy.
function inherited(G, canon) {
  const log = meanLog(canon);
  const mine = G.legacy?.machineTwo;
  if (mine && G.legacy.riding) {
    const m = M.clone(mine);
    for (const w of m.wheels) delete w.fresh;
    const f = trueUp(m, log);
    if (f.ok && ['rook', 'tansy', 'brine'].every((id) => f.per[id] < 1.5 * DEG)) return m;
  }
  return riders(log, TREF);
}

// Sabeth's machine: Corvane's, carried to the glass, with one more small wheel
// under every light the glass has shown to nod.
let cache = { key: '', m: null };
function school(G) {
  if (G.frame.kind !== 'canon') return null;
  const brineSeen = G.byId.brine ? G.byId.brine.y.filter((v) => !Number.isNaN(v)).length : 0;
  const key = `${G.rec.t.length}|${G.frame.prime}|${Object.keys(G.frame.places).length}`;
  if (cache.key === key) return cache.m;
  const ids = ['hearth', 'rook', 'tansy', 'brine'];
  const tr = G.tracks.filter((t) => ids.includes(t.id));
  const T = Object.fromEntries(tr.map((t) => [t.id, t]));
  const m = dancers(meanLog(G.frame), TREF);
  const P0 = pace(T.hearth);
  const hw = M.addWheel(m, 'origin', P0, 10, aim(T.hearth, P0, TREF));
  M.hang(m, hw.spoke.id, 'hearth');
  m.locks[`${hw.spoke.id}.r`] = true;
  trueUp(m, tr);
  const nodding = brineSeen > 100 ? ['rook', 'tansy', 'brine'] : ['rook', 'tansy'];
  for (const id of nodding) addSmallWheel(m, id, hw.wheel.period, tr);
  trueUp(m, tr); trueUp(m, tr);
  cache = { key, m };
  return m;
}

export default {
  id: 'three', numeral: 'III', title: 'The Glass',
  who: 'The Keeper of the Glass. A sighting through it is good to a thirtieth of a degree.',
  sigma: SIGMA, speed: 1,
  rivalName: 'Sabeth', rivalShort: 'Sabeth',

  intro: [
    'A lens-grinder came up from the coast and the settlement has a glass. Through it a light can be set against its neighbours in the canon eight times more finely than by the bare eye.',
    'Every keeper has known that the wanderers shiver inside a single turn. The mean log was invented to smooth the shiver away. Through the glass it is not a shiver. It is a nod, clean and regular, about once a turn.',
    '<b>Sabeth</b>, who was Corvane\'s pupil and has his instruments, has already given the nodding lights a wheel apiece. You have the machine the last keeper left, and thirty turns through the glass.',
  ],
  kitText: 'On the table: thirty turns through the glass, twelve sightings a turn; the machine handed down; wheels, arms, and wheels on arms.',
  brief: (G) => [
    'The glass is slow work. Brine and Moth, low in the murk, are sighted once a turn, always at the same hour. Everything else is sighted twelve times a turn.',
    G.legacy?.machineTwo && !G.legacy.riding
      ? 'The machine on the board is the copy the settlement kept: the one with the eye hung on the quick wheel, which says what the last keeper\'s said. Hearth has no place in it yet.'
      : 'The machine on the board is the one handed down. Hearth has no place in it yet.',
  ],

  kit: { wheel: true, arm: true, post: true, eye: true, nest: true, defaultPeriod: 1, pace: true, trueUp: () => true },

  load(G) {
    const ls = all();
    const sparse = Object.fromEntries(SLOW.map((id) => [id, (k) => k % PER === 0]));
    const rec = takeRecord({ ids: ls.map((l) => l.id), from: FROM, to: FROM + TURNS, perTurn: PER, sigma: SIGMA, salt: 3, sparse });
    const inh = G.legacy?.canon ? G.legacy : inheritFirst();
    return {
      rec, names: Object.fromEntries(ls.map((l) => [l.id, l.name])), frame: inh.canon, canon: inh.canon,
      tags: { ...inh.tags }, hues: { ...inh.hues }, machine: inherited(G, inh.canon), tref: TREF, t0: FROM,
    };
  },
  // the season is all through the glass, Brine included
  season(k) {
    const a = FROM + TURNS + SEASON * k;
    return takeRecord({ ids: all().map((l) => l.id), from: a + 1 / PER, to: a + SEASON, perTurn: PER, sigma: SIGMA, salt: 3, sparse: { moth: (i) => i % PER === PER - 1 } });
  },
  rival: school,

  boardHint(G) {
    if (!G.done.hearth && !carries(G, 'hearth')) return 'Choose Wheel, then click the eye. Drag Hearth from the ring onto the tip of the new arm.';
    if (G.done.one && !G.done.forecast) return 'Select Brine, choose Follow above the chart, and scroll on the chart to look at a few turns.';
    return '';
  },

  objectives: [
    {
      id: 'hearth', short: 'a wheel for Hearth',
      text: 'Hearth is not in the machine. Give it a wheel about the eye.',
      how: 'Choose <i>Wheel</i>, click the eye, and drag Hearth from the ring onto the tip of the new arm. The wheel takes Hearth\'s pace; <i>True up</i> settles the rest.',
      hints: ['The eye is at the tip of an arm now. A wheel can pivot there: with the Wheel tool, click the eye itself.'],
      check: (G) => per(G, 'hearth') < 1.5 * DEG,
    },
    {
      id: 'school', short: 'Sabeth\'s machine, looked at',
      text: 'Select Tansy and read the strip: the machine leaves a nod behind, once a turn. See what Sabeth has done about it.',
      how: 'Choose <i>Sabeth</i> at the top of the board, and press play.',
      check: (G) => !!G.sawRival,
    },
    {
      id: 'one', short: 'one wheel for the nod',
      text: 'Sabeth gives every nodding light a small wheel of its own, and all her small wheels turn in the same time. Hold the lights as well as she does with only <b>one</b> quick wheel in the whole machine.',
      how: 'A quick wheel is one that turns in less than three turns. Arms can be added to any wheel, and anything the bench has can be hung on an arm. <i>Remove</i> takes a part away.',
      parts: (G) => [
        ...['tansy', 'rook', 'hearth'].map((id) => ({ label: `${G.names[id]} within ${fmt(NEED[id])}°`, value: carries(G, id) ? `${(per(G, id) / DEG).toFixed(2)}°` : 'not hung', ok: per(G, id) < NEED[id] })),
        { label: 'Quick wheels: one', value: String(quick(G.machine).length), ok: quick(G.machine).length <= 1 },
      ],
      hints: [
        'One nod, one time for every light, and Hearth keeps that time too.',
        'The last keeper found that when lights rock together it may be the eye that is carried. That was a slow rocking. This is a quick one.',
        'Give Hearth\'s wheel a second arm, opposite Hearth, and hang the eye on it: select the arm and choose <i>The eye</i>.',
        'The new arm is far shorter than the arm it rides on. Shorten it until Tansy\'s nod in the strip is gone, or true up.',
      ],
      check: (G) => allHeld(G) && quick(G.machine).length <= 1,
    },
    {
      id: 'forecast', short: 'two forecasts for Brine',
      text: 'The glass has never been held on Brine for a whole turn. Both machines already say what it would show, and they do not agree. Look closely at what each says.',
      how: 'Select Brine, choose <i>Follow</i> above the chart, and scroll on the chart until it shows only a few turns. Your machine\'s line is amber; Sabeth\'s is red and dashed.',
      check: (G) => !!G.done.one && G.sel.light === 'brine' && G.view.lens === 'follow' && !!G.view.x && G.view.x[1] - G.view.x[0] <= 8,
    },
    {
      id: 'trial', short: 'the trial',
      text: 'Have the glass held on Brine, and let the log say which machine was right.',
      how: 'For twelve turns Brine is sighted twelve times a turn. Both machines have said beforehand where it will be. Choose <i>Stand trial</i>.',
      check: (G) => G.finished,
    },
  ],

  trial: {
    title: 'Twelve turns of Brine, through the glass',
    targets: () => ['brine'],
    tol: 0.15 * DEG,
    ready: (G) => !!G.done.one && carries(G, 'brine') && G.frame.kind === 'canon',
    notReady: 'The settlement will have the glass held on Brine only for a machine that does with one quick wheel what Sabeth\'s does with a wheel apiece.',
    won(t) {
      const r = t.rows[0];
      if (r.verdict === 'win') return 'Brine nods. Your machine said so, and by how much, before the glass was ever held on it. Sabeth\'s machine had no wheel for it.';
      return 'Both machines kept Brine. Sabeth has had time to add a wheel.';
    },
    lost: () => 'Your machine lost Brine. The season is in the log now, and Sabeth will have a wheel for it by morning.',
  },

  outro(G) {
    const m = G.machine, c = chain(m);
    const twice = c.length >= 2;
    const ratio = twice ? c[0].r / c[1].r : null;
    const rook = m.spokes.find((s) => s.carries === 'rook');
    return {
      title: twice ? 'The eye rides twice' : 'One wheel for the nod',
      text: [
        twice
          ? 'In your machine the eye is carried on a small wheel, the one Hearth turns on, and that wheel is carried on the last keeper\'s. Every nod is the eye going round. So a light\'s nod and its rocking (the slow swing, once in the time of the wheel that carries the eye round with Rook) must stand in one proportion, the same for every light, and the machine could say how Brine would nod from how Brine rocks.'
          : 'Your machine carries the nod of every light on one wheel, and it said how Brine would nod before the glass was held on it.',
        'Sabeth\'s machine has a wheel for Brine now, and forecasts as well as yours again. "Mine was not wrong," she says. "It was not asked." Hers was told what Brine does. Yours told.',
      ],
      won: [
        twice ? `<b>The eye's own arm.</b> ${ratio.toFixed(3)} of the arm that carries it round with Rook.` : '<b>One wheel</b> for every nod.',
        twice && rook && M.wheelOf(m, rook.wheel).id === M.wheelOf(m, c[1].wheel).id
          ? `<b>Rook's distance.</b> The rocking could not give it, because Rook is the partner on that wheel. The nod can: Rook's arm is ${(rook.r / c[1].r).toFixed(2)} of the eye's.`
          : '<b>A forecast of a thing not yet seen.</b>',
      ],
      open: [
        'Hearth is still left over by most of a degree, and Rook by more than half. Neither is at random.',
        'Moth keeps close to Brine and has no wheel.',
        'Every wheel in the machine now has a size and a time. Nobody has asked whether the two have anything to do with each other.',
      ],
    };
  },

  legacy(G) {
    const c = chain(G.machine);
    return { nod: c.length >= 2 ? c[0].r / c[1].r : null, machineThree: M.clone(G.machine) };
  },
};
