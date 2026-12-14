// The board: the machine drawn on a flat plan, inside the ring of the sky.
//
// The ring is what the eye sees: every light at its bearing.  Outside the ring
// line are the lights as recorded; just inside it are the places the machine
// says they should be.  The plan in the middle is the machine itself.

import { G, act, obsAt, shownMachine, lightColor } from '../game/state.js';
import * as M from '../machine/model.js';
import { C, fit, rgba, nice, pointer } from './canvas.js';

const TAU = 2 * Math.PI;

export function initBoard(canvas) {
  let geo = null;        // { cx, cy, R, Rp, s, vx, vy }
  const ease = { s: 0, ch: '', moving: false };
  let hits = [];         // things under the pointer: { kind, id, x, y, r }
  let drag = null;
  let frozen = null;     // view centre held still while a part is dragged

  // The plan is to scale out to a knee; beyond it distance is squeezed into the
  // band that is left, so that a far light and a small wheel fit on one board.
  const squeeze = (rho) => { const { k, B } = geo; if (rho <= k) return rho; const x = (rho - k) / B; return k + (B * x) / (1 + x); };
  const unsqueeze = (g) => { const { k, B } = geo; if (g <= k) return g; const y = Math.min(0.999, (g - k) / B); return k + (B * y) / (1 - y); };
  const toScreen = (x, y) => {
    const lx = (x - geo.vx) * geo.s, ly = (y - geo.vy) * geo.s, rho = Math.hypot(lx, ly);
    const f = rho > geo.k ? squeeze(rho) / rho : 1;
    return [geo.cx + lx * f, geo.cy - ly * f];
  };
  const toWorld = (px, py) => {
    const dx = px - geo.cx, dy = py - geo.cy, g = Math.hypot(dx, dy);
    const f = g > geo.k ? unsqueeze(g) / g : 1;
    return [geo.vx + (dx * f) / geo.s, geo.vy - (dy * f) / geo.s];
  };
  // a straight line or a circle of the plan, drawn through the squeeze
  function planLine(ctx, x0, y0, x1, y1) {
    const n = 24;
    for (let i = 0; i <= n; i++) { const [sx, sy] = toScreen(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); }
  }
  function planCircle(ctx, x0, y0, r) {
    const n = 96;
    for (let i = 0; i <= n; i++) { const a = (TAU * i) / n; const [sx, sy] = toScreen(x0 + r * Math.cos(a), y0 + r * Math.sin(a)); if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); }
  }
  const onRing = (a, r) => [geo.cx + r * Math.cos(a), geo.cy - r * Math.sin(a)];

  // how far a spoke's tip can get from the ground
  function reach(m, s, depth = 0) {
    const w = M.wheelOf(m, s.wheel);
    if (!w || w.pivot === 'origin' || depth > 32) return s.r;
    const p = M.spokeOf(m, w.pivot);
    return s.r + (p ? reach(m, p, depth + 1) : 0);
  }

  function layout(w, h) {
    const m = shownMachine();
    const cx = w / 2, cy = h / 2 - 2;
    const R = Math.min(w / 2 - 62, h / 2 - 44), Rp = R - 22;
    const c = M.compile(m).at(G.t);
    let ext = 0;
    for (const s of m.spokes) ext = Math.max(ext, reach(m, s));
    const eyeReach = m.eye === 'origin' ? 0 : reach(m, M.spokeOf(m, m.eye));
    const span = Math.max(1e-6, G.view.centre === 'eye' ? ext + eyeReach : ext || 1.6);
    let vx = 0, vy = 0;
    if (G.view.centre === 'eye') { vx = c.ex; vy = c.ey; }
    // Fit everything to scale if the smallest arm near the middle would still be big
    // enough to take hold of; otherwise keep that arm in hand and let the far parts
    // fall in the squeeze.
    let rmin = Infinity;
    m.spokes.forEach((sp, i) => {
      const wh = M.wheelOf(m, sp.wheel), j = wh.pivot === 'origin' ? -1 : m.spokes.findIndex((o) => o.id === wh.pivot);
      const px = j < 0 ? 0 : c.x[j], py = j < 0 ? 0 : c.y[j];
      if (Math.hypot(px - vx, py - vy) <= 3 * sp.r) rmin = Math.min(rmin, sp.r);
    });
    const fitAll = (Rp * 0.86) / span;
    const want = Number.isFinite(rmin) ? Math.min((Rp * 0.11) / rmin, fitAll * 60) : 0;
    let auto = ext ? (want > fitAll * 1.25 ? want : fitAll) : (Rp * 0.8) / 1.6;
    if (ext && auto > fitAll) {
      // ease the scale down so that no wheel that carries the eye is cut by the
      // knee, for as long as the smallest arm stays big enough to take hold of
      const chain = [];
      for (let q = m.eye === 'origin' ? null : M.spokeOf(m, m.eye), g = 0; q && g < 32; g++) {
        chain.push(q);
        const qw = M.wheelOf(m, q.wheel);
        q = qw.pivot === 'origin' ? null : M.spokeOf(m, qw.pivot);
      }
      const upTo = (j) => chain.slice(0, j).reduce((a, q) => a + q.r, 0);
      const outer = m.wheels.map((wh) => {
        const lead = M.spokesOn(m, wh.id)[0];
        if (!lead || wh.period === null) return 0;
        const on = chain.findIndex((q) => q.wheel === wh.id);
        if (on < 0) return 0;
        const pr = wh.pivot === 'origin' ? 0 : reach(m, M.spokeOf(m, wh.pivot));
        return (G.view.centre === 'eye' ? upTo(on + 1) : pr) + lead.r;
      }).filter((e) => e > 0).sort((a, b) => a - b);
      for (const e of outer) {
        const sFit = (0.96 * 0.68 * Rp) / e;
        if (sFit >= auto) continue;
        if (sFit * rmin < 9.5) break;
        auto = sFit;
      }
    }
    let s = G.view.scale ?? auto;
    if (frozen) { vx = frozen.vx; vy = frozen.vy; s = frozen.s; ease.s = s; }
    else if (G.view.scale == null) {
      // the plan changes scale over a few frames, so the eye can follow where things went
      if (ease.ch === G.ch.id && ease.s && Math.abs(Math.log(auto / ease.s)) > 0.01) { ease.s *= Math.exp(Math.log(auto / ease.s) * 0.2); s = ease.s; ease.moving = true; }
      else { ease.s = auto; ease.ch = G.ch.id; ease.moving = false; }
    } else { ease.s = s; ease.moving = false; }
    const far = span * s > Rp * 0.9;
    const k = far ? Rp * 0.68 : Rp * 2, B = Rp * 0.29;
    geo = { cx, cy, R, Rp, s, vx, vy, w, h, k, B, far };
    return { m, c };
  }

  function glyph(ctx, x, y, id, extra = 0) {
    const b = G.bright[id] ?? 0.3;
    const r = 1.6 + 3.6 * b + extra;
    const col = lightColor(id);
    ctx.fillStyle = rgba(col, 0.16); ctx.beginPath(); ctx.arc(x, y, r + 3.5, 0, TAU); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    return r;
  }

  function eyeGlyph(ctx, x, y, col = C.bone) {
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.fillStyle = C.bg;
    ctx.beginPath(); ctx.arc(x, y, 6.5, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill();
  }

  function ringLabel(ctx, a, r, text, col, font = `500 11.5px ${C.sans}`) {
    const [x, y] = onRing(a, r);
    const cs = Math.cos(a);
    ctx.font = font; ctx.fillStyle = col; ctx.textBaseline = 'middle';
    const align = cs > 0.35 ? 'left' : cs < -0.35 ? 'right' : 'center';
    const tw = ctx.measureText(text).width;
    // keep the whole name on the board
    let lx = align === 'left' ? x : align === 'right' ? x - tw : x - tw / 2;
    const want = lx;
    lx = Math.max(4, Math.min(geo.w - tw - 4, lx));
    // a name pushed back over its own light drops below it instead
    const drop = Math.abs(lx - want) > 3 ? 15 : 0;
    ctx.textAlign = 'left';
    ctx.fillText(text, lx, y + drop + (Math.abs(cs) <= 0.35 ? (Math.sin(a) > 0 ? -4 : 4) : 0));
  }

  function tick(ctx, a, col, filled) {
    const [x0, y0] = onRing(a, geo.R - 2), [x1, y1] = onRing(a - 0.022, geo.R - 12), [x2, y2] = onRing(a + 0.022, geo.R - 12);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath();
    if (filled) { ctx.fillStyle = col; ctx.fill(); } else { ctx.strokeStyle = col; ctx.lineWidth = 1.3; ctx.stroke(); }
  }

  function draw() {
    const { ctx, w, h } = fit(canvas);
    ctx.clearRect(0, 0, w, h);
    const { m, c } = layout(w, h);
    const { cx, cy, R, Rp } = geo;
    const mine = G.view.who === 'mine';
    const ink = mine ? C.amber : C.rose;
    hits = [];

    // ---- the ring ----
    ctx.strokeStyle = rgba(C.bone, 0.55); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(C.bone, 0.1); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, Rp, 0, TAU); ctx.stroke();
    for (let d = 0; d < 360; d += 5) {
      const a = (d * Math.PI) / 180, big = d % 30 === 0;
      const [x0, y0] = onRing(a, R), [x1, y1] = onRing(a, R + (big ? 6 : 3));
      ctx.strokeStyle = rgba(C.bone, big ? 0.55 : 0.25);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      if (big) {
        const [tx, ty] = onRing(a, R - 12);
        ctx.font = `400 9.5px ${C.mono}`; ctx.fillStyle = rgba(C.bone, 0.28); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(d), tx, ty);
      }
    }

    // ---- the plan ----
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, Rp - 1, 0, TAU); ctx.clip();
    const [ox, oy] = toScreen(0, 0);
    const [ex, ey] = toScreen(c.ex, c.ey);
    if (geo.far) {
      ctx.strokeStyle = rgba(C.bone, 0.13); ctx.lineWidth = 1; ctx.setLineDash([1, 5]);
      ctx.beginPath(); ctx.arc(cx, cy, geo.k, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = `italic 10.5px ${C.serif}`; ctx.fillStyle = rgba(C.bone, 0.3); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('past this line the plan is not to scale', cx, cy + geo.k - 5);
    }
    const pivotOf = (wh) => {
      if (wh.pivot === 'origin') return [0, 0];
      const i = m.spokes.findIndex((s) => s.id === wh.pivot);
      return i < 0 ? [0, 0] : [c.x[i], c.y[i]];
    };
    const selPart = mine ? G.sel.part : null;

    // sight lines first, under everything
    m.spokes.forEach((s, i) => {
      if (!s.carries) return;
      const [tx, ty] = toScreen(c.x[i], c.y[i]);
      const a = Math.atan2(-(ty - ey), tx - ex);
      ctx.strokeStyle = rgba(ink, 0.2); ctx.lineWidth = 1; ctx.setLineDash([2, 5]);
      ctx.beginPath(); ctx.moveTo(ex, ey);
      ctx.lineTo(ex + Math.cos(a) * 3 * R, ey - Math.sin(a) * 3 * R); ctx.stroke(); ctx.setLineDash([]);
    });

    // wheels
    for (const wh of m.wheels) {
      if (wh.period === null) continue;
      const lead = M.spokesOn(m, wh.id)[0];
      if (!lead) continue;
      const [wx, wy] = pivotOf(wh);
      const [px, py] = toScreen(wx, wy);
      const sel = selPart?.kind === 'wheel' && selPart.id === wh.id;
      const hov = G.hover?.kind === 'wheel' && G.hover.id === wh.id;
      ctx.strokeStyle = rgba(ink, sel ? 0.95 : hov ? 0.6 : 0.3); ctx.lineWidth = sel ? 1.8 : 1.2;
      const near = Math.hypot(wx - geo.vx, wy - geo.vy) * geo.s + lead.r * geo.s <= geo.k;
      ctx.beginPath();
      if (near) ctx.arc(px, py, lead.r * geo.s, 0, TAU); else planCircle(ctx, wx, wy, lead.r);
      ctx.stroke();
      if (near) hits.push({ kind: 'wheel', id: wh.id, x: px, y: py, r: lead.r * geo.s });
      // a wheel too small to see at this scale is ringed so that it is not missed
      if (near && lead.r * geo.s < 5) {
        ctx.strokeStyle = rgba(ink, 0.45); ctx.lineWidth = 1; ctx.setLineDash([1.5, 3]);
        ctx.beginPath(); ctx.arc(px, py, 9, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // arms and posts
    m.spokes.forEach((s, i) => {
      const wh = M.wheelOf(m, s.wheel);
      const [wx, wy] = pivotOf(wh);
      const post = wh.period === null;
      ctx.strokeStyle = rgba(ink, post ? 0.35 : 0.9); ctx.lineWidth = post ? 1 : 1.6;
      if (post) ctx.setLineDash([3, 4]);
      const [ax, ay] = toScreen(wx, wy), [bx, by] = toScreen(c.x[i], c.y[i]);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
    });
    // the ground
    if (m.spokes.length || m.eye !== 'origin') {
      ctx.strokeStyle = rgba(C.bone, 0.5); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ox - 6, oy); ctx.lineTo(ox + 6, oy); ctx.moveTo(ox, oy - 6); ctx.lineTo(ox, oy + 6); ctx.stroke();
      if (m.eye !== 'origin' && Math.hypot(ox - ex, oy - ey) > 34) {
        ctx.font = `italic 11px ${C.serif}`; ctx.fillStyle = rgba(C.bone, 0.45); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('the ground', ox, oy + 9);
      }
    }
    hits.push({ kind: 'origin', id: 'origin', x: ox, y: oy, r: 12 });
    // with the wheel in hand, every place it can pivot is ringed
    if (mine && G.tool === 'wheel') {
      ctx.strokeStyle = rgba(C.amber, 0.7); ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
      for (const [px, py] of [[ox, oy], ...m.spokes.map((s, i) => toScreen(c.x[i], c.y[i]))]) { ctx.beginPath(); ctx.arc(px, py, 14, 0, TAU); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    // tips
    const tipNames = [];
    m.spokes.forEach((s, i) => {
      const [tx, ty] = toScreen(c.x[i], c.y[i]);
      const sel = selPart?.kind === 'spoke' && selPart.id === s.id;
      const hov = G.hover?.kind === 'spoke' && G.hover.id === s.id;
      if (s.carries) {
        const r = glyph(ctx, tx, ty, s.carries, 1.5);
        ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(tx, ty, r + 3, 0, TAU); ctx.stroke();
        tipNames.push({ x: tx, y: ty, r, text: G.names[s.carries] || s.carries });
      } else if (m.eye !== s.id) {
        ctx.fillStyle = C.bg; ctx.strokeStyle = ink; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(tx, ty, 3.6, 0, TAU); ctx.fill(); ctx.stroke();
      }
      if (sel || hov) { ctx.strokeStyle = rgba(C.bone, sel ? 0.9 : 0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(tx, ty, 11, 0, TAU); ctx.stroke(); }
      hits.push({ kind: 'spoke', id: s.id, x: tx, y: ty, r: 11 });
    });
    // the eye
    eyeGlyph(ctx, ex, ey);
    if (!m.spokes.length) {
      ctx.font = `italic 12px ${C.serif}`; ctx.fillStyle = rgba(C.bone, 0.5); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('the eye', ex, ey + 12);
    }
    if (selPart?.kind === 'origin') { ctx.strokeStyle = rgba(C.bone, 0.9); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy, 12, 0, TAU); ctx.stroke(); }
    // something being carried across the board
    if (drag?.kind === 'light' || drag?.kind === 'eye') {
      ctx.strokeStyle = rgba(C.bone, 0.5); ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(drag.x0, drag.y0); ctx.lineTo(drag.x, drag.y); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
    // names of the carried lights, kept inside the ring and off one another
    ctx.font = `500 11px ${C.sans}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const placed = [];
    for (const t of tipNames) {
      const tw = ctx.measureText(t.text).width;
      const fits = (x0, y0) => Math.hypot(x0 - cx, y0 - cy) < R - 16 && Math.hypot(x0 + tw - cx, y0 - cy) < R - 16
        && !placed.some((p) => x0 < p.x + p.w + 4 && x0 + tw + 4 > p.x && Math.abs(y0 - p.y) < 12);
      const opts = [[t.x + t.r + 7, t.y], [t.x - t.r - 7 - tw, t.y], [t.x - tw / 2, t.y + t.r + 12], [t.x - tw / 2, t.y - t.r - 12]];
      const [lx, ly] = opts.find(([a, b]) => fits(a, b)) || opts[0];
      placed.push({ x: lx, y: ly, w: tw });
      ctx.fillStyle = rgba(C.bg, 0.6); ctx.fillRect(lx - 2, ly - 7, tw + 4, 14);
      ctx.fillStyle = rgba(C.bone, 0.85); ctx.fillText(t.text, lx, ly);
    }
    if (drag?.kind === 'light' && drag.moved) glyph(ctx, drag.x, drag.y, drag.id, 1);
    if (drag?.kind === 'eye' && drag.moved) eyeGlyph(ctx, drag.x, drag.y);

    // ---- what the machines say, on the ring ----
    const comp = M.compile(G.machine);
    const rcomp = G.rival && G.view.compare ? M.compile(G.rival) : null;
    if (rcomp) for (const id of rcomp.lights) tick(ctx, rcomp.bearing(id, G.t), C.rose, G.view.who === 'rival');
    for (const id of comp.lights) {
      const a = comp.bearing(id, G.t);
      tick(ctx, a, C.amber, mine);
      const o = G.byId[id] ? obsAt(G.byId[id], G.t) : NaN;
      if (!Number.isNaN(o)) {
        let d = o - a; d -= TAU * Math.round(d / TAU);
        if (Math.abs(d) > 0.004) {
          ctx.strokeStyle = rgba(C.amber, 0.75); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, R + 12, -a, -o, d > 0); ctx.stroke();
        }
      }
    }

    // ---- the lights, as recorded ----
    const labelled = [];
    for (const tr of G.tracks) {
      const a = obsAt(tr, G.t);
      if (Number.isNaN(a)) continue;
      const [x, y] = onRing(a, R + 12);
      const sel = G.sel.light === tr.id, hov = G.hover?.kind === 'light' && G.hover.id === tr.id;
      const r = glyph(ctx, x, y, tr.id);
      if (sel) { ctx.strokeStyle = C.bone; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, TAU); ctx.stroke(); }
      hits.push({ kind: 'light', id: tr.id, x, y, r: Math.max(9, r + 4) });
      const zero = G.frame.kind === 'pin' ? G.frame.id === tr.id : G.frame.prime === tr.id;
      if (sel || hov || zero || G.tags[tr.id] === 'wander') labelled.push({ a, id: tr.id, sel: sel || hov, zero });
    }
    // names that would sit on top of one another step outward in turn
    labelled.sort((p, q) => (q.sel ? 1 : 0) - (p.sel ? 1 : 0));
    const taken = [];
    for (const l of labelled) {
      let d = 0; l.a -= TAU * Math.floor(l.a / TAU);
      while (d < 3 && taken.some((o) => o.d === d && Math.abs(Math.atan2(Math.sin(o.a - l.a), Math.cos(o.a - l.a))) < (Math.abs(Math.cos(l.a)) > 0.35 ? 0.07 : 0.22))) d++;
      taken.push({ a: l.a, d });
      ringLabel(ctx, l.a, R + 27 + 13 * d, G.names[l.id] + (l.zero ? '  (0°)' : ''), l.sel ? C.bone : rgba(lightColor(l.id), 0.9));
    }

    // ---- scale of the plan ----
    if (m.spokes.length) {
      const unit = nice(70 / geo.s), len = unit * geo.s;
      const x0 = 16, y0 = h - 40;
      ctx.strokeStyle = rgba(C.bone, 0.5); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, y0 - 3); ctx.lineTo(x0, y0); ctx.lineTo(x0 + len, y0); ctx.lineTo(x0 + len, y0 - 3); ctx.stroke();
      ctx.font = `400 10.5px ${C.mono}`; ctx.fillStyle = rgba(C.bone, 0.5); ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(`${unit} ${unit === 1 ? 'length' : 'lengths'}`, x0 + len + 8, y0 + 4);
    }
  }

  // ---- pointer ----
  function hitAt(p, kinds) {
    let best = null, bd = Infinity;
    for (const hh of hits) {
      if (kinds && !kinds.includes(hh.kind)) continue;
      const d = Math.hypot(p.x - hh.x, p.y - hh.y);
      if (hh.kind === 'wheel') {
        if (Math.hypot(p.x - geo.cx, p.y - geo.cy) > geo.Rp) continue;
        const e = Math.abs(d - hh.r);
        if (e < 6 && e + 20 < bd) { best = hh; bd = e + 20; }
      } else if (d <= hh.r) {
        const pri = hh.kind === 'spoke' ? 0 : hh.kind === 'light' ? (G.sel.light === hh.id ? 0.5 : G.machine.spokes.some((s) => s.carries === hh.id) ? 7 : 1) : 2;
        if (d + pri < bd) { best = hh; bd = d + pri; }
      }
    }
    return best;
  }
  const inPlan = (p) => Math.hypot(p.x - geo.cx, p.y - geo.cy) < geo.Rp;
  const polarFrom = (p, wx, wy) => { const [x, y] = toWorld(p.x, p.y); return [Math.hypot(x - wx, y - wy), Math.atan2(y - wy, x - wx)]; };
  function pivotWorld(spokeId) {
    const m = G.machine, c = M.compile(m).at(G.t);
    const wh = M.wheelOf(m, M.spokeOf(m, spokeId).wheel);
    if (wh.pivot === 'origin') return [0, 0];
    const i = m.spokes.findIndex((s) => s.id === wh.pivot);
    return [c.x[i], c.y[i]];
  }
  function tipWorld(id) {
    if (id === 'origin') return [0, 0];
    const m = G.machine, c = M.compile(m).at(G.t), i = m.spokes.findIndex((s) => s.id === id);
    return [c.x[i], c.y[i]];
  }
  function startTipDrag(spokeId, p) {
    frozen = { vx: geo.vx, vy: geo.vy, s: geo.s };
    act.grab();
    drag = { kind: 'tip', id: spokeId, first: true, x0: p.x, y0: p.y, moved: false };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!geo || e.button !== 0) return;
    const p = pointer(canvas, e);
    canvas.setPointerCapture(e.pointerId);
    const mine = G.view.who === 'mine';
    const hh = hitAt(p);
    if (mine && G.tool === 'wheel') {
      const at = hitAt(p, ['spoke', 'origin']);
      if (!at) return;
      const s = act.addWheel(at.id, (0.3 * geo.Rp) / geo.s, Math.PI / 2);
      if (s) startTipDrag(s.id, p);
      return;
    }
    if (mine && G.tool === 'arm') {
      const wid = hh?.kind === 'wheel' ? hh.id : G.sel.part?.kind === 'wheel' ? G.sel.part.id : null;
      if (!wid) return;
      const wh = M.wheelOf(G.machine, wid);
      const [r, th] = polarFrom(p, ...tipWorld(wh.pivot));
      const s = act.addArm(wid, r, th);
      if (s) startTipDrag(s.id, p);
      return;
    }
    if (mine && G.tool === 'post') {
      if (!inPlan(p)) return;
      const [r, th] = polarFrom(p, 0, 0);
      const s = act.addPost(r, th);
      if (s) startTipDrag(s.id, p);
      return;
    }
    if (!hh) { if (inPlan(p)) act.selectPart(null); else act.selectLight(null); return; }
    if (hh.kind === 'light') { if (G.playing) act.togglePlay(); drag = { kind: 'light', id: hh.id, x0: hh.x, y0: hh.y, x: p.x, y: p.y, moved: false }; return; }
    if (hh.kind === 'spoke') { act.selectPart({ kind: 'spoke', id: hh.id }); if (mine) startTipDrag(hh.id, p); return; }
    if (hh.kind === 'origin') {
      act.selectPart({ kind: 'origin', id: 'origin' });
      if (mine && G.machine.eye === 'origin') drag = { kind: 'eye', x0: hh.x, y0: hh.y, x: p.x, y: p.y, moved: false };
      return;
    }
    if (hh.kind === 'wheel') act.selectPart({ kind: 'wheel', id: hh.id });
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!geo) return;
    const p = pointer(canvas, e);
    if (!drag) {
      const hh = hitAt(p);
      act.hover(hh ? { kind: hh.kind, id: hh.id } : null);
      canvas.style.cursor = hh ? (hh.kind === 'spoke' ? 'grab' : 'pointer') : G.tool ? 'crosshair' : 'default';
      return;
    }
    if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 3) drag.moved = true;
    if (drag.kind === 'tip') {
      if (!drag.moved) return;
      const [r, th] = polarFrom(p, ...pivotWorld(drag.id));
      act.moveTip(drag.id, r, th, { first: drag.first });
      drag.first = false;
    } else { drag.x = p.x; drag.y = p.y; act.setView({}); }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const p = pointer(canvas, e);
    const d = drag; drag = null; frozen = null;
    if (d.kind === 'light') {
      const at = d.moved ? hitAt(p, ['spoke']) : null;
      if (at && G.view.who === 'mine') act.hang(at.id, d.id);
      else act.selectLight(d.id);
    } else if (d.kind === 'eye') {
      const at = d.moved ? hitAt(p, ['spoke']) : null;
      if (at) act.hang(at.id, 'eye'); else act.setView({});
    } else { act.release(); act.setView({}); }
  });

  canvas.addEventListener('dblclick', (e) => {
    const hh = hitAt(pointer(canvas, e), ['light']);
    if (hh) act.pin(hh.id);
  });

  canvas.addEventListener('wheel', (e) => {
    if (!geo) return;
    e.preventDefault();
    act.setView({ scale: geo.s * Math.exp(-e.deltaY * 0.0012) });
  }, { passive: false });

  return { draw, geo: () => geo, moving: () => ease.moving };
}
