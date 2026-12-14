// Everything on the page that is not a canvas: the brief, the lists, the
// inspector, the transport, and the cards that open over the board.

import { G, act, touch, currentObjective, carried, fmtDeg, lightColor, saved } from '../game/state.js';
import * as M from '../machine/model.js';
import { C, fit, rgba } from './canvas.js';
import { drawTrial } from './chart.js';

const $ = (s) => document.querySelector(s);
const DEG = Math.PI / 180;
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const ICON = {
  wheel: '<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M7 7L11 4" stroke="currentColor" stroke-width="1.3"/><circle cx="7" cy="7" r="1.2" fill="currentColor"/></svg>',
  arm: '<svg viewBox="0 0 14 14"><path d="M2.5 11.5L11 3" stroke="currentColor" stroke-width="1.4"/><circle cx="11" cy="3" r="1.8" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',
  post: '<svg viewBox="0 0 14 14"><path d="M2.5 11.5L11 3" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="11" cy="3" r="1.8" fill="currentColor"/></svg>',
  undo: '<svg viewBox="0 0 14 14"><path d="M5 3L2 6l3 3M2 6h6a4 4 0 010 8" fill="none" stroke="currentColor" stroke-width="1.3" transform="translate(0 -1.5)"/></svg>',
  play: '<svg viewBox="0 0 12 12"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 12 12"><path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" fill="currentColor"/></svg>',
};

let byStrays = false;      // the lights list in order of straying, most first
let scrubbing = null;      // a number being dragged: the drawer is left alone meanwhile
let hooks = {};

export function initPanels(h) {
  hooks = h;
  wire();
  return { render, showIntro, showChapters };
}

// ---- rendering ---------------------------------------------------------------

function render(kind) {
  if (kind === 'time') { clock(); drawScrub(); return; }
  top(); brief(); if (!scrubbing) drawer(); tools(); bottom(); cards();
}

function top() {
  const ch = G.ch;
  $('#chapter-tag').innerHTML = `<b>${ch.numeral}</b>${esc(ch.title)}`;
  const f = G.frame;
  $('#frame-tag').innerHTML = f.kind === 'pin'
    ? `Bearings counted from <b>${esc(G.names[f.id])}</b>`
    : `Bearings counted from <b>the canon</b> (${Object.keys(f.places).length} lights)`;
}

function brief() {
  const ch = G.ch, cur = currentObjective();
  // the chapter's opening words stay until the first step is done; after that the column belongs to the work
  let h = '';
  if (cur === ch.objectives[0]) h += `<h2>${esc(ch.title)}</h2><div class="who">${esc(ch.who)}</div>` + (typeof ch.brief === 'function' ? ch.brief(G) : ch.brief).map((p) => `<p>${p}</p>`).join('');
  h += '<div class="obj-title">The work</div>';
  const later = ch.objectives.filter((o) => !G.done[o.id] && o !== cur).length;
  for (const o of ch.objectives) {
    const done = G.done[o.id], now = o === cur;
    if (!done && !now) continue;   // what comes after is not spelled out ahead of time
    h += `<div class="obj ${done ? 'done' : now ? 'now' : ''}"><div class="box"></div><div class="txt">${done ? esc(o.short || o.text) : o.text}</div>`;
    if (now) {
      const n = G.hints[o.id] || 0, how = G.hints[`how:${o.id}`];
      if (o.how && how) h += `<div class="how">${o.how}</div>`;
      // what the step asks, measure by measure, as the machine now stands
      if (o.parts) for (const p of o.parts(G)) h += `<div class="crit ${p.ok ? 'ok' : ''}"><span>${p.ok ? '●' : '○'} ${p.label}</span><span class="num">${p.value}</span></div>`;
      for (let i = 0; i < Math.min(n, o.hints?.length || 0); i++) h += `<div class="hinted">${o.hints[i]}</div>`;
      let links = o.how && !how ? `<span class="hint" data-hint="how:${o.id}">How</span>` : '';
      if (o.hints && n < o.hints.length) links += `<span class="hint" data-hint="${o.id}">${n ? 'Another hint' : 'A hint'}</span>`;
      if (links) h += `<div class="links">${links}</div>`;
    }
    h += '</div>';
  }
  if (later) h += `<div class="obj later"><div class="box"></div><div class="txt">${['', 'One more step', 'Two more steps', 'Three more steps', 'Four more steps', 'Five more steps'][later] || `${later} more steps`} after this.</div></div>`;
  const el = $('#brief');
  if (el._h !== h) { el.innerHTML = h; el._h = h; el.querySelector('.obj.now')?.scrollIntoView({ block: 'nearest' }); }
}

function knobRow(k, label) {
  const v = k.get();
  const txt = k.kind === 'angle' ? (v / DEG).toFixed(2) : k.kind === 'period' ? v.toPrecision(6) : v < 1e-6 ? '0' : v.toPrecision(5);
  const unit = k.kind === 'angle' ? '°' : k.kind === 'period' ? 'turns' : 'lengths';
  const locked = !!G.machine.locks[k.key];
  return `<div class="knob"><span class="k">${label}</span><div class="scrub" data-key="${k.key}" data-kind="${k.kind}"><span class="v">${txt}</span><span class="u">${unit}</span></div>
    <button class="lock ${locked ? 'on' : ''}" data-lock="${k.key}" title="${locked ? 'Held: truing up leaves this alone' : 'Free: truing up may change this'}">${locked ? '●' : '○'}</button></div>`;
}

function drawer() {
  for (const b of document.querySelectorAll('#drawer-tabs button')) b.classList.toggle('on', b.dataset.tab === G.tab);
  const el = $('#drawer-body');
  if (el._tab !== G.tab) { el._tab = G.tab; requestAnimationFrame(() => { el.scrollTop = 0; }); }
  let h = '';
  if (G.tab === 'lights') {
    const nfix = Object.values(G.tags).filter((t) => t === 'fixed').length;
    // everything above the rows keeps its height from the first moment, so a row never moves under the hand
    h += '<div class="pinned">';
    if (G.canon || G.ch.buildsCanon) {
      const can = G.canon || nfix >= 3;
      h += `<div class="row"><button class="chip ${G.frame.kind === 'canon' ? 'on' : ''}" data-act="canon" ${can ? '' : 'disabled'}>Count from the canon${G.ch.buildsCanon ? ` (${nfix} fixed${can ? '' : ', needs 3'})` : ''}</button></div>`;
    }
    h += `<div class="lt-head"><span></span><span>Light</span><span class="sort ${byStrays ? 'on' : ''}" data-act="sort" title="How far a light moves about its own mean place, counted the way bearings are now counted. Click to sort.">Strays ${byStrays ? '▾' : '▿'}</span><span>Mark</span></div></div>`;
    const key = byStrays ? (t) => (G.frame.kind === 'pin' && G.frame.id === t.id ? -1 : G.stats[t.id] ?? 0) : (t) => G.bright[t.id] ?? 0;
    const order = [...G.tracks].sort((a, b) => key(b) - key(a));
    for (const tr of order) {
      const id = tr.id, sel = G.sel.light === id, tag = G.tags[id];
      const zero = G.frame.kind === 'pin' && G.frame.id === id;
      h += `<div class="lt ${sel ? 'sel' : ''}" data-light="${id}"><span class="dot" style="background:${lightColor(id)};width:${5 + 6 * (G.bright[id] ?? 0)}px;height:${5 + 6 * (G.bright[id] ?? 0)}px"></span>
        <span class="nm">${esc(G.names[id])}</span><span class="st">${zero ? 'zero' : fmtDeg(G.stats[id])}</span>
        <span class="marks"><b class="${tag === 'fixed' ? 'fixed' : ''}" data-mark="fixed" data-id="${id}" title="Enter as fixed">fixed</b><b class="${tag === 'wander' ? 'wander' : ''}" data-mark="wander" data-id="${id}" title="Mark as a wanderer">wanders</b></span></div>`;
      if (sel) {
        const part = G.sel.part?.kind === 'spoke' ? G.sel.part.id : null;
        h += `<div class="lt-acts"><button class="chip ${zero ? 'on' : ''}" data-act="pin" data-id="${id}">Count from this</button>
          ${part ? `<button class="chip amber" data-act="hang" data-id="${id}">Hang on the chosen arm</button>` : ''}</div>`;
      }
    }
    // once a few are entered by hand, the rest that keep as still can be entered together
    const rest = G.ch.buildsCanon && nfix >= 2 && !G.done.canon ? G.tracks.filter((t) => !G.tags[t.id] && G.stats[t.id] < 1 * DEG).length : 0;
    if (rest) h += `<div class="row foot-pinned"><button class="chip" data-act="fix-rest">Enter the ${rest === 1 ? 'one other that strays' : `${rest} others that stray`} under 1° as fixed</button></div>`;
  } else {
    const m = G.machine, part = G.sel.part, mine = G.view.who === 'mine';
    const ks = M.knobs(m);
    const i0 = h.length;
    h += '<div class="insp">';
    if (!mine) h += `<div class="note" style="padding:6px 0">You are looking at ${esc(G.ch.rivalName)}'s machine. It cannot be changed.</div>`;
    else if (!part) h += `<div class="note" style="padding:6px 0">${m.spokes.length ? 'Click a part on the board to see its numbers.' : 'Nothing built yet.'}</div>`;
    else if (part.kind === 'origin') {
      h += `<h4>The ground</h4><div class="note" style="padding:0 0 6px">The one place in the machine that does not move. ${m.eye === 'origin' ? 'The eye rests here.' : 'The eye has been carried off it.'}</div>
        <div class="row">${G.ch.kit.wheel ? '<button class="chip amber" data-act="wheel-here" data-id="origin">+ Wheel here</button>' : ''}${m.eye !== 'origin' ? '<button class="chip" data-act="eye-home">Bring the eye back</button>' : ''}</div>`;
    } else if (part.kind === 'wheel') {
      const w = M.wheelOf(m, part.id);
      if (w) {
        h += `<h4>Wheel</h4>${knobRow(ks.find((k) => k.key === `${w.id}.period`), 'One turn in')}${knobRow(ks.find((k) => k.key === `${w.id}.phase`), `At turn ${Math.round(m.tref)}`)}
          <div class="row">${G.ch.kit.arm ? `<button class="chip amber" data-act="arm-on" data-id="${w.id}">+ Arm</button>` : ''}<button class="chip" data-act="reverse" data-id="${w.id}">Reverse</button><button class="chip" data-act="remove">Remove</button></div>`;
      }
    } else if (part.kind === 'spoke') {
      const s = M.spokeOf(m, part.id);
      if (s) {
        const w = M.wheelOf(m, s.wheel), post = w.period === null;
        h += `<h4>${post ? 'Post' : 'Arm'}${s.carries ? `: ${esc(G.names[s.carries])}` : m.eye === s.id ? ': the eye' : ''}</h4>`;
        h += knobRow(ks.find((k) => k.key === `${s.id}.r`), 'Length');
        const ka = ks.find((k) => k.key === `${s.id}.angle`);
        if (ka) h += knobRow(ka, post ? 'Bearing' : 'Set ahead');
        if (!post) h += `${knobRow(ks.find((k) => k.key === `${w.id}.period`), 'One turn in')}${M.isLeadSpoke(m, s) ? knobRow(ks.find((k) => k.key === `${w.id}.phase`), `At turn ${Math.round(m.tref)}`) : ''}`;
        const wand = G.tracks.map((t) => t.id).filter((id) => G.tags[id] === 'wander');
        h += `<div class="label" style="color:var(--dim);margin-top:8px">Carries</div><div class="row">`;
        for (const id of wand) h += `<button class="chip ${s.carries === id ? 'on' : ''}" data-act="carry" data-id="${id}">${esc(G.names[id])}</button>`;
        if (G.ch.kit.eye) h += `<button class="chip ${m.eye === s.id ? 'on' : ''}" data-act="carry" data-id="eye">The eye</button>`;
        if (!wand.length) h += '<span class="note" style="padding:0">Mark a light as a wanderer and it can be hung here.</span>';
        h += '</div><div class="note" style="padding:6px 0 0">○ free, ● held: <i>True up</i> leaves a held number alone.</div>';
        h += `<div class="row">${G.ch.kit.wheel && (G.ch.kit.nest ?? true) ? `<button class="chip amber" data-act="wheel-here" data-id="${s.id}">+ Wheel on this tip</button>` : ''}<button class="chip" data-act="remove">Remove</button></div>`;
      }
    }
    h += '</div>';
    const i1 = h.length;
    // the whole machine, part by part
    const show = mine ? m : G.rival;
    if (show && show.spokes.length) {
      h += '<div class="parts">';
      const line = (s, depth) => {
        const w = M.wheelOf(show, s.wheel);
        const what = s.carries ? G.names[s.carries] : show.eye === s.id ? 'the eye' : '';
        const fitv = s.carries ? (mine ? G.fit : G.rivalFit)?.per[s.carries] : undefined;
        const selc = mine && part?.kind === 'spoke' && part.id === s.id ? 'sel' : '';
        h += `<div class="part ${selc}" data-part="${s.id}" style="padding-left:${depth * 14}px"><span>${w.period === null ? 'Post' : `Arm, ${Math.abs(w.period).toPrecision(5)} turns`}${what ? ` → ${esc(what)}` : ''}</span><span class="num">${fitv !== undefined ? fmtDeg(fitv) : ''}</span></div>`;
        for (const cw of M.wheelsOn(show, s.id)) for (const cs of M.spokesOn(show, cw.id)) line(cs, depth + 1);
      };
      for (const w of show.wheels) if (w.pivot === 'origin') for (const s of M.spokesOn(show, w.id)) line(s, 0);
      const e = M.economy(show);
      h += `<div class="note" style="padding:8px 0 0">${e.wheels} ${e.wheels === 1 ? 'wheel' : 'wheels'}, ${e.spokes} ${e.spokes === 1 ? 'arm' : 'arms'}, ${e.numbers} numbers chosen</div></div>`;
    }
    h = h.slice(0, i0) + h.slice(i1) + h.slice(i0, i1);   // the list first, so that it never moves; the chosen part's numbers under it
  }
  if (el._h !== h) { el.innerHTML = h; el._h = h; }
}

function tools() {
  const k = G.ch.kit, mine = G.view.who === 'mine';
  const btn = (id, label) => `<button class="tool ${G.tool === id ? 'on' : ''}" data-tool="${id}" ${mine ? '' : 'disabled'}>${ICON[id]}${label}</button>`;
  let h = '';
  if (k.wheel) h += btn('wheel', 'Wheel');
  if (k.arm) h += btn('arm', 'Arm');
  if (k.post) h += btn('post', 'Post');
  h += `<button class="tool" data-tool="undo" ${G.undo.length && mine ? '' : 'disabled'}>${ICON.undo}Undo</button>`;
  const el = $('#board-tools');
  if (el._h !== h) { el.innerHTML = h; el._h = h; }

  let v = '';
  if (G.rival) v += `<div class="seg"><button data-who="mine" class="${mine ? 'on amber' : ''}">Yours</button><button data-who="rival" class="${mine ? '' : 'on rose'}">${esc(G.ch.rivalShort)}</button></div>`;
  if (G.machine.eye !== 'origin' || (G.rival && G.rival.eye !== 'origin')) v += `<div class="seg"><button data-centre="eye" class="${G.view.centre === 'eye' ? 'on' : ''}">From the eye</button><button data-centre="ground" class="${G.view.centre === 'ground' ? 'on' : ''}">From the ground</button></div>`;
  if (G.view.scale) v += '<div class="seg"><button data-fit="1">Fit</button></div>';
  const ev = $('#board-view');
  if (ev._h !== v) { ev.innerHTML = v; ev._h = v; }

  const hint = !mine ? `${G.ch.rivalName}'s machine.`
    : G.tool === 'wheel' ? 'Click where the wheel pivots: the eye, the ground, or the tip of an arm. Drag to set the arm.'
    : G.tool === 'arm' ? 'Click a wheel to give it another arm.'
    : G.tool === 'post' ? 'Click on the plan to stand a post there.'
    : (G.ch.boardHint?.(G) ?? '');
  const eh = $('#board-hint');
  if (eh._h !== hint) { eh.textContent = hint; eh._h = hint; }
}

function clock() { const el = $('#clock-v'); if (el) el.textContent = G.t.toFixed(2); }

function drawScrub() {
  const cv = $('#scrub'); if (!cv) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const [a, b] = G.span, X = (t) => 8 + ((t - a) / (b - a)) * (w - 16), y = h / 2;
  ctx.strokeStyle = rgba(C.bone, 0.3); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(w - 8, y); ctx.stroke();
  const step = (b - a) / 10 > 20 ? 50 : (b - a) / 10 > 4 ? 10 : (b - a) / 10 > 1.5 ? 5 : 1;
  ctx.font = `400 9px ${C.mono}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let t = Math.ceil(a / step) * step; t <= b + 1e-9; t += step) {
    ctx.strokeStyle = rgba(C.bone, 0.3); ctx.beginPath(); ctx.moveTo(X(t), y - 3); ctx.lineTo(X(t), y + 3); ctx.stroke();
    ctx.fillStyle = C.faint; ctx.fillText(String(t), X(t), y + 5);
  }
  ctx.strokeStyle = C.amber; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(X(G.t), y); ctx.stroke();
  ctx.fillStyle = C.bone; ctx.beginPath(); ctx.arc(X(G.t), y, 5, 0, 2 * Math.PI); ctx.fill();
}

function bottom() {
  const ch = G.ch;
  const tr = $('#transport');
  if (!tr._built) {
    tr.innerHTML = `<button class="play" id="btn-play"></button><div class="clock"><small>Turn</small><span id="clock-v"></span></div><canvas id="scrub"></canvas>`;
    tr._built = true;
    const cv = $('#scrub'); let down = false;
    const set = (e) => { const r = cv.getBoundingClientRect(); act.setTime(G.span[0] + ((e.clientX - r.left - 8) / (r.width - 16)) * (G.span[1] - G.span[0])); };
    cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); set(e); });
    cv.addEventListener('pointermove', (e) => { if (down) set(e); });
    cv.addEventListener('pointerup', () => { down = false; });
  }
  $('#btn-play').innerHTML = G.playing ? ICON.pause : ICON.play;
  clock(); drawScrub();

  const lights = carried();
  const e = M.economy(G.machine);
  let s = '';
  if (lights.length) s += `<div class="cell"><span>Your misfit</span><span class="big">${fmtDeg(G.fit.rms)}</span></div>`;
  if (G.rival && G.rivalFit && !Number.isNaN(G.rivalFit.rms)) s += `<div class="cell"><span>${esc(ch.rivalShort)}</span><span class="big rose">${fmtDeg(G.rivalFit.rms)}</span></div>`;
  if (lights.length) s += `<div class="cell"><span>Machine</span><span>${e.wheels} ${e.wheels === 1 ? 'wheel' : 'wheels'}, ${e.numbers} numbers</span></div>`;
  const sc = $('#score'); if (sc._h !== s) { sc.innerHTML = s; sc._h = s; }

  const can = ch.kit.trueUp(G), ready = ch.trial.ready(G);
  let a = '';
  if (can !== null) a += `<button class="btn" id="btn-true" ${can && lights.length && G.view.who === 'mine' ? '' : 'disabled'} title="Settle the machine's free numbers to the nearest best fit">True up</button>`;
  a += G.finished && hooks.next?.()
    ? '<button class="btn primary" id="btn-next">Next chapter</button>'
    : `<button class="btn primary" id="btn-commit" ${ready ? '' : 'disabled'} title="${esc(ready ? 'Stake the machine on a season nobody has seen' : ch.trial.notReady)}">${G.tries ? 'Stand trial again' : 'Stand trial'}</button>`;
  const ac = $('#actions'); if (ac._h !== a) { ac.innerHTML = a; ac._h = a; }
}

// ---- cards -------------------------------------------------------------------

let cardKey = '';
function openCard(key, html) {
  const ov = $('#overlay');
  if (cardKey === key) return false;
  cardKey = key; ov.innerHTML = html; ov.hidden = false;
  return true;
}
function closeCard() { cardKey = ''; $('#overlay').hidden = true; $('#overlay').innerHTML = ''; }

function showIntro() {
  const ch = G.ch;
  openCard(`intro-${ch.id}`, `<div class="card"><div class="numeral">${ch.numeral}</div><h1>${esc(ch.title)}</h1><div class="who">${esc(ch.who)}</div>
    ${ch.intro.map((p) => `<p>${p}</p>`).join('')}
    <div class="foot"><span class="kit">${ch.kitText || ''}</span><button class="btn primary" data-close>Open the log</button></div></div>`);
}

function showChapters() {
  const st = saved();
  const list = hooks.chapters();
  openCard('chapters', `<div class="card"><div class="numeral">THE LONG WATCH</div><h1>Chapters</h1>
    <p>Each chapter is another keeper, a better instrument, and the last keeper's machine to start from.</p>
    <div class="chlist">${list.map((c, i) => {
    const fin = st.chapters[c.id]?.finished, open = i === 0 || st.chapters[list[i - 1].id]?.finished || st.chapters[c.id];
    return `<button data-chapter="${c.id}" ${open ? '' : 'disabled'}><span class="n">${c.numeral}</span><span class="t">${esc(c.title)}</span><span class="s">${fin ? 'trial won' : st.chapters[c.id] ? 'begun' : open ? '' : 'sealed'}</span></button>`;
  }).join('')}</div>
    <div class="foot"><button class="ghost" data-wipe>Forget everything and start over</button><button class="btn" data-close>Close</button></div></div>`);
}

function showHelp() {
  openCard('help', `<div class="card"><div class="numeral">HOW THIS WORKS</div><h1>A sky, a record, a machine</h1>
    <p><b>The ring</b> is the sky as the eye sees it: every light at its bearing. Outside the line are the lights as they were recorded. Inside it, small arrowheads show where your machine says they should be.</p>
    <p><b>The chart</b> is the same record laid out in time. The strip beneath it shows what your machine leaves unexplained for one light. A good machine leaves nothing there but the tremble of the instrument.</p>
    <p><b>The machine</b> is wheels and arms on a flat plan. Hang a light on the tip of an arm; drag tips to move them; drag any number sideways to change it, or double-click to type.</p>
    <p><b>The trial</b> stakes the machine on a season nobody has seen, against a rival. Win or lose, that season then joins the record.</p>
    <p class="kit" style="font:12px var(--sans);color:var(--dim)">Space plays the clock. Double-click a light to count bearings from it. Scroll on the chart to zoom in time, on the plan to zoom the plan. Ctrl+Z undoes.</p>
    <div class="foot"><span></span><button class="btn primary" data-close>Close</button></div></div>`);
}

let trialAnim = null;
function cards() {
  const t = G.trial;
  if (t) {
    const ch = G.ch;
    const first = [...t.rows].sort((a, b) => (b.rival ?? 0) - (b.mine ?? 0) - ((a.rival ?? 0) - (a.mine ?? 0)))[0];
    const vtxt = { win: 'yours holds', tie: 'both hold', miss: 'yours fails', none: 'no forecast' };
    const fresh = openCard(`trial-${t.attempt}`, `<div class="card wide"><div class="numeral">THE TRIAL${t.attempt > 1 ? `, ${['', '', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH'][t.attempt] || 'ANOTHER'} STANDING` : ''}</div>
      <h1>${esc(ch.trial.title)}</h1><div class="who">Turns ${Math.round(t.from)} to ${Math.round(t.to)}. Neither machine has seen them.</div>
      <div class="seg" id="trial-seg" style="display:inline-flex">${t.rows.map((r) => `<button data-target="${r.id}" class="${r.id === first.id ? 'on' : ''}">${esc(G.names[r.id])}</button>`).join('')}</div>
      <canvas id="trial-cv"></canvas>
      <div id="trial-result" style="visibility:hidden">
      <table><tr><th>Light</th><th>Your machine</th><th>${esc(ch.rivalName)}</th><th>Fair within</th><th></th></tr>
      ${t.rows.map((r) => `<tr><td>${esc(G.names[r.id])}</td><td class="amber">${fmtDeg(r.mine)}</td><td class="rose">${fmtDeg(r.rival)}</td><td>${fmtDeg(r.tol)}</td><td class="v ${r.verdict === 'win' ? 'win' : r.verdict === 'tie' ? '' : 'lose'}">${vtxt[r.verdict]}</td></tr>`).join('')}</table>
      <div class="verdict ${t.passed ? (t.rows.some((r) => r.verdict === 'win') ? 'win' : 'tie') : 'lose'}">${t.passed ? ch.trial.won(t, G) : ch.trial.lost(t, G)}</div>
      <p>${t.passed ? '' : 'The season is in the record now, for you and for them. Mend the machine and stand again; the next season is as unseen as this one was.'}</p>
      <div class="foot"><span class="kit">Each number is the root-mean-square miss over the season.</span><button class="btn primary" data-trial-close>${t.passed ? 'Enter it in the log' : 'Back to the log'}</button></div></div></div>`);
    if (fresh) {
      let target = first.id; const t0 = performance.now();
      const frame = () => {
        const cv = $('#trial-cv'); if (!cv || !G.trial) return;
        const p = Math.min(1, (performance.now() - t0) / 3200);
        drawTrial(cv, t, target, p, ch.rivalName);
        if (p >= 1) $('#trial-result').style.visibility = 'visible';
        trialAnim = requestAnimationFrame(frame);
      };
      cancelAnimationFrame(trialAnim); frame();
      $('#trial-seg').addEventListener('click', (e) => {
        const id = e.target.dataset.target; if (!id) return; target = id;
        for (const b of $('#trial-seg').children) b.classList.toggle('on', b.dataset.target === id);
      });
    }
    return;
  }
  if (G.justFinished) {
    G.justFinished = false;
    const o = G.ch.outro(G);
    openCard(`outro-${G.ch.id}`, `<div class="card"><div class="numeral">${G.ch.numeral}</div><h1>${esc(o.title)}</h1>
      ${o.text.map((p) => `<p>${p}</p>`).join('')}
      <div class="legacy"><div class="label">Handed down</div>${o.won.map((p) => `<p>${p}</p>`).join('')}</div>
      <div class="legacy open"><div class="label">Left over</div>${o.open.map((p) => `<p>${p}</p>`).join('')}</div>
      <div class="foot"><button class="btn" data-close>Stay with this log</button>${hooks.next?.() ? '<button class="btn primary" data-next>The next keeper</button>' : '<span class="kit">The later chapters are not written yet.</span>'}</div></div>`);
  }
}

// ---- wiring ------------------------------------------------------------------

function wire() {
  document.addEventListener('click', (e) => {
    const t = e.target;
    const q = (sel) => t.closest(sel);
    let el;
    if ((el = q('[data-hint]'))) return act.hint(el.dataset.hint);
    if ((el = q('#drawer-tabs button'))) return act.setTab(el.dataset.tab);
    if ((el = q('[data-mark]'))) return act.tag(el.dataset.id, el.dataset.mark);
    if ((el = q('[data-act]'))) {
      const a = el.dataset.act, id = el.dataset.id, part = G.sel.part;
      if (a === 'pin') return act.pin(id);
      if (a === 'canon') return act.useCanon();
      if (a === 'sort') { byStrays = !byStrays; return touch('view'); }
      if (a === 'fix-rest') { for (const t of G.tracks.filter((x) => !G.tags[x.id] && G.stats[x.id] < 1 * DEG)) act.tag(t.id, 'fixed'); return; }
      if (a === 'hang') return act.hang(part.id, id);
      if (a === 'carry') { const s = M.spokeOf(G.machine, part.id); const has = id === 'eye' ? G.machine.eye === s.id : s.carries === id; return act.hang(part.id, has ? null : id); }
      if (a === 'wheel-here') return hooks.addWheelAt(id);
      if (a === 'arm-on') { act.selectPart({ kind: 'wheel', id }); return hooks.addArmOn(id); }
      if (a === 'reverse') { const w = M.wheelOf(G.machine, id); return act.setKnob(`${id}.period`, -w.period, { first: true }); }
      if (a === 'remove') return act.remove(part);
      if (a === 'eye-home') return act.eyeHome();
    }
    if ((el = q('[data-lock]'))) return act.toggleLock(el.dataset.lock);
    if ((el = q('[data-light]'))) return act.selectLight(G.sel.light === el.dataset.light ? null : el.dataset.light);
    if ((el = q('[data-part]'))) return act.selectPart({ kind: 'spoke', id: el.dataset.part });
    if ((el = q('[data-tool]'))) return el.dataset.tool === 'undo' ? act.undo() : act.setTool(el.dataset.tool);
    if ((el = q('[data-who]'))) return act.setView({ who: el.dataset.who });
    if ((el = q('[data-centre]'))) return act.setView({ centre: el.dataset.centre });
    if (q('[data-fit]')) return act.setView({ scale: null });
    if (q('#btn-play')) return act.togglePlay();
    if (q('#btn-true')) return act.trueUp();
    if (q('#btn-commit')) return act.commit();
    if (q('#btn-next') || q('[data-next]')) { closeCard(); return hooks.goNext(); }
    if (q('#btn-chapters')) return showChapters();
    if (q('#btn-help')) return showHelp();
    if (q('[data-trial-close]')) { cancelAnimationFrame(trialAnim); closeCard(); return act.closeTrial(); }
    if ((el = q('[data-chapter]'))) { closeCard(); return hooks.go(el.dataset.chapter); }
    if (q('[data-wipe]')) { closeCard(); return hooks.wipe(); }
    if (q('[data-close]')) { closeCard(); if (!G.hints._intro) { G.hints._intro = 1; touch('view'); } }
  });

  // numbers: drag sideways to change, double-click to type
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.scrub');
    if (!el || e.target.tagName === 'INPUT' || G.view.who !== 'mine') return;
    const key = el.dataset.key, kind = el.dataset.kind;
    const k = M.knobs(G.machine).find((x) => x.key === key);
    if (!k) return;
    const x0 = e.clientX, v0 = k.get();
    let first = true;
    scrubbing = key; el.classList.add('live'); el.setPointerCapture(e.pointerId); act.grab();
    const move = (ev) => {
      const dx = ev.clientX - x0;
      if (Math.abs(dx) < 2 && first) return;
      const fine = ev.altKey ? 0.1 : ev.shiftKey ? 10 : 1;
      const v = kind === 'angle' ? v0 + dx * 0.25 * DEG * fine : kind === 'period' ? v0 * Math.exp(dx * 0.0004 * fine) : v0 * Math.exp(dx * 0.004 * fine);
      act.setKnob(key, v, { first }); first = false;
      const now = k.get();
      el.querySelector('.v').textContent = kind === 'angle' ? (now / DEG).toFixed(2) : kind === 'period' ? now.toPrecision(6) : now.toPrecision(5);
    };
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); scrubbing = null; el.classList.remove('live'); act.release(); touch('view'); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
  });
  document.addEventListener('dblclick', (e) => {
    const el = e.target.closest('.scrub');
    if (!el || G.view.who !== 'mine') return;
    const key = el.dataset.key, kind = el.dataset.kind, v = el.querySelector('.v');
    scrubbing = key;
    v.innerHTML = `<input value="${v.textContent}">`;
    const inp = v.querySelector('input'); inp.focus(); inp.select();
    const done = (ok) => { if (scrubbing !== key) return; scrubbing = null; const x = parseFloat(inp.value); if (ok && Number.isFinite(x)) act.setKnob(key, kind === 'angle' ? x * DEG : x, { first: true }); else touch('view'); };
    inp.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') done(true); if (ev.key === 'Escape') done(false); });
    inp.addEventListener('blur', () => done(true));
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape') { if (!$('#overlay').hidden && !G.trial) closeCard(); else if (G.tool) act.setTool(G.tool); return; }
    if (!$('#overlay').hidden) return;
    if (e.key === ' ') { e.preventDefault(); act.togglePlay(); }
    else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); act.undo(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') act.remove(G.sel.part);
    else if (e.key === 'w') act.setTool('wheel');
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') act.setTime(G.t + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 1 : 1 / 12));
  });
}

export function initToast() {
  let timer = null;
  return (s) => { const el = $('#toast'); el.textContent = s; el.hidden = false; clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, 2600); };
}
