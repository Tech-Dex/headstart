// Perspective guide, lessons 12 to 14: cylinder, sphere and where forms cut into each other.
// Uses the page's camera (project, eyeAt, lens), spin() and drawing helpers.

const unspin = (v, turn, tilt) => {                              // the reverse of spin()
  const a = rad(tilt), b = rad(turn), [x, y, z] = v;
  const tx = x * Math.cos(b) - z * Math.sin(b), tz = x * Math.sin(b) + z * Math.cos(b);
  return [tx, y * Math.cos(a) - tz * Math.sin(a), y * Math.sin(a) + tz * Math.cos(a)];
};
const sphere = (c, r) => ({ kind: 'sphere', c, r, turn: 0, tilt: 0 });
const block = (c, half, turn = 0, tilt = 0) => ({ kind: 'box', c, half, turn, tilt });
const tube = (c, r, h, turn = 0, tilt = 0) => ({ kind: 'cylinder', c, r, h, turn, tilt });   // h: half length, along local y
const local = (s, p) => unspin(sub(p, s.c), s.turn, s.tilt);
const world = (s, p) => add(s.c, spin(p, s.turn, s.tilt));

// signed distance: below zero inside
function inside(s, p) {
  const [x, y, z] = local(s, p);
  if (s.kind === 'sphere') return Math.hypot(x, y, z) - s.r;
  if (s.kind === 'box') return Math.max(Math.abs(x) - s.half[0], Math.abs(y) - s.half[1], Math.abs(z) - s.half[2]);
  return Math.max(Math.hypot(x, z) - s.r, Math.abs(y) - s.h);
}

// where a ray first enters a form: [distance, surface normal], or null
function hit(s, from, dir) {
  const o = local(s, from), d = unspin(dir, s.turn, s.tilt);
  let best = null;
  const keep = (t, n) => { if (t > 1e-4 && (!best || t < best[0])) best = [t, n]; };
  const roots = (a, b, c) => { const q = b * b - a * c; return q < 0 || !a ? [] : [(-b - Math.sqrt(q)) / a]; };
  if (s.kind === 'sphere') for (const t of roots(dot(d, d), dot(o, d), dot(o, o) - s.r * s.r)) keep(t, mul(add(o, mul(d, t)), 1 / s.r));
  if (s.kind === 'box') {
    let near = -Infinity, far = Infinity, normal = null;
    for (let i = 0; i < 3; i++) {
      const a = (-s.half[i] - o[i]) / d[i], b = (s.half[i] - o[i]) / d[i];
      if (Math.min(a, b) > near) { near = Math.min(a, b); normal = [0, 0, 0]; normal[i] = -Math.sign(d[i]); }
      far = Math.min(far, Math.max(a, b));
    }
    if (near <= far) keep(near, normal);
  }
  if (s.kind === 'cylinder') {
    for (const t of roots(d[0] ** 2 + d[2] ** 2, o[0] * d[0] + o[2] * d[2], o[0] ** 2 + o[2] ** 2 - s.r ** 2))
      if (Math.abs(o[1] + d[1] * t) <= s.h) keep(t, [(o[0] + d[0] * t) / s.r, 0, (o[2] + d[2] * t) / s.r]);
    for (const end of [-1, 1]) {
      const t = (end * s.h - o[1]) / d[1];
      if (Math.hypot(o[0] + d[0] * t, o[2] + d[2] * t) <= s.r && d[1] * end < 0) keep(t, [0, end, 0]);
    }
  }
  return best && [best[0], spin(best[1], s.turn, s.tilt)];
}
function cast(forms, from, dir) {
  let best = null;
  for (const s of forms) { const h = hit(s, from, dir); if (h && (!best || h[0] < best[0])) best = h; }
  return best;
}
// can you see this surface point, or is a form in front of it?
function seenPoint(forms, p) {
  const to = sub(p, eyeAt()), far = Math.hypot(...to), h = cast(forms, eyeAt(), mul(to, 1 / far));
  return !h || h[0] > far - 0.03;
}

// the surfaces of a form, each as a function of (u, v) in 0..1
function surfaces(s) {
  const turn = u => u * 2 * Math.PI;
  if (s.kind === 'sphere') return [(u, v) => world(s, mul([Math.sin(v * Math.PI) * Math.cos(turn(u)), Math.cos(v * Math.PI), Math.sin(v * Math.PI) * Math.sin(turn(u))], s.r))];
  if (s.kind === 'cylinder') return [(u, v) => world(s, [s.r * Math.cos(turn(u)), s.h * (2 * v - 1), s.r * Math.sin(turn(u))]),
    ...[-1, 1].map(end => (u, v) => world(s, [s.r * v * Math.cos(turn(u)), end * s.h, s.r * v * Math.sin(turn(u))]))];
  return [0, 1, 2].flatMap(axis => [-1, 1].map(side => (u, v) => {
    const p = [0, 0, 0], [i, j] = [0, 1, 2].filter(k => k !== axis);
    p[axis] = side * s.half[axis]; p[i] = s.half[i] * (2 * u - 1); p[j] = s.half[j] * (2 * v - 1);
    return world(s, p);
  }));
}
// segments of a form's surface where f changes sign (marching over a grid)
function contour(s, f, n = 48) {
  const out = [];
  for (const at of surfaces(s)) {
    const grid = [...Array(n + 1).keys()].map(i => [...Array(n + 1).keys()].map(j => { const p = at(i / n, j / n); return [p, f(p)]; }));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const cell = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]], cuts = [];
      cell.forEach(([p, a], k) => { const [q, b] = cell[(k + 1) % 4]; if ((a < 0) !== (b < 0)) cuts.push(mix(p, q, a / (a - b))); });
      for (let k = 0; k + 1 < cuts.length; k += 2) out.push([cuts[k], cuts[k + 1]]);
    }
  }
  return out;
}

// a line in space: solid where you see it, dashed (or left out) where it is behind
function edge(forms, a, b, colour, width) {
  const shown = seenPoint(forms, mix(a, b, 0.5));
  if (shown) line(project(a), project(b), colour, width);
  else if ($('hidden').checked) line(project(a), project(b), colour + '66', 1.5, [6, 6]);
}
const path3 = (forms, pts, colour, width = 3) => { for (let i = 1; i < pts.length; i++) edge(forms, pts[i - 1], pts[i], colour, width); };
const circle3 = (centre, u, w, r, n = 96) => [...Array(n + 1).keys()].map(i => add(centre, add(mul(u, r * Math.cos(i * 2 * Math.PI / n)), mul(w, r * Math.sin(i * 2 * Math.PI / n)))));
const unit = v => mul(v, 1 / Math.hypot(...v));
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// the edges of one form: box edges, cylinder rims and sides, sphere silhouette
function wire(forms, s, colour, width = 3) {
  if (s.kind === 'box') {
    for (let axis = 0; axis < 3; axis++) for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const [i, j] = [0, 1, 2].filter(k => k !== axis);
      const at = t => { const p = [0, 0, 0]; p[i] = a * s.half[i]; p[j] = b * s.half[j]; p[axis] = t * s.half[axis]; return world(s, p); };
      path3(forms, [...Array(25).keys()].map(k => at(k / 12 - 1)), colour, width);
    }
  } else if (s.kind === 'sphere') {
    path3(forms, silhouette(s), colour, width);
  } else {
    const ends = [-1, 1].map(e => circle3(world(s, [0, e * s.h, 0]), spin([1, 0, 0], s.turn, s.tilt), spin([0, 0, 1], s.turn, s.tilt), s.r));
    for (const rim of ends) path3(forms, rim, colour, width);
    // the two side lines: where the surface turns away from you
    const eye = local(s, eyeAt()), far = Math.hypot(eye[0], eye[2]);
    if (far > s.r) for (const side of [-1, 1]) {
      const t = Math.atan2(eye[2], eye[0]) + side * Math.acos(s.r / far);
      path3(forms, [...Array(25).keys()].map(k => world(s, [s.r * Math.cos(t), s.h * (k / 12 - 1), s.r * Math.sin(t)])), colour, width);
    }
  }
}
// the circle on a sphere that you see as its outline (a little smaller than the sphere, and nearer to you)
function silhouette(s) {
  const to = sub(eyeAt(), s.c), d = Math.hypot(...to), n = mul(to, 1 / d);
  const u = unit(cross3(n, [0, 1, 0])), w = cross3(n, u);
  return circle3(add(s.c, mul(n, s.r * s.r / d)), u, w, s.r * Math.sqrt(1 - s.r * s.r / (d * d)));
}

// the light dot and arrow, drawn as on the head; hollow when the light is behind the forms
function lightDot(forms) {
  const k = +$('out').value / 100, a = rad(+$('lightAround').value), up = rad(+$('lightUp').value);
  const x = Math.sin(a) * Math.cos(up), y = Math.sin(up), toward = Math.cos(a) * Math.cos(up);
  const middle = mul(forms.reduce((sum, f) => add(sum, f.c), [0, 0, 0]), 1 / forms.length);
  const [hx, hy] = project(middle).map((v, i) => [W, H][i] / 2 * (1 - k) + k * v);
  const clamp = (v, max) => Math.max(40, Math.min(max - 40, v));
  const px = clamp(hx + x * 520, W), py = clamp(hy - y * 520, H), dx = hx - px, dy = hy - py, far = Math.hypot(dx, dy);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.setLineDash([]);
  g.strokeStyle = g.fillStyle = '#f08c00'; g.lineWidth = 5;
  g.beginPath(); g.arc(px, py, 20, 0, 2 * Math.PI);
  if (toward >= 0) g.fill(); else g.stroke();
  if (far > 90) {
    const ex = dx / far, ey = dy / far, tx = px + ex * 100, ty = py + ey * 100;
    g.beginPath(); g.moveTo(px + ex * 26, py + ey * 26); g.lineTo(tx, ty);
    for (const side of [-1, 1]) { g.moveTo(tx, ty); g.lineTo(tx - ex * 22 + side * ey * 13, ty - ey * 22 - side * ex * 13); }
    g.stroke();
  }
  g.font = '28px system-ui'; g.textAlign = 'center';
  g.fillText(toward >= 0 ? 'light' : 'light (behind)', clamp(px, W - 60), py > 80 ? py - 30 : py + 52);
  g.restore();
}

// light, shadow and the one outline round everything: a ray through every second pixel
let painted = { key: '' }, rough = false;
// coarse while a slider is being dragged, fine when you let go
addEventListener('input', e => rough = e.target.type === 'range', true);
addEventListener('change', e => { if (e.target.type === 'range') { rough = false; draw(); } }, true);
// Returns a function that lays the outline on top, to call after the other lines.
function paintForms(forms) {
  const shade = $('shade').checked, outline = $('outline').checked;
  if (!shade && !outline) return () => {};
  const ids = ['pitch', 'eye', 'fov', 'out', 'lightAround', 'lightUp', 'values'];
  const key = JSON.stringify([forms, ids.map(id => $(id).value), shade, outline, rough]);
  if (key !== painted.key) {
    const SCALE = rough ? 5 : 2, w = W / SCALE, h = H / SCALE, k = +$('out').value / 100, p = rad(+$('pitch').value);
    const image = new ImageData(w, h), rim = new ImageData(w, h), mask = new Uint8Array(w * h);
    const a = rad(+$('lightAround').value), up = rad(+$('lightUp').value);
    const light = [Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up)];
    const levels = +$('values').value;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sx = (x * SCALE - W / 2 * (1 - k)) / k, sy = (y * SCALE - H / 2 * (1 - k)) / k;
      const u = (sx - W / 2) / lens(), v = (H / 2 - sy) / lens();
      const dir = unit([u, v * Math.cos(p) - Math.sin(p), v * Math.sin(p) + Math.cos(p)]);
      const found = cast(forms, eyeAt(), dir);
      if (!found) continue;
      mask[y * w + x] = 1;
      if (!shade) continue;
      const [t, normal] = found, at = add(add(eyeAt(), mul(dir, t)), mul(normal, 0.004));
      let lit = Math.max(0, dot(normal, light));
      if (lit && cast(forms, at, light)) lit = 0;                    // one form casting onto another
      const step = levels === 2 ? (lit > 0.08 ? 1 : 0) : levels === 3 ? (lit > 0.55 ? 1 : lit > 0.08 ? 0.55 : 0) : lit;
      image.data.set([128 + 122 * step, 112 + 118 * step, 112 + 100 * step, 255], (y * w + x) * 4);
    }
    if (outline) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (mask[i] && !(mask[i - 1] && mask[i + 1] && mask[i - w] && mask[i + w]))
        for (const j of [i, i - 1, i + 1, i - w, i + w]) rim.data.set([20, 20, 20, j === i ? 255 : 150], j * 4);       // soft edges, less jagged
    }
    const sheetOf = data => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(data, 0, 0); return c; };
    painted = { key, fill: sheetOf(image), rim: sheetOf(rim) };
  }
  const { fill, rim } = painted, lay = sheet => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet, 0, 0, W, H); g.restore(); };
  lay(fill);
  return () => { lay(rim); if (shade) lightDot(forms); };
}

// ---- the camera goes around the forms: the whole scene turns about this spot
const pivot = () => [0, 2, $('lesson').value === 'sphere' ? 9 : 10];
const orbited = form => {
  const around = +$('orbit').value;
  return { ...form, c: add(pivot(), spin(sub(form.c, pivot()), around, 0)), turn: form.turn + around };
};

// ---- what can be switched on for any round form: axes, planes, minor and major axes, vanishing points
const TINTS = ['#d6336c', '#2b8a3e', '#1971c2'];                 // by the axis that sticks out
const axesOf = f => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => spin(v, f.turn, f.tilt));
const reach = f => f.kind === 'sphere' ? [f.r, f.r, f.r] : f.kind === 'box' ? f.half : [f.r, f.h, f.r];
// the flat cuts through a form: { normal: axis number, ring(n): outline points, round }
function sectionsOf(f) {
  const axis = axesOf(f), size = reach(f);
  if (f.kind === 'box') return [0, 1, 2].map(normal => {
    const [i, j] = [0, 1, 2].filter(k => k !== normal);
    const corner = (a, b) => add(f.c, add(mul(axis[i], a * size[i]), mul(axis[j], b * size[j])));
    return { normal, ring: () => [corner(1, 1), corner(-1, 1), corner(-1, -1), corner(1, -1)] };
  });
  if (f.kind === 'cylinder') return [-1, 0, 1].map(k => ({ normal: 1, round: k !== 0, ring: n => circle3(add(f.c, mul(axis[1], k * f.h)), axis[0], axis[2], f.r, n) }));
  return [[1, 0, 2], [0, 1, 2], [2, 0, 1]].map(([normal, u, w]) => ({ normal, round: true, ring: n => circle3(f.c, axis[u], axis[w], f.r, n) }));
}
function showPlanes(forms) {
  if (!$('planes').checked) return;
  for (const f of forms) for (const section of sectionsOf(f)) {
    g.save(); g.globalAlpha = 0.1; g.fillStyle = TINTS[section.normal]; g.beginPath();
    section.ring().map(project).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); g.restore();
  }
}
function showAxes(forms) {
  for (const f of forms) {
    const axis = axesOf(f), size = reach(f), centre = project(f.c);
    if ($('axesShow').checked) for (let i = 0; i < 3; i++)
      line(project(add(f.c, mul(axis[i], -1.25 * size[i]))), project(add(f.c, mul(axis[i], 1.25 * size[i]))), TINTS[i], 2, [14, 6, 3, 6]);
    if ($('vps').checked) for (let i = 0; i < 3; i++) {
      const v = vanishing(axis[i]);
      if (v) { line(centre, v, TINTS[i] + '77', 1.5); point(v, TINTS[i], 'VP'); }
    }
  }
}
function showEllipseAxes(forms) {
  if (!$('ellipses').checked) return;
  for (const f of forms) for (const section of sectionsOf(f)) if (section.round) {
    const e = ellipseOf(section.ring(720));
    line(...e.major, TINTS[section.normal], 1.5, [4, 6]);
    line(...e.minor, TINTS[section.normal], 4);
  }
}

// ---- lesson 12: the cylinder
const cylinderForm = () => orbited(tube([0, 2, 10], 1, 1.8, +$('turn').value, +$('tilt').value));
// the ellipse a circle in space makes on the page: its longest and shortest width
function ellipseOf(points) {
  const s = points.map(project);
  let major = [0, s[0], s[0]];
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const d = Math.hypot(s[i][0] - s[j][0], s[i][1] - s[j][1]);
    if (d > major[0]) major = [d, s[i], s[j]];
  }
  const centre = mix(major[1], major[2], 0.5), short = Math.min(...s.map(p => Math.hypot(p[0] - centre[0], p[1] - centre[1])));
  const along = unit([major[2][0] - major[1][0], major[2][1] - major[1][1], 0]), across = [-along[1], along[0]];
  return { centre, major: [major[1], major[2]], minor: [-1, 1].map(k => [centre[0] + k * short * across[0], centre[1] + k * short * across[1]]), degree: 2 * short / major[0] };
}
function cylinderEnds(s) {
  const u = spin([1, 0, 0], s.turn, s.tilt), w = spin([0, 0, 1], s.turn, s.tilt);
  const ring = (along, n) => circle3(world(s, [0, along * s.h, 0]), u, w, s.r, n);
  // the near end first
  const order = Math.hypot(...sub(eyeAt(), world(s, [0, s.h, 0]))) < Math.hypot(...sub(eyeAt(), world(s, [0, -s.h, 0]))) ? [1, -1] : [-1, 1];
  return { ring, order };
}
function drawCylinder() {
  const s = cylinderForm(), now = shownStep(), { ring, order } = cylinderEnds(s);
  const rim = now >= 5 ? paintForms([s]) : null;
  const spine = [-1.5, 1.5].map(a => project(world(s, [0, a * s.h, 0])));
  showPlanes([s]);
  if (step || $('axesShow').checked) build(1, spine[0], spine[1], '#868e96', 2, [14, 6, 3, 6]);
  const ends = order.map(a => ellipseOf(ring(a, 720)));        // fine steps, or the axes come out a degree wrong
  ends.forEach((e, i) => {
    const n = i ? 4 : 2;
    if (step || $('ellipses').checked) {
      build(n, ...e.minor, '#2b8a3e', 4);
      build(n, ...e.major, '#d6336c', 2);
    }
    if (now >= (i ? 4 : 3)) path3([s], ring(order[i]), '#343a40', 3);
  });
  if (now >= 5) { wire([s], s, '#343a40'); for (const a of [-0.5, 0, 0.5]) path3([s], ring(a), '#868e96', 1.2); }
  rim?.();
  showAxes([s]);
  $('info').textContent = `Roundness (short width ÷ long width): near end ${Math.round(ends[0].degree * 100)}%, far end ${Math.round(ends[1].degree * 100)}%. Green: minor axis, on the spine. Red: major axis.`;
}

// ---- lesson 13: the sphere
const ballForm = () => orbited(sphere([0, 2, 9], 1.8));
// the three cross sections: each is a plane through the middle, named by the axis that sticks straight out of it
const SECTIONS = [{ normal: 1, u: 0, w: 2, colour: '#2b8a3e' }, { normal: 0, u: 1, w: 2, colour: '#d6336c' }, { normal: 2, u: 0, w: 1, colour: '#1971c2' }];
const ballAxes = () => { const turn = +$('turn').value + +$('orbit').value, tilt = +$('tilt').value; return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => spin(v, turn, tilt)); };
const sectionRing = ({ u, w }, n) => { const s = ballForm(), axis = ballAxes(); return circle3(s.c, axis[u], axis[w], s.r, n); };
// the lettered points of the construction. Poles A, B end the green axis; C, D the red; E, F the blue.
function ballPoints() {
  const s = ballForm(), axis = ballAxes();
  const ends = i => {                                            // nearer end first
    const both = [1, -1].map(k => add(s.c, mul(axis[i], k * s.r)));
    return both.sort((a, b) => Math.hypot(...sub(a, eyeAt())) - Math.hypot(...sub(b, eyeAt())));
  };
  const [A, B] = ends(1), [C, D] = ends(0), [E, F] = ends(2);
  return { O: s.c, A, B, C, D, E, F };
}
// how far a pole is from the centre on the page, from the first ellipse alone:
// mark its short half width along the long axis (K), go parallel to the green axis up to the outline (H)
function poleHelper() {
  const p = ballPoints(), e = ellipseOf(sectionRing(SECTIONS[0], 720)), O = project(p.O);
  const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const R = length(...e.major) / 2, short = length(...e.minor) / 2;
  const toward = (q, far) => { const d = length(q, O) || 1; return [O[0] + (q[0] - O[0]) / d * far, O[1] + (q[1] - O[1]) / d * far]; };
  // parallel to the long axis, through O: in perspective the long axis itself passes beside O
  const K = toward([0, 1].map(i => O[i] + e.major[0][i] - e.major[1][i]), short), up = toward(project(p.A), 1).map((v, i) => v - O[i]);
  const reachH = Math.sqrt(Math.max(0, R * R - short * short));
  return { O, K, H: [K[0] + up[0] * reachH, K[1] + up[1] * reachH], S: e.minor[0], T: e.minor[1], R, short, reach: reachH };
}
// notes on the picture, so a step can be followed without reading the caption
const between = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function note(text, [x, y], colour) {
  const k = g.getTransform().a;                                 // stay readable when zoomed out
  g.save(); g.font = `bold ${22 / k}px system-ui, sans-serif`; g.textBaseline = 'middle';
  const wide = g.measureText(text).width, left = (k < 1 ? x : Math.max(210, Math.min(x, W - 210 - wide)));
  g.lineWidth = 6 / k; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText(text, left, y);
  g.fillStyle = colour; g.fillText(text, left, y); g.restore();
}
// strokes across a line: lines with the same number of strokes are equally long
function ticks(a, b, count, colour) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, along = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  for (let i = 0; i < count; i++) {
    const m = between(a, b).map((v, k) => v + along[k] * (i - (count - 1) / 2) * 9);
    line([m[0] - along[1] * 11, m[1] + along[0] * 11], [m[0] + along[1] * 11, m[1] - along[0] * 11], colour, 3);
  }
}
function rightAngle(at, a, b, colour) {
  const arm = to => { const d = Math.hypot(to[0] - at[0], to[1] - at[1]) || 1; return [(to[0] - at[0]) / d * 22, (to[1] - at[1]) / d * 22]; };
  const u = arm(a), v = arm(b), corner = [at[0] + u[0] + v[0], at[1] + u[1] + v[1]];
  line([at[0] + u[0], at[1] + u[1]], corner, colour, 2); line(corner, [at[0] + v[0], at[1] + v[1]], colour, 2);
}
function sphereNotes(at) {
  if (!step) return;
  const h = poleHelper(), O = h.O, even = flat() > 1;               // equal lengths are only equal without perspective
  const green = '#2b8a3e', orange = '#e8590c', red = '#d6336c', blue = '#1971c2';
  const side = (p, dx = 18, dy = 0) => [p[0] + dx, p[1] + dy];
  const widths = section => {                                       // short width on its axis, long width across
    const e = ellipseOf(sectionRing(section, 720)), middle = between(...e.minor);
    rightAngle(middle, e.minor[0], e.major[0], section.colour);
    note('short width: on its axis', side(e.minor[1], 14, -24), section.colour);
    note('long width: touches the circle', side(e.major[1], 14, 24), section.colour);
  };
  if (step === 3) { widths(SECTIONS[0]); note('ST = short width (you choose)', side(h.S, 18, 28), green); }
  if (step === 4) {
    if (even) {
      ticks(O, h.S, 1, orange); ticks(O, h.T, 1, orange); ticks(O, h.K, 1, orange);
      for (const [a, b] of [[h.K, h.H], [O, at('A')], [O, at('B')]]) ticks(between(a, b, 0.4), between(a, b, 0.9), 2, orange);
    }
    rightAngle(O, h.S, h.K, orange);
    note('OK = ½ ST', side(h.K, 14, 26), orange);
    note(even ? 'K to H: parallel to green, stop at the circle' : 'H stops a little short of the circle', side(even ? between(h.K, h.H) : h.H, 18), orange);
    if (!even) {                                                  // show the two things perspective changes
      const long = ellipseOf(sectionRing(SECTIONS[0], 720)).major, M = between(...long);
      line(O, M, '#343a40', 3, [3, 4]); point(M, '#343a40', '');
      note('M: middle of the long axis, not O', side(M, -330, 40), '#343a40');
      note('OK: parallel to the long axis, through O', side(h.K, 14, -52), orange);
    }
    note(even ? 'OA = OB = KH' : 'OA, OB: about KH', side(at('A'), 18, -4), green);
  }
  if (step === 5) {
    if (even) { ticks(O, at('C'), 1, red); ticks(O, at('D'), 1, red); }
    note('C: anywhere on the ellipse', side(at('C'), 18, 26), red);
    note('D: straight through O, back to the ellipse', side(at('D'), 18, -26), red);
  }
  if (step === 6) {
    if (even) { ticks(O, at('E'), 1, blue); ticks(O, at('F'), 1, blue); }
    // the two sides that give E and F: drawn strong, marked like CD with arrows, and named
    const s = ballForm(), [red3, , blue3] = ballAxes(), how = even ? '∥ CD' : 'runs with CD';
    const arrows = (a, b) => {                                    // the usual mark for parallel lines
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      const tip = between(a, b, 0.3);
      for (const k of [-1, 1]) line([tip[0] - u[0] * 18 - u[1] * 11 * k, tip[1] - u[1] * 18 + u[0] * 11 * k], tip, red, 4);
    };
    if (even) arrows(at('D'), at('C'));
    for (const name of ['E', 'F']) {
      const far = Math.sign(dot(sub(ballPoints()[name], s.c), blue3));
      const [a, b] = [-1, 1].map(i => project(add(s.c, add(mul(red3, i * s.r), mul(blue3, far * s.r)))));
      const [from, to] = dot(sub(ballPoints().C, ballPoints().D), red3) > 0 ? [a, b] : [b, a];
      line(from, to, red, 4);
      if (even) arrows(from, to);
      note(`line through ${name} ${how}`, side(between(from, to, 0.55), 0, name === 'E' ? 26 : -26), red);
      note(`${name}: it touches here`, side(at(name), 18, name === 'E' ? -22 : 22), blue);
    }
  }
  if (step === 7) { widths(SECTIONS[1]); note('through A, E, B, F', side(at('B'), 18, 34), red); }
  if (step === 8) { widths(SECTIONS[2]); note('through A, C, B, D', side(at('B'), 18, 34), blue); }
}
function drawSphere() {
  const s = ballForm(), now = shownStep(), axis = ballAxes(), p = ballPoints();
  const rim = now >= 9 ? paintForms([s]) : null;
  const outer = silhouette(s).map(project);                       // grazes the surface, so no visibility test
  for (let i = 1; i < outer.length; i++) line(outer[i - 1], outer[i], '#343a40', 3);
  point(project(s.c), '#343a40', 'O');
  const at = name => project(p[name]);
  const degrees = [];
  // an axis runs between its two lettered points and stops there
  const rod = (n, from, to, colour) => { if (step || $('axesShow').checked) build(n, at(from), at(to), colour, 3, [14, 6, 3, 6]); };
  const mark = (n, names, colour) => { if (now >= n) for (const name of names) point(at(name), colour, name); };
  const cut = (n, section) => {                                  // the plane, its ellipse and the ellipse's two axes
    if (now < n) return;
    const e = ellipseOf(sectionRing(section, 720));
    degrees.push([section.colour, e.degree]);
    if ($('planes').checked && (step === n || !step)) {
      g.save(); g.globalAlpha = step ? 0.18 : 0.08; g.fillStyle = section.colour; g.beginPath();
      sectionRing(section).map(project).forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.fill(); g.restore();
    }
    if (step === n || !step && $('ellipses').checked) { line(...e.major, section.colour, 2, [4, 6]); line(...e.minor, section.colour, 4); }
    else if (step > n) { line(...e.major, section.colour + '66', 1.5, [4, 6]); line(...e.minor, section.colour + '66', 1.5); }
    // the whole ellipse, back half dashed: the back half is where the axes stop, so it is always shown
    const ring = circle3(s.c, axis[section.u], axis[section.w], s.r * 1.001);
    for (let i = 1; i < ring.length; i++) {
      const front = seenPoint([s], mix(ring[i - 1], ring[i], 0.5));
      if (front) line(project(ring[i - 1]), project(ring[i]), section.colour, 3);
      else if (i % 2) line(project(ring[i - 1]), project(ring[i]), section.colour + '88', 2);
    }
  };
  const [green, red, blue] = SECTIONS;
  // step 2: only the direction of the green axis is chosen; step 4 says where it ends
  const O = project(s.c), pole = at('A'), far = Math.hypot(pole[0] - O[0], pole[1] - O[1]) || 1, whole = Math.hypot(outer[0][0] - O[0], outer[0][1] - O[1]);
  const edge = k => [O[0] + (pole[0] - O[0]) / far * whole * k, O[1] + (pole[1] - O[1]) / far * whole * k];
  if (step === 2 || step === 3) build(2, edge(-1), edge(1), '#2b8a3e', 2, [14, 6, 3, 6]);
  cut(3, green);
  // the helper stays on the page, faded, after its own step, with the lines its points sit on
  const faded = (from, paint) => { if (step ? step < from : true) return; g.save(); g.globalAlpha = step === from ? 1 : 0.35; paint(); g.restore(); };
  if (step === 3) for (const name of ['S', 'T']) point(poleHelper()[name], '#2b8a3e', name);   // ends of the short width
  faded(4, () => {
    const h = poleHelper(), long = ellipseOf(sectionRing(SECTIONS[0], 720)).major;
    line(...long, '#2b8a3e', 2, [4, 6]);                          // K sits on this line
    line(h.S, h.T, '#2b8a3e', 3);
    for (const name of ['S', 'T']) point(h[name], '#2b8a3e', name);
    g.save(); g.setLineDash([6, 8]); g.strokeStyle = '#2b8a3e'; g.beginPath(); g.moveTo(...edge(-1)); g.lineTo(...edge(1)); g.stroke(); g.restore();
    build(4, h.O, h.K, '#e8590c', 4); build(4, h.K, h.H, '#e8590c', 4);
    point(h.K, '#e8590c', 'K'); point(h.H, '#e8590c', 'H');
    if (step === 4) point(long[0], '#2b8a3e', 'long axis');
  });
  rod(4, 'A', 'B', '#2b8a3e'); mark(4, ['A', 'B'], '#2b8a3e');
  rod(5, 'C', 'D', '#d6336c'); mark(5, ['C', 'D'], '#d6336c');
  if (now >= 6 && (step >= 6 || !step && $('planes').checked)) {
    // the square around the first ellipse, seen in perspective: it touches the circle where the axes end
    const corner = (a, b) => add(s.c, add(mul(axis[0], a * s.r), mul(axis[2], b * s.r)));
    const square = [corner(1, 1), corner(-1, 1), corner(-1, -1), corner(1, -1), corner(1, 1)].map(project);
    for (let i = 0; i < 4; i++) build(6, square[i], square[i + 1], step > 6 ? '#868e9655' : '#868e96', 2);
  }
  rod(6, 'E', 'F', '#1971c2'); mark(6, ['E', 'F'], '#1971c2');
  cut(7, red);
  cut(8, blue);
  rim?.();
  sphereNotes(at);
  if ($('vps').checked && $('deep').checked) for (let i = 0; i < 3; i++) {
    const v = vanishing(axis[i]);
    if (v) { line(project(s.c), v, TINTS[i] + '77', 1.5); point(v, TINTS[i], 'VP'); }
  }
  const names = { '#2b8a3e': 'green', '#d6336c': 'red', '#1971c2': 'blue' };
  if (degrees.length) $('info').textContent = 'Roundness of each cut: ' + degrees.map(([c, d]) => `${names[c]} ${Math.round(d * 100)}%`).join(', ') + '. The more a plane faces you, the rounder its ellipse.';
}

// ---- lesson 14: intersections
function meetForms() {
  const pair = $('pair').value, turn = +$('turn').value, tilt = +$('tilt').value, c = [-0.3, 2, 10];
  const at = [c[0] + 0.5 + +$('slide').value / 10, c[1] + 0.3, c[2] - 0.2];
  const box = block(c, [1.2, 1.2, 1.2], 30);                     // 'turn' of the camera is added by orbited()
  const pair2 = {
    boxbox: [box, block(at, [0.65, 2, 0.65], turn, tilt)],
    boxsphere: [box, sphere(add(at, [0.5, 0.6, -0.7]), 1.15)],
    boxcylinder: [box, tube(at, 0.65, 2.3, turn, tilt)],
    spherecylinder: [sphere(c, 1.5), tube(at, 0.65, 2.4, turn, tilt)],
    cylindercylinder: [tube(c, 1, 1.9), tube(at, 0.6, 2.2, turn, tilt)],
  }[pair];
  return pair2.map(orbited);
}
const seam = (a, b) => contour(a, p => inside(b, p), a.kind === 'box' ? 40 : 64);
function drawMeet() {
  const forms = meetForms(), [a, b] = forms, now = shownStep(), curve = seam(a, b);
  const rim = now >= 6 ? paintForms(forms) : null;
  showPlanes(forms);
  wire(forms, a, '#1971c2', now >= 6 ? 2 : 3);
  wire(forms, b, '#d6336c', now >= 6 ? 2 : 3);
  if (!curve.length) { $('info').textContent = 'The two forms do not touch: move Slide second form back.'; return; }
  $('info').textContent = '';
  const heights = curve.map(([p]) => p[1]), low = Math.min(...heights), high = Math.max(...heights);
  const slices = [0.5, 0.2, 0.8].map(t => low + (high - low) * t);
  const slice = y => {                                          // cut both forms level and mark where the cuts cross
    for (const [form, colour] of [[a, '#1971c2'], [b, '#d6336c']])
      for (const [p, q] of contour(form, v => v[1] - y, 40)) line(project(p), project(q), colour, 1.5, [4, 4]);
  };
  const marks = y => curve.filter(([p, q]) => (p[1] < y) !== (q[1] < y)).map(([p, q]) => mix(p, q, (y - p[1]) / (q[1] - p[1])));
  if (now === 2) slice(slices[0]);
  if (now === 3) { slice(slices[1]); slice(slices[2]); }
  if (now >= 2 && now < 5) for (const y of now === 2 ? slices.slice(0, 1) : slices) for (const p of marks(y)) point(project(p), '#e8590c', '');
  if (now >= 4) for (const [p, q] of curve) edge(forms, p, q, '#e8590c', 4);
  rim?.();
  showEllipseAxes(forms);
  showAxes(forms);
}
