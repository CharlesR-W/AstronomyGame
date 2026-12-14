// Boot: pick a chapter, build the page, run the clock.

import { G, act, onChange, onToast, loadChapter, saved, wipe, obsAt } from './game/state.js';
import { initBoard } from './ui/board.js';
import { initChart } from './ui/chart.js';
import { initPanels, initToast } from './ui/panels.js';
import * as M from './machine/model.js';
import one from './game/chapters/one.js';
import two from './game/chapters/two.js';
import three from './game/chapters/three.js';
import { pace } from './game/data.js';

const CHAPTERS = [one, two, three];
const $ = (s) => document.querySelector(s);
const byId = (id) => CHAPTERS.find((c) => c.id === id);
const nextOf = () => CHAPTERS[CHAPTERS.indexOf(G.ch) + 1] || null;

const board = initBoard($('#board'));
const chart = initChart($('#chart'), $('#resid'), $('#chart-head'), $('#resid-head'));
onToast(initToast());

function go(id, opts) {
  loadChapter(byId(id) || CHAPTERS[0], opts);
  if (!G.hints._intro) panels.showIntro();
}

const panels = initPanels({
  chapters: () => CHAPTERS,
  go,
  next: nextOf,
  goNext: () => { const n = nextOf(); if (n) go(n.id); },
  wipe: () => { wipe(); go(CHAPTERS[0].id, { fresh: true }); },
  // a new wheel from the inspector: its arm points at the chosen light, if there is one
  addWheelAt(pivot) {
    const g = board.geo();
    const tr = G.sel.light ? G.byId[G.sel.light] : null;
    const a = tr ? obsAt(tr, G.t) : NaN;
    const P = tr && G.ch.kit.pace ? pace(tr) : null;
    act.addWheel(pivot, (0.3 * g.Rp) / g.s, Number.isNaN(a) ? Math.PI / 2 : a, P ?? undefined);
  },
  addArmOn(wheelId) {
    const lead = M.spokesOn(G.machine, wheelId)[0];
    const w = M.wheelOf(G.machine, wheelId);
    const base = w.phase + (w.period ? (2 * Math.PI * (G.t - G.machine.tref)) / w.period : 0);
    act.addArm(wheelId, lead.r, base + Math.PI);
  },
});

const RANK = { time: 1, view: 2, all: 3 };
let dirty = 'all';
onChange((kind) => { if (RANK[kind] > (RANK[dirty] || 0)) dirty = kind; });
window.addEventListener('resize', () => { dirty = 'all'; });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (G.playing && G.ch) {
    let t = G.t + dt * (G.ch.speed || 1);
    if (t > G.span[1]) t = G.span[0];
    G.t = t;
    if (!dirty) dirty = 'time';
  }
  if (!dirty && G.ch && board.moving()) dirty = 'time';
  if (dirty && G.ch) {
    const kind = dirty; dirty = null;
    board.draw(); chart.draw(); panels.render(kind);
  }
  requestAnimationFrame(frame);
}

const q = new URLSearchParams(location.search);
if (q.has('reset')) wipe();
go(q.get('ch') || saved().current || CHAPTERS[0].id, { fresh: q.has('fresh') });
document.fonts?.ready.then(() => { dirty = 'all'; });
requestAnimationFrame(frame);

// for the solver bots and the screenshot script
window.game = { G, act, M, go, board, chapters: CHAPTERS };
