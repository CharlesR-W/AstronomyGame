// SEALED.  This file is the hidden world.  Players (the project owner
// included) do not read it; agents do not print its contents or values into
// chat, commit messages or docs.  See src/world/sealed/README.md.
//
// Everything concrete about the world is here: the speed profile, the bodies,
// their strengths and places, what shines and how brightly, and the clock.

import { mulberry32 } from '../rng.js';

const TAU = 2 * Math.PI;

// ---- the law -------------------------------------------------------------
// speed given by unit strength at distance r is  m(r) / (2 pi r);
// m is 1 across the home neighbourhood and falls away beyond a long range.
const RANGE = 420;
export function kern(r2) {
  const r = Math.sqrt(r2);
  const q = r / RANGE;
  return ((1 + q) * Math.exp(-q)) / (TAU * r2);
}

// ---- the bodies ----------------------------------------------------------
const G0 = 4 * Math.PI * Math.PI; // a pair of this total strength, one length apart, turns once per unit time

function leaf(name, gamma, lum) {
  return { name, gamma, lum, total: gamma };
}
function join(a, b, sep, angleDeg) {
  return { a, b, sep, angle: (angleDeg * Math.PI) / 180, total: a.total + b.total };
}
function place(node, cx, cy, out) {
  if (!node.a) {
    out.push({ name: node.name, gamma: node.gamma, lum: node.lum, x: cx, y: cy });
    return;
  }
  const ux = Math.cos(node.angle), uy = Math.sin(node.angle);
  const fa = node.b.total / node.total, fb = node.a.total / node.total;
  place(node.a, cx - node.sep * fa * ux, cy - node.sep * fa * uy, out);
  place(node.b, cx + node.sep * fb * ux, cy + node.sep * fb * uy, out);
}

const home = join(leaf('eye', 0.38 * G0, 0), leaf('hearth', 0.62 * G0, 40), 1, 200);
const court = join(home, leaf('rook', 31, 30), 6.8, 75);
const yard = join(court, leaf('tansy', 22, 55), 31, 310);
const brine = join(leaf('brineA', 20, 150), leaf('brineB', 14, 100), 1.7, 40);
const far3 = join(brine, leaf('moth', 6, 38), 16, 250);
const local = join(yard, far3, 105, 160);

// knots: tight groups far enough off to pass for fixed lights at first
function knot(node, dist, bearingDeg) {
  const b = (bearingDeg * Math.PI) / 180;
  const out = [];
  place(node, dist * Math.cos(b), dist * Math.sin(b), out);
  return out;
}

const bodies = [];
place(local, 0, 0, bodies);
bodies.push(
  ...knot(join(leaf('cairnA', 46, 900), leaf('cairnB', 30, 600), 5.2, 20), 380, 28),
  ...knot(join(leaf('gorseA', 18, 700), leaf('gorseB', 18, 700), 3.1, 110), 520, 247),
  ...knot(leaf('kelp', 35, 1500), 760, 101),
  ...knot(join(join(leaf('quernA', 52, 2400), leaf('quernB', 24, 1100), 6.5, 300), leaf('quernC', 9, 420), 44, 70), 1150, 338),
);

export const BODIES = bodies;
export const EYE = bodies.findIndex((b) => b.name === 'eye');

// ---- the far lights: too distant to move in any span the game covers ------
const farNames = ['Alder', 'Bract', 'Dross', 'Ember', 'Flint', 'Husk', 'Ingle', 'Jet', 'Loam', 'Marl', 'Nacre', 'Ochre', 'Pith', 'Rime', 'Slate', 'Tarn'];
const rnd = mulberry32(0x5eed1a7);
export const FAR = farNames.map((name, i) => {
  // spread unevenly round the ring, at very different distances
  const bearing = (i / farNames.length) * TAU + (rnd() - 0.5) * 0.31 + (rnd() < 0.3 ? 0.12 : 0);
  const dist = 2.5e4 * Math.exp(rnd() * 2.2);
  const lum = dist * (0.35 + rnd() * rnd() * 3.2);
  return { name, x: dist * Math.cos(bearing), y: dist * Math.sin(bearing), lum };
});

// ---- what shines ---------------------------------------------------------
// A light is one or more bodies that an instrument may or may not separate.
// `split` is the finest instrument tier at which the members are still seen
// as one: tier 0 naked eye, tier 1 the glass.
const B = (n) => bodies.findIndex((b) => b.name === n);
export const LIGHTS = [
  { id: 'hearth', name: 'Hearth', bodies: [B('hearth')] },
  { id: 'rook', name: 'Rook', bodies: [B('rook')] },
  { id: 'tansy', name: 'Tansy', bodies: [B('tansy')] },
  { id: 'brine', name: 'Brine', bodies: [B('brineA'), B('brineB')], mergedThrough: 0, parts: ['brineA', 'brineB'] },
  { id: 'brineA', name: 'Brine', bodies: [B('brineA')], from: 1 },
  { id: 'brineB', name: 'Salt', bodies: [B('brineB')], from: 1 },
  { id: 'moth', name: 'Moth', bodies: [B('moth')] },
  { id: 'cairn', name: 'Cairn', bodies: [B('cairnA'), B('cairnB')], mergedThrough: 1 },
  { id: 'gorse', name: 'Gorse', bodies: [B('gorseA'), B('gorseB')], mergedThrough: 1 },
  { id: 'kelp', name: 'Kelp', bodies: [B('kelp')] },
  { id: 'quern', name: 'Quern', bodies: [B('quernA'), B('quernB')], mergedThrough: 1 },
  { id: 'quernC', name: 'Sift', bodies: [B('quernC')] },
  ...FAR.map((f, i) => ({ id: f.name.toLowerCase(), name: f.name, far: i })),
];

// ---- the clock -----------------------------------------------------------
// The civil clock was set by the founders to turn once per round.  It does not
// quite.  One clock turn is this many internal time units.
export const CLOCK_TURN = 1.0043;

export const STEPS_PER_UNIT = 256; // integrator steps per internal time unit
export const SEED = 0x0a57e0;
