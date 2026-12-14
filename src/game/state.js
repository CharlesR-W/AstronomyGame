// The game's state and every action that changes it.  The UI reads G and calls
// act.*; nothing else writes to G.

import { inFrame, makeCanon, wander, concat, wrap, frameAngles, pace, DEG } from './data.js';
import * as M from '../machine/model.js';
import { misfit, trueUp } from '../machine/fit.js';

const TAU = 2 * Math.PI;
const SAVE_KEY = 'longwatch.v1';

export const G = {
  ch: null,            // chapter definition
  rec: null,           // the archive, as written down
  frame: null,         // how bearings are counted
  canon: null,         // the catalogue of lights taken as fixed, once there is one
  tracks: [], byId: {}, stats: {}, bright: {}, names: {},
  tags: {}, hues: {},  // the keeper's marks: 'fixed' | 'wander'
  machine: null, rival: null, fit: null, rivalFit: null,
  sel: { light: null, part: null },   // part: { kind: 'origin' | 'spoke' | 'wheel', id }
  hover: null,
  t: 0, playing: false, span: [0, 1],
  view: { who: 'mine', centre: 'eye', scale: null, lens: 'all', compare: true, x: null },
  tool: null, tab: 'lights',
  done: {}, hints: {}, seasons: 0, trial: null, finished: false,
  legacy: {},
  undo: [],
  version: 0,          // bumps whenever the data or a machine changes (chart cache key)
};

const listeners = [];
export function onChange(fn) { listeners.push(fn); }
// kind: 'time' (only the clock moved), 'view', or 'all'
export function touch(kind = 'all') {
  if (kind === 'all') G.version++;
  for (const fn of listeners) fn(kind);
}

let toastFn = () => {};
export function onToast(fn) { toastFn = fn; }
export const toast = (s) => toastFn(s);

// ---- saving ----------------------------------------------------------------

let store = { chapters: {}, legacy: {}, current: null };
try { store = { ...store, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { /* no storage: play without saving */ }
let saveTimer = null;
function save() {
  if (!G.ch) return;
  store.current = G.ch.id;
  store.legacy = G.legacy;
  store.chapters[G.ch.id] = {
    tags: G.tags, hues: G.hues, frame: G.frame, canon: G.canon, machine: G.machine,
    done: G.done, hints: G.hints, seasons: G.seasons, finished: G.finished, tries: G.tries, sawRival: G.sawRival,
  };
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(store)); } catch { /* full or absent */ } }, 300);
}
export const saved = () => store;
export function wipe() { store = { chapters: {}, legacy: {}, current: null }; try { localStorage.removeItem(SAVE_KEY); } catch { /* */ } }

// ---- derived things --------------------------------------------------------

function circMean(a) {
  let sx = 0, sy = 0;
  for (const v of a) { if (Number.isNaN(v)) continue; sx += Math.cos(v); sy += Math.sin(v); }
  return Math.atan2(sy, sx);
}

function rebuild() {
  G.tracks = inFrame(G.rec, G.frame);
  G.byId = Object.fromEntries(G.tracks.map((tr) => [tr.id, tr]));
  G.stats = Object.fromEntries(G.tracks.map((tr) => [tr.id, wander(tr)]));
  G.span = [G.rec.t[0], G.rec.t[G.rec.t.length - 1]];
  const mean = {};
  for (const tr of G.tracks) { let s = 0, n = 0; for (const v of tr.inten) if (!Number.isNaN(v)) { s += v; n++; } mean[tr.id] = n ? s / n : 0; }
  const logs = Object.values(mean).filter((v) => v > 0).map(Math.log);
  const lo = Math.min(...logs), hi = Math.max(...logs);
  G.bright = Object.fromEntries(Object.entries(mean).map(([id, v]) => [id, v > 0 ? (Math.log(v) - lo) / (hi - lo || 1) : 0]));
  G.rival = G.ch.rival ? G.ch.rival(G) : null;
  refit();
}

function refit() {
  G.fit = misfit(G.machine, G.tracks);
  G.rivalFit = G.rival ? misfit(G.rival, G.tracks) : null;
  checkObjectives();
}

function checkObjectives() {
  if (!G.ch || G.live) return;   // a step is earned where the hand comes to rest, not on the way past
  for (const o of G.ch.objectives) {
    if (G.done[o.id]) continue;
    let ok = false;
    try { ok = !!o.check(G); } catch { ok = false; }
    if (ok) { G.done[o.id] = true; if (!loading) toast(`Done: ${o.short || o.text}`); }
  }
}

export const currentObjective = () => G.ch.objectives.find((o) => !G.done[o.id]) || null;

// the bearing a track shows at any time, turning steadily between readings
export function obsAt(tr, t) {
  const T = tr.t, n = T.length;
  if (!n || t < T[0] - 1e-9 || t > T[n - 1] + 1e-9) return NaN;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (T[mid] <= t) lo = mid; else hi = mid; }
  const a = tr.y[lo], b = tr.y[hi];
  if (Number.isNaN(a) || Number.isNaN(b)) {
    // a light not seen at this reading is shown only close to one where it was
    const near = t - T[lo] < T[hi] - t ? a : b;
    return near;
  }
  const f = hi === lo ? 0 : (t - T[lo]) / (T[hi] - T[lo]);
  return a + wrap(b - a) * f;
}

export const carried = (m = G.machine) => m.spokes.filter((s) => s.carries).map((s) => s.carries);
export const shownMachine = () => (G.view.who === 'rival' && G.rival ? G.rival : G.machine);
export const lightColor = (id) => (G.tags[id] === 'wander' ? HUES[(G.hues[id] ?? 0) % HUES.length] : G.tags[id] === 'fixed' ? '#8f98b8' : '#ebe4d2');
export const HUES = ['#ffd98a', '#9fd4ff', '#c9a9ff', '#8fe3b4', '#ffab91', '#f3a2d8', '#b8e27a'];

// ---- chapters --------------------------------------------------------------

let loading = false;
export function loadChapter(def, { fresh = false } = {}) {
  loading = true;
  const sv = fresh ? null : store.chapters[def.id];
  G.ch = def;
  G.legacy = store.legacy || {};
  const init = def.load(G);
  G.rec = init.rec;
  G.names = init.names;
  G.canon = sv?.canon ?? init.canon ?? null;
  G.frame = sv?.frame ?? init.frame;
  G.tags = sv?.tags ?? { ...(init.tags || {}) };
  G.hues = sv?.hues ?? { ...(init.hues || {}) };
  G.machine = sv?.machine ?? init.machine ?? M.emptyMachine(init.tref);
  G.done = sv?.done ?? {};
  G.hints = sv?.hints ?? {};
  G.seasons = 0;
  G.tries = sv?.tries ?? 0;
  G.sawRival = sv?.sawRival ?? false;
  G.finished = sv?.finished ?? false;
  G.trial = null;
  G.sel = { light: null, part: null };
  G.tool = null; G.tab = 'lights'; G.undo = [];
  G.view = { who: 'mine', centre: 'eye', scale: null, lens: 'all', compare: true, x: null };
  // seasons already spent on earlier attempts are part of the archive
  for (let k = 0; k < (sv?.seasons ?? 0); k++) { G.rec = concat(G.rec, def.season(k, G)); G.seasons++; }
  G.t = Math.max(G.rec.t[0], init.t0 ?? G.rec.t[0]);
  G.playing = false;
  rebuild();
  loading = false;
  save();
  touch();
}

// ---- actions ---------------------------------------------------------------

function snapshot() { G.undo.push(JSON.stringify(G.machine)); if (G.undo.length > 80) G.undo.shift(); }
function changed() { refit(); save(); touch(); }
const editable = () => G.view.who === 'mine';

function setFrame(frame) {
  const before = frameAngles(G.rec, G.frame), after = frameAngles(G.rec, frame);
  const d = new Float64Array(before.length);
  for (let k = 0; k < d.length; k++) d[k] = before[k] - after[k];
  const delta = circMean(d);
  for (const w of G.machine.wheels) w.phase = wrap(w.phase + delta);
  G.frame = frame;
  rebuild(); save(); touch();
}

function nextHue() {
  const used = new Set(Object.values(G.hues));
  for (let i = 0; i < HUES.length; i++) if (!used.has(i)) return i;
  return Object.keys(G.hues).length;
}

export const act = {
  selectLight(id) { G.sel.light = id; if (id) G.tab = 'lights'; checkObjectives(); touch('view'); },
  selectPart(part) {
    G.sel.part = part;
    if (part) {
      G.tab = 'machine';
      // choosing a part that carries a light also turns the chart and the strip to that light
      const m = G.view.who === 'rival' && G.rival ? G.rival : G.machine;
      const s = part.kind === 'spoke' ? M.spokeOf(m, part.id) : part.kind === 'wheel' ? M.spokesOn(m, part.id).find((x) => x.carries) : null;
      if (s?.carries && G.byId[s.carries]) G.sel.light = s.carries;
    }
    touch('view');
  },
  hover(h) { if (JSON.stringify(h) !== JSON.stringify(G.hover)) { G.hover = h; touch('view'); } },
  setTab(tab) { G.tab = tab; touch('view'); },
  setTool(tool) { G.tool = G.tool === tool ? null : tool; touch('view'); },
  setView(patch) { Object.assign(G.view, patch); if (patch.who === 'rival') G.sawRival = true; checkObjectives(); if ('who' in patch) save(); touch('view'); },
  setTime(t) { G.t = Math.max(G.span[0], Math.min(G.span[1], t)); touch('time'); },
  togglePlay() { G.playing = !G.playing; if (G.playing && G.t >= G.span[1] - 1e-6) G.t = G.span[0]; touch('view'); },
  grab() { G.live = true; },
  release() { if (!G.live) return; G.live = false; checkObjectives(); save(); touch('view'); },
  hint(id) { G.hints[id] = (G.hints[id] || 0) + 1; save(); touch('view'); },

  pin(id) { setFrame({ kind: 'pin', id }); },
  useCanon() {
    if (G.ch.buildsCanon) {
      const ids = Object.keys(G.tags).filter((id) => G.tags[id] === 'fixed');
      if (ids.length < 3) { toast('Mark at least three lights as fixed first.'); return; }
      const prime = G.frame.kind === 'pin' && ids.includes(G.frame.id) ? G.frame.id : (G.canon && ids.includes(G.canon.prime) ? G.canon.prime : ids[0]);
      G.canon = makeCanon(G.rec, ids, prime);
    }
    if (G.canon) setFrame(G.canon);
  },
  tag(id, tag) {
    if (G.tags[id] === tag) delete G.tags[id]; else G.tags[id] = tag;
    if (G.tags[id] === 'wander' && G.hues[id] === undefined) G.hues[id] = nextHue();
    if (G.ch.buildsCanon && G.frame.kind === 'canon') {
      const ids = Object.keys(G.tags).filter((x) => G.tags[x] === 'fixed');
      if (ids.length >= 3) { G.canon = makeCanon(G.rec, ids, ids.includes(G.canon.prime) ? G.canon.prime : ids[0]); G.frame = G.canon; rebuild(); }
    }
    refit(); save(); touch();
  },

  // -- building --
  addWheel(pivot, r, theta, period) {
    if (!editable()) return null;
    snapshot();
    const P = period ?? G.ch.kit.defaultPeriod ?? 1;
    const { wheel, spoke } = M.addWheel(G.machine, pivot, P, r, 0);
    if (period === undefined && G.ch.kit.pace) wheel.fresh = true;   // takes its pace from the first light hung on it
    wheel.phase = wrap(theta - (TAU * (G.t - G.machine.tref)) / P);
    G.sel.part = { kind: 'spoke', id: spoke.id }; G.tab = 'machine'; G.tool = null;
    changed();
    return spoke;
  },
  addArm(wheelId, r, theta) {
    if (!editable()) return null;
    snapshot();
    const w = M.wheelOf(G.machine, wheelId);
    const base = w.phase + (w.period ? (TAU * (G.t - G.machine.tref)) / w.period : 0);
    const s = M.addSpoke(G.machine, wheelId, r, wrap(theta - base));
    G.sel.part = { kind: 'spoke', id: s.id }; G.tab = 'machine'; G.tool = null;
    changed();
    return s;
  },
  addPost(r, theta) { return act.addArm('ground', r, theta); },
  moveTip(spokeId, r, theta, { first = false } = {}) {
    if (!editable()) return;
    if (first) snapshot();
    const m = G.machine, s = M.spokeOf(m, spokeId), w = M.wheelOf(m, s.wheel);
    const now = w.phase + (w.period ? (TAU * (G.t - m.tref)) / w.period : 0) + s.angle;
    const da = wrap(theta - now);
    if (M.isLeadSpoke(m, s)) {
      w.phase = wrap(w.phase + da);
      for (const o of M.spokesOn(m, w.id)) if (o !== s) o.angle = wrap(o.angle - da);
    } else s.angle = wrap(s.angle + da);
    if (!m.locks[`${s.id}.r`]) s.r = Math.max(1e-3, r);
    changed();
  },
  hang(spokeId, what) {
    if (!editable()) return;
    snapshot();
    const s = M.spokeOf(G.machine, spokeId);
    if (what === null) { if (G.machine.eye === spokeId) G.machine.eye = 'origin'; s.carries = null; } else M.hang(G.machine, spokeId, what);
    const w = M.wheelOf(G.machine, s.wheel);
    if (w.fresh && what && what !== 'eye' && G.byId[what] && M.isLeadSpoke(G.machine, s)) {
      const P = pace(G.byId[what]);
      if (P) {
        w.period = P;
        const T = G.byId[what].t, a = obsAt(G.byId[what], Math.max(T[0], Math.min(T[T.length - 1], G.t)));
        const tNow = Math.max(T[0], Math.min(T[T.length - 1], G.t));
        if (!Number.isNaN(a) && (w.pivot === G.machine.eye || (w.pivot === 'origin' && G.machine.eye === 'origin'))) w.phase = wrap(a - (TAU * (tNow - G.machine.tref)) / P);
        toast(`The wheel takes ${G.names[what]}'s mean pace: once round in ${Math.abs(P) >= 1000 ? Math.round(Math.abs(P)) : Math.abs(P).toPrecision(3)} turns.`);
      }
      delete w.fresh;
    } else if (what && what !== 'eye' && G.byId[what] && w.period && M.isLeadSpoke(G.machine, s) && M.spokesOn(G.machine, w.id).length === 1
      && (w.pivot === G.machine.eye || (w.pivot === 'origin' && G.machine.eye === 'origin'))) {
      // a lone arm about the eye is set to where its light stood at the middle of the
      // record, so that a wrong time shows as a slope about the middle line
      const T = G.byId[what].t, tr = Math.max(T[0], Math.min(T[T.length - 1], G.machine.tref));
      const a = obsAt(G.byId[what], tr);
      if (!Number.isNaN(a)) w.phase = wrap(a - s.angle - (TAU * (tr - G.machine.tref)) / w.period);
    }
    changed();
  },
  eyeHome() { if (!editable()) return; snapshot(); G.machine.eye = 'origin'; changed(); },
  remove(part) {
    if (!editable() || !part) return;
    snapshot();
    if (part.kind === 'spoke') M.removeSpoke(G.machine, part.id);
    if (part.kind === 'wheel') M.removeWheel(G.machine, part.id);
    G.sel.part = null;
    changed();
  },
  setKnob(key, v, { first = false } = {}) {
    if (!editable()) return;
    if (first) snapshot();
    const k = M.knobs(G.machine).find((x) => x.key === key);
    if (!k || !Number.isFinite(v)) return;
    if (k.kind === 'period') delete M.wheelOf(G.machine, k.part).fresh;
    k.set(k.kind === 'angle' ? wrap(v) : v);
    changed();
  },
  toggleLock(key) { if (G.machine.locks[key]) delete G.machine.locks[key]; else G.machine.locks[key] = true; save(); touch('view'); },
  undo() { const s = G.undo.pop(); if (!s) return; G.machine = JSON.parse(s); G.sel.part = null; changed(); },
  clearMachine() { snapshot(); G.machine = M.emptyMachine(G.machine.tref); G.sel.part = null; changed(); },
  trueUp() {
    if (!editable()) return;
    const ids = carried();
    if (!ids.length) { toast('The machine carries no lights yet.'); return; }
    snapshot();
    const before = G.fit.rms;
    const was = Object.fromEntries(G.machine.wheels.map((w) => [w.id, w.period]));
    let res = trueUp(G.machine, G.tracks);
    // An eye hung on the wrong side of its wheel settles into a poor fit that no
    // small change mends.  Try it turned half round as well, and keep the better.
    if (res.ok && G.machine.eye !== 'origin') {
      const alt = M.clone(G.machine), s = M.spokeOf(alt, alt.eye), w = M.wheelOf(alt, s.wheel);
      if (M.isLeadSpoke(alt, s)) { w.phase = wrap(w.phase + Math.PI); for (const o of M.spokesOn(alt, w.id)) if (o !== s) o.angle = wrap(o.angle - Math.PI); } else s.angle = wrap(s.angle + Math.PI);
      const r2 = trueUp(alt, G.tracks);
      if (r2.ok && misfit(alt, G.tracks).rms < 0.6 * misfit(G.machine, G.tracks).rms) { G.machine = alt; res = r2; }
    }
    if (!res.ok) { G.undo.pop(); toast(res.reason === 'too few readings' ? 'Too few readings to settle that many numbers.' : 'Every number is locked.'); return; }
    G.trued = (G.trued || 0) + 1;
    changed();
    // a wheel whose time was moved a long way is named, so that it is not moved unseen
    const turns = (P) => (Math.abs(P) >= 100 ? Math.round(Math.abs(P)) : +Math.abs(P).toPrecision(3));
    const moved = G.machine.wheels.filter((w) => w.period && was[w.id] && Math.abs(Math.log(Math.abs(w.period / was[w.id]))) > 0.14).map((w) => {
      const s = M.spokesOn(G.machine, w.id).find((x) => x.carries);
      return `${s ? `${G.names[s.carries]}'s wheel` : 'a wheel'} from ${turns(was[w.id])} to ${turns(w.period)} turns`;
    });
    toast(`Trued up: misfit ${fmtDeg(before)} to ${fmtDeg(G.fit.rms)}${moved.length ? `. It moved ${moved.join(', and ')}.` : ''}`);
  },

  // -- the trial --
  commit() {
    const ch = G.ch, tr = ch.trial;
    const season = ch.season(G.seasons, G);
    const tracks = inFrame(season, G.frame);
    const targets = tr.targets(G);
    const rival = ch.rival ? ch.rival(G, { forTrial: true }) : null;
    const mine = misfit(G.machine, tracks), theirs = rival ? misfit(rival, tracks) : { per: {} };
    const rows = targets.map((id) => {
      const a = mine.per[id], b = theirs.per[id];
      const tol = typeof tr.tol === 'function' ? tr.tol(id, G) : tr.tol;
      const okA = a <= tol, okB = b <= tol;
      const verdict = a === undefined ? 'none' : okA && okB ? 'tie' : okA ? 'win' : 'miss';
      return { id, mine: a, rival: b, tol, verdict };
    });
    const passed = rows.every((r) => r.verdict === 'win' || r.verdict === 'tie');
    G.tries++;
    G.trial = { season, tracks, rows, passed, rival, machine: M.clone(G.machine), attempt: G.tries, from: season.t[0], to: season.t[season.t.length - 1] };
    G.playing = false;
    touch('view');
  },
  // the season has been seen: it joins the archive, win or lose
  closeTrial() {
    const tr = G.trial; if (!tr) return;
    G.rec = concat(G.rec, tr.season); G.seasons++;
    G.trial = null;
    if (tr.passed && !G.finished) { G.finished = true; Object.assign(G.legacy, G.ch.legacy ? G.ch.legacy(G) : {}); G.done.trial = true; G.justFinished = true; }
    rebuild(); save(); touch();
  },
};

export const fmtDeg = (rad, digits) => {
  if (rad === undefined || Number.isNaN(rad)) return '--';
  const d = Math.abs(rad) / DEG;
  return `${d.toFixed(digits ?? (d >= 10 ? 1 : 2))}°`;
};
