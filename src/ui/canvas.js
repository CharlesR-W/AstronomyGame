// Small canvas helpers shared by the board and the charts.

export const C = {
  bg: '#0b0e1a', bone: '#ebe4d2', bone2: '#b9b4a6', dim: '#7d819c', faint: '#4a4f70', rule: '#262d52',
  amber: '#f2b34c', rose: '#e8657f', sage: '#86c5b0',
  mono: '"IBM Plex Mono", monospace', cond: '"IBM Plex Sans Condensed", sans-serif', serif: '"IBM Plex Serif", serif', sans: '"IBM Plex Sans", sans-serif',
};

// size the backing store to the element and the screen's pixel ratio; returns a context in CSS pixels
export function fit(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

export const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// a "nice" step near x: 1, 2 or 5 times a power of ten
export function nice(x) {
  const p = 10 ** Math.floor(Math.log10(x));
  const f = x / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
}

export function pointer(canvas, e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
