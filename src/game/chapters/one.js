// Chapter I.  The log, the almanac, and the first wheel.
// (Reading a chapter file ahead of playing it spoils that chapter.)

import { lightsAt } from '../../world/observe.js';
import { takeRecord, DEG } from '../data.js';
import * as M from '../../machine/model.js';

const SIGMA = 0.25 * DEG;
const ARCHIVE = [0, 40], SEASON = 30, PER_TURN = 12;
const ids = () => lightsAt(0).map((l) => l.id);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const still = (G) => !(G.frame.kind === 'pin' && G.frame.id === 'hearth') && median(Object.values(G.stats)) < 1 * DEG;
const carries = (G, id) => G.machine.spokes.some((s) => s.carries === id);
const wheelFor = (m, id) => { const s = m.spokes.find((x) => x.carries === id); return s ? M.wheelOf(m, s.wheel) : null; };

export default {
  id: 'one', numeral: 'I', title: 'The Fixed and the Wandering',
  who: 'The Keeper of the Log. The naked eye: a quarter of a degree at best.',
  sigma: SIGMA, speed: 0.6, buildsCanon: true,
  rivalName: 'The almanac', rivalShort: 'Almanac',

  intro: [
    'For two hundred years the settlement has kept a log of the sky: twelve bearings to every turn of the clock, each light\'s direction counted from <b>Hearth</b>, the great light, the way the founders counted.',
    'The founders also left an almanac. It says that Hearth goes round once with every turn of the clock and comes back to the same lights each time. That was true enough once. This year Hearth stood among the wrong lights at the stroke of the turn, and everybody saw it.',
    'You have been made Keeper of the Log. Nobody has asked you to mend the almanac. But the last forty turns of the log are on the table in front of you, and they have never been read by anyone who doubted it.',
  ],
  kitText: 'On the table: forty turns of the log, and one wheel.',
  brief: [
    'The ring is the sky tonight. The chart is the same sky across forty turns of the clock.',
    'By custom every bearing is counted from Hearth. Counted that way, nothing in the sky keeps still.',
  ],

  kit: {
    wheel: true, arm: false, post: false, eye: false, nest: false, defaultPeriod: 1,
    // the computers will settle decimals, but only once a hand has brought the wheel near
    trueUp: (G) => G.done.round || (G.fit.per.hearth ?? 9) < 8 * DEG,
  },

  load() {
    const lights = lightsAt(0);
    const rec = takeRecord({ ids: ids(), from: ARCHIVE[0], to: ARCHIVE[1], perTurn: PER_TURN, sigma: SIGMA, salt: 1 });
    return {
      rec, names: Object.fromEntries(lights.map((l) => [l.id, l.name])),
      frame: { kind: 'pin', id: 'hearth' }, tref: 20, t0: 0,
    };
  },
  season(k) {
    const from = ARCHIVE[1] + SEASON * k + 1 / PER_TURN;
    return takeRecord({ ids: ids(), from, to: ARCHIVE[1] + SEASON * (k + 1), perTurn: PER_TURN, sigma: SIGMA, salt: 1 });
  },

  // the almanac as a machine: one wheel, one turn of the clock exactly, set at the founding
  rival(G) {
    if (!still(G) || !G.done.wanderers) return null;
    const tr = G.byId.hearth;
    let sx = 0, sy = 0;
    for (let k = 0; k < PER_TURN; k++) { const a = tr.y[k] - 2 * Math.PI * tr.t[k]; sx += Math.cos(a); sy += Math.sin(a); }
    const m = M.emptyMachine(0);
    const { spoke } = M.addWheel(m, 'origin', 1, 1, Math.atan2(sy, sx));
    M.hang(m, spoke.id, 'hearth');
    return m;
  },

  boardHint(G) {
    if (!G.done.frame) return 'Double-click a light on the ring to count bearings from it.';
    if (!G.done.canon) return 'Lights that keep their places are entered as fixed, in the list on the left.';
    if (!G.done.wanderers) return 'Select a light and choose Follow above the chart to see how it strays.';
    if (!G.done.machine) return G.machine.spokes.length ? 'Drag Hearth from the ring onto the tip of the arm.' : 'Choose Wheel, then click the eye.';
    return '';
  },

  objectives: [
    {
      id: 'frame', short: 'the sky stands still',
      text: 'Find a light to count bearings from that makes the sky stand still.',
      how: 'Select a light and choose <i>Count from this</i>, or double-click it on the ring. Press play and watch.',
      hints: [
        'Counted from Hearth, everything streams round together. Twenty lights moving as one is one motion, not twenty.',
        'Try several lights. Counted from most of them, nearly everything stands still. Counted from a few, everything sways.',
      ],
      check: still,
    },
    {
      id: 'canon', short: 'the canon',
      text: 'Enter at least ten lights that keep their places as <i>fixed</i>, and count from them all together.',
      how: 'Click <i>fixed</i> beside a light to enter it; click again to take it back. Once a few are entered, the rest that stray as little can be entered at a stroke. Then choose <i>Count from the canon</i>, at the top of the list: bearings are counted from the whole catalogue at once, which steadies the hand.',
      hints: [
        'The Strays column says how far each light moves from its own mean place. The eye itself errs by about a quarter of a degree.',
        'If a light you entered as fixed strays more than the others once you count from the canon, it does not belong there, and it is dragging the rest.',
      ],
      check: (G) => {
        const fx = Object.keys(G.tags).filter((id) => G.tags[id] === 'fixed');
        return G.frame.kind === 'canon' && fx.length >= 10 && fx.every((id) => G.stats[id] < 0.75 * DEG);
      },
    },
    {
      id: 'wanderers', short: 'the wanderers named',
      text: 'Mark every light that does not keep its place.',
      how: 'Click <i>wanders</i> beside a light. Click the Strays heading to put the list in order. The eye errs by about a quarter of a degree; a light that strays several times that is not keeping its place. Some wander only a little: select one and use <i>Follow</i> above the chart to look closely.',
      hints: [
        'A light that strays four or five times the eye\'s error is not keeping its place, however slowly it goes.',
        'There are five.',
      ],
      check: (G) => still(G) && Object.keys(G.stats).every((id) => G.stats[id] < 1 * DEG || G.tags[id] === 'wander'),
    },
    {
      id: 'machine', short: 'a wheel for Hearth',
      text: 'Build a machine that carries Hearth round the eye.',
      how: 'Choose <i>Wheel</i> on the board and click the eye. Then drag Hearth from the ring onto the tip of the arm, or select the arm and choose Hearth under <i>Carries</i>. The almanac\'s own wheel is on the board too, in red: choose <i>Almanac</i> above the board to look at it.',
      hints: ['A wheel is a pivot, an arm, and a time to go round. Whatever hangs on the tip of the arm is where the machine says that light is.'],
      check: (G) => carries(G, 'hearth'),
    },
    {
      id: 'round', short: 'the round',
      text: 'Find how long Hearth really takes to go round. Bring what is left over under 2°.',
      how: 'The strip under the chart shows how far Hearth is from where your wheel puts it. A slope there means the wheel turns too fast or too slow. Select the arm, and drag <i>One turn in</i> sideways until the strip lies flat along the middle line.',
      hints: [
        'Drag the number sideways, slowly. Hold Alt for a finer hand, Shift for a coarser one.',
        'A flat strip that sits above or below the middle line has the right time and the wrong setting: drag the tip of the arm round, or change <i>At turn 20</i>, until it lies on the line.',
        'Once the wheel is near, <i>True up</i> at the bottom of the page will settle the last decimals for you.',
      ],
      check: (G) => (G.fit.per.hearth ?? 9) < 2 * DEG,
    },
    {
      id: 'trial', short: 'the trial',
      text: 'Stand trial against the almanac.',
      how: 'Your wheel and the almanac each say where Hearth will be for the next thirty turns. Then the turns are lived, and the log decides.',
      check: (G) => G.finished,
    },
  ],

  trial: {
    title: 'Thirty turns of Hearth',
    targets: () => ['hearth'],
    tol: 2.5 * DEG,
    ready: (G) => carries(G, 'hearth') && still(G),
    notReady: 'The machine must carry Hearth before it can be tried.',
    won: (t) => `Your wheel kept Hearth to within ${(t.rows[0].mine / DEG).toFixed(1)}° for thirty turns. The almanac missed by ${(t.rows[0].rival / DEG).toFixed(0)}°.`,
    lost: (t) => `Your wheel lost Hearth by ${(t.rows[0].mine / DEG).toFixed(1)}°.`,
  },

  outro(G) {
    const w = wheelFor(G.machine, 'hearth');
    const n = Object.keys(G.canon?.places || {}).length;
    const wand = Object.keys(G.tags).filter((id) => G.tags[id] === 'wander' && id !== 'hearth').map((id) => G.names[id]);
    return {
      title: 'The round is not the turn',
      text: [
        'The founders built a clock to keep time with Hearth, and it very nearly does. Two hundred years of "very nearly" is how Hearth came to stand among the wrong lights.',
        'The settlement will go on living by the clock. But the log will be kept by the round from now on, and by lights that hold still.',
      ],
      won: [
        `<b>The canon.</b> ${n} lights that keep their places, and the habit of counting bearings from all of them at once.`,
        `<b>The round.</b> Hearth goes round the eye once in ${w ? Math.abs(w.period).toFixed(4) : '?'} turns of the clock.`,
        `<b>The wanderers.</b> ${wand.join(', ') || 'Some lights'}: not fixed, and not yet accounted for.`,
      ],
      open: [
        'What your wheel leaves over for Hearth is three times the tremble of the eye, and it is not chance. Scroll on the strip until it shows only a few turns: Hearth runs ahead of the wheel and falls behind it by about a degree, over and over, quicker than the clock turns. The wheel has the time right and something else wrong.',
      ],
    };
  },

  legacy(G) {
    const w = wheelFor(G.machine, 'hearth');
    return { canon: G.canon, tags: { ...G.tags }, hues: { ...G.hues }, round: w ? Math.abs(w.period) : null };
  },
};
