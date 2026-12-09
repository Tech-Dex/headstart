// Cartoon animals from simple forms (Preston Blair's method), drawn with surface.js. animals.html is the page; this file is the engine.
//
// ---- The animal definition format. One file per animal in animals/, each registering itself in the shared window.ANIMALS
// (animals.html loads them with script tags, so it works from file:// where fetch() of a local file is blocked), and the
// dropdown is built from that register. A definition is { name, params } or { name, parts }:
//
//   (window.ANIMALS ||= {}).cat = { name: 'Cat', params: { snoutShape: 'ball', ... } };
//
// 1. params: a "standard animal": a head ball with a snout, ears, eyes and tail on it, and a pear (two legs) or barrel (four
//    legs) for the body. The numbers only move the sliders of the same name (see usePreset()); the line of action,
//    sweetness, the steps and the construction lines all belong to this kind.
// 2. parts: any list of parts, for animals that are not a head and a body (insects, say). Each part is
//      { id, shape: 'ellipsoid' | 'tube', size, at, rotate, parent, attach, colour }
//    - ellipsoid: size [rx, ry, rz] are its three radii. tube: size [length, radius] (a round-ended cylinder along its own +y).
//    - A part has its own frame: x right, y up, z forward (a tube's own up is its length). rotate [rx, ry, rz] turns that frame
//      in degrees, about x, then y, then z.
//    - Without parent, at [x, y, z] puts the part in the animal's space (y up, the head side is +z).
//      With parent: the id of an earlier part, and attach [x, y, z] says where on it this one is fixed, in the PARENT's frame and
//      in its own size: an ellipsoid's [0, 0, 1] is its front pole; on a tube y runs 0..1 along its length and x, z count radii.
//      The child's frame starts as the parent's, then rotate is applied. So a leg fixed to a body follows when the body is turned.
//    - The animal is scaled to fill the page. colour is optional ([r, g, b]).
//    - Optional label (the name in the list of parts; the id with a capital by default) and group (parts of one group get a quick pick button, e.g. 'Front left leg').
//    Every part also gets a perspective box (a small one, with its own vanishing points) like the standard animals.
// how high above the middle of the ball (in balls) each kind of ear reaches
const EAR_REACH = { pointed: size => 0.65 + 0.95 * size, round: size => 0.7 + 0.35 * size, long: size => 0.75 + 1.45 * size, hanging: () => 1 };
// a preset and Reset both start from the same calm, light C curve, standing straight
const POSE = { curve: 30, curveKind: 'c', lean: 0 };
const definition = () => ANIMALS[$('preset').value];
const usePreset = () => { for (const [id, v] of Object.entries({ ...definition().params, ...POSE })) $(id).value = v; };
for (const [id, { name }] of Object.entries(ANIMALS)) $('preset').append(new Option(name, id));

// a point on a ball (latitude up from the equator, longitude to the right of the face), and the ways along it
// the head can tip (nod, in radians, set by look()): every direction on the head is turned about the sideways axis, so ears, eyes, snout and lines all follow
let nod = 0;
const nodded = ([x, y, z]) => [x, y * Math.cos(nod) - z * Math.sin(nod), z * Math.cos(nod) + y * Math.sin(nod)];
const onBall = (lat, lon) => nodded([Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]);
const north = (lat, lon) => nodded([-Math.sin(lat) * Math.sin(lon), Math.cos(lat), -Math.sin(lat) * Math.cos(lon)]);
const east = lon => nodded([Math.cos(lon), 0, -Math.sin(lon)]);
// a small circle (or oval) drawn on a ball: wide to the east, high to the north, as seen from its middle
function ringOn(c, r, lat, lon, wide, high, n = 40) {
  const at = onBall(lat, lon), e = east(lon), up = north(lat, lon);
  return [...Array(n + 1).keys()].map(i => add(c, mul(unit(along([at, 1], [e, wide * Math.cos(i / n * 2 * Math.PI)], [up, high * Math.sin(i / n * 2 * Math.PI)])), r)));
}

// ---- sizes: every number comes from the sliders. y runs up from the hips.
function look(withBody) {
  const cute = value('cute') / 100, size = value('earSize') / 100, type = $('earType').value;
  const R0 = 1 + 0.4 * cute, s0 = 1 - 0.3 * cute;                                 // sweeter: a bigger head on a smaller body
  const up0 = R0 * Math.max(1, EAR_REACH[type](size)), four = withBody && $('legs').value === 'four';
  const tail0 = { none: 0, puff: 0.5, stub: 0.6, long: 1.4, bushy: 1.3 }[$('tailType').value];
  // ---- the line of action: ONE smooth curve, and the whole pose is built along it. It is drawn like a pen walking:
  // the direction w (from straight up, turning towards the way the animal faces) changes smoothly with the distance walked.
  // Two legs: from the floor between the feet, through the hips and body, to the head. Four legs: from the root of the tail,
  // along the back and up the neck, to the head. Either way it goes a little past the middle of the head.
  const amount = withBody ? value('curve') / 100 : 0, lean = withBody ? value('lean') / 100 : 0;
  const Lb0 = 1.7 * s0, rise0 = four ? 0.8 * s0 + 0.88 * R0 : 0, neck0 = 1.1 * rise0;                 // body length, and the length of the neck
  const D0 = 1.25 * s0 + 0.95 * R0, hip0 = 1.3 * s0;                                                  // two legs: hips to the head, floor to the hips
  const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const N = 320, spot = (list, d, size) => { const f = Math.min(Math.max(d / size, 0), N), i = Math.min(N - 1, Math.floor(f)); return add(list[i], mul(sub(list[i + 1], list[i]), f - i)); };
  // walk the curve once: a list of points, Lh long to the middle of the head and 0.9 balls more in all. neck: the length of the neck on four legs
  const build = (amount, lean, kind, neck) => {
    const Lh = four ? Lb0 + neck : hip0 + D0, total = Lh + 0.9 * R0, step0 = total / N;
    const bow = u => kind === 's' ? 1.5 * Math.cos(2 * Math.PI * u) : 1 - 2 * u;                      // C: one bend. S: a bend, then a bend back
    const heading = d => {
      const u = Math.min(1, d / Lh);
      // four legs: along the back, then up the neck at about 68 degrees, eased in so there is no corner. The back is level in the calm pose
      // (the calm C curve is taken out of it), so hips and shoulders stand equally high; Curve, Lean and the S shape tip it from there
      return four ? Math.PI / 2 - rad(68) * smooth((d - Lb0 + 0.5 * s0) / (0.5 * s0 + 0.55 * neck)) - 0.5 * (amount * bow(u) - POSE.curve / 100 * (1 - 2 * u)) : 0.8 * amount * bow(u);
    };
    const walk = [[0, 0, 0]];
    for (let i = 0; i < N; i++) { const w = heading((i + 0.5) * step0), [, y, z] = walk[i]; walk.push([0, y + step0 * Math.cos(w), z + step0 * Math.sin(w)]); }
    // lean: turn the whole line about a point that stays put: the feet on two legs, the middle of the back on four
    const pivot = four ? walk[Math.round(0.5 * Lb0 / step0)] : walk[0], pitch = rad((four ? 18 : 16) * lean);
    const pose = walk.map(([, y, z]) => [0, pivot[1] + (y - pivot[1]) * Math.cos(pitch) - (z - pivot[2]) * Math.sin(pitch), pivot[2] + (z - pivot[2]) * Math.cos(pitch) + (y - pivot[1]) * Math.sin(pitch)]);
    return { Lh, total, step0, pose };
  };
  const kind = $('curveKind').value, calm = build(POSE.curve / 100, 0, 'c', neck0);                  // calm: the pose you get at the defaults
  let made = build(amount, lean, kind, neck0);
  // four legs: however the line bends, the neck (chest to head) is never more than 15% longer than in the calm pose
  const reach = m => Math.hypot(...sub(spot(m.pose, m.Lh, m.step0), spot(m.pose, Lb0, m.step0)));
  if (four && withBody && reach(made) > 1.15 * reach(calm)) {
    let [short, long] = [0.3 * neck0, neck0];
    for (let i = 0; i < 14; i++) { const mid = (short + long) / 2; if (reach(build(amount, lean, kind, mid)) <= 1.15 * reach(calm)) short = mid; else long = mid; }
    made = build(amount, lean, kind, short);
  }
  const { Lh, total, step0, pose } = made;
  // the head tips a little with the end of the curve, at most 15 degrees, and not at all in the calm pose
  const slope = m => { const [, y0, z0] = spot(m.pose, m.Lh - 0.3 * R0, m.step0), [, y1, z1] = spot(m.pose, m.Lh, m.step0); return Math.atan2(z1 - z0, y1 - y0); };
  nod = withBody ? Math.max(-rad(15), Math.min(rad(15), 0.5 * (slope(made) - slope(calm)))) : 0;
  const floor0 = four ? -1.7 * s0 : 0;                                                                 // the floor: under the feet
  // Joint bend on four legs: the legs keep their lengths, so the body goes down instead (the same at the front and the back). A leg is 1.28 balls long
  // of the body, hanging 0.25 below the back to the ankle 0.17 above the floor; the front leg bends by twice 22 degrees at most, the hind leg more (its foot tips, 20 degrees at most)
  const drop0 = four && withBody ? 1.28 * s0 * (1 - Math.cos(value('bend') / 100 * rad(22))) : 0;
  // never let the belly sink into the floor: raise the body if a strong curve would
  const from = four ? 0 : Math.round(hip0 / step0), to = Math.round((four ? Lb0 : hip0 + 0.86 * D0) / step0);
  const lift = withBody ? Math.max(0, floor0 + 0.92 * s0 - (Math.min(...pose.slice(from, to + 1).map(p => p[1])) - drop0)) : 0;
  for (const p of pose) p[1] += lift - drop0;
  const head0 = withBody ? spot(pose, Lh, step0) : [0, 0, 0];
  const top = head0[1] + drop0 + up0, bottom = withBody ? floor0 : -R0, backZ = Math.min(...pose.slice(0, Math.round(Lh / step0) + 1).map(p => p[2]));
  const nose0 = head0[2] + 2.1 * R0, rear0 = four ? backZ - (0.8 + tail0) * s0 : backZ;                   // the page is filled by the animal, ears and feet too
  const fit = Math.min(1.6, 5 / (top - bottom), (four ? 7 : 9) / Math.max(0.01, nose0 - rear0));
  const R = R0 * fit, s = s0 * fit, step = step0 * fit;
  const shiftY = -(top + bottom) / 2 * fit, shiftZ = four ? -(nose0 + rear0) / 2 * fit : withBody ? -(backZ + Math.max(...pose.slice(0, Math.round(Lh / step0) + 1).map(p => p[2]))) / 2 * fit : 0;
  const line = pose.map(([, y, z]) => [0, y * fit + shiftY, z * fit + shiftZ]);                       // the curve where it is drawn
  const at = d => spot(line, d, step);
  const head = withBody ? at(Lh * fit) : [0, shiftY, 0];
  const floor = bottom * fit + shiftY, Lbody = Lb0 * fit;
  // tau: 0 at the hips (the tail root on four legs), 1 at the middle of the head
  const from0 = four ? 0 : hip0 * fit, axis = tau => at(from0 + tau * (Lh * fit - from0));
  const hips = at(from0), tailRoot = add(hips, [0, (four ? 0.1 : -0.25) * s, -0.6 * s]), bodyEnd = four ? Lbody / (Lh * fit) : 0.86;
  const standZ = four ? [0.12 * Lb0 * fit + shiftZ, 0.8 * Lb0 * fit + shiftZ] : [line[0][2]];            // where the feet are planted, whatever the curve
  const eyeLat = rad(-12 * cute), eyeLon = rad(26 * value('eyeApart') / 100), eyeSize = value('eyeSize') / 100 * (1 + 0.6 * cute);
  // the snout sits on the centre line, below the eye line, and points straight out of the middle of the ball
  const shape = $('snoutShape').value, long = value('snoutLong') / 100 * (1 - 0.45 * cute), wide = value('snoutWide') / 100;
  const r0 = (shape === 'ball' ? 0.36 : 0.3) * wide * R, r1 = shape === 'cone' ? 0.07 * R : r0;
  const snoutLat = eyeLat - Math.asin(Math.min(1, r0 / R)) - rad(6), dir = onBall(snoutLat, 0);     // its top edge stays just under the eye line
  const len = R * (shape === 'ball' ? 0.32 * long : shape === 'cone' ? 0.95 * long : 0.75 * long);
  const base = add(head, mul(dir, R * 0.75)), tip = add(base, mul(dir, len));
  const tt = shape === 'cone' ? 0.85 : 1, rr = Math.max(r0 + (r1 - r0) * tt, 0.09 * R);          // teeth hang from the front of the snout
  const mouth = add(add(base, mul(dir, len * tt)), mul(dir, shape === 'cone' ? 0.3 * rr : 0.8 * r1));
  return { cute, R, s, drop: drop0 * fit, hips, tailRoot, head, four, axis, at, bodyEnd, floor, standZ, hipLen: from0, Lbody, neckEnd: Lh * fit, mouth, rr, up: north(snoutLat, 0),
    loa: [0, total * fit], eyeLat, eyeLon, eyeW: 0.1 * eyeSize, eyeH: 0.14 * eyeSize,
    snoutLat, dir, r0, r1, base, tip, nose: { c: add(tip, mul(dir, r1 * 0.85)), r: Math.max(0.05 * R, 0.36 * r1) * (shape === 'cone' ? 1.4 : 1) } };
}

// ---- forms. A shape is { at(u, v), nu, nv, closed, rings, colour } as in organic-guide: u along it, v round it
// coarse while you drag or slide, full detail when you let go (as in the perspective guide)
let rough = false;
const detail = grid => rough ? grid.map(n => Math.ceil(n / 2)) : grid;
const ellipsoid = (c, [rx, ry, rz], colour, rings = [0.25, 0.5, 0.75], grid = [44, 72], axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) => ({ nu: detail(grid)[0], nv: detail(grid)[1], closed: true, rings, colour, axes,
  at: (u, v) => { const lat = Math.PI / 2 - u * Math.PI, lon = v * 2 * Math.PI; return add(c, [rx * Math.cos(lat) * Math.sin(lon), ry * Math.sin(lat), rz * Math.cos(lat) * Math.cos(lon)]); } });
const CAP = 0.14;
// a tube with round ends along path(t), radius(t) wide. flat < 1 squashes it along face(t): a flap of an ear
function tube(path, radius, flat, face, colour, rings = [0.3, 0.5, 0.7], grid = [22, 24]) {
  const at = (u, v) => {
    let t, r, shift = 0;
    if (u < CAP) { const a = u / CAP * Math.PI / 2; t = 0; r = radius(0) * Math.sin(a); shift = -radius(0) * Math.cos(a); }
    else if (u > 1 - CAP) { const a = (1 - u) / CAP * Math.PI / 2; t = 1; r = radius(1) * Math.sin(a); shift = radius(1) * Math.cos(a); }
    else { t = (u - CAP) / (1 - 2 * CAP); r = radius(t); }
    const T = unit(sub(path(Math.min(1, t + 0.002)), path(Math.max(0, t - 0.002)))), f = face(t);
    const B = unit(sub(f, mul(T, dot(f, T)))), N = cross(T, B), turn = v * 2 * Math.PI;
    return along([path(t), 1], [T, shift], [N, r * Math.cos(turn)], [B, r * flat * Math.sin(turn)]);
  };
  // the frame of the tube, for its box: across it (the way it is flattened), along it, and the third way
  const T = unit(sub(path(1), path(0))), f0 = face(0.5), f = Math.abs(dot(f0, T)) > 0.99 ? [1, 0, 0] : f0, B = unit(sub(f, mul(T, dot(f, T))));
  return { at, nu: detail(grid)[0], nv: detail(grid)[1], closed: true, rings, colour, axes: [B, T, cross(T, B)] };
}
// balls that stand in for a form, to tell what you can see: [centre, radius, owner]
const sweep = (path, radius, owner, n = 8) => [...Array(n + 1).keys()].map(i => [path(i / n), radius(i / n), owner]);

function earOf(a, side) {
  const { R, head } = a, size = value('earSize') / 100, type = $('earType').value, colour = [214, 176, 148];
  const on = (lat, lon) => add(head, mul(onBall(lat, lon), R));
  let lat = rad(50), lon = side * rad(40), n = onBall(lat, lon), from = on(lat, lon), path, radius, flat, face = () => n, ring = 0.3 * size;
  if (type === 'pointed') {                                                       // a flat cone, up and a little out
    const way = unit(along([n, 0.25], [nodded([side, 0, 0]), 0.3], [nodded([0, 1, 0]), 1]));
    from = add(head, mul(n, R * 0.85)); path = t => add(from, mul(way, 0.95 * R * size * t));
    radius = t => R * size * (0.3 * (1 - t) + 0.03 * t); flat = 0.4;
  } else if (type === 'round') {                                                  // a disc on the upper side of the ball (about ten and two o'clock), its face turned forward and a little out
    lat = rad(34); lon = side * rad(56); n = onBall(lat, lon); from = add(head, mul(n, R * 0.97));
    const way = north(lat, lon), turned = unit(along([n, 0.55], [nodded([0, 0, 1]), 0.75])); face = () => turned;
    path = t => add(from, mul(way, 0.02 * R * t)); radius = () => R * size * 0.32; flat = 0.55; ring = 0.32 * size;
  } else if (type === 'long') {                                                   // a tall flat tube, leaning out and back
    lat = rad(62); lon = side * rad(30); n = onBall(lat, lon); from = add(head, mul(n, R * 0.85)); face = () => n;
    const way = unit(nodded([side * 0.25, 1, -0.15]));
    path = t => add(from, mul(way, 1.5 * R * size * t)); radius = t => R * size * (0.17 - 0.02 * t); flat = 0.45; ring = 0.17 * size;
  } else {                                                                        // hangs down along the ball, a little off it
    // fixed high on the side of the ball, behind the eye, and lying along it down to just below the eye line
    const top = 52, back = 68, tip = a.eyeLat * 180 / Math.PI - 10, arc = (top - tip) * (0.6 + 0.4 * size);
    lat = rad(top); lon = side * rad(back); from = on(lat, lon);
    const at = t => [rad(top - arc * t), side * rad(back + 4 * t)], off = t => 1.02 + 0.05 * t * t;     // off: how far from the ball it lies
    path = t => add(head, mul(onBall(...at(t)), R * off(t))); face = t => onBall(...at(t));
    radius = t => R * size * (0.25 - 0.04 * t); flat = 0.3;
  }
  const thin = Math.max(flat, 0.5);
  return { shape: tube(path, radius, flat, face, colour, [0.35, 0.55, 0.75], [18, 20]), blockers: sweep(path, t => radius(t) * thin, 'ears', 6), lat, lon, ring };
}

// the animal's own sides: it faces +z, towards you, so its left is on your right (+x)
const SIDE = { '-1': 'right', 1: 'left' }, SIDE_NAME = { '-1': 'Right', 1: 'Left' };
// the forms that are shown, with the balls that tell what hides what. Each form says who it is (id, label, group) for the list of parts.
function forms(a, show, fresh) {
  const out = [], blockers = [], rings = (key, list) => !fresh || fresh(key) ? list : [];
  if (show.head) { out.push({ ...ellipsoid(a.head, [a.R, a.R, a.R], [226, 190, 160], rings('head', [0.25, 0.5, 0.75]), undefined, [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(nodded)), name: 'head', id: 'head', label: 'Head', group: 'Head and face' }); blockers.push([a.head, a.R, 'head']); }
  if (show.snout) {
    const path = t => add(a.base, mul(a.dir, mulLen(a) * t)), radius = t => a.r0 + (a.r1 - a.r0) * t;
    out.push({ ...tube(path, radius, 1, () => [0, 1, 0], [238, 208, 182], rings('snout', [0.3, 0.5, 0.7])), name: 'snout', id: 'snout', label: 'Snout', group: 'Head and face' });
    blockers.push(...sweep(path, radius, 'snout'));
  }
  if (show.nose && $('teeth').value !== 'none') for (const side of [-1, 1]) {                 // two teeth, in front of the lower lip
    const x = [side * 0.24 * a.rr, 0, 0];
    const top = sub(add(a.mouth, x), mul(a.up, 0.5 * a.rr)), bottom = sub(top, mul(a.up, 0.75 * a.rr));
    const tooth = t => add(top, mul(sub(bottom, top), t));
    out.push({ ...tube(tooth, () => 0.2 * a.rr, 0.45, () => a.dir, [250, 246, 236], [], [10, 12]), name: 'tooth', id: `tooth-${SIDE[side]}`, label: `${SIDE_NAME[side]} tooth`, group: 'Head and face' });
  }
  if (show.ears) for (const side of [-1, 1]) {
    const ear = earOf(a, side);
    out.push({ ...ear.shape, rings: rings('ears', ear.shape.rings), name: 'ear', id: `ear-${SIDE[side]}`, label: `${SIDE_NAME[side]} ear`, group: 'Head and face' }); blockers.push(...ear.blockers);
  }
  if (show.body) {
    const path = t => a.axis(a.bodyEnd * t);
    // a pear on two legs; on four a round barrel, so the back stays level and the belly is gently rounded
    const radius = a.four ? t => 0.74 * a.s * (1 + 0.1 * Math.sin(Math.PI * t)) * (1 - 0.05 * t) : t => 0.78 * a.s * (1 - 0.45 * t ** 1.4);
    out.push({ ...tube(path, radius, 1, () => a.four ? [0, 1, 0] : [0, 0, 1], [226, 190, 160], rings('body', [0.2, 0.4, 0.6, 0.8]), [48, 40]), name: 'body', id: 'body', label: 'Body', group: 'Body, neck and tail' });
    blockers.push(...sweep(path, t => radius(t) * 0.95, 'body', 12));
    if (a.four) {                                                                                    // a short neck: the same curve, from the chest up to the head
      const from = a.Lbody - 0.35 * a.s, to = a.neckEnd - 0.3 * a.R, r = 0.2 * (a.s + a.R);
      const neck = t => a.at(from + (to - from) * t);
      out.push({ ...tube(neck, t => r * (1 - 0.1 * t), 1, () => [1, 0, 0], [226, 190, 160], rings('body', [0.3, 0.6]), [18, 24]), name: 'neck', id: 'neck', label: 'Neck', group: 'Body, neck and tail' });
      blockers.push(...sweep(neck, t => r * 0.9, 'body', 5));
    }
    // Joint bend (0 to 1): knees, elbows and ankles. At 0 a leg or an arm is one straight cylinder, whose box is split in two halves; above 0 it is two
    // cylinders, the upper and the lower part, meeting in a knee or an elbow, and the foot tips about the ankle. The ends stay where they were (the hip, and
    // the foot on the floor), so nothing comes apart. forward: +1 the joint points forward (a knee), -1 backward (an elbow).
    const bend = value('bend') / 100;
    const limb = (top, bottom, thick, kind, id, label, forward = 1, share = 0.5) => {                                      // a cylinder with a round foot or hand
      if (bend) {
        const c = unit(sub(bottom, top)), way = unit(sub([0, 0, 1], mul(c, c[2]))), knee = add(mul(add(top, bottom), 0.5), mul(way, forward * 0.3 * bend * Math.hypot(...sub(bottom, top))));
        for (const [from, to, part] of [[top, knee, 'upper'], [knee, bottom, 'lower']]) {
          const piece = t => add(from, mul(sub(to, from), t));
          out.push({ ...tube(piece, () => thick * a.s, 1, () => [0, 0, 1], [206, 172, 146], rings('body', [0.5]), [12, 16]), name: kind, id: `${id}-${part}`, label: `${label}: ${part}`, group: label });
          blockers.push(...sweep(piece, () => 0.92 * thick * a.s, 'body', 5));
        }
        return;
      }
      const leg = t => add(top, mul(sub(bottom, top), t));
      out.push({ ...tube(leg, () => thick * a.s, 1, () => [0, 0, 1], [206, 172, 146], rings('body', [0.5]), [12, 16]), name: kind, group: label, pieces: [{ id: `${id}-upper`, label: `${label}: upper`, u: [0, share] }, { id: `${id}-lower`, label: `${label}: lower`, u: [share, 1] }] });
      blockers.push(...sweep(leg, () => 0.92 * thick * a.s, 'body', 5));
    };
    // a leg on four legs: it keeps its length at every bend. The upper part is share of it (the hind leg: hip to hock, the front leg: shoulder to elbow);
    // the joint (hock, elbow) points backward, off the line from the top to the ankle. `flat` is where the ankle is at bend 0, `top` is where the body now hangs it.
    const legOf = (top, ankle, flat, id, label, share) => {
      const L = Math.hypot(...sub(add(top, [0, a.drop, 0]), flat));
      if (!bend) return limb(top, flat, 0.16, 'leg', id, label, 1, share);
      const l1 = share * L, l2 = L - l1, D = Math.min(L, Math.max(Math.abs(l1 - l2) + 1e-6, Math.hypot(...sub(ankle, top))));
      const c = unit(sub(ankle, top)), back = [0, 0, -1], n = unit(sub(back, mul(c, dot(back, c)))), p = (l1 * l1 - l2 * l2 + D * D) / (2 * D);
      const joint = add(add(top, mul(c, p)), mul(n, Math.sqrt(Math.max(0, l1 * l1 - p * p))));
      for (const [from, to, part] of [[top, joint, 'upper'], [joint, ankle, 'lower']]) {
        const piece = t => add(from, mul(sub(to, from), t));
        out.push({ ...tube(piece, () => 0.16 * a.s, 1, () => [0, 0, 1], [206, 172, 146], rings('body', [0.5]), [12, 16]), name: 'leg', id: `${id}-${part}`, label: `${label}: ${part}`, group: label });
        blockers.push(...sweep(piece, () => 0.92 * 0.16 * a.s, 'body', 5));
      }
    };
    const round = (c, radii, name, id, label, group, pitch = 0) => {
      const sh = ellipsoid(c, radii.map(r => r * a.s), [206, 172, 146], rings('body', [0.5]), [14, 20]);
      if (pitch) {                                                                                  // the foot tipped about its middle: the heel up (pitch > 0)
        const turn = v => [v[0], v[1] * Math.cos(pitch) - v[2] * Math.sin(pitch), v[1] * Math.sin(pitch) + v[2] * Math.cos(pitch)], at = sh.at;
        sh.at = (u, v) => add(c, turn(sub(at(u, v), c))); sh.axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(turn);
      }
      out.push({ ...sh, name, id, label, group }); blockers.push([c, 0.17 * a.s, 'body']);
    };
    // a foot tipped by the ankle still stands on the floor: lifted just enough that its lowest point touches it. Gives its middle, and the ankle on it.
    const standing = (x, zMiddle, radii, back, pitch) => {
      const [, ry, rz] = radii.map(r => r * a.s), up = Math.hypot(ry * Math.cos(pitch), rz * Math.sin(pitch)), c = [x, a.floor + up, zMiddle];
      return { c, ankle: add(c, [0, 0.03 * a.s * Math.cos(pitch) + back * a.s * Math.sin(pitch), 0.03 * a.s * Math.sin(pitch) - back * a.s * Math.cos(pitch)]) };
    };
    for (const side of [-1, 1]) {
      const x = side * 0.3 * a.s, foot = a.floor + 0.14 * a.s;                                    // the feet stay planted on the floor: the legs slant to reach them
      if (a.four) a.standZ.forEach((z, i) => {                                                    // hind legs under the rump, front legs under the chest
        const at = a.at([0.12, 0.8][i] * a.Lbody);
        const id = `${['hind', 'front'][i]}-${SIDE[side]}-leg`, label = `${['Hind', 'Front'][i]} ${SIDE[side]} leg`;
        const pitch = bend && i === 0 ? bend * rad(20) : 0, stand = bend ? standing(x, z + 0.1 * a.s, [0.2, 0.14, 0.3], 0.1, pitch) : null;      // hind feet tip, front feet stay flat
        legOf([x, at[1] - 0.25 * a.s, at[2]], bend ? stand.ankle : null, [x, foot + 0.03 * a.s, z], id, label, i === 0 ? 0.6 : 0.5);
        round(bend ? stand.c : [x, foot, z + 0.1 * a.s], [0.2, 0.14, 0.3], 'foot', `${id}-foot`, `${['Hind', 'Front'][i]} ${SIDE[side]} foot`, label, pitch);
      }); else {
        const way = unit(sub(a.at(a.hipLen + 0.05 * a.s), a.at(a.hipLen - 0.05 * a.s))), top = sub(a.hips, mul(way, 0.35 * a.s));
        const pitch = bend * rad(25), stand = bend ? standing(x, a.standZ[0] + 0.14 * a.s, [0.22, 0.14, 0.34], 0.14, pitch) : null;
        limb([x, top[1], top[2]], bend ? stand.ankle : [x, foot + 0.03 * a.s, a.standZ[0]], 0.16, 'leg', `${SIDE[side]}-leg`, `${SIDE_NAME[side]} leg`, 1);
        round(bend ? stand.c : [x, foot, a.standZ[0] + 0.14 * a.s], [0.22, 0.14, 0.34], 'foot', `${SIDE[side]}-foot`, `${SIDE_NAME[side]} foot`, `${SIDE_NAME[side]} leg`, pitch);
        // arms: a cylinder from the shoulder, hanging a little out from the pear, with a round hand
        const shoulder = add(path(0.72), [side * radius(0.72) * 0.85, 0, 0]), hand = add(shoulder, [side * 0.55 * a.s, -0.85 * a.s, 0.1 * a.s]);
        limb(shoulder, hand, 0.12, 'arm', `${SIDE[side]}-arm`, `${SIDE_NAME[side]} arm`, -1);
        round(hand, [0.15, 0.15, 0.15], 'hand', `${SIDE[side]}-hand`, `${SIDE_NAME[side]} hand`, `${SIDE_NAME[side]} arm`);
      }
    }
  }
  if (show.body && $('tailType').value !== 'none') {                                            // behind the rump, curling up
    const type = $('tailType').value, root = a.tailRoot, colour = [226, 190, 160];
    if (type === 'puff') {
      const c = add(root, [0, 0.05 * a.s, -0.2 * a.s]);
      out.push({ ...ellipsoid(c, [0.3 * a.s, 0.3 * a.s, 0.3 * a.s], colour, rings('body', [0.5]), [16, 24]), name: 'tail', id: 'tail', label: 'Tail', group: 'Body, neck and tail' }); blockers.push([c, 0.28 * a.s, 'body']);
    } else {
      const [length, curl, radius] = { stub: [0.55, 0.3, t => a.s * (0.15 - 0.05 * t)], long: [1.6, 0.9, () => 0.09 * a.s],
        bushy: [1.5, 0.8, t => a.s * (0.15 + 0.17 * Math.sin(Math.PI * Math.min(1, t * 1.1)))] }[type];
      const path = t => add(root, [0, length * curl * a.s * t * t, -length * a.s * t * 0.9]);
      out.push({ ...tube(path, radius, 1, () => [1, 0, 0], colour, rings('body', [0.5]), [20, 16]), name: 'tail', id: 'tail', label: 'Tail', group: 'Body, neck and tail' });
      blockers.push(...sweep(path, t => radius(t) * 0.9, 'body', 6));
    }
  }
  return { shapes: out, blockers };
}
const mulLen = a => Math.hypot(...sub(a.tip, a.base));

// ---- an animal made of a list of parts (format: top of this file). Returns the same { shapes, blockers } as forms()
const ROT = ([rx, ry, rz]) => {                                                    // the frame turned about x, then y, then z (degrees)
  const turn = (v, k, a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)), [i, j] = [[1, 2], [2, 0], [0, 1]][k], w = [...v]; w[i] = v[i] * c - v[j] * s; w[j] = v[i] * s + v[j] * c; return w; };
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => turn(turn(turn(v, 0, rx), 1, ry), 2, rz));
};
const who = p => ({ name: p.id, id: p.id, label: p.label || p.id[0].toUpperCase() + p.id.slice(1).replace(/[-_]+/g, ' '), group: p.group });
function partsOf(def) {
  const placed = {}, raw = [];
  for (const p of def.parts) {
    const up = p.parent ? placed[p.parent] : null, r = ROT(p.rotate || [0, 0, 0]);
    if (p.parent && !up) throw new Error(`part ${p.id}: the parent ${p.parent} must come before it`);
    // the frame of the part: its parent's, turned by rotate, at the fixed point (the parent's frame and size)
    const base = up ? up.axes : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const axes = r.map(v => along(...v.map((k, i) => [base[i], k]))), tube = p.shape === 'tube';
    const own = up && up.tube ? [up.size[1], up.size[0], up.size[1]] : up ? up.size : [1, 1, 1];
    const local = up ? (p.attach || [0, 0, 0]).map((k, i) => k * own[i]) : [0, 0, 0];
    const origin = up ? add(up.origin, along(...local.map((k, i) => [up.axes[i], k]))) : p.at || [0, 0, 0];
    placed[p.id] = { origin, axes, tube, size: p.size };
    raw.push({ ...p, origin, axes, tube });
  }
  // scale and centre to fill the page, whatever the units of the definition
  const make = k => raw.map(p => {
    const colour = p.colour || [226, 190, 160], o = mul(p.origin, k);
    if (p.tube) {
      const [length, radius] = p.size, path = t => add(o, mul(p.axes[1], length * k * t));
      return { ...tube(path, () => radius * k, 1, () => p.axes[2], colour, [0.5], [14, 18]), ...who(p), blocker: [...sweep(path, () => radius * k * 0.95, p.id, 5)] };
    }
    const sh = ellipsoid([0, 0, 0], p.size.map(r => r * k), colour, [0.25, 0.5, 0.75], undefined, p.axes), at = sh.at;
    return { ...sh, at: (u, v) => add(o, along(...at(u, v).map((c, i) => [p.axes[i], c]))), ...who(p), blocker: [[o, Math.min(...p.size) * k * 0.95, p.id]] };
  });
  const [low, high] = boundsOf(make(1));
  const k = Math.min(1.6, 5 / (high[1] - low[1]), 7 / (high[2] - low[2]), 7 / (high[0] - low[0])), mid = mul(add(low, high), -0.5 * k);
  const shapes = make(k).map(sh => ({ ...sh, at: (u, v) => add(sh.at(u, v), mid) }));
  return { shapes, blockers: shapes.flatMap(sh => sh.blocker.map(([c, r, owner]) => [add(c, mid), r, owner])) };
}

// ---- what can be seen. The camera in the animal's own space, and a ray from it to the point
const eyeAt = () => {
  const turn = rad(value('turn')), tilt = rad(value('tilt')), D = far(), z = D * Math.cos(tilt);
  return [-z * Math.sin(turn), D * Math.sin(tilt), z * Math.cos(turn)];
};
let blockers = [];
// is p in view, or is a form in front of it? Forms of the owner named in `except` do not count.
function seen(p, except) {
  const eye = eyeAt(), to = sub(p, eye), far = Math.hypot(...to), d = mul(to, 1 / far);
  return blockers.every(([c, r, owner]) => {
    if (owner === except) return true;
    const o = sub(eye, c), b = dot(o, d), q = b * b - (dot(o, o) - r * r);
    return q < 0 || -b + Math.sqrt(q) < 0 || -b - Math.sqrt(q) > far - 0.03;
  });
}
// a line on the animal: solid where you see it; with Draw through, the hidden part is faint and dashed
function trace(points, colour, width = 3, dash = [], except) {
  const shown = points.map(p => seen(p, except));
  for (const wanted of [true, false]) {
    if (!wanted && !$('through').checked && !$('construct').checked) continue;
    let run = [];
    const flush = () => { if (run.length > 1) line(run.map(project), wanted ? colour : colour + '66', wanted ? width : 1.5, wanted ? dash : [6, 6]); run = []; };
    points.forEach((p, i) => { if (shown[i] === wanted) run.push(p); else flush(); });
    flush();
  }
  return points.filter((p, i) => shown[i]);
}
// a word on the picture, at the visible point of a line that is highest on the page (or as `pick` says)
function tag(text, points, colour, pick = (p, q) => p[1] < q[1]) {
  if (!points.length) return;
  const best = points.map(project).reduce((p, q) => pick(q, p) ? q : p);
  note(text, [best[0] + 14, best[1] - 10], colour);
}

// ---- the lines of the construction
const GREEN = '#2b8a3e', RED = '#d6336c', ORANGE = '#e8590c', PURPLE = '#7048e8', BLUE = '#1971c2';
const loop = (n, at) => [...Array(n + 1).keys()].map(i => at(i / n * 2 * Math.PI));
function centreLine(a, words) {                                                    // up the front, over the top, down the back; and along the snout
  const round = trace(loop(120, t => add(a.head, mul(onBall(t - Math.PI / 2, 0), a.R * 1.004))), GREEN, 3, [14, 6, 3, 6]);
  if (show.snout) {
    const up = north(a.snoutLat, 0), top = [...Array(21).keys()].map(i => { const t = i / 20; return add(add(a.base, mul(a.dir, mulLen(a) * t)), mul(up, (a.r0 + (a.r1 - a.r0) * t) * 1.004)); });
    trace(top, GREEN, 3, [14, 6, 3, 6], 'snout');
  }
  if (words) tag('centre line', round, GREEN);
}
function eyeLine(a, words) {                                                       // all the way round the ball at eye level
  const round = trace(loop(120, t => add(a.head, mul(onBall(a.eyeLat, t), a.R * 1.004))), RED, 3);
  if (words) tag('eye line', round, RED, (p, q) => p[0] > q[0]);
}
const dot3 = (p, colour) => { g.fillStyle = colour; g.beginPath(); g.arc(...project(p), 7, 0, 2 * Math.PI); g.fill(); };
function snoutGuide(a, words) {
  line([project(a.head), project(a.tip)], ORANGE, 3, [8, 6]);                      // straight out of the middle of the ball
  dot3(a.head, ORANGE);
  const reach = Math.asin(Math.min(1, a.r0 / a.R));
  trace(ringOn(a.head, a.R * 1.004, a.snoutLat, 0, reach, reach), ORANGE, 3, [], 'snout');
  if (words) tag('snout axis', [a.tip], ORANGE, () => true);
}
function earGuide(a, ears, words) {                                                // a ring on the ball where each ear is fixed
  for (const ear of ears) {
    const ring = trace(ringOn(a.head, a.R * 1.004, ear.lat, ear.lon, ear.ring, ear.ring), PURPLE, 3, [], 'ears');
    if (words && ear.lon > 0) tag('ear base', ring, PURPLE);
  }
}
function lineOfAction(a, words) {
  const [d0, d1] = a.loa;
  const main = [...Array(61).keys()].map(i => project(a.at(d0 + (d1 - d0) * i / 60)));
  // four legs: the line starts at the root of the tail and joins the back smoothly (a Hermite curve that leaves the tail root towards the body and arrives along the line)
  const ext = [];
  if (a.four) {
    const p0 = a.tailRoot, p1 = a.at(d0), len = Math.hypot(...sub(p1, p0)), m0 = mul(unit(sub(p1, p0)), len), m1 = mul(unit(sub(a.at(d0 + 0.05 * a.s), p1)), len);
    for (let i = 0; i < 12; i++) {
      const t = i / 12, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, -2 * t ** 3 + 3 * t * t, t ** 3 - t * t];
      ext.push(project([0, 1, 2].map(k => h[0] * p0[k] + h[1] * m0[k] + h[2] * p1[k] + h[3] * m1[k])));
    }
  }
  const pts = [...ext, ...main], n = pts.length - 1;
  line(pts, BLUE, 5);
  const [x, y] = pts[n], [px, py] = pts[n - 4], d = Math.hypot(x - px, y - py) || 1, ux = (x - px) / d, uy = (y - py) / d;
  g.fillStyle = BLUE; g.beginPath(); g.moveTo(x + ux * 14, y + uy * 14); g.lineTo(x - ux * 8 - uy * 12, y - uy * 8 + ux * 12); g.lineTo(x - ux * 8 + uy * 12, y - uy * 8 - ux * 12); g.fill();
  if (words) note('line of action', [main[22][0] + 16, main[22][1]], BLUE);
}

// ---- eyes and nose: drawn on the ball, so they get narrower as their side turns away
function eyes(a) {
  for (const side of [-1, 1]) {
    const ring = ringOn(a.head, a.R * 1.004, a.eyeLat, side * a.eyeLon, a.eyeW, a.eyeH).filter(p => seen(p));
    if (ring.length < 3) continue;
    g.beginPath(); ring.map(project).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath();
    g.fillStyle = '#212529'; if ($('construct').checked) { g.strokeStyle = '#212529'; g.lineWidth = 3; g.stroke(); continue; } g.fill();
    const shine = ringOn(a.head, a.R * 1.006, a.eyeLat + 0.35 * a.eyeH, side * a.eyeLon - side * 0.3 * a.eyeW, 0.3 * a.eyeW, 0.3 * a.eyeW, 16).filter(p => seen(p));
    if (shine.length > 3) { g.beginPath(); shine.map(project).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fillStyle = '#fff'; g.fill(); }
  }
}
function nose(a) {                                                                 // a small ball on the tip of the snout
  const { c, r } = a.nose, eye = eyeAt(), to = sub(eye, c), d = Math.hypot(...to), n = mul(to, 1 / d);
  if (!seen(add(c, mul(n, r)), 'snout')) return;
  const u = unit(cross(n, [0, 1, 0])), w = cross(n, u), mid = add(c, mul(n, r * r / d)), rr = r * Math.sqrt(1 - r * r / (d * d));
  const ring = [...Array(41).keys()].map(i => project(along([mid, 1], [u, rr * Math.cos(i / 40 * 2 * Math.PI)], [w, rr * Math.sin(i / 40 * 2 * Math.PI)])));
  g.beginPath(); ring.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fillStyle = '#3a2a26';
  if ($('construct').checked) { g.strokeStyle = '#3a2a26'; g.lineWidth = 3; g.stroke(); return; }
  g.fill();
  const [sx, sy] = project(add(add(c, mul(n, r * 0.7)), mul(w, r * 0.35)));
  g.fillStyle = '#ffffffaa'; g.beginPath(); g.arc(sx - 3, sy - 3, 5, 0, 2 * Math.PI); g.fill();
}

// ---- the horizon, as in the perspective guide: every direction that is level in the animal's space meets it
const horizonAt = () => H / 2 - ZOOM * far() * Math.tan(rad(value('tilt')));
const horizonLine = () => {
  const k = g.getTransform().a, y = horizonAt();
  line([[-W * 5, y], [W * 6, y]], '#868e96', 2, [14, 8]);
  g.fillStyle = '#868e96'; g.font = `${22 / k}px system-ui`; g.fillText('horizon (eye level)', W / 2 - W / (2 * k) + 14 / k, y + 26 / k);
};

// ---- a small perspective box round each form, each with its own vanishing points (the perspective guide: "each box its own points")
// The box is fitted to the form in the form's own frame (axes), so it follows how the form is turned and tilted.
const boxes = new WeakMap();                                     // a form's boxes are worked out once for each picture
// the box of a form, or of one piece of it (u from the start to the end of the form: the upper half of a leg is u 0 to 0.5)
function boxOf(s, piece) {
  const mine = boxes.get(s) || boxes.set(s, {}).get(s), key = piece ? piece.id : '';
  if (mine[key]) return mine[key];
  const axes = s.axes || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], low = [Infinity, Infinity, Infinity], high = low.map(v => -v), [nu, nv] = rough ? [16, 16] : [30, 32], [u0, u1] = piece ? piece.u : [0, 1];
  for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) { const p = s.at(u0 + (u1 - u0) * u / nu, v / nv); axes.forEach((a, i) => { const d = dot(p, a); low[i] = Math.min(low[i], d); high[i] = Math.max(high[i], d); }); }
  return mine[key] = { name: s.name, axes, corner: n => along(...axes.map((a, i) => [a, (n & 1 << i ? high : low)[i]])) };
}
// the parts of an animal that can have a box: one per form, or one per piece of a form (the two halves of a leg)
const partsOfShapes = shapes => shapes.filter(s => s.axes && (s.id || s.pieces)).flatMap(s => s.pieces ? s.pieces.map(p => ({ ...p, group: s.group, shape: s, piece: p })) : [{ id: s.id, label: s.label, group: s.group, shape: s }]);
// directions that agree (up to the sign) share a colour and a vanishing point. The animal's own three axes are red, green and blue as in the big box.
const OWN_COLOURS = ['#e8590c', '#7048e8', '#0c8599', '#a61e4d', '#e67700', '#1864ab', '#5c940d', '#862e9c'];
// the parts picked in the list: kept as one text in a hidden control, so that store.js saves it like the other settings
const picked = () => new Set($('vpParts').value.split(',').filter(Boolean));
function smallBoxes(shapes, alpha, lines) {
  if (!$('pparts').checked) return Object.assign([], { boxes: 0 });
  const chosen = step ? null : picked();                                    // the steps show every form; the full view only the parts picked
  const same = (a, b) => Math.abs(dot(a, b)) > 0.99996, world = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], found = [];
  const kind = (d, name) => {
    const w = world.findIndex(a => same(a, d));
    if (w >= 0) return { key: 'w' + w, colour: AXIS_COLOURS[w], word: AXIS_NAMES[w] };
    let c = found.find(f => same(f.d, d));
    if (!c) found.push(c = { d, key: 'o' + found.length, colour: OWN_COLOURS[found.length % OWN_COLOURS.length], own: true });
    return c;
  };
  const points = new Map(), only = chosen && $('onlyBoxes').checked;     // one entry for each vanishing point
  let drawnBoxes = 0;
  g.save(); g.globalAlpha = alpha;
  for (const part of partsOfShapes(shapes)) {
    const mine = !chosen || chosen.has(part.id);
    if (only && !mine) continue;                                             // only the boxes of the parts picked
    drawnBoxes++;
    const box = boxOf(part.shape, part.piece), corner = n => project(box.corner(n));
    for (let axis = 0; axis < 3; axis++) {
      const d = box.axes[axis], kd = kind(d), v = vanishing(d), froms = [];
      for (const n of [0, 1, 2, 3, 4, 5, 6, 7].filter(n => !(n & 1 << axis))) {
        const ends = [corner(n), corner(n | 1 << axis)];
        if (v) froms.push(Math.hypot(ends[0][0] - v[0], ends[0][1] - v[1]) > Math.hypot(ends[1][0] - v[0], ends[1][1] - v[1]) ? ends[0] : ends[1]);
        line(ends, kd.colour, mine ? 2.5 : 1.5);
      }
      if (lines && mine && v && $('vps').checked) {
        // a point that two parts share (the same direction) is one point, and says so
        const at = points.get(kd.key) || points.set(kd.key, { v, kd, froms: [], parts: [], names: [] }).get(kd.key);
        at.froms.push(...(chosen ? froms : froms.slice(0, 1))); at.parts.push(part); at.names.push(part.label);
      }
    }
  }
  g.restore();
  // the lines to the points, over the figure, and each point once: a ring round it when several parts meet in it
  const k = +$('pull').value / 100, labels = [];
  for (const { v, kd, froms, parts } of points.values()) {
    g.save(); g.globalAlpha = Math.min(1, alpha * 2.2);
    for (const from of froms) line([from, v], kd.colour + (chosen ? '99' : '66'), 1.5);
    arrowsTo(froms, v, kd.colour);
    g.restore();
    g.fillStyle = kd.colour; g.beginPath(); g.arc(...v, 8 / k, 0, 2 * Math.PI); g.fill();
    if (parts.length > 1) { g.strokeStyle = kd.colour; g.lineWidth = 3 / k; g.beginPath(); g.arc(...v, 15 / k, 0, 2 * Math.PI); g.stroke(); }
    if (chosen) labels.push({ text: pointName(parts), colour: kd.colour, at: froms.map(f => leaves(f, v)).find(Boolean) || v, off: !!froms.map(f => leaves(f, v)).find(Boolean) });
  }
  if (labels.length) placeLabels(labels, [figureBox(shapes), ...($('horizon').checked ? [horizonBox()] : [])]);
  const result = [...points.values()];                                       // what was drawn, for the self-check
  result.boxes = drawnBoxes;
  return result;
}
// the name of a point: a limb is named once ("Front left leg: upper + lower + foot"), other parts are listed short ("Head + Snout")
const LIMB = /\b(leg|arm)$/;
function pointName(parts) {
  const same = parts.every(p => p.group === parts[0].group);
  if (parts.length > 1 && same && LIMB.test(parts[0].group)) return `${parts[0].group}: ${parts.map(p => p.label.includes(': ') ? p.label.split(': ')[1] : p.label.split(' ').pop().toLowerCase()).join(' + ')}`;
  const limbs = [...new Set(parts.map(p => p.group))];
  const names = parts.every(p => LIMB.test(p.group || '')) && limbs.length > 1 ? limbs : parts.map(p => p.label);     // several limbs: the limbs, not every part
  return names.length > 3 ? `${names.slice(0, 3).join(' + ')} + ${names.length - 3} more` : names.join(' + ');
}
// rectangles on the page (as [left, top, right, bottom]) that names keep out of: the figure, and the word "horizon"
const figureBox = shapes => {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const sh of shapes) for (let u = 0; u <= 10; u++) for (let v = 0; v <= 8; v++) { const [x, y] = project(sh.at(u / 10, v / 8)); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
  return box;
};
const horizonBox = () => { const k = g.getTransform().a, y = horizonAt(), left = W / 2 - W / (2 * k) + 14 / k; return [left, y + 26 / k - 22 / k, left + 190 / k, y + 26 / k + 6 / k]; };
// put each name beside its point (or, for a point off the page, inside the page edge where its lines leave), never on the figure or on another name
function placeLabels(labels, avoid) {
  const k = g.getTransform().a, h = 22 / k, gap = 24 / k, placed = [...avoid];
  const left = W / 2 - W / 2 / k + 10 / k, right = W / 2 + W / 2 / k - 10 / k, top = H / 2 - H / 2 / k + 22 / k, bottom = H / 2 + H / 2 / k - 10 / k;
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  g.save(); g.font = `bold ${20 / k}px system-ui, sans-serif`;
  for (const l of labels) {
    const w = g.measureText(l.text).width, [ax, ay] = l.at;
    // beside the point; at a page edge, away from that edge
    const side = l.off ? [ax - left, right - ax, ay - top, bottom - ay].indexOf(Math.min(ax - left, right - ax, ay - top, bottom - ay)) : 0;
    const beside = [[ax + gap, ay], [ax - w - gap, ay], [ax - w / 2, ay - gap / 2], [ax - w / 2, ay + gap]];
    const order = l.off ? [[0, 1, 2, 3], [1, 0, 2, 3], [2, 3, 0, 1], [3, 2, 0, 1]][side] : [0, 1, 2, 3];
    let best = null;
    const fits = (x, y) => { const r = [x, y - h * 0.85, x + w, y + h * 0.2]; return placed.some(p => hit(r, p)) ? null : { x, y, r }; };
    const inside = (x, y) => [Math.max(left, Math.min(right - w, x)), Math.max(top, Math.min(bottom, y))];
    search: for (const step of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) for (const n of order) {
      best = fits(...inside(beside[n][0], beside[n][1] + step * h));
      if (best) break search;
    }
    if (!best) {                                                 // no free place beside the point (it is on the figure): outside the figure, with a line to the point
      const [fl, ft, fr, fb] = avoid[0], outside = [[ax - w / 2, ft - 8 / k], [ax - w / 2, fb + 30 / k], [fl - w - 10 / k, ay], [fr + 10 / k, ay]];
      outside.sort((a, b) => Math.hypot(a[0] + w / 2 - ax, a[1] - ay) - Math.hypot(b[0] + w / 2 - ax, b[1] - ay));
      search2: for (const step of [0, 1, -1, 2, -2, 3, -3]) for (const [x, y] of outside) { best = fits(...inside(x, y + step * h)); if (best) break search2; }
      best ||= { x: left, y: top, r: [left, top - h, left + w, top] };
      const [bx, by] = [Math.max(best.r[0], Math.min(ax, best.r[2])), Math.max(best.r[1], Math.min(ay, best.r[3]))];
      line([[ax, ay], [bx, by]], l.colour + 'aa', 1.5, [5, 4]);
    }
    placed.push(best.r);
    note(l.text, [best.x, best.y], l.colour);
  }
  g.restore();
}
// an arrowhead where lines to a point that is off the page leave it
function arrowsTo(froms, v, colour) {
  const k = g.getTransform().a;
  for (const from of froms) {
    const exit = leaves(from, v);
    if (!exit) continue;
    const long = Math.hypot(v[0] - from[0], v[1] - from[1]), d = [(v[0] - from[0]) / long, (v[1] - from[1]) / long], size = 14 / k;
    g.fillStyle = colour; g.beginPath(); g.moveTo(...exit);
    for (const side of [1, -1]) g.lineTo(exit[0] - d[0] * size - side * d[1] * size / 2, exit[1] - d[1] * size + side * d[0] * size / 2);
    g.fill();
  }
}

// ---- the list of parts: a check box for each part of this animal (as it stands now), and quick picks for None, All and each limb
let listed = '';
// the order of the list: head, body, then the limbs one by one (front before hind, left before right); other animals keep their own order
const LIMB_ORDER = ['Head and face', 'Body, neck and tail', 'Front left leg', 'Front right leg', 'Hind left leg', 'Hind right leg', 'Left leg', 'Right leg', 'Left arm', 'Right arm'];
const listOrder = parts => parts.map((p, i) => [p, i]).sort(([a, i], [b, j]) => (LIMB_ORDER.indexOf(a.group) + 1 || 99) - (LIMB_ORDER.indexOf(b.group) + 1 || 99) || i - j).map(([p]) => p);
function syncPartList(shapes) {
  const list = $('partList'), parts = step ? null : listOrder(partsOfShapes(shapes));
  if (!parts) return;                                                               // the steps do not use the list
  const key = parts.map(p => p.id).join();
  const pick = ids => { $('vpParts').value = [...ids].join(','); draw(); };
  if (key !== listed) {
    listed = key;
    list.querySelector('.partRows')?.remove();
    const rows = document.createElement('div'), buttons = document.createElement('div'), grid = document.createElement('div');
    rows.className = 'partRows'; buttons.className = 'viewkeep'; grid.className = 'shows';
    const button = (text, change) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = change; buttons.append(b); };
    button('None', () => pick([]));
    button('All', () => pick([...picked(), ...parts.map(p => p.id)]));
    // a quick pick for each group of several parts that has a name: a limb, the head and face, the body
    const groups = new Map();
    for (const p of parts) if (p.group) (groups.get(p.group) || groups.set(p.group, []).get(p.group)).push(p.id);
    for (const [name, ids] of groups) if (ids.length > 1) button(name, () => { const now = picked(), all = ids.every(id => now.has(id)); for (const id of ids) all ? now.delete(id) : now.add(id); pick(now); });
    let last;
    for (const p of parts) {
      if (p.group !== last && p.group) { const h = document.createElement('div'); h.textContent = p.group; h.style.cssText = 'grid-column:1/-1;font-size:12px;color:#666;margin:4px 0 3px'; grid.append(h); }
      last = p.group;
      const label = document.createElement('label'), box = document.createElement('input');
      box.type = 'checkbox'; box.dataset.part = p.id;
      box.onchange = () => { const now = picked(); box.checked ? now.add(p.id) : now.delete(p.id); pick(now); };
      label.append(box, p.label); grid.append(label);
    }
    rows.append(buttons, grid); list.append(rows);
  }
  const now = picked();
  for (const box of list.querySelectorAll('input[data-part]')) if (box.checked !== now.has(box.dataset.part)) box.checked = now.has(box.dataset.part);
  let hint = list.querySelector('.partHint');
  if (!hint) { hint = document.createElement('small'); hint.className = 'partHint'; list.append(hint); }
  hint.textContent = $('pparts').checked && $('onlyBoxes').checked && !now.size ? 'No part is picked, so no small boxes are drawn. Pick parts here, or switch off "Only boxes of selected parts".' : '';
  list.querySelector('summary').textContent = `Parts with vanishing points (${parts.filter(p => now.has(p.id)).length} of ${parts.length})`;
}

// ---- construction view: no shading, only lines. Every form is drawn through the others: its outline, and its contour lines, the near side
// solid and the far side faint and dashed, as when you draw through a form in Drawabox.
function construction(shapes) {
  const D = far(), segments = [];
  for (const s of shapes) {
    const view3 = [...Array(s.nu + 1).keys()].map(i => [...Array(s.nv + 1).keys()].map(j => view(s.at(i / s.nu, j / s.nv))));
    const flat = view3.map(row => row.map(screen));
    // is a patch turned to the eye? Its sign (positive: towards you) changes along the outline of the form
    const turned = [...Array(s.nu).keys()].map(i => [...Array(s.nv).keys()].map(j => {
      const [a, b, c, d] = [view3[i][j], view3[i + 1][j], view3[i + 1][j + 1], view3[i][j + 1]];
      return dot(cross(sub(c, a), sub(d, b)), sub([0, 0, D], mul(add(add(a, b), add(c, d)), 0.25)));
    }));
    // the sign of the middle patch of a closed form agrees with the rest (the same way round), so the outline is where it changes:
    // march round the middles of the patches and cut each square where the sign changes
    const mid = (i, j) => { const q = [flat[i][j], flat[i + 1][j], flat[i + 1][j + 1], flat[i][j + 1]]; return [q[0][0] + q[1][0] + q[2][0] + q[3][0], q[0][1] + q[1][1] + q[2][1] + q[3][1]].map(v => v / 4); };
    const cols = s.closed ? s.nv : s.nv - 1;
    for (let i = 0; i < s.nu - 1; i++) for (let j = 0; j < cols; j++) {
      const j2 = (j + 1) % s.nv, ring = [[i, j], [i + 1, j], [i + 1, j2], [i, j2]];
      const val = ring.map(([a, b]) => turned[a][b]), pos = ring.map(([a, b]) => mid(a, b)), cuts = [];
      for (let k = 0; k < 4; k++) {
        const m = (k + 1) % 4;
        if ((val[k] > 0) !== (val[m] > 0)) { const t = val[k] / (val[k] - val[m]); cuts.push([pos[k][0] + (pos[m][0] - pos[k][0]) * t, pos[k][1] + (pos[m][1] - pos[k][1]) * t]); }
      }
      for (let k = 0; k + 1 < cuts.length; k += 2) segments.push({ l: [cuts[k], cuts[k + 1]], colour: '#222', width: 3 });
    }
    // contour lines: the rows of the form that carry a ring, whole, with the far half dashed
    for (const u of s.rings) {
      const row = Math.round(u * s.nu);
      for (let j = 0; j < s.nv; j++) {
        const near = (turned[Math.min(row, s.nu - 1)][j] + turned[Math.max(row - 1, 0)][j]) > 0;
        segments.push({ l: [flat[row][j], flat[row][j + 1]], colour: near ? '#222' : '#22222266', width: near ? 2 : 1.5, dash: near ? [] : [6, 6] });
      }
    }
  }
  for (const f of segments) line(f.l, f.colour, f.width, f.dash || []);
}

const STEPS = [
  ['Start with a ball. It is the skull, and everything else is built on it, so draw it light and round.', { head: true }],
  ['Mark the centre line (green) down the front of the ball and the eye line (red) round its middle. They are curves on the ball: turn it and watch them bend. Where they cross is the middle of the face.', { head: true, centre: true, eyeline: true }],
  ['Put the snout on the centre line, below the eye line: a small ball (cat, rabbit), a cylinder (dog, bear) or a cone (mouse, fox). Its axis (orange) points straight out of the middle of the ball, so it turns with the head.', { head: true, centre: true, eyeline: true, snout: true, snoutGuide: true }],
  ['Fix the ears on the surface of the ball, the same distance either side of the centre line (purple rings). Pointed and long ears sit on top, round ones a little lower, hanging ones start high and lie along the ball.', { head: true, centre: true, eyeline: true, snout: true, snoutGuide: true, ears: true, earGuide: true }],
  ['Eyes go on the eye line, one each side of the centre line, the same distance from it. They sit on the ball, so the far one gets narrower as the head turns. The nose goes on the tip of the snout.', { head: true, centre: true, eyeline: true, snout: true, snoutGuide: true, ears: true, earGuide: true, eyes: true, nose: true }],
  ['Add the body. Start with the line of action (blue): one flowing C or S curve through the whole figure, from the feet (or the tail on four legs) up to the head. Build the body along it: a pear on two legs, a barrel and a neck on four, with legs as cylinders and round feet that stay on the floor. Curve bends the line, Lean tips the whole figure, and the more it flows, the more life the pose has. In real work you draw this line first, before any forms; this guide shows it last only because it begins with the head.', { head: true, centre: true, eyeline: true, snout: true, snoutGuide: true, ears: true, earGuide: true, eyes: true, nose: true, body: true, loa: true }],
  ['Box it. Put the whole animal in one big perspective box (red, green and blue edges run to its three vanishing points), then a small box round each form. Every box has its own vanishing points, as in the perspective lesson "each box its own points". Boxes that are turned differently share the horizon and the upright point, but have different points on the horizon. A box that also leans (a slanting leg, the barrel along the line of action, a nodding head) leaves the horizon, like the tilted box in lesson 7. An edge that still points the same way keeps its colour and its point; an edge that has turned gets its own colour and its own point.', { head: true, centre: true, eyeline: true, snout: true, snoutGuide: true, ears: true, earGuide: true, eyes: true, nose: true, body: true, loa: true, boxes: true }],
];
const BODY_STEP = 6;
const EXPLAIN = 'A cartoon animal starts as simple forms, as in Preston Blair\'s method: a ball for the head, a smaller form for the snout, ears fixed on the ball, a pear (two legs) or a barrel (four legs) for the body, with cylinder legs and, on two legs, arms.\n• Front view: the centre line is straight, the eye line is level and the eyes are the same width.\n• Turned: the centre line bends round the ball, the snout moves off it, and the far eye and ear get narrower.\n• Tipped up or down: the eye line curves like a smile or a frown, and the snout swings with it.\n• Line of action: one flowing C or S curve through the whole figure, from the feet or tail to the head. Draw it first when you pose a figure, then build the body along it. Curve bends it, Lean tips the figure forward or back, and the feet stay on the floor.\n• Perspective boxes: one big box round the whole animal and a small box round each form, every one with its own vanishing points ("each box its own points" in the perspective guide). Boxes turned differently share the horizon and the upright point but have different points on the horizon; a box that leans (a slanting leg, the barrel along the line of action, the nodding head) leaves the horizon, like the tilted box in the perspective guide. An edge that keeps pointing the same way keeps its colour and its point. Turn the animal and watch the points slide. Zoom out to find them.\n• Construction view: no shading, only lines, and every form drawn through the others with its contour lines, the way Drawabox builds forms. The animal stays a cartoon.\n• Sweetness: a bigger head on a smaller body, bigger eyes set a little lower, and a shorter snout. Young animals look like this.\n• Common mistakes: eyes and ears drawn flat on the page instead of on the ball, a snout above the eye line, and a stiff straight body.\nShapes and proportions are simplified cartoon conventions, not animal anatomy.';
let step = 0, show = {};
// layer: undefined = the whole picture. For Save ORA one kind at a time, on a transparent page:
// 'model' (forms, eyes, nose), 'construction' (the guide lines), 'behind' / 'front' (perspective: before the forms are painted, and over them)
function draw(layer) {
  const all = !layer, has = k => all || layer === k;
  const parts = !!definition().parts;                                              // a list of parts: no head, no steps, only the forms
  if (parts) step = 0;
  const prior = step > 1 ? STEPS[step - 2][1] : {}, fresh = key => !step || (!!show[key] && !prior[key]);
  show = parts ? { head: true, snout: true, ears: true, body: true, contours: $('contours').checked, shade: $('shade').checked } : step ? { ...STEPS[step - 1][1], contours: true, shade: step >= BODY_STEP } : {
    head: true, snout: true, ears: true, eyes: true, nose: true, body: $('bodyOn').checked, centre: $('centre').checked, eyeline: $('eyeline').checked,
    snoutGuide: $('place').checked, earGuide: $('place').checked, loa: $('loa').checked && $('bodyOn').checked, contours: $('contours').checked, shade: $('shade').checked };
  const a = parts ? null : look(show.body), made = parts ? partsOf(definition()) : forms(a, show, step ? fresh : null);
  blockers = made.blockers;
  const bounds = evened(boundsOf(made.shapes), [0]);
  // the box step shows the boxes whatever the toggles say (put back at the end, so nothing is saved by it)
  const forced = !parts && step && STEPS[step - 1][1].boxes ? ['pbox', 'pparts', 'vps', 'horizon'].filter(id => !$(id).checked) : [];
  for (const id of forced) $(id).checked = true;
  const outlines = $('construct').checked, fade = step > 1 ? 0.5 : 1;
  if (all) clearPage(); else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); zoomOut(); }
  if ($('horizon').checked && has('behind')) horizonLine();
  if (has('behind')) perspectiveBox(bounds, fade);
  syncPartList(made.shapes);
  if (has('behind')) smallBoxes(made.shapes, outlines ? 1 : fade, outlines);
  if (has('model')) { if (outlines) construction(made.shapes); else paint(made.shapes, show); }
  if (!outlines && has('front')) { perspectiveBox(bounds, 0.18); smallBoxes(made.shapes, 0.3, true); }
  for (const id of forced) $(id).checked = false;
  if (!parts) guides(a, show, step, fresh, layer);
  $('start').hidden = parts || !!step;
  for (const id of ['back', 'next', 'stop']) $(id).hidden = !step;
  $('say').textContent = parts ? '' : step ? `${step} / ${STEPS.length}. ${STEPS[step - 1][0]}` : `${STEPS.length} steps.`;
  $('explain').textContent = EXPLAIN;
}
// the lines and details on the animal: from earlier steps they stay on the page, faded; the new ones are named
function guides(a, show, step, fresh, layer) {
  const ears = show.ears ? [-1, 1].map(side => earOf(a, side)) : [];
  const later = (key, paintIt) => { if (!show[key]) return; g.save(); g.globalAlpha = !step || fresh(key) ? 1 : 0.35; paintIt(!!step && fresh(key)); g.restore(); };
  const lines = !layer || layer === 'construction', features = !layer || layer === 'model';
  if (lines) {
    later('centre', words => centreLine(a, words));
    later('eyeline', words => eyeLine(a, words));
    later('snoutGuide', words => snoutGuide(a, words));
    later('earGuide', words => earGuide(a, ears, words));
  }
  if (features && show.eyes) eyes(a);
  if (features && show.nose) nose(a);
  if (lines) later('loa', words => lineOfAction(a, words));
}
$('preset').onchange = () => { usePreset(); draw(); };
$('reset').onclick = () => { $('bend').value = 0; $('turn').value = 30; $('tilt').value = 8; $('cute').value = 0; usePreset(); draw(); };
$('start').onclick = () => { step = 1; draw(); };
$('next').onclick = () => { step = Math.min(STEPS.length, step + 1); draw(); };
$('back').onclick = () => { step = Math.max(1, step - 1); draw(); };
$('stop').onclick = () => { step = 0; draw(); };
for (const id of ['teeth', 'tailType', 'legs', 'cute', 'snoutShape', 'snoutLong', 'snoutWide', 'earType', 'earSize', 'eyeSize', 'eyeApart', 'curve', 'curveKind', 'lean', 'turn', 'tilt', 'centre', 'eyeline', 'place', 'bodyOn', 'loa', 'contours', 'through', 'shade', 'lightAround', 'lightUp', 'values', 'bend', 'onlyBoxes', 'pbox', 'pparts', 'horizon', 'construct', 'vps', 'lens', 'pull']) $(id).oninput = draw;
let drag = null, waiting = false;
cv.style.touchAction = 'none';
cv.onpointerdown = e => { rough = true; drag = { x: e.clientX, y: e.clientY, turn: value('turn'), tilt: value('tilt') }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => {
  if (!drag) return;
  const per = 250 / cv.getBoundingClientRect().width;
  $('turn').value = ((drag.turn + (e.clientX - drag.x) * per + 540) % 360) - 180;
  $('tilt').value = Math.max(-70, Math.min(70, drag.tilt + (e.clientY - drag.y) * per));
  if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; draw(); }); }          // one picture per frame
};
cv.onpointerup = cv.onpointercancel = () => { if (drag) { drag = null; rough = false; draw(); $('turn').dispatchEvent(new Event('change', { bubbles: true })); } };
addEventListener('input', e => { if (e.target.type === 'range') rough = true; }, true);
addEventListener('change', e => { if (e.target.type === 'range') { rough = false; draw(); } }, true);
$('save').onclick = () => cv.toBlob(blob => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'animal.png'; a.click(); URL.revokeObjectURL(a.href); });

// Save ORA: the same picture in layers (see ora.js), stacked as in templates/DrawingTemplate.pcraft (names from its manifest.json): Background (if asked), 2 Color, 3 Line art, 4 Sketch,
// 5 Guides and 6 Reference on top. Only 5 Guides has anything in it (Model, Construction, Perspective, over an empty My guide lines); every other layer is empty, ready to draw in.
// A layer with nothing on it is left out. The perspective that sits behind the forms is cut where the forms are, so the layers add up to the picture.
// The page is drawn straight onto the canvas at the size asked for (the canvas is made bigger for a moment and everything is scaled), so lines and words are sharp.
const blank = () => Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height });
const take = () => { const c = blank(); c.getContext('2d').putImageData(g.getImageData(0, 0, cv.width, cv.height), 0, 0); return c; };      // a copy of what is on the page now
const empty = c => !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v);
const later = () => new Promise(done => setTimeout(done, 0));                      // let the page breathe between the big steps
async function exportORA() {
  const S = +$('oraSize').value || 1, wasRough = rough, plain = Object.getPrototypeOf(g), box = cv.getBoundingClientRect(), look = cv.style.cssText;
  cv.style.width = box.width + 'px'; cv.style.height = box.height + 'px'; cv.style.opacity = '0.35';      // it keeps its size on the page while it works
  rough = false;                                                                   // the fine mesh
  cv.width = W * S; cv.height = H * S;
  g.setTransform = (a, b, c, d, e, f) => plain.setTransform.call(g, a * S, b * S, c * S, d * S, e * S, f * S);
  g.getTransform = () => { const m = plain.getTransform.call(g); return new DOMMatrix([m.a / S, m.b / S, m.c / S, m.d / S, m.e / S, m.f / S]); };   // the zoom the drawing code sees is the one on screen
  try {
    draw();                                                                        // a fresh canvas has fresh pen settings; one picture first, so every layer is drawn with the same ones
    const layer = async part => { draw(part); await later(); return take(); };
    const model = await layer('model'), construction = await layer('construction'), behind = await layer('behind'), front = await layer('front');
    const perspective = blank(), p = perspective.getContext('2d');
    p.drawImage(behind, 0, 0);
    if (!$('construct').checked) { p.globalCompositeOperation = 'destination-out'; p.drawImage(model, 0, 0); p.globalCompositeOperation = 'source-over'; }   // the forms hide what is behind them
    p.drawImage(front, 0, 0);
    await later();
    // Model is faint (40%) so it can be traced. The template's own perspective and thirds layers are left out: this page has its own perspective. Transparent page, like Save PNG.
    const guides = [['Model', model, 0.4], ['Construction', construction, 1], ['Perspective', perspective, 1]]
      .filter(([name, c]) => name === 'Model' || !empty(c)).map(([name, canvas, opacity]) => ({ name, canvas, visible: true, opacity }));
    const empties = blank();                                                       // one empty canvas serves every empty layer (ora.js makes it into a PNG once)
    // names, order and starting opacities as in the template's manifest.json (Rough sketch 0.4, Clean sketch 0.6, My guide lines 0.35)
    const emptyLayers = (...list) => list.map(([name, opacity = 1]) => ({ name, canvas: empties, opacity, selected: name === 'Rough sketch' }));
    const layers = [                                                               // bottom first, as in the template
      { name: '2 Color', children: emptyLayers(['Flat color'], ['Shadows']) },
      { name: '3 Line art (use black)', children: emptyLayers(['Lines']) },
      { name: '4 Sketch (use blue)', children: emptyLayers(['Rough sketch', 0.4], ['Clean sketch', 0.6]) },     // Rough sketch is the selected layer
      { name: '5 Guides (hide when done)', children: [...emptyLayers(['My guide lines', 0.35]), ...guides] },     // My guide lines at the bottom, as in the template
      { name: '6 Reference', children: emptyLayers(['Paste references here']) }];
    if ($('oraWhite').checked) {
      const paper = blank(), b = paper.getContext('2d'); b.fillStyle = '#fff'; b.fillRect(0, 0, paper.width, paper.height);
      layers.unshift({ name: 'Background', canvas: paper, visible: true });
    }
    return await ORA.build({ width: W * S, height: H * S, ppi: 100 * S, layers });
  } finally {
    delete g.setTransform; delete g.getTransform;
    cv.width = W; cv.height = H; cv.style.cssText = look; rough = wasRough;
    draw(); draw();                                                                // put the normal picture back (the first one sets the pen settings again)
  }
}
$('saveOra').onclick = async () => {
  const button = $('saveOra'), name = button.textContent;
  button.disabled = true; button.textContent = 'Saving…';
  await later();
  try { const blob = await exportORA(), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `animal-${$('preset').value}.ora`; a.click(); URL.revokeObjectURL(a.href); }
  finally { button.disabled = false; button.textContent = name; }
};

// self-checks: open the page with #test
if (location.hash === '#test') {
  const a = look(true);
  console.assert(Math.abs(Math.hypot(...onBall(0.4, 1.1)) - 1) < 1e-9, 'a point on the ball is on the ball');
  console.assert(Object.entries(ANIMALS.cat.params).every(([id, v]) => String($(id).value) === String(v)), 'the page starts as the cat preset');
  $('turn').value = 0; $('tilt').value = 0;
  const mirror = (p, q) => Math.abs(project(p)[0] + project(q)[0] - W) < 1e-6 && Math.abs(project(p)[1] - project(q)[1]) < 1e-6;
  const spot = lon => add(a.head, mul(onBall(a.eyeLat, lon), a.R));
  console.assert(mirror(spot(a.eyeLon), spot(-a.eyeLon)), 'front view: the eyes are mirror images about the centre line');
  console.assert(Math.abs(project(a.tip)[0] - W / 2) < 1e-6, 'front view: the snout is on the centre line');
  console.assert(a.snoutLat < a.eyeLat, 'the snout is below the eye line');
  $('turn').value = 60;
  const wide = lon => { const xs = ringOn(a.head, a.R, a.eyeLat, lon, a.eyeW, a.eyeH).map(p => project(p)[0]); return Math.max(...xs) - Math.min(...xs); };
  console.assert(Math.abs(wide(a.eyeLon) - wide(-a.eyeLon)) > 5, 'turned: the near eye is wider than the far one');
  for (const preset of Object.keys(ANIMALS)) {
    $('preset').value = preset; usePreset();
    for (const [turn, tilt] of [[0, 0], [90, 0], [30, -50], [180, 40]]) { $('turn').value = turn; $('tilt').value = tilt; step = 0; draw(); }
    $('turn').value = 30; $('tilt').value = 8;
    for (step = 1; step <= STEPS.length; step++) draw();
  }
  $('legs').value = 'four';
  for (const [turn, tilt] of [[0, 0], [90, 0], [30, -50], [180, 40]]) { $('turn').value = turn; $('tilt').value = tilt; step = 0; draw(); }
  step = STEPS.length; draw();
  // the feet stand on the floor whatever the curve and the lean, and nothing goes through it
  const lowest = () => { const shapes = forms(look(true), { head: true, snout: true, ears: true, eyes: true, nose: true, body: true }, null).shapes; let y = Infinity;
    for (const sh of shapes) for (let i = 0; i <= sh.nu; i++) for (let j = 0; j <= sh.nv; j++) y = Math.min(y, sh.at(i / sh.nu, j / sh.nv)[1]); return y; };
  for (const legs of ['two', 'four']) for (const kind of ['c', 's']) for (const [curve, lean] of [[-100, 0], [100, 0], [0, -100], [0, 100], [100, 100], [-100, -100]]) {
    $('legs').value = legs; $('curveKind').value = kind; $('curve').value = curve; $('lean').value = lean;
    console.assert(Math.abs(lowest() - look(true).floor) < 1e-6, `${legs} legs, ${kind} curve ${curve}, lean ${lean}: the feet are on the floor`);
  }
  // joint bend: the feet stand on the floor, the joints stay joined, and the upper and the lower part turn differently
  for (const legs of ['two', 'four']) for (const bend of [0, 30, 100]) for (const [curve, lean] of [[30, 0], [100, 100], [-100, -100]]) {
    $('legs').value = legs; $('bend').value = bend; $('curve').value = curve; $('lean').value = lean;
    // a tipped foot is a mesh, so its lowest sampled point is a hair above the floor; nothing is ever under it
    const gap = lowest() - look(true).floor;
    console.assert(gap > -1e-6 && gap < (bend ? 0.01 : 1e-6) * look(true).s, `${legs} legs, bend ${bend}, curve ${curve}, lean ${lean}: the feet are on the floor (${gap})`);
    const shapes = forms(look(true), { head: true, snout: true, ears: true, eyes: true, nose: true, body: true }, null).shapes, parts = partsOfShapes(shapes);
    console.assert(parts.some(p => p.id.endsWith('-upper')) && parts.some(p => p.id.endsWith('-lower')), `bend ${bend}: the list always has the upper and the lower part`);
    for (const upper of parts.filter(p => p.id.endsWith('-upper'))) {
      const lower = parts.find(p => p.id === upper.id.replace('-upper', '-lower')), [a, b] = [upper, lower].map(p => boxOf(p.shape, p.piece).axes[1]);
      const angle = Math.acos(Math.min(1, Math.abs(dot(a, b)))) * 180 / Math.PI;
      console.assert(bend ? angle > 5 : angle < 0.01, `${upper.id}, bend ${bend}: upper and lower part ${bend ? 'turn differently' : 'point the same way'} (${angle.toFixed(1)} degrees)`);
      if (bend) {                                                                  // the knee joins them: the end of the upper part is the start of the lower
        const end = upper.shape.at(1, 0), start = lower.shape.at(0, 0), ends = [0.1, 0.5, 0.9].map(v => Math.hypot(...sub(upper.shape.at(1, v), lower.shape.at(0, v))));
        console.assert(Math.max(...ends) < 0.9, `${upper.id}: the knee joins the two parts`);
      }
    }
    if (bend) {                                                                    // a foot that is tipped is still joined to its leg: the ankle is on the foot
      const feet = parts.filter(p => p.id.endsWith('-foot'));
      for (const foot of feet) {
        const lower = parts.find(p => p.id === foot.id.replace(/(-leg)?-foot$/, m => m === '-foot' ? '-lower' : '-leg-lower')) || parts.find(p => p.id.startsWith(foot.id.replace('-foot', '')) && p.id.endsWith('-lower'));
        const low = lower.shape.at(1, 0), near = Math.min(...[...Array(21).keys()].flatMap(i => [...Array(17).keys()].map(j => Math.hypot(...sub(foot.shape.at(i / 20, j / 16), low)))));
        console.assert(near < 0.2, `${foot.id}, bend ${bend}: the foot is joined to the lower leg`);
      }
    }
  }
  // four legs at the defaults: the body is level (hips and shoulders equally high), the legs keep their lengths whatever the bend, and the hock and the elbow point backward
  $('legs').value = 'four'; $('curve').value = 30; $('curveKind').value = 'c'; $('lean').value = 0;
  const levelAt = bend => { $('bend').value = bend; const a = look(true); return { a, hip: a.at(0.12 * a.Lbody)[1] - a.floor, shoulder: a.at(0.8 * a.Lbody)[1] - a.floor }; };
  for (const bend of [0, 50, 100]) { const { hip, shoulder, a } = levelAt(bend); console.assert(Math.abs(hip - shoulder) < 0.03 * hip, `four legs, bend ${bend}: hips and shoulders are equally high (${(hip / a.s).toFixed(3)}, ${(shoulder / a.s).toFixed(3)})`); }
  const legsAt = bend => { levelAt(bend); const a = look(true), parts = partsOfShapes(forms(a, { head: true, body: true }, null).shapes), r = 0.16 * a.s, pole = p => Math.hypot(...sub(p.shape.at(1, 0), p.shape.at(0, 0))) - 2 * r;
    return Object.fromEntries(['hind', 'front'].map(end => { const up = parts.find(p => p.id === `${end}-left-leg-upper`), lo = parts.find(p => p.id === `${end}-left-leg-lower`);
      return [end, { a, up, lo, total: up.piece ? pole(up) : pole(up) + pole(lo) }]; })); };
  const straight = legsAt(0);
  for (const bend of [50, 100]) for (const end of ['hind', 'front']) {
    const now = legsAt(bend)[end], was = straight[end], top = now.up.shape.at(0, 0), joint = now.up.shape.at(1, 0), ankle = now.lo.shape.at(1, 0);
    console.assert(Math.abs(now.total - was.total) < 0.01 * was.total, `${end} leg, bend ${bend}: the leg keeps its length (${now.total.toFixed(3)} against ${was.total.toFixed(3)})`);
    console.assert(Math.abs((Math.hypot(...sub(now.up.shape.at(1, 0), now.up.shape.at(0, 0))) - 0.32 * now.a.s) - was.total * (end === 'hind' ? 0.6 : 0.5)) < 0.02 * was.total, `${end} leg, bend ${bend}: the upper part keeps its length`);
    const line = unit(sub(ankle, top)), off = sub(sub(joint, top), mul(line, dot(sub(joint, top), line)));
    console.assert(off[2] < -0.05 * now.a.s, `${end} leg, bend ${bend}: the ${end === 'hind' ? 'hock' : 'elbow'} points backward, behind the line from the top to the foot`);
  }
  $('bend').value = 0;
  $('curve').value = 30; $('curveKind').value = 'c'; $('lean').value = 0;
  $('legs').value = 'two';
  // perspective boxes: every edge of every small box runs to the vanishing point of its direction, and the box sits close round its form
  $('turn').value = 30; $('tilt').value = 8;
  for (const legs of ['two', 'four']) for (const [turn, tilt, nodCurve] of [[30, 8, 30], [90, 0, 100], [-60, -30, -100]]) {
    $('legs').value = legs; $('turn').value = turn; $('tilt').value = tilt; $('curve').value = nodCurve;
    const shown = forms(look(true), { head: true, snout: true, ears: true, eyes: true, nose: true, body: true }, null).shapes;
    for (const sh of shown.filter(sh => sh.axes)) {
      const box = boxOf(sh);
      box.axes.forEach((d, axis) => {
        const v = vanishing(d);
        for (const n of [0, 1, 2, 3, 4, 5, 6, 7].filter(n => !(n & 1 << axis))) {
          const [p, q] = [box.corner(n), box.corner(n | 1 << axis)].map(project);
          if (v) console.assert(Math.abs((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])) < 1e-6 * Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.hypot(v[0] - p[0], v[1] - p[1]), `${legs} legs, turn ${turn}: an edge of the ${sh.name} box runs to its vanishing point`);
        }
      });
      const inside = [...Array(11).keys()].every(i => [...Array(9).keys()].every(j => { const p = sh.at(i / 10, j / 8); return box.axes.every(a => { const lo = dot(box.corner(0), a), hi = dot(box.corner(7), a); return dot(p, a) >= lo - 1e-9 && dot(p, a) <= hi + 1e-9; }); }));
      console.assert(inside, `${sh.name}: the box holds the whole form`);
    }
    const head = shown.find(sh => sh.name === 'head'), hb = boxOf(head), R = look(true).R;
    console.assert([0, 1, 2].every(i => Math.abs(dot(sub(hb.corner(7), hb.corner(0)), hb.axes[i]) - 2 * R) < 0.01 * R), 'the head box is as wide as the ball, all round');
  }
  $('curve').value = 30; $('legs').value = 'two'; $('turn').value = 30; $('tilt').value = 8;
  // boxes that are only turned about the upright share the horizon and the upright point; each has its own point on the horizon
  const turned = partsOf({ parts: [{ id: 'a', shape: 'ellipsoid', size: [1, 1, 2], at: [-2, 0, 0], rotate: [0, 20, 0] }, { id: 'b', shape: 'ellipsoid', size: [1, 1, 2], at: [2, 0, 0], rotate: [0, -35, 0] }] });
  const [ta, tb] = turned.shapes.map(sh => boxOf(sh).axes);
  const horizonY = H / 2 - ZOOM * far() * Math.tan(rad(value('tilt')));
  console.assert([ta, tb].every(ax => [0, 2].every(i => Math.abs(vanishing(ax[i])[1] - horizonY) < 1e-6)), 'turned boxes: the level edges meet on the horizon');
  console.assert(vanishing(ta[1]).every((c, i) => Math.abs(c - vanishing(tb[1])[i]) < 1e-6), 'turned boxes: the same upright point');
  console.assert([0, 2].every(i => Math.hypot(...sub(vanishing(ta[i]), vanishing(tb[i]))) > 1), 'turned differently: different points on the horizon');
  // only the parts picked draw their lines and points; a point that several picked parts share is drawn once, and named for all of them
  for (const id of ['pparts', 'vps']) $(id).checked = true;
  $('legs').value = 'four'; $('turn').value = 30; $('tilt').value = 8; step = 0;
  const every = forms(look(true), { head: true, snout: true, ears: true, eyes: true, nose: true, body: true }, null).shapes, all = partsOfShapes(every);
  const drawnFor = ids => { $('vpParts').value = ids.join(','); clearPage(); return smallBoxes(every, 1, true); };
  console.assert(drawnFor([]).length === 0, 'no part picked: boxes, but no points');
  console.assert(['front-left-leg-upper', 'front-left-leg-lower', 'front-left-leg-foot', 'hind-right-leg-upper', 'head', 'snout', 'neck', 'tail'].every(id => all.some(p => p.id === id)), 'the list has the upper and lower leg and the foot of each leg');
  console.assert(new Set(all.map(p => p.id)).size === all.length, 'every part has its own name');
  const upperLower = drawnFor(['front-left-leg-upper', 'front-left-leg-lower']);
  console.assert(upperLower.every(p => p.names.every(n => n.startsWith('Front left leg'))), 'only the picked parts draw points');
  console.assert(upperLower.every(p => p.names.length === 2) && new Set(upperLower.map(p => p.kd.key)).size === upperLower.length, 'the upper and lower leg point the same way: each point once, shared');
  const headSnout = drawnFor(['head', 'snout']), headOnly = drawnFor(['head']);
  console.assert(headSnout.every(p => p.names.every(n => ['Head', 'Snout'].includes(n))), 'head and snout: only their points');
  console.assert(headSnout.length >= headOnly.length && headSnout.length <= 2 * headOnly.length + 3, 'head and snout: points they share are not drawn twice');
  console.assert(drawnFor(all.map(p => p.id)).length < 3 * all.length, 'all parts: still one point for each direction');
  $('vpParts').value = ''; for (const id of ['pparts', 'vps']) $(id).checked = false;
  // construction view and every box, in every pose and step: draws without a fault, and the box step does not leave its toggles on
  for (const id of ['construct', 'pparts', 'pbox', 'vps', 'horizon']) $(id).checked = true;
  for (const preset of Object.keys(ANIMALS)) for (const legs of ['two', 'four']) {
    $('preset').value = preset; usePreset(); $('legs').value = legs;
    for (const [turn, tilt] of [[0, 0], [90, 0], [30, -50], [180, 40]]) { $('turn').value = turn; $('tilt').value = tilt; step = 0; draw(); }
    for (const ids of ['', ...partsOfShapes(forms(look(true), { head: true, snout: true, ears: true, body: true }, null).shapes).map(p => p.id).filter((_, i) => i % 3 === 0).map(id => id + ',nothing-like-this')]) { $('vpParts').value = ids; step = 0; draw(); }
    $('vpParts').value = '';
  }
  for (const id of ['construct', 'pparts', 'pbox', 'vps', 'horizon']) $(id).checked = false;
  step = 7; draw();
  console.assert(['pbox', 'pparts', 'vps', 'horizon'].every(id => !$(id).checked), 'the box step puts the toggles back');
  console.assert(BODY_STEP === 6 && STEPS.length === 7 && STEPS[6][1].boxes, 'the last step is the boxes, and shading starts at the body');
  step = 0; $('legs').value = 'two'; $('turn').value = 30; $('tilt').value = 8;
  // the register: every animal is there, in the dropdown, and a definition has the parts it needs
  console.assert(['cat', 'dog', 'bear', 'rabbit', 'mouse', 'fox'].every(id => ANIMALS[id]), 'all six animals are registered');
  console.assert([...$('preset').options].map(o => o.value).join() === Object.keys(ANIMALS).join(), 'the dropdown is built from the register');
  console.assert(Object.values(ANIMALS).every(d => d.name && (d.params || d.parts)), 'every definition has a name and params or parts');
  // a list of parts: a child is fixed to its parent and follows it
  const bug = { name: 'Bug', parts: [
    { id: 'body', shape: 'ellipsoid', size: [1, 0.8, 1.6], at: [0, 1, 0] },
    { id: 'head', shape: 'ellipsoid', size: [0.6, 0.6, 0.6], parent: 'body', attach: [0, 0.2, 1.1] },
    { id: 'leg', shape: 'tube', size: [1.4, 0.08], parent: 'body', attach: [0.9, -0.3, 0], rotate: [0, 0, -120] },
    { id: 'foot', shape: 'ellipsoid', size: [0.1, 0.1, 0.2], parent: 'leg', attach: [0, 1, 0] }] };
  const made = partsOf(bug), nearest = (sh, to) => Math.min(...[...Array(21).keys()].flatMap(i => [...Array(17).keys()].map(j => Math.hypot(...sub(sh.at(i / 20, j / 16), to)))));
  console.assert(made.shapes.length === 4 && made.shapes.every(sh => sh.at(0.3, 0.3).every(Number.isFinite)), 'a list of parts makes one shape per part');
  console.assert(Math.hypot(...sub(made.shapes[1].at(0.5, 0), made.shapes[0].at(0.5, 0))) > 0, 'the head is somewhere else than the body');
  const end = made.shapes[3].at(0.5, 0.25);
  console.assert(nearest(made.shapes[2], end) < 0.3 * 5 / 3, 'a part fixed to the end of a tube sits at that end');
  ANIMALS.bug = bug; $('preset').append(new Option('Bug', 'bug')); $('preset').value = 'bug';
  for (const [turn, tilt] of [[0, 0], [90, 0], [30, -50]]) { $('turn').value = turn; $('tilt').value = tilt; draw(); }
  $('preset').querySelector('option[value=bug]').remove(); delete ANIMALS.bug;
  $('preset').value = 'cat'; usePreset(); step = 0; $('turn').value = 30; $('tilt').value = 8;
}
draw();
