// The chart: bearing against time for every light, with the machine's lines
// over the record, and beneath it the strip of what is left over (observed
// minus machine) for one light.

import { G, act, lightColor, fmtDeg } from '../game/state.js';
import * as M from '../machine/model.js';
import { C, fit, rgba, nice, pointer } from './canvas.js';

const TAU = 2 * Math.PI, DEG = Math.PI / 180;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const PAD = { l: 44, r: 10, t: 8, b: 20 };

function circMean(y) {
  let sx = 0, sy = 0;
  for (const v of y) { if (Number.isNaN(v)) continue; sx += Math.cos(v); sy += Math.sin(v); }
  return Math.atan2(sy, sx);
}

// which light the strip is about: the selected one if a machine carries it, else the first carried
export function stripLight() {
  const mine = M.compile(G.machine).lights, theirs = G.rival ? M.compile(G.rival).lights : [];
  if (G.sel.light && (mine.includes(G.sel.light) || theirs.includes(G.sel.light))) return G.sel.light;
  return mine[0] ?? null;
}

export function xWindow() { return G.view.x ?? [G.span[0], G.span[1] + 1e-9]; }

function yWindow() {
  const id = G.sel.light;
  if (G.view.lens !== 'follow' || !id || !G.byId[id]) return { c: 0, half: Math.PI };
  const tr = G.byId[id];
  const [x0, x1] = xWindow();
  const vis = [];
  for (let k = 0; k < tr.t.length; k++) if (tr.t[k] >= x0 && tr.t[k] <= x1 && !Number.isNaN(tr.y[k])) vis.push(tr.y[k]);
  if (!vis.length) return { c: 0, half: Math.PI };
  const c = circMean(vis);
  let mx = 0;
  for (const v of vis) mx = Math.max(mx, Math.abs(wrap(v - c)));
  const half = Math.min(Math.PI, Math.max(1.5 * DEG, mx * 1.35));
  return { c, half };
}

function axes(ctx, w, h, x0, x1, ylo, yhi, yfmt) {
  const pw = w - PAD.l - PAD.r, ph = h - PAD.t - PAD.b;
  const X = (t) => PAD.l + ((t - x0) / (x1 - x0)) * pw;
  const Y = (v) => PAD.t + (1 - (v - ylo) / (yhi - ylo)) * ph;
  ctx.font = `400 10px ${C.mono}`; ctx.lineWidth = 1;
  const xs = nice((x1 - x0) / 7);
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let t = Math.ceil(x0 / xs) * xs; t <= x1; t += xs) {
    ctx.strokeStyle = rgba(C.bone, 0.06); ctx.beginPath(); ctx.moveTo(X(t), PAD.t); ctx.lineTo(X(t), PAD.t + ph); ctx.stroke();
    ctx.fillStyle = C.dim; ctx.fillText(String(+t.toFixed(4)), X(t), PAD.t + ph + 5);
  }
  const ys = nice((yhi - ylo) / 5);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let v = Math.ceil(ylo / ys - 1e-9) * ys; v <= yhi + 1e-9; v += ys) {
    ctx.strokeStyle = rgba(C.bone, Math.abs(v) < 1e-9 ? 0.16 : 0.06); ctx.beginPath(); ctx.moveTo(PAD.l, Y(v)); ctx.lineTo(PAD.l + pw, Y(v)); ctx.stroke();
    ctx.fillStyle = C.dim; ctx.fillText(yfmt(v), PAD.l - 6, Y(v));
  }
  ctx.strokeStyle = rgba(C.bone, 0.25); ctx.strokeRect(PAD.l + 0.5, PAD.t + 0.5, pw, ph);
  return { X, Y, pw, ph };
}

function cursor(ctx, X, ph) {
  const x = X(G.t);
  ctx.strokeStyle = rgba(C.bone, 0.7); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, PAD.t); ctx.lineTo(x, PAD.t + ph); ctx.stroke();
  ctx.fillStyle = C.bone; ctx.beginPath(); ctx.moveTo(x - 4, PAD.t); ctx.lineTo(x + 4, PAD.t); ctx.lineTo(x, PAD.t + 6); ctx.closePath(); ctx.fill();
}

export function initChart(canvas, strip, head, stripHead) {
  const layer = document.createElement('canvas'), slayer = document.createElement('canvas');
  let key = '', skey = '', map = null, headKey = '';

  function paintChart(ctx, w, h) {
    const [x0, x1] = xWindow();
    const { c, half } = yWindow();
    const lo = (c - half) / DEG, hi = (c + half) / DEG;
    const { X, Y, pw, ph } = axes(ctx, w, h, x0, x1, lo, hi, (v) => `${+v.toFixed(2)}°`);
    map = { X, Y, pw, ph, x0, x1, c, half };
    ctx.save(); ctx.beginPath(); ctx.rect(PAD.l, PAD.t, pw, ph); ctx.clip();
    const yOf = (b) => Y((c + wrap(b - c)) / DEG);
    // the record
    const order = [...G.tracks].sort((a, b) => (a.id === G.sel.light) - (b.id === G.sel.light) || (G.tags[a.id] === 'wander') - (G.tags[b.id] === 'wander'));
    for (const tr of order) {
      const sel = tr.id === G.sel.light, wd = G.tags[tr.id] === 'wander';
      ctx.fillStyle = rgba(lightColor(tr.id), sel ? 1 : wd ? 0.85 : 0.42);
      const sz = sel ? 2.6 : wd ? 2 : 1.4;
      for (let k = 0; k < tr.t.length; k++) {
        const t = tr.t[k];
        if (t < x0 || t > x1 || Number.isNaN(tr.y[k])) continue;
        if (Math.abs(wrap(tr.y[k] - c)) > half) continue;
        ctx.fillRect(X(t) - sz / 2, yOf(tr.y[k]) - sz / 2, sz, sz);
      }
    }
    // what the machines say
    const line = (m, ink, dash) => {
      const cm = M.compile(m);
      ctx.setLineDash(dash);
      // the chosen light's line stands out; the rest fall back
      const chosen = cm.lights.includes(G.sel.light) ? G.sel.light : null;
      for (const id of [...cm.lights].sort((a, b) => (a === chosen) - (b === chosen))) {
        // on the whole sky, a line that goes round too many times to read is left to its dots,
        // the chosen light's too: the strip below is where such a light is read
        // looking closely at one light, only its own line is drawn
        if (G.view.lens === 'follow' && id !== G.sel.light) continue;
        if (half > 3) {
          let turned = 0, last = cm.bearing(id, x0);
          for (let i = 1; i <= 240; i++) { const b = cm.bearing(id, x0 + ((x1 - x0) * i) / 240); turned += Math.abs(wrap(b - last)); last = b; }
          if (turned > 12 * TAU) continue;
        }
        ctx.strokeStyle = rgba(ink, !chosen ? 0.8 : id === chosen ? 1 : 0.28); ctx.lineWidth = id === chosen ? 1.8 : 1.2;
        ctx.beginPath();
        let prev = NaN, pen = false;
        const n = Math.ceil(pw * 1.5);
        for (let i = 0; i <= n; i++) {
          const t = x0 + ((x1 - x0) * i) / n;
          const b = cm.bearing(id, t), d = wrap(b - c);
          const jump = Math.abs(wrap(b - prev)) > 2.5 || Math.abs(d - wrap(prev - c)) > Math.PI;
          if (!pen || jump) { ctx.moveTo(X(t), Y((c + d) / DEG)); pen = true; } else ctx.lineTo(X(t), Y((c + d) / DEG));
          prev = b;
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
    };
    if (G.rival && G.view.compare) line(G.rival, C.rose, [5, 4]);
    line(G.machine, C.amber, []);
    // name the wanderers where their records leave the chart
    ctx.font = `500 10.5px ${C.sans}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const named = [];
    for (const tr of [...order].reverse()) {
      if (G.tags[tr.id] !== 'wander' && tr.id !== G.sel.light) continue;
      let k = tr.t.length - 1;
      while (k >= 0 && (tr.t[k] > x1 || Number.isNaN(tr.y[k]) || Math.abs(wrap(tr.y[k] - c)) > half)) k--;
      if (k < 0 || tr.t[k] < x0) continue;
      let y = Math.max(PAD.t + 8, Math.min(PAD.t + ph - 8, yOf(tr.y[k])));
      // step clear of a name already there
      for (const dy of [0, 13, -13, 26, -26]) if (!named.some((v) => Math.abs(v - (y + dy)) < 12)) { y += dy; break; }
      if (named.some((v) => Math.abs(v - y) < 12)) continue;
      named.push(y);
      const text = G.names[tr.id] || tr.id, tw = ctx.measureText(text).width, x = Math.min(PAD.l + pw - 5, X(tr.t[k]) - 6);
      ctx.fillStyle = rgba(C.bg, 0.78); ctx.fillRect(x - tw - 3, y - 7, tw + 6, 14);
      ctx.fillStyle = tr.id === G.sel.light ? C.bone : lightColor(tr.id); ctx.fillText(text, x, y);
    }
    ctx.restore();
  }

  function paintStrip(ctx, w, h) {
    const id = stripLight();
    const [x0, x1] = xWindow();
    const tr = id ? G.byId[id] : null;
    const series = [];
    if (tr) {
      const add = (m, col) => {
        const cm = M.compile(m);
        if (!cm.lights.includes(id)) return;
        const r = new Float64Array(tr.t.length);
        for (let k = 0; k < r.length; k++) r[k] = Number.isNaN(tr.y[k]) ? NaN : wrap(tr.y[k] - cm.bearing(id, tr.t[k]));
        series.push({ r, col });
      };
      if (G.rival && G.view.compare) add(G.rival, C.rose);
      add(G.machine, C.amber);
    }
    let mx = 0;
    const mineS = series[series.length - 1];
    if (mineS) for (let k = 0; k < tr.t.length; k++) if (tr.t[k] >= x0 && tr.t[k] <= x1 && !Number.isNaN(mineS.r[k])) mx = Math.max(mx, Math.abs(mineS.r[k]));
    const sig = G.ch.sigma ?? 0;
    const half = Math.min(180, Math.max(nice((mx / DEG) * 1.15 || 1), nice((sig / DEG) * 4)));
    const { X, Y, pw, ph } = axes(ctx, w, h, x0, x1, -half, half, (v) => `${+v.toFixed(3)}°`);
    smap = { X, pw, ph };
    if (!tr || !series.length) {
      ctx.font = `italic 13px ${C.serif}`; ctx.fillStyle = C.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('What the machine leaves unexplained will show here.', PAD.l + pw / 2, PAD.t + ph / 2);
      return;
    }
    ctx.save(); ctx.beginPath(); ctx.rect(PAD.l, PAD.t, pw, ph); ctx.clip();
    if (sig) { ctx.fillStyle = rgba(C.bone, 0.06); ctx.fillRect(PAD.l, Y(sig / DEG), pw, Y(-sig / DEG) - Y(sig / DEG)); }
    // looked at closely enough, readings are joined, so that a steady rise and fall reads as one
    let seen = 0;
    for (let k = 0; k < tr.t.length; k++) if (tr.t[k] >= x0 && tr.t[k] <= x1 && !Number.isNaN(tr.y[k])) seen++;
    const joined = seen > 2 && pw / seen >= 5;
    for (const s of series) {
      if (joined) {
        ctx.strokeStyle = rgba(s.col, 0.45); ctx.lineWidth = 1; ctx.beginPath();
        let pen = false;
        for (let k = 0; k < tr.t.length; k++) {
          if (Number.isNaN(s.r[k]) || tr.t[k] < x0 - 1 || tr.t[k] > x1 + 1) { pen = false; continue; }
          const px = X(tr.t[k]), py = Y(s.r[k] / DEG);
          if (pen && Math.abs(s.r[k] - s.r[k - 1]) < Math.PI) ctx.lineTo(px, py); else ctx.moveTo(px, py);
          pen = true;
        }
        ctx.stroke();
      }
      ctx.fillStyle = rgba(s.col, s.col === C.amber ? 0.95 : 0.6);
      for (let k = 0; k < tr.t.length; k++) {
        if (tr.t[k] < x0 || tr.t[k] > x1 || Number.isNaN(s.r[k])) continue;
        const v = s.r[k] / DEG;
        if (Math.abs(v) > half) continue;
        ctx.fillRect(X(tr.t[k]) - 1.2, Y(v) - 1.2, 2.4, 2.4);
      }
    }
    ctx.restore();
  }
  let smap = null;

  function heads() {
    const id = stripLight();
    const k = [G.version, G.sel.light, id, G.view.lens, G.view.compare, G.view.who].join('|');
    if (k === headKey) return;
    headKey = k;
    const sel = G.sel.light;
    head.innerHTML = `<span>Bearing against time</span>${sel ? `<b>${G.names[sel]}</b>` : ''}
      <div class="seg"><button data-lens="all" class="${G.view.lens === 'all' ? 'on' : ''}">All sky</button><button data-lens="follow" class="${G.view.lens === 'follow' ? 'on' : ''}" ${sel ? '' : 'disabled'}>Follow${sel ? ` ${G.names[sel]}` : ''}</button></div>`;
    const a = id ? G.fit.per[id] : undefined, b = id && G.rivalFit ? G.rivalFit.per[id] : undefined;
    stripHead.innerHTML = id
      ? `<span>Left over</span><b>${G.names[id]}</b><span class="amber">yours ${fmtDeg(a)}</span>${b !== undefined && G.view.compare ? `<span class="rose">${G.ch.rivalShort} ${fmtDeg(b)}</span>` : ''}`
      : '<span>Left over: observed minus machine</span>';
  }
  head.addEventListener('click', (e) => { const l = e.target.closest('[data-lens]')?.dataset.lens; if (l) act.setView({ lens: l }); });

  function draw() {
    heads();
    for (const [cv, lay, paint, isStrip] of [[canvas, layer, paintChart, false], [strip, slayer, paintStrip, true]]) {
      const { ctx, w, h } = fit(cv);
      const k = [G.version, w, h, G.sel.light, G.view.lens, G.view.compare, JSON.stringify(G.view.x), devicePixelRatio].join('|');
      if (k !== (isStrip ? skey : key)) {
        lay.width = cv.width; lay.height = cv.height;
        const lc = lay.getContext('2d');
        lc.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
        lc.clearRect(0, 0, w, h);
        paint(lc, w, h);
        if (isStrip) skey = k; else key = k;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(lay, 0, 0); ctx.restore();
      const mm = isStrip ? smap : map;
      if (mm && G.t >= xWindow()[0] && G.t <= xWindow()[1]) cursor(ctx, mm.X, mm.ph);
    }
  }

  // ---- pointer: drag to move the clock, wheel to zoom in time ----
  for (const cv of [canvas, strip]) {
    let down = false;
    const tAt = (e) => { const p = pointer(cv, e); const [x0, x1] = xWindow(); return x0 + ((p.x - PAD.l) / (cv.clientWidth - PAD.l - PAD.r)) * (x1 - x0); };
    cv.addEventListener('pointerdown', (e) => {
      down = true; cv.setPointerCapture(e.pointerId); act.setTime(tAt(e));
      if (cv === canvas && map) {
        const p = pointer(cv, e); let best = null, bd = 7;
        for (const tr of G.tracks) {
          let lo = 0, hi = tr.t.length - 1; const t = tAt(e);
          while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tr.t[mid] <= t) lo = mid; else hi = mid; }
          for (const k of [lo, hi]) {
            if (Number.isNaN(tr.y[k])) continue;
            const d = Math.hypot(map.X(tr.t[k]) - p.x, map.Y((map.c + wrap(tr.y[k] - map.c)) / DEG) - p.y);
            if (d < bd) { bd = d; best = tr.id; }
          }
        }
        if (best) act.selectLight(best);
      }
    });
    cv.addEventListener('pointermove', (e) => { if (down) act.setTime(tAt(e)); });
    cv.addEventListener('pointerup', () => { down = false; });
    cv.addEventListener('dblclick', () => act.setView({ x: null }));
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const [x0, x1] = xWindow(), t = tAt(e);
      if (e.shiftKey) { const d = (x1 - x0) * e.deltaY * 0.001; const a = Math.max(G.span[0], Math.min(G.span[1] - (x1 - x0), x0 + d)); act.setView({ x: [a, a + (x1 - x0)] }); return; }
      const f = Math.exp(e.deltaY * 0.0015);
      let a = t - (t - x0) * f, b = t + (x1 - t) * f;
      a = Math.max(G.span[0], a); b = Math.min(G.span[1] + 1e-9, b);
      act.setView({ x: b - a >= G.span[1] - G.span[0] ? null : [a, Math.max(b, a + 0.5)] });
    }, { passive: false });
  }

  return { draw };
}

// How far off each forecast was through the unseen season, drawn up to `progress` (0..1).
export function drawTrial(canvas, trial, id, progress, rivalName) {
  const { ctx, w, h } = fit(canvas);
  ctx.clearRect(0, 0, w, h);
  const tr = trial.tracks.find((x) => x.id === id);
  if (!tr) return;
  const row = trial.rows.find((r) => r.id === id);
  const res = (m) => { if (!m) return null; const cm = M.compile(m); if (!cm.lights.includes(id)) return null; return Array.from(tr.t, (t, k) => (Number.isNaN(tr.y[k]) ? NaN : wrap(tr.y[k] - cm.bearing(id, t)) / DEG)); };
  const a = res(trial.machine), b = res(trial.rival);
  let mx = (row.tol / DEG) * 1.6;
  for (const s of [a, b]) if (s) for (const v of s) if (!Number.isNaN(v)) mx = Math.max(mx, Math.abs(v));
  const half = nice(mx * 1.1);
  const { X, Y, pw, ph } = axes(ctx, w, h, trial.from, trial.to, -half, half, (v) => `${+v.toFixed(2)}°`);
  ctx.fillStyle = rgba(C.sage, 0.1); ctx.fillRect(PAD.l, Y(row.tol / DEG), pw, Y(-row.tol / DEG) - Y(row.tol / DEG));
  ctx.strokeStyle = rgba(C.sage, 0.5); ctx.setLineDash([4, 4]);
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(PAD.l, Y((s * row.tol) / DEG)); ctx.lineTo(PAD.l + pw, Y((s * row.tol) / DEG)); ctx.stroke(); }
  ctx.setLineDash([]);
  const upto = trial.from + (trial.to - trial.from) * progress;
  ctx.save(); ctx.beginPath(); ctx.rect(PAD.l, PAD.t, pw, ph); ctx.clip();
  for (const [s, col] of [[b, C.rose], [a, C.amber]]) {
    if (!s) continue;
    ctx.fillStyle = col;
    for (let k = 0; k < s.length; k++) { if (tr.t[k] > upto || Number.isNaN(s[k])) continue; ctx.fillRect(X(tr.t[k]) - 1.6, Y(Math.max(-half, Math.min(half, s[k]))) - 1.6, 3.2, 3.2); }
  }
  ctx.restore();
  ctx.font = `600 10.5px ${C.cond}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  ctx.fillStyle = C.amber; ctx.fillText('YOUR MACHINE', PAD.l + 8, PAD.t + 6);
  if (b) { ctx.fillStyle = C.rose; ctx.fillText(rivalName.toUpperCase(), PAD.l + 104, PAD.t + 6); }
  ctx.fillStyle = C.sage; ctx.textAlign = 'right'; ctx.fillText('WITHIN THE BAND IS A FAIR FORECAST', PAD.l + pw - 8, PAD.t + 6);
}
