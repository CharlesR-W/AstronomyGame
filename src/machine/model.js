// The machine: a drawn instrument that explains the sky.
//
// A machine is wheels and spokes on a flat plan.
//
//   wheel  { id, pivot, period, phase }
//     pivot   'origin' or the id of a spoke whose tip carries this wheel
//     period  clock turns per revolution, signed (positive anticlockwise);
//             null for a wheel that does not turn (its spokes are posts)
//     phase   radians, the wheel's angle at the machine's reference time
//
//   spoke  { id, wheel, r, angle, carries }
//     r, angle  the tip, in the wheel's own turning frame
//     carries   a light id, 'eye', or null
//
// The tip of a spoke is where things are: a light, the eye, or the pivot of
// another wheel.  The machine says where each light would be seen from the
// eye, as a bearing on the plan.  It knows nothing about the world.

const TAU = 2 * Math.PI;

export function emptyMachine(tref = 0) {
  return {
    tref,
    wheels: [{ id: 'ground', pivot: 'origin', period: null, phase: 0 }],
    spokes: [],
    eye: 'origin', // 'origin' or a spoke id
    nextId: 1,
    locks: {}, // knob key -> true, excluded from truing up
  };
}

export function clone(m) { return JSON.parse(JSON.stringify(m)); }

const newId = (m, p) => `${p}${m.nextId++}`;

export function addPost(m, r, angle) {
  const s = { id: newId(m, 's'), wheel: 'ground', r, angle, carries: null };
  m.spokes.push(s);
  return s;
}

export function addWheel(m, pivot, period, r, angle) {
  const w = { id: newId(m, 'w'), pivot, period, phase: angle };
  m.wheels.push(w);
  const s = { id: newId(m, 's'), wheel: w.id, r, angle: 0, carries: null };
  m.spokes.push(s);
  return { wheel: w, spoke: s };
}

export function addSpoke(m, wheelId, r, angle) {
  const s = { id: newId(m, 's'), wheel: wheelId, r, angle, carries: null };
  m.spokes.push(s);
  return s;
}

export const wheelOf = (m, id) => m.wheels.find((w) => w.id === id);
export const spokeOf = (m, id) => m.spokes.find((s) => s.id === id);
export const spokesOn = (m, wheelId) => m.spokes.filter((s) => s.wheel === wheelId);
export const wheelsOn = (m, spokeId) => m.wheels.filter((w) => w.pivot === spokeId);

// the first spoke of a turning wheel defines the wheel's phase; its own angle is not a separate number
export function isLeadSpoke(m, s) {
  const w = wheelOf(m, s.wheel);
  return w.period !== null && spokesOn(m, w.id)[0] === s;
}

export function hang(m, spokeId, what) {
  for (const s of m.spokes) if (s.carries === what) s.carries = null;
  if (what === 'eye') { placeEye(m, spokeId); return; }
  if (m.eye === spokeId) m.eye = 'origin';
  spokeOf(m, spokeId).carries = what;
}

export function placeEye(m, where) {
  if (where !== 'origin') spokeOf(m, where).carries = null;
  m.eye = where;
}

// remove a spoke and everything it carries; a wheel left without spokes goes too
export function removeSpoke(m, spokeId) {
  for (const w of wheelsOn(m, spokeId)) removeWheel(m, w.id);
  const s = spokeOf(m, spokeId);
  if (!s) return;
  m.spokes = m.spokes.filter((x) => x !== s);
  if (m.eye === spokeId) m.eye = 'origin';
  if (s.wheel !== 'ground' && spokesOn(m, s.wheel).length === 0) m.wheels = m.wheels.filter((w) => w.id !== s.wheel);
}

export function removeWheel(m, wheelId) {
  if (wheelId === 'ground') return;
  for (const s of spokesOn(m, wheelId)) {
    for (const w of wheelsOn(m, s.id)) removeWheel(m, w.id);
    if (m.eye === s.id) m.eye = 'origin';
  }
  m.spokes = m.spokes.filter((s) => s.wheel !== wheelId);
  m.wheels = m.wheels.filter((w) => w.id !== wheelId);
}

// ---- where things are ------------------------------------------------------

// A compiled machine evaluates quickly at many times.
export function compile(m) {
  const wIndex = new Map(m.wheels.map((w, i) => [w.id, i]));
  const sIndex = new Map(m.spokes.map((s, i) => [s.id, i]));
  // order spokes so that a spoke comes after the spoke its wheel pivots on
  const order = [];
  const seen = new Set();
  const visit = (i, depth = 0) => {
    if (seen.has(i) || depth > 64) return;
    const w = m.wheels[wIndex.get(m.spokes[i].wheel)];
    if (w && w.pivot !== 'origin' && sIndex.has(w.pivot)) visit(sIndex.get(w.pivot), depth + 1);
    seen.add(i); order.push(i);
  };
  m.spokes.forEach((_, i) => visit(i));
  const n = m.spokes.length;
  const px = new Float64Array(n), py = new Float64Array(n);
  const eye = m.eye === 'origin' ? -1 : (sIndex.get(m.eye) ?? -1);
  const lights = new Map();
  m.spokes.forEach((s, i) => { if (s.carries && s.carries !== 'eye') lights.set(s.carries, i); });

  function positions(t) {
    const dt = t - m.tref;
    for (const i of order) {
      const s = m.spokes[i];
      const w = m.wheels[wIndex.get(s.wheel)];
      let ox = 0, oy = 0;
      if (w.pivot !== 'origin') { const p = sIndex.get(w.pivot); if (p !== undefined) { ox = px[p]; oy = py[p]; } }
      const a = w.phase + (w.period ? (TAU * dt) / w.period : 0) + s.angle;
      px[i] = ox + s.r * Math.cos(a);
      py[i] = oy + s.r * Math.sin(a);
    }
  }
  return {
    lights: [...lights.keys()],
    // positions of every spoke tip at time t: { x, y } typed arrays indexed like m.spokes, and the eye
    at(t) {
      positions(t);
      return { x: px, y: py, ex: eye < 0 ? 0 : px[eye], ey: eye < 0 ? 0 : py[eye] };
    },
    // bearing of a light from the eye at time t (NaN if the machine has no such light)
    bearing(id, t) {
      const i = lights.get(id);
      if (i === undefined) return NaN;
      positions(t);
      const ex = eye < 0 ? 0 : px[eye], ey = eye < 0 ? 0 : py[eye];
      return Math.atan2(py[i] - ey, px[i] - ex);
    },
    distance(id, t) {
      const i = lights.get(id);
      if (i === undefined) return NaN;
      positions(t);
      const ex = eye < 0 ? 0 : px[eye], ey = eye < 0 ? 0 : py[eye];
      return Math.hypot(py[i] - ey, px[i] - ex);
    },
  };
}

// ---- the free numbers ------------------------------------------------------

// Every number the builder chose.  key identifies it for locks; get/set reach
// into the machine.  kind sets how it is nudged and compared.
export function knobs(m) {
  const out = [];
  for (const w of m.wheels) {
    if (w.period === null) continue;
    out.push({ key: `${w.id}.period`, kind: 'period', part: w.id, get: () => w.period, set: (v) => { w.period = v; } });
    out.push({ key: `${w.id}.phase`, kind: 'angle', part: w.id, get: () => w.phase, set: (v) => { w.phase = v; } });
  }
  for (const s of m.spokes) {
    out.push({ key: `${s.id}.r`, kind: 'length', part: s.id, get: () => s.r, set: (v) => { s.r = Math.abs(v); } });
    if (!isLeadSpoke(m, s)) out.push({ key: `${s.id}.angle`, kind: 'angle', part: s.id, get: () => s.angle, set: (v) => { s.angle = v; } });
  }
  return out;
}

// Economy: how much machine it took.
export function economy(m) {
  const wheels = m.wheels.filter((w) => w.period !== null).length;
  return { wheels, spokes: m.spokes.length, numbers: knobs(m).length };
}
