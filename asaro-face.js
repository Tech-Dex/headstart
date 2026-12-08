// The lines of the Asaro head: centre line, brow line, eyes, brows, nose, mouth, ears, jaw, and the construction lines (ball, side cuts, block, levels, plane corners).
// Built for this head, not taken from the default head. Positions are read off the Asaro-head model (front and side views) in head units:
// top of head y = 1, chin y = -1.4. Curves are given as (x, y) on the face (or (z, y) on the side) and lifted onto the mesh by asaro.js.
// Every line is drawn only where it is in front (seen() in asaro.js), so the far eye, the far ear and the back of the head stay hidden.
const BROW_Y = 0.2, BALL = { r: 1.12, y: -0.12 }, CUT = { x: 0.75 * 1.12 }, BOX = { w: 0.875, top: 1, bottom: -1.4, front: 1.13, back: -1.14 };
CUT.r = 0.66 * BALL.r;                                       // drawing rule: cuts at 3/4 of the ball radius, a flat circle of 2/3 of it (the model side is flat near this)
const LEVELS = [['brow ridge', BROW_Y, '#1c7ed6'], ['eye line', -0.13, '#0ca678'], ['nose base', -0.64, '#f08c00'], ['mouth', -0.865, '#d6336c'], ['chin', -1.4, '#8855cc']];
const LEVELR = [['brow ridge +1/3 R', 1 / 3, '#1c7ed6'], ['eye line 0', 0, '#0ca678'], ['nose base -1/2 R', -0.5, '#f08c00'], ['mouth -2/3 R', -2 / 3, '#d6336c'], ['chin -1 1/8 R', -1.143, '#8855cc']];   // measured 0.29, 0, 0.46, 0.69, 1.14 R
const pct = y => Math.round((1 - y) / 2.4 * 100);          // share of the head height, measured down from the top

// smooth curve through points (Catmull-Rom)
function smooth(pts, n = 6) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const mirrorX = (pts, s) => pts.map(([x, y]) => [x * s, y]);
const lerpY = (poly, x) => {                               // y of a curve at x (curve runs along increasing |x|)
  const ax = Math.abs(x);
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1], b = poly[i], xa = Math.abs(a[0]), xb = Math.abs(b[0]);
    if (ax >= Math.min(xa, xb) && ax <= Math.max(xa, xb) && xa !== xb) return a[1] + (b[1] - a[1]) * (ax - xa) / (xb - xa);
  }
  return null;
};

// ---- the eye (right side, x > 0). Inner corner by the nose, outer corner toward the ear.
const EYE = {
  upper: [[0.22, -0.155], [0.27, -0.105], [0.34, -0.07], [0.41, -0.055], [0.48, -0.068], [0.54, -0.10], [0.575, -0.135]],
  lower: [[0.22, -0.155], [0.27, -0.172], [0.34, -0.2], [0.42, -0.212], [0.49, -0.192], [0.54, -0.16], [0.575, -0.135]],
  crease: [[0.25, -0.082], [0.32, -0.045], [0.41, -0.03], [0.49, -0.045], [0.55, -0.08]],
  iris: [0.405, -0.125, 0.066], pupil: 0.03,
};
const BROW = {                                              // the eyebrow: lower edge, upper edge (thicker at the head, thin at the tail)
  low: [[0.14, 0.04], [0.25, 0.07], [0.36, 0.09], [0.47, 0.08], [0.58, 0.035], [0.65, -0.015]],
  up: [[0.14, 0.085], [0.25, 0.117], [0.36, 0.137], [0.47, 0.126], [0.58, 0.075], [0.65, -0.015]],
};
const NOSE = {                                              // bridge sides, wing outline, nostril base. Tip (0, -0.47), base (0, -0.64).
  bridge: [[0.055, -0.03], [0.07, -0.2], [0.085, -0.36], [0.105, -0.47]],
  wing: [[0.105, -0.47], [0.17, -0.5], [0.2, -0.55], [0.185, -0.6], [0.12, -0.63]],
  base: [[-0.12, -0.63], [-0.06, -0.645], [0, -0.64], [0.06, -0.645], [0.12, -0.63]],
};
const EAR = {                                               // (z, y) on the side plane, traced from the Asaro-head ear (side view, 0.1 grid)
  helix: [[-0.433, -0.329], [-0.439, -0.2], [-0.436, -0.086], [-0.407, -0.036], [-0.35, -0.003], [-0.279, 0.004], [-0.193, -0.014], [-0.114, -0.064], [-0.057, -0.136], [-0.031, -0.207], [-0.04, -0.286], [-0.057, -0.357], [-0.053, -0.443], [-0.02, -0.529], [-0.011, -0.617], [-0.1, -0.609], [-0.2, -0.571], [-0.3, -0.486], [-0.393, -0.4], [-0.433, -0.329]],   // the outer rim, down to the lobe
  inner: [[-0.389, -0.214], [-0.391, -0.1], [-0.366, -0.05], [-0.3, -0.024], [-0.214, -0.031], [-0.15, -0.079], [-0.119, -0.121]],      // the inside edge of the rim
  anti: [[-0.307, -0.307], [-0.304, -0.257], [-0.271, -0.207], [-0.207, -0.174], [-0.136, -0.171], [-0.071, -0.203]],                    // the antihelix ridge
  conch: [[-0.231, -0.393], [-0.207, -0.321], [-0.171, -0.254], [-0.12, -0.204]],                                                       // the bowl edge
  tragus: [[-0.097, -0.357], [-0.071, -0.403], [-0.081, -0.46]],                                                                        // the flap in front of the ear hole
};
const dense = pts => pts.flatMap((p, i) => i ? [...Array(8).keys()].map(k => [pts[i - 1][0] + (p[0] - pts[i - 1][0]) * (k + 1) / 8, pts[i - 1][1] + (p[1] - pts[i - 1][1]) * (k + 1) / 8]) : [p]);
const sampleXY = (pts, step = 0.1) => pts.flatMap((p, i) => { if (!i) return [p]; const q = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / step)); return [...Array(n).keys()].map(k => [q[0] + (p[0] - q[0]) * (k + 1) / n, q[1] + (p[1] - q[1]) * (k + 1) / n]); });
const plane = (pts, lift = 0.08) => {                           // a plane-block line: few points, the depth averaged along it, so it runs smooth and nearly straight instead of following every facet
  const d = sampleXY(pts), z = d.map(([x, y]) => surfZ(x, y)), ok = z.filter(Number.isFinite), fb = ok.length ? ok[0] : 0;
  const zz = z.map(v => Number.isFinite(v) ? v : fb), sm = zz.map((_, i, a) => { const w = a.slice(Math.max(0, i - 2), i + 3); return w.reduce((s, v) => s + v, 0) / w.length; });
  return d.map(([x, y], i) => [x, y, sm[i] + lift]);
};
const calm = pts => pts.map((p, i, a) => { const w = a.slice(Math.max(0, i - 6), i + 7); return [p[0], p[1], Math.max(p[2], w.reduce((s, q) => s + q[2], 0) / w.length)]; });   // average the depth along a line so the height map does not make it jitter; never below the surface
const calmSide = pts => pts.map((p, i, a) => { const w = a.slice(Math.max(0, i - 4), i + 5), m = w.reduce((s, q) => s + Math.abs(q[0]), 0) / w.length; return [Math.sign(p[0]) * Math.max(Math.abs(p[0]), m), p[1], p[2]]; });   // same for the side of the head: the outward distance is averaged along the line, never below the surface
const PL = {                                                   // the plane blocks a beginner draws, (x, y) on the face; right-hand side, mirrored
  side: [[0.44, 0.95], [0.44, -0.9], [0.29, -1.36]],          // corner between the front plane and the side plane: half way out (50% of the half width) down to the mouth, then in to a third at the chin
  socket: [[0.16, 0.14], [0.66, 0.16], [0.68, -0.22], [0.18, -0.24], [0.16, 0.14]],                             // the eye socket as a box under the brow ridge
  browline: [[-0.8, 0.2], [-0.4, 0.24], [0, 0.2], [0.4, 0.24], [0.8, 0.2]],                                       // the brow ridge across
  nose: [[0.1, 0.02], [0.2, -0.3], [0.25, -0.6]], nosebase: [[-0.25, -0.62], [0.25, -0.62]],                      // the nose as a wedge
  mouth: [[-0.4, -0.74], [0.4, -0.74], [0.4, -1.0], [-0.4, -1.0], [-0.4, -0.74]],                                // the mouth block
  chin: [[-0.3, -1.06], [0.3, -1.06], [0.27, -1.36], [-0.27, -1.36], [-0.3, -1.06]],                              // the chin block
};
const PLANE_EDGES = [[[0.315,-0.891,1.063],[0.174,-1.317,1.04]],[[0.264,-0.524,1.048],[0.194,-0.163,0.993]],[[0.221,-0.537,1.123],[0.051,-0.453,1.36]],[[0.092,-0.461,1.298],[0.056,-0.045,1.162]],[[0.639,0.066,0.872],[0.249,0.226,1.134]],[[0.714,-0.106,0.69],[0.213,-0.157,0.941]],[[0.015,-0.751,1.243],[0.294,-0.806,1.104]],[[0.722,-0.28,0.733],[0.319,-0.829,1.096]],[[0.731,-0.283,0.73],[0.735,-0.939,0.15]],[[0.178,-1.362,1.004],[0.767,-0.938,0.224]],[[0.002,-0.854,1.149],[0.324,-0.833,1.069]],[[0.636,0.667,0.46],[0.68,0.088,0.818]],[[0.215,0.706,0.835],[0.252,0.2,1.15]],[[0.262,0.725,0.774],[0.667,0.626,0.37]],[[0.802,0.662,-0.424],[0.662,0.629,0.359]],[[0.409,0.98,-0.523],[0.778,0.674,-0.387]],[[0.334,0.941,0.06],[0.262,0.725,0.774]],[[0.173,-0.109,0.979],[0.103,-0.031,1.114],[0.307,0.136,1.113]],[[0.652,-0.979,0.015],[0.233,-1.334,0.504]]];   // borders between the big planes, measured on the full model (.planning/tools/asaro/planes2.js), right side, (x, y, z) in head units
const PLANES = [['forehead', 0, 0.62], ['brow ridge', 0.3, 0.17], ['eye socket', 0.4, -0.11], ['nose bridge', 0, -0.2], ['nose side', 0.13, -0.42], ['cheekbone', 0.55, -0.4], ['temple', 0.7, 0.4], ['mouth', 0, -0.865], ['chin', 0, -1.25], ['jaw', 0.62, -0.9]];   // name, x, y of a point on each plane
const JAW = [[0.87, -0.1, 0], [0.76, -0.9, 0.09], [0.32, -1.3, 0.66], [0, -1.38, 0.79]];   // cheek, jaw corner, side of the chin, middle of the chin (x, y, z)

function drawFace(g, ang, cw, { on, colour, setting, focus = [], axes: axesOf = [], cut: cutN = 0 }) {
  let cur = '';                                               // the part being drawn: the lesson's focus parts are bold, the rest fade
  const show = id => on(id) && ((cur = id), true), bold = () => (focus.includes(cur) ? 1.6 : 1), fade = () => (focus.length && !focus.includes(cur) ? 0.45 : 1);
  const cx = cw / 2, P = p => { const q = rot(p, ...ang); return [cx + RS * q[0], CY - RS * q[1]]; };
  const stroke = (pts, col, width, dash = []) => {            // only the parts in front
    g.strokeStyle = col; g.lineWidth = width * bold(); g.globalAlpha = fade(); g.setLineDash(dash); g.beginPath();
    let pen = false;
    for (const p of pts) { if (!seen(p, ang)) { pen = false; continue; } g[pen ? 'lineTo' : 'moveTo'](...P(p)); pen = true; }
    g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  };
  const fill = (pts, col, alpha) => {
    const v = pts.filter(p => seen(p, ang));
    if (v.length < 3) return;
    g.globalAlpha = alpha * fade(); g.fillStyle = col; g.beginPath(); v.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p))); g.closePath(); g.fill(); g.globalAlpha = 1;
  };
  g.lineJoin = g.lineCap = 'round';

  if (show('skull')) {                                           // the ball: top of the ball is the top of the head
    g.strokeStyle = colour('skull'); g.lineWidth = 4; g.setLineDash([]);
    g.beginPath(); g.arc(...P([0, BALL.y, 0]), RS * BALL.r, 0, 2 * Math.PI); g.stroke();   // centred on the ball centre, which moves when the head is tipped
  }
  if (show('sides')) for (const s of [-1, 1]) {                   // the ball sliced flat: a circle on each side, parallel to the middle plane
    const at3 = (dy, dz) => [s * CUT.x, BALL.y + dy, dz];
    const pts = [...Array(73).keys()].map(i => { const t = i / 72 * 2 * Math.PI; return at3(CUT.r * Math.cos(t), CUT.r * Math.sin(t)); });
    g.strokeStyle = colour('sides'); g.lineWidth = 3 * bold(); g.globalAlpha = fade(); g.setLineDash(rot([s, 0, 0], ...ang)[2] > 0 ? [] : [10, 8]); g.beginPath();   // a construction line: the far one dashed
    pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p))); g.stroke(); g.setLineDash([]);
    g.lineWidth = 2; g.setLineDash([4, 6]);
    for (const [a, b] of [[at3(CUT.r, 0), at3(-CUT.r, 0)], [at3(0, CUT.r), at3(0, -CUT.r)]]) { g.beginPath(); g.moveTo(...P(a)); g.lineTo(...P(b)); g.stroke(); }
    g.setLineDash([]); g.globalAlpha = 1;
  }
  // ---- the construction guides of the lesson, in ball units (the ball radius is 1): they follow whatever angle is set
  const B = ([x, y, z]) => [x * BALL.r, BALL.y + y * BALL.r, z * BALL.r], at = p => P(B(p)), Rpx = RS * BALL.r;
  const near = rot([1, 0, 0], ...ang)[2] > 0 ? 1 : -1, purple = '#7048e8', teal = '#0b7285';
  const seg = (a, b, col, w, dash = []) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); };
  const dot = (p, name, col, hidden, dx = 14, dy = -14) => {
    const [x, y] = at(p); g.beginPath(); g.arc(x, y, 11, 0, 2 * Math.PI); g.fillStyle = hidden ? '#ffffff' : col; g.fill();
    g.strokeStyle = col; g.lineWidth = 4; g.stroke(); g.fillStyle = col; g.font = 'bold 30px system-ui'; g.fillText(name, x + dx, y + dy);
  };
  const go = (from, dir, len) => [from[0] + dir[0] * len, from[1] + dir[1] * len];
  const text = (t, x, y, col) => { g.fillStyle = col; g.font = 'bold 26px system-ui'; g.fillText(t, x, y); };
  if (show('axes')) {                                             // a circle seen at an angle: its short axis points along its normal, the long one is square to it
    const axes = (centre, normal, r, col, run) => {
      const [x, y] = at(centre), [nx, ny, nz] = rot(normal, ...ang), len = Math.hypot(nx, ny);
      if (len < 0.01) return;                                      // seen face-on: a circle has no long or short axis
      const ux = nx / len, uy = -ny / len, rr = Rpx * r, m = rr * Math.abs(nz);
      g.strokeStyle = col; g.globalAlpha = fade();
      if (run) { g.lineWidth = 2; g.setLineDash([4, 10]); g.beginPath(); g.moveTo(x - 1.35 * Rpx * ux, y - 1.35 * Rpx * uy); g.lineTo(x + 1.35 * Rpx * ux, y + 1.35 * Rpx * uy); g.stroke(); g.setLineDash([]); }
      g.lineWidth = 6; g.beginPath(); g.moveTo(x - rr * uy, y + rr * ux); g.lineTo(x + rr * uy, y - rr * ux); g.stroke();             // long axis
      g.lineWidth = 4; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(x - m * ux, y - m * uy); g.lineTo(x + m * ux, y + m * uy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;   // short axis
    };
    for (const id of axesOf) {
      if (id === 'brow') axes([0, 0, 0], [0, 1, 0], 1, colour('brow'), true);
      if (id === 'centre') axes([0, 0, 0], [1, 0, 0], 1, colour('centre'), true);
      if (id === 'side') for (const s of [-1, 1]) if (rot([s, 0, 0], ...ang)[2] > 0.05) axes([s * 0.75, 0, 0], [1, 0, 0], 0.66, '#495057', false);
    }
  }
  if (show('tangent')) {                                          // the line that touches the middle line at the face point
    const hid = rot([0, 0, 1], ...ang)[2] < 0 ? [10, 8] : [];                // the face point is behind the ball when the head is tipped over: then the line is hidden, so dashed
    seg(at([-0.8, 0, 1]), at([0.8, 0, 1]), '#111111', 4, hid); seg(at([0, 0, 1]), at([0, 0, -1]), '#868e96', 2, [8, 8]);
  }
  if (show('eartoear')) {                                         // the tangent copied through the ball centre; it meets the ball at E and E'
    seg(at([-1.35, 0, 0]), at([1.35, 0, 0]), purple, 4 * bold(), [16, 8]);
    const [lx, ly] = at([-near * 1.35, 0, 0]); text('ear-to-ear axis', Math.max(4, Math.min(cw - 240, lx - 100)), ly - 16, purple);
    dot([near, 0, 0], 'E', purple, false); dot([-near, 0, 0], "E\u2032", purple, true);
    if (on('sides')) { dot([near * 0.75, 0, 0], 'S', '#495057', false, 14, -18); dot([-near * 0.75, 0, 0], "S\u2032", '#495057', true, 14, -18); }
  }
  if (show('sidebars')) {                                         // how long and how wide the side cut is, measured on the ball
    const faded = !focus.includes('sidebars'), c = at([0, 0, 0]), e = at([near, 0, 0]), sp = at([near * 0.75, 0, 0]);
    const d = Math.hypot(e[0] - c[0], e[1] - c[1]), u = [(e[0] - c[0]) / (d || 1), (e[1] - c[1]) / (d || 1)];
    let v = [u[1], -u[0]]; if (v[1] > 0) v = [-v[0], -v[1]];       // square to the axis, pointing up the page
    const h = Math.sqrt(Math.max(0, Rpx * Rpx - d * d)), w = 0.66 * h;
    g.save(); g.globalAlpha = faded ? 0.4 : 1;
    const bar = (a, b, label, tx, ty) => {
      g.strokeStyle = g.fillStyle = '#e8590c'; g.lineWidth = 7; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
      for (const [x, y] of [a, b]) { g.beginPath(); g.arc(x, y, 8, 0, 2 * Math.PI); g.fill(); }
      if (!faded) { g.font = 'bold 28px system-ui'; g.fillText(label, tx, ty); }
    };
    const top = go(e, v, h), end = go(sp, v, 0.66 * Rpx), low = go(sp, v, -0.66 * Rpx), fr = go(sp, u, w), bk = go(sp, u, -w);
    bar(e, top, 'h', top[0] - 8, top[1] - 16);
    bar(sp, end, '2/3 of ball radius', end[0] - 130, end[1] - 18);
    bar(sp, low, 'same again', low[0] - 60, low[1] + 40);
    bar(sp, fr, '2/3 of h', fr[0] - 60, fr[1] + 40);
    bar(sp, bk, '2/3 of h again', bk[0] - 20, bk[1] + 40);
    const part = k => go(c, v, Rpx * k / 3);                       // where 2/3 comes from: the radius in 3 parts, take 2
    g.strokeStyle = g.fillStyle = teal; g.lineWidth = 4; g.beginPath(); g.moveTo(...c); g.lineTo(...part(3)); g.stroke();
    g.lineWidth = 10; g.beginPath(); g.moveTo(...c); g.lineTo(...part(2)); g.stroke(); g.lineWidth = 4;
    for (let k = 1; k <= 3; k++) { const [x, y] = part(k); g.beginPath(); g.moveTo(x - 16, y); g.lineTo(x + 16, y); g.stroke(); if (!faded) { g.font = 'bold 28px system-ui'; g.fillText(String(k), x - 40, y + 10); } }
    if (!faded) { g.font = 'bold 28px system-ui'; g.fillText('radius in 3 parts,', c[0] + 24, part(2)[1] + 36); g.fillText('take 2, copy to S', c[0] + 24, part(2)[1] + 70); }
    g.restore();
  }
  const ysamp = [...Array(49).keys()].map(i => 1 - i * 0.05), zraw = ysamp.map(y => { const z = surfZ(0, Math.min(y, 0.93)); return Number.isFinite(z) ? z : 0; });   // the front profile at x = 0 (the top of the head follows the forehead height)
  const zsm = zraw.map((_, i, a) => { const w = a.slice(Math.max(0, i - 3), i + 4); return w.reduce((s, v) => s + v, 0) / w.length; });
  const faceAt = y => { const i = Math.max(0, Math.min(ysamp.length - 1.001, (1 - y) / 0.05)), j = Math.floor(i), t = i - j; return [0, y, zsm[j] * (1 - t) + zsm[j + 1] * t]; };   // the point of the centre line at height y, smoothed
  const rod = (ticks, col, line) => {                              // heights marked on the centre line of the face: the dot is on the line, the label sits to its left
    if (line) {                                                    // the head length: the centre line from the top of the head to the chin
      const ys = ticks.map(t => t[0]), hi = Math.max(...ys), lo = Math.min(...ys);
      g.strokeStyle = col; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath();
      for (let y = hi, first = true; y >= lo - 1e-9; y -= 0.05, first = false) g[first ? 'moveTo' : 'lineTo'](...P(faceAt(y)));
      g.lineTo(...P(faceAt(lo))); g.stroke(); g.setLineDash([]);
    }
    g.font = 'bold 22px system-ui'; g.textBaseline = 'middle'; g.textAlign = 'right'; g.lineJoin = 'round';
    for (const [y, t, c2] of ticks) {
      const [x, yy] = P(faceAt(y)); g.fillStyle = c2 || col; g.beginPath(); g.arc(x, yy, 6, 0, 2 * Math.PI); g.fill();
      seg([x - 8, yy], [x - 40, yy], c2 || col, 3);
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(t, x - 46, yy); g.fillText(t, x - 46, yy);
    }
    g.textAlign = 'start';
  };
  if (show('length')) rod([[1, 'top of head 0%'], [BALL.y - BALL.r, 'ball ends ' + pct(BALL.y - BALL.r) + '%'], [-1.4, 'chin 100%']], '#495057', true);   // head length against the ball
  if (show('block')) {
    const { w, top, bottom, front, back } = BOX, c = [];
    for (const x of [-w, w]) for (const y of [bottom, top]) for (const z of [back, front]) c.push([x, y, z]);
    g.strokeStyle = colour('block'); g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath();
    for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) { g.moveTo(...P(c[i])); g.lineTo(...P(c[i | bit])); }
    g.stroke(); g.setLineDash([]); g.fillStyle = colour('block'); g.font = 'bold 22px system-ui'; g.textBaseline = 'middle';
    const label = (a, b, text) => { const p = P(a), q = P(b); g.fillText(text, (p[0] + q[0]) / 2 + 8, (p[1] + q[1]) / 2); };
    label([w, bottom, front], [w, top, front], 'height 100%');
    label([-w, bottom, back], [-w, bottom, front], 'depth 95%');
    label([-w, bottom, front], [w, bottom, front], 'width 73%');
  }
  if (show('creases')) {                                          // the main plane edges, drawn by hand from the model: a plane changes direction at each of these lines
    g.globalAlpha = fade(); const col = colour('creases');
    const lift = ([x, y, z], s) => { const q = [x * 0.6, y + 0.12, z], l = Math.hypot(...q) || 1; return [s * (x + 0.04 * q[0] / l), y + 0.04 * q[1] / l, z + 0.04 * q[2] / l]; };   // a little off the surface, along the way it faces
    g.strokeStyle = col; g.lineWidth = 4; g.setLineDash([]);
    for (const s of [-1, 1]) for (const l of PLANE_EDGES) {            // each border is a few points: walk along it, draw where the head is in front
      g.beginPath(); let pen = false;
      for (let i = 1; i < l.length; i++) for (let k = (i === 1 ? 0 : 1); k <= 12; k++) {
        const p = lift(l[i - 1].map((v, j) => v + (l[i][j] - v) * k / 12), s);
        if (!onHead(p, ang) || !seen(p, ang, 0.07)) { pen = false; continue; } g[pen ? 'lineTo' : 'moveTo'](...P(p)); pen = true;
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  // (the levels are drawn after ballLine is defined)
  const ballLine = (pts, col, width) => {                     // a construction line on the ball: solid in front, dashed behind
    g.strokeStyle = col; g.lineWidth = width * bold(); g.globalAlpha = fade();
    for (const front of [false, true]) {                          // the dashed back first, so a solid front line covers it
      g.setLineDash(front ? [] : [10, 10]); g.beginPath(); let pen = false;
      for (const p of pts) { if ((rot([p[0], p[1] - BALL.y, p[2]], ...ang)[2] >= 0) !== front)   // front half = the half of the ball facing us, judged from the ball centre, not from the head origin
       { pen = false; continue; } g[pen ? 'lineTo' : 'moveTo'](...P(p)); pen = true; }
      g.stroke();
    }
    g.setLineDash([]); g.globalAlpha = 1;
  };
  const turns = [...Array(97).keys()].map(i => i / 96 * 2 * Math.PI);
  if (show('levels')) {                                           // the levels of the face as rings on the ball, parallel to the middle line, at simple fractions of the ball radius R
    g.font = 'bold 24px system-ui'; g.textBaseline = 'middle'; g.textAlign = 'right';
    for (const [label, h, col] of LEVELR) {
      const rr = Math.sqrt(Math.max(0, 1 - h * h));
      if (h > -1) ballLine(turns.map(t => B([rr * Math.sin(t), h, rr * Math.cos(t)])), col, 3);
      const p = h > -1 ? B([0, h, rr]) : [0, BALL.y + h * BALL.r, Math.max(0, surfZ(0, BALL.y + h * BALL.r + 0.04))];   // on the centre line; the chin hangs below the ball
      if (rot([0, p[1] - BALL.y, p[2]], ...ang)[2] < 0 && h > -1) continue;
      const [x, y] = P(p); g.fillStyle = col; g.beginPath(); g.arc(x, y, 6, 0, 2 * Math.PI); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(label, x - 14, y); g.fillText(label, x - 14, y);
    }
    g.textAlign = 'start';
    // the unit: R is the ball radius. The up-down axis through the ball centre is the ruler, in steps of R.
    const ax = y => P([0, BALL.y + y * BALL.r, 0]), top = ax(1), mid = ax(0), low = ax(-1.143);
    g.strokeStyle = '#495057'; g.lineWidth = 2; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(...top); g.lineTo(...low); g.stroke(); g.setLineDash([]);
    g.strokeStyle = teal; g.lineWidth = 8 * bold(); g.beginPath(); g.moveTo(...mid); g.lineTo(...top); g.stroke();          // one R, from the ball centre to the top of the ball
    g.fillStyle = teal; g.font = 'bold 30px system-ui'; g.textBaseline = 'middle';
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeText('R = ball radius', top[0] + 16, (top[1] + mid[1]) / 2); g.fillText('R = ball radius', top[0] + 16, (top[1] + mid[1]) / 2);
    for (const [, h, col] of LEVELR) {                              // from each ruler mark straight out to its ring on the centre line: all of these point the way the face looks, so they are parallel
      const rr = Math.sqrt(Math.max(0, 1 - h * h)), p = h > -1 ? B([0, h, rr]) : [0, BALL.y + h * BALL.r, Math.max(0, surfZ(0, BALL.y + h * BALL.r + 0.04))];
      if (h > -1 && rot([0, p[1] - BALL.y, p[2]], ...ang)[2] < 0) continue;
      g.strokeStyle = col; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(...ax(h)); g.lineTo(...P(p)); g.stroke(); g.setLineDash([]);
    }
    g.font = 'bold 22px system-ui';
    for (const [h, t] of [[1, 'R'], [1 / 3, '1/3'], [0, '0'], [-0.5, '-1/2'], [-2 / 3, '-2/3'], [-1, '-R'], [-1.143, '-1 1/8']]) {
      const [x, y] = ax(h); g.strokeStyle = teal; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.stroke();
      if (h !== 1) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(t, x + 14, y); g.fillStyle = teal; g.fillText(t, x + 14, y); }
    }
  }
  if (show('brow')) {                                           // the middle line: the ball cut level through its centre
    ballLine(turns.map(t => [BALL.r * Math.sin(t), BALL.y, BALL.r * Math.cos(t)]), colour('brow'), 4);
    g.fillStyle = colour('brow'); g.font = 'bold 24px system-ui';
    const e = P([-0.71 * BALL.r, BALL.y, 0.71 * BALL.r]); g.fillText('middle line', e[0] - 150, e[1] + 30);
  }
  if (show('centre')) {                                         // the centre line: the ball cut down the middle
    ballLine(turns.map(t => [0, BALL.y + BALL.r * Math.cos(t), BALL.r * Math.sin(t)]), colour('centre'), 5);
    g.fillStyle = colour('centre'); g.font = 'bold 24px system-ui';
    const e = rot([0, BALL.y + BALL.r, 0], ...ang); g.fillText('centre line', cx + RS * e[0] + 14, CY - RS * e[1] - 6);
  }
  if (show('browline')) { const ring = contour(BROW_Y); stroke(ring.concat(ring.slice(0, 1)), colour('brow'), 4); }
  if (show('profile')) stroke(MIDLINE.map(([x, y, z], i, a) => { const w = a.slice(Math.max(0, i - 3), i + 4); return [0, y, Math.max(z, w.reduce((s, p) => s + p[2], 0) / w.length) + 0.005]; }), colour('centre'), 5);   // smoothed so a beginner can follow it; never below the surface
  if (show('aim')) {                                            // where the middle line crosses the centre line, in front
    const c = rot([0, BALL.y, 0], ...ang), q = rot([0, BALL.y, BALL.r], ...ang);
    if (q[2] > 0) {
      const [x, y] = [cx + RS * q[0], CY - RS * q[1]], [x0, y0] = [cx + RS * c[0], CY - RS * c[1]];
      g.strokeStyle = g.fillStyle = colour('aim'); g.lineWidth = 3; g.setLineDash([6, 10]);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
      for (const [px, py, rr] of [[x0, y0, 6], [x, y, 12]]) { g.beginPath(); g.arc(px, py, rr, 0, 2 * Math.PI); g.fill(); }
      g.font = 'bold 30px system-ui'; g.fillText('face point', x + 16, y - 16);
    }
  }
  if (show('names')) {                                          // the planes by name, each at a point on its plane
    g.font = 'bold 22px system-ui'; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = colour('names');
    const near = rot([1, 0, 0], ...ang)[2] >= 0 ? 1 : -1, mid = P([0, 0, 1])[0];       // label the side of the head that faces us
    for (const [name, x, y] of PLANES) {
      const p = [x * near, y, surfZ(x * near, y) + 0.01];
      if (!seen(p, ang)) continue;
      const [px, py] = P(p), left = px < mid;
      g.beginPath(); g.arc(px, py, 5, 0, 2 * Math.PI); g.fill();
      g.textAlign = left ? 'right' : 'left'; g.fillText(name, px + (left ? -12 : 12), py);
    }
    g.textAlign = 'start';
  }
  const lines = (id, list, rules = [], fills = [], tag = null) => {
    if (!show(id)) return;
    for (const [poly, col, alpha] of fills) fill(plane(poly, 0.06), col, alpha);       // the planes themselves, tinted, under the lines
    if (tag) { const [name, x, y] = tag, p = [x, y, surfZ(x, y) + 0.02]; if (seen(p, ang)) { const [px, py] = P(p); g.font = 'bold 24px system-ui'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeText(name, px, py); g.fillStyle = '#212529'; g.fillText(name, px, py); g.textAlign = 'start'; } }
    for (const pts of list) stroke(plane(pts), colour(id), 4);
    if (focus.length && !focus.includes(id)) return;               // the measuring rules only for the step being taught
    for (const [y, ticks] of rules) {                                // a rule across the face at level y, from the centre line out, with the ticks as a share of the half width
      stroke(plane([[0, y], [BOX.w, y]], 0.08), '#495057', 2, [6, 6]);
      g.font = 'bold 22px system-ui'; g.textBaseline = 'middle';
      for (const x of ticks) {
        const p = [x, y, surfZ(x, y) + 0.016]; if (!seen(p, ang)) continue;
        const [px, py] = P(p); g.fillStyle = '#212529'; g.beginPath(); g.arc(px, py, 5, 0, 2 * Math.PI); g.fill();
        const t = Math.round(x / BOX.w * 100) + '%'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(t, px + 8, py - 14); g.fillText(t, px + 8, py - 14);
      }
    }
  };
  if (cutN) {                                                    // the plane cut, one small step at a time: rules, marks, lines, then the tint. Earlier steps stay, faded.
    const RY = { brow: 0.2, eye: -0.13, nose: -0.64, mouth: -0.87, chin: -1.2 }, A = st => (st < cutN ? 0.45 : 1);
    const gs = (st, pts, col, w, dash = []) => {
      if (st > cutN) return;
      g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = A(st); g.setLineDash(dash); g.beginPath(); let pen = false;
      for (const p of plane(pts, 0.08)) { if (!seen(p, ang)) { pen = false; continue; } g[pen ? 'lineTo' : 'moveTo'](...P(p)); pen = true; }
      g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    };
    const gf = (st, poly, col, a) => { if (st <= cutN) fill(plane(poly, 0.06), col, a); };
    const txt = (st, t, x, y, dx = 8, dy = -14) => {
      if (st > cutN) return; const p = [x, y, surfZ(x, y) + 0.08]; if (!seen(p, ang)) return; const [px, py] = P(p);
      g.globalAlpha = A(st); g.font = 'bold 22px system-ui'; g.textBaseline = 'middle'; g.fillStyle = '#212529'; g.beginPath(); g.arc(px, py, 5, 0, 2 * Math.PI); g.fill();
      if (t && st === cutN) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(t, px + dx, py + dy); g.fillText(t, px + dx, py + dy); } g.globalAlpha = 1;
    };
    const pc = x => Math.round(x / BOX.w * 100) + '%', both = fn => [-1, 1].forEach(fn);
    for (const [n, y] of Object.entries(RY)) { gs(1, [[-BOX.w, y], [BOX.w, y]], '#495057', 3, [10, 6]); }
    const vs = rot([1, 0, 0], ...ang)[2] >= 0 ? 1 : -1;
    for (const [n, y] of Object.entries(RY)) { const p = [vs * 0.78, y, surfZ(vs * 0.78, y) + 0.08], nm = n === 'eye' ? 'eye line' : n; if (cutN >= 1 && seen(p, ang)) { const [px, py] = P(p); g.globalAlpha = A(1); g.font = 'bold 22px system-ui'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(nm, px, py - 16); g.fillStyle = '#212529'; g.fillText(nm, px, py - 16); g.textAlign = 'start'; g.globalAlpha = 1; } }
    const sideAt = y => { for (let z = 1.25; z > -0.6; z -= 0.02) { const x = surfX(y, z); if (Number.isFinite(x) && x >= BOX.w) return z; } return null; };   // the front-most point of the head at level y that reaches 100% of the half width
    if (cutN >= 2) both(s => {                                      // the side of the block: a dotted line on the head itself where it is as wide as the block, 100%
      g.globalAlpha = A(2); g.strokeStyle = '#212529'; g.lineWidth = 3.5; g.setLineDash([2, 6]); g.beginPath(); let pen = false, top = null;
      const ys = [...Array(76).keys()].map(k => 0.95 - k * 0.03), zs = ys.map(sideAt);
      const zsm = zs.map((z, i) => { if (z === null) return null; const w = zs.slice(Math.max(0, i - 4), i + 5).filter(v => v !== null); return w.reduce((a, c) => a + c, 0) / w.length; });   // averaged along the line, so it runs smooth
      for (let i = 0; i < ys.length; i++) { const y = ys[i], z = zsm[i]; if (z === null) { pen = false; continue; } const p = [s * (BOX.w + 0.02), y, z]; if (!seen(p, ang, 0.07)) { pen = false; continue; } top ||= p; g[pen ? 'lineTo' : 'moveTo'](...P(p)); pen = true; }
      g.stroke(); g.setLineDash([]);
      if (top) { const [tx, ty] = P(top); g.font = 'bold 22px system-ui'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#212529'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText('100%', tx, ty - 16); g.fillText('100%', tx, ty - 16); g.textAlign = 'start'; }
      g.globalAlpha = 1;
    });
    both(s => { for (const [y, x] of [[RY.brow, 0.44], [RY.eye, 0.44], [RY.nose, 0.44], [RY.mouth, 0.44], [RY.chin, 0.29]]) txt(2, pc(x), s * x, y, s * 10 - (s < 0 ? 44 : 0)); });
    both(s => { gs(3, mirrorX(PL.side, s), '#e8590c', 5); });
    gf(4, [...PL.side, ...mirrorX(PL.side, -1).reverse()], '#1c7ed6', 0.18); both(s => gf(4, mirrorX([[0.44, 0.95], [0.44, -0.9], [0.29, -1.36], [0.4, -1.3], [0.8, -1.0], [0.8, 0.9]], s), '#e8590c', 0.2));
    if (cutN >= 4) for (const [name, x, y] of [['front plane', 0, 0.55], ['side plane', 0.66 * (rot([1, 0, 0], ...ang)[2] >= 0 ? 1 : -1), 0.4]]) { const p = [x, y, surfZ(x, y) + 0.02]; if (seen(p, ang)) { const [px, py] = P(p); g.font = 'bold 24px system-ui'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeText(name, px, py); g.fillStyle = '#212529'; g.fillText(name, px, py); g.textAlign = 'start'; } }
    both(s => { for (const x of [0.16, 0.66]) { txt(5, pc(x), s * x, RY.eye, s * 10 - (s < 0 ? 44 : 0)); gs(5, [[s * x, 0.16], [s * x, -0.24]], '#1c7ed6', 2, [6, 6]); } });
    both(s => { gs(6, mirrorX(PL.socket, s), '#1c7ed6', 4); gf(6, mirrorX(PL.socket, s), '#1c7ed6', 0.22); }); gs(6, PL.browline, '#1c7ed6', 4);
    both(s => { txt(7, pc(0.25), s * 0.25, RY.nose, s * 10 - (s < 0 ? 44 : 0)); gs(7, [[s * 0.25, RY.nose], [s * 0.25, -0.3]], '#f08c00', 2, [6, 6]); txt(7, '', s * 0.1, 0.02); });
    both(s => gs(8, mirrorX(PL.nose, s), '#f08c00', 4)); gs(8, PL.nosebase, '#f08c00', 4); gf(8, [[0.1, 0.02], [0.25, -0.62], [-0.25, -0.62], [-0.1, 0.02]], '#f08c00', 0.25);
    both(s => { txt(9, pc(0.4), s * 0.4, RY.mouth, s * 10 - (s < 0 ? 44 : 0)); gs(9, [[s * 0.4, -0.74], [s * 0.4, -1.0]], '#d6336c', 2, [6, 6]); txt(9, pc(0.3), s * 0.3, RY.chin, s * 10 - (s < 0 ? 44 : 0)); gs(9, [[s * 0.3, -1.06], [s * 0.27, -1.36]], '#8855cc', 2, [6, 6]); });
    gs(10, PL.mouth, '#d6336c', 4); gs(10, PL.chin, '#8855cc', 4); gf(10, PL.mouth, '#d6336c', 0.22); gf(10, PL.chin, '#8855cc', 0.22);
    if (rot([0, 0, 1], ...ang)[2] < 0.85) {                         // turned: a flat front view beside the head, so the measuring can be read straight off
      const bw = 250, bh = 340, bx = 8, by = 60, sc = 96, ox = bx + bw / 2, oy = by + 46;
      const X = x => ox + sc * x, Y = y => oy + sc * (1 - y);
      g.save(); g.fillStyle = 'rgba(255,255,255,0.94)'; g.strokeStyle = '#adb5bd'; g.lineWidth = 2; g.fillRect(bx, by, bw, bh); g.strokeRect(bx, by, bw, bh);
      g.fillStyle = '#212529'; g.font = 'bold 17px system-ui'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('Front view: measure here', bx + bw / 2, by + 22); g.textAlign = 'start';
      const line = (pts, col, w, dash = []) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); pts.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.stroke(); g.setLineDash([]); };
      const poly = (pts, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.closePath(); g.fill(); g.globalAlpha = 1; };
      const wid = y => { let m = 0; for (let z = 1.3; z > -1; z -= 0.05) { const x = surfX(y, z); if (Number.isFinite(x)) m = Math.max(m, Math.min(x, 0.9)); } return m; };
      const ys = [...Array(48).keys()].map(k => 0.99 - k * 0.05), half = ys.map(wid);
      const out = [...ys.map((y, k) => [half[k], y]), ...ys.map((y, k) => [-half[k], y]).reverse()];
      line([...out, out[0]], '#1098ad', 3); line([[0, 1], [0, -1.36]], colour('centre'), 3);
      const S = (st, a) => st <= cutN ? (st < cutN ? 0.5 : 1) : 0;
      const mid = (st, x1, x2, ...r) => { };
      for (const [n, y] of Object.entries(RY)) { g.globalAlpha = S(1) ; if (g.globalAlpha) { line([[-BOX.w, y], [BOX.w, y]], '#495057', 2, [8, 5]); } g.globalAlpha = 1; }
      if (cutN >= 2) { g.globalAlpha = S(2); for (const s of [-1, 1]) line([[s * BOX.w, 0.95], [s * BOX.w, -1.3]], '#212529', 2.5, [2, 5]); g.fillStyle = '#212529'; g.font = 'bold 16px system-ui'; g.fillText('100%', X(BOX.w) - 22, Y(0.95) - 10); g.fillText('100%', X(-BOX.w) - 14, Y(0.95) - 10);
        for (const [y, x] of [[RY.brow, 0.44], [RY.eye, 0.44], [RY.nose, 0.44], [RY.mouth, 0.44], [RY.chin, 0.29]]) for (const s of [-1, 1]) { g.beginPath(); g.arc(X(s * x), Y(y), 4, 0, 2 * Math.PI); g.fill(); if (s > 0 && cutN === 2) g.fillText(pc(x), X(x) - 38, Y(y) - 8); } g.globalAlpha = 1; }
      for (const s of [-1, 1]) {
        if (cutN >= 4) { g.globalAlpha = 1; poly(mirrorX(PL.side, s).concat([[s * 0.8, -1.0], [s * 0.8, 0.9]]), '#e8590c', 0.2); }
        if (cutN >= 3) line(mirrorX(PL.side, s), '#e8590c', 4);
        if (cutN >= 6) { line(mirrorX(PL.socket, s), '#1c7ed6', 3); poly(mirrorX(PL.socket, s), '#1c7ed6', 0.22); }
        if (cutN >= 8) line(mirrorX(PL.nose, s), '#f08c00', 3);
      }
      if (cutN >= 4) poly([...PL.side, ...mirrorX(PL.side, -1).reverse()], '#1c7ed6', 0.15);
      if (cutN >= 6) line(PL.browline, '#1c7ed6', 3);
      if (cutN >= 8) { line(PL.nosebase, '#f08c00', 3); poly([[0.1, 0.02], [0.25, -0.62], [-0.25, -0.62], [-0.1, 0.02]], '#f08c00', 0.25); }
      if (cutN >= 10) { line(PL.mouth, '#d6336c', 3); line(PL.chin, '#8855cc', 3); poly(PL.mouth, '#d6336c', 0.22); poly(PL.chin, '#8855cc', 0.22); }
      g.restore();
    }
  }
  const front = [...PL.side, ...mirrorX(PL.side, -1).reverse()], sideP = s => mirrorX([...PL.side.slice(0, 2).map(([x, y]) => [x, y]), [0.29, -1.36], [0.4, -1.3], [0.8, -1.0], [0.8, 0.9], [0.44, 0.9]], s);
  lines('pl_side', [-1, 1].map(s => mirrorX(PL.side, s)), [[BROW_Y, [0.44, BOX.w]], [-0.865, [0.44]], [-1.2, [0.29]]], [[front, '#1c7ed6', 0.18], [sideP(1), '#e8590c', 0.2], [sideP(-1), '#e8590c', 0.2]], null);
  if (on('pl_side')) for (const [name, x, y] of [['front plane', 0, 0.55], ['side plane', 0.66 * (rot([1, 0, 0], ...ang)[2] >= 0 ? 1 : -1), 0.4]]) { const p = [x, y, surfZ(x, y) + 0.02]; if (seen(p, ang)) { const [px, py] = P(p); g.font = 'bold 24px system-ui'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeText(name, px, py); g.fillStyle = '#212529'; g.fillText(name, px, py); g.textAlign = 'start'; } }
  lines('pl_brow', [-1, 1].flatMap(s => [mirrorX(PL.socket, s)]).concat([PL.browline]), [[-0.13, [0.16, 0.66]]], [-1, 1].map(s => [mirrorX(PL.socket, s), '#1c7ed6', 0.22]));
  lines('pl_nose', [-1, 1].map(s => mirrorX(PL.nose, s)).concat([PL.nosebase]), [[-0.64, [0.25]]], [[[[0.1, 0.02], [0.25, -0.62], [-0.25, -0.62], [-0.1, 0.02], [0.1, 0.02]], '#f08c00', 0.25]]);
  lines('pl_mouth', [PL.mouth, PL.chin], [[-0.87, [0.4]], [-1.2, [0.3]]], [[PL.mouth, '#d6336c', 0.22], [PL.chin, '#8855cc', 0.22]]);
  if (show('jaw')) for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i < JAW.length - 1; i++) for (let k = 0; k < 12; k++) {
      const t = k / 12, a = JAW[i], b = JAW[i + 1], x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      pts.push([s * x, y, z + 0.01]);
    }
    pts.push([0, JAW[3][1], JAW[3][2] + 0.01]);
    stroke(pts, colour('jaw'), 4);
  }
  if (show('ears')) for (const s of [-1, 1]) {
    for (const [pts, w, lift] of [[EAR.helix.map(([z, y]) => [-0.22 + (z + 0.22) * 0.95, -0.3 + (y + 0.3) * 0.95]), 4, 0.055], [EAR.inner, 3, 0.03], [EAR.anti, 3, 0.03], [EAR.conch, 3, 0.03], [EAR.tragus, 3, 0.03]])
      stroke(calmSide(onSide(smooth(pts, 6), s, lift)), colour('ears'), w);   // close to the ear surface and smoothed, so the line follows the planes instead of floating off them
  }
  const open = setting('open') / 100, lift = setting('browLift') * 0.0012, gaze = [setting('gazeX') * 0.0013, setting('gazeY') * 0.0013];
  for (const s of [-1, 1]) {
    if (show('eyes')) {
      const shut = poly => poly.map(([x, y]) => { const b = lerpY([EYE.upper[0], EYE.upper[6]], x); return [x, b + (y - b) * open]; });
      const up = smooth(shut(EYE.upper), 6), low = smooth(shut(EYE.lower), 6);
      const [ix, iy, ir] = EYE.iris, inside = (x, y) => { const u = lerpY(up, x), l = lerpY(low, x); return u !== null && l !== null && y < u + 1e-4 && y > l - 1e-4; };
      const iris = [...Array(49).keys()].map(i => { const t = i / 48 * 2 * Math.PI; return [ix + s * gaze[0] + ir * Math.cos(t), iy + gaze[1] + ir * Math.sin(t)]; });
      const clipped = poly => poly.map(p => inside(p[0], p[1]) ? p : null);
      const arcs = list => { const runs = []; let run = []; for (const p of list) { if (p) run.push(p); else { if (run.length) runs.push(run); run = []; } } if (run.length) runs.push(run); return runs; };
      const col = colour('eyes');
      if (open > 0.15) {
        const pupil = [...Array(25).keys()].map(i => { const t = i / 24 * 2 * Math.PI; return [ix + s * gaze[0] + EYE.pupil * Math.cos(t), iy + gaze[1] + EYE.pupil * Math.sin(t)]; });
        for (const run of arcs(clipped(iris))) stroke(onFace(mirrorX(run, s), 0.01, 0.015), col, 3);
        fill(onFace(mirrorX(pupil.filter(p => inside(p[0], p[1])), s), 0.01, 0.015), '#212529', 0.9);
      }
      stroke(onFace(mirrorX(smooth(EYE.crease.map(([x, y]) => [x, y + (1 - open) * -0.02]), 6), s), 0.008), col, 2);
      stroke(onFace(mirrorX(up, s), 0.01, 0.015), col, 5);
      stroke(onFace(mirrorX(low, s), 0.01, 0.015), col, 3);
    }
    if (show('brows')) {
      const lo = smooth(BROW.low.map(([x, y]) => [x, y + lift]), 6), hi = smooth(BROW.up.map(([x, y]) => [x, y + lift]), 6);
      fill(onFace(mirrorX(lo.concat(hi.slice().reverse()), s), 0.008, 0.02), colour('brows'), 0.85);
    }
    if (show('nose')) {
      stroke(onFace(mirrorX(smooth(NOSE.bridge, 6), s), 0.01), colour('nose'), 4);
      stroke(onFace(mirrorX(smooth(NOSE.wing, 6), s), 0.01), colour('nose'), 4);
    }
  }
  if (show('nose')) stroke(onFace(smooth(NOSE.base, 6), 0.012), colour('nose'), 4);
  if (show('mouth')) {
    const c = setting('mouthCorner') * 0.0009, col = colour('mouth');
    const line = [[-0.32, -0.865 + c], [-0.2, -0.86 + c * 0.6], [-0.07, -0.855], [0, -0.85], [0.07, -0.855], [0.2, -0.86 + c * 0.6], [0.32, -0.865 + c]];
    const top = [[-0.32, -0.865 + c], [-0.2, -0.805 + c * 0.4], [-0.07, -0.783], [0, -0.795], [0.07, -0.783], [0.2, -0.805 + c * 0.4], [0.32, -0.865 + c]];
    const bottom = [[-0.32, -0.865 + c], [-0.22, -0.95 + c * 0.3], [-0.1, -0.985], [0, -0.99], [0.1, -0.985], [0.22, -0.95 + c * 0.3], [0.32, -0.865 + c]];
    const m = smooth(line, 6), t = smooth(top, 6), b = smooth(bottom, 6);
    fill(onFace(m.concat(t.slice().reverse()), 0.012, 0.015), col, 0.22);
    fill(onFace(m.concat(b.slice().reverse()), 0.012, 0.015), col, 0.22);
    stroke(onFace(t, 0.012, 0.015), col, 3);
    stroke(onFace(b, 0.012, 0.015), col, 3);
    stroke(onFace(m, 0.014, 0.015), col, 5);
  }
}

// ---- neck, shoulders, neck muscles, bones and veins: the same drawing rules as the default head (points marked H follow the head, T the body),
// in head units (top of head 1, chin -1.4). Head points are hidden where the Asaro head is in front of them.
function drawBody(g, ang, torso, cw, { on, colour }) {
  const cx = cw / 2, P = q => [cx + RS * q[0], CY - RS * q[1]];
  const range = n => [...Array(n + 1).keys()].map(i => i / n);
  const out = (frame, p) => { const n = frame([p[0], 0, p[2] + 0.2]), l = Math.hypot(...n) || 1; return n.map(v => v / l); };
  const H = p => ({ at: rot(p, ...ang), n: out(q => rot(q, ...ang), p) }), T = p => ({ at: rot(p, ...torso), n: out(q => rot(q, ...torso), p) });
  const between = (a, b, t) => ({ at: a.at.map((v, i) => v + (b.at[i] - v) * t), n: a.n.map((v, i) => v + (b.n[i] - v) * t) });
  const vis = p => p.n[2] > -0.3 && seenAt(p.at);
  const trace = pts => {                                            // a polyline split into stretches in front (solid) and behind (faint dots)
    g.save();
    for (const visible of [false, true]) {
      g.globalAlpha = visible ? 1 : 0.3; g.setLineDash(visible ? [] : [6, 12]); g.beginPath();
      pts.slice(1).forEach((b, i) => { const m = between(pts[i], b, 0.5); if (!seenAt(m.at) || (m.n[2] > -0.3) !== visible) return; g.moveTo(...P(pts[i].at)); g.lineTo(...P(b.at)); });
      g.stroke();
    }
    g.restore();
  };
  const bend = (a, via, b) => trace(range(40).map(t => between(between(a, via, t), between(via, b, t), t)));
  const label = (p, name, dy = -8) => {
    if (!vis(p)) return;
    g.fillStyle = g.strokeStyle; g.font = 'bold 24px system-ui';
    const [x, y] = P(p.at), w = g.measureText(name).width;
    g.beginPath(); g.arc(x, y, 8, 0, 2 * Math.PI); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(name, Math.min(x + 12, cw - w - 4), y + dy); g.fillStyle = g.fillStyle; g.fillText(name, Math.min(x + 12, cw - w - 4), y + dy);
  };
  const pen = (id, w) => { g.strokeStyle = colour(id); g.lineWidth = w; g.setLineDash([]); g.lineJoin = g.lineCap = 'round'; };
  const line = (pts, frame, hide) => {                              // a plain polyline in one frame
    g.beginPath(); let down = false;
    for (const p of pts) { const q = rot(p, ...frame); if ((hide && q[2] < -0.02) || !seenAt(q)) { down = false; continue; } g[down ? 'lineTo' : 'moveTo'](...P(q)); down = true; }
    g.stroke();
  };
  const ring = f => range(72).map(t => f(t * 2 * Math.PI));
  if (on('body')) {
    pen('body', 5);
    line([[-2, -2.55, -0.2], [-1.2, -2.25, -0.2], [-0.45, -2.05, -0.2]], torso, false);   // shoulders
    line([[0.45, -2.05, -0.2], [1.2, -2.25, -0.2], [2, -2.55, -0.2]], torso, false);
    line([[0, -2.1, 0.25], [0, -2.7, 0.4]], torso, false);                                // chest centre
  }
  if (on('neck')) {
    pen('neck', 5);
    const top = rot([0, -0.8, -0.2], ...ang), base = rot([0, -2.05, -0.2], ...torso);
    const dx = base[0] - top[0], dy = base[1] - top[1], len = Math.hypot(dx, dy) || 1;
    for (const s of [-0.45, 0.45]) {
      const side = (p, k) => [p[0] - k * dy / len, p[1] + k * dx / len, p[2]];
      const waist = side([(top[0] + base[0]) / 2, (top[1] + base[1]) / 2, 0], s * 0.8), a = side(top, s), b = side(base, s * 1.12);
      g.beginPath(); let down = false;
      for (const t of range(30)) {                                  // the side of the neck, hidden where the head is in front
        const q = [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * waist[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * waist[1] + t * t * b[1], (1 - t) * a[2] + t * b[2]];
        if (!seenAt(q)) { down = false; continue; } g[down ? 'lineTo' : 'moveTo'](...P(q)); down = true;
      }
      g.stroke();
    }
    line(ring(t => [0.45 * Math.sin(t), -2.05, -0.2 + 0.45 * Math.cos(t)]), torso, true);
    const chin = rot([0, -1.15, 0.3], ...ang), pit = rot([0, -2.1, 0.25], ...torso);          // front of the neck: under the chin to the pit of the throat
    if (pit[2] > -0.02 && seenAt(chin) && seenAt(pit)) { g.setLineDash([14, 14]); g.beginPath(); g.moveTo(...P(chin)); g.lineTo(...P(pit)); g.stroke(); g.setLineDash([]); }
  }
  for (const s of [-1, 1]) {
    const mastoid = H([s * 0.66, -0.6, -0.2]), pit = T([s * 0.05, -2.1, 0.27]), collar = T([s * 0.42, -2.14, 0.28]);
    if (on('muscle')) {
      pen('muscle', 7); bend(mastoid, between(mastoid, pit, 0.5), pit);                      // sternocleidomastoid: behind the ear to the pit of the neck
      pen('muscle', 4); bend(H([s * 0.7, -0.65, -0.35]), between(between(mastoid, pit, 0.5), collar, 0.35), collar);   // its second head, on the collarbone
      const skull = H([s * 0.22, -0.55, -0.85]), tip = T([s * 1.75, -2.38, -0.2]), top = H([s * 0.4, -0.9, -0.6]), low = T([s * 0.5, -1.95, -0.3]);
      trace(range(60).map(t => { const a = between(skull, top, t), b = between(top, low, t), c = between(low, tip, t); return between(between(a, b, t), between(b, c, t), t); }));   // trapezius: one curve, skull to shoulder tip
      bend(T([s * 0.07, -2.17, 0.3]), T([s * 0.8, -2.32, 0.42]), tip);                       // collarbone
      label(mastoid, 'behind ear'); label(skull, 'back of skull'); label(collar, 'collarbone', 36); label(tip, 'shoulder tip');
      if (s > 0) label(pit, 'pit of neck');
    }
    if (on('vein')) {                                               // external jugular: from the jaw corner, over the big muscle, to behind the collarbone
      pen('vein', 4);
      const from = H([s * 0.5, -1.0, 0.05]), to = T([s * 0.43, -2.14, 0.2]), via = between(from, to, 0.45);
      bend(from, via, to); bend(between(from, to, 0.55), between(via, to, 0.6), T([s * 0.22, -2.1, 0.28]));
    }
  }
  if (on('muscle')) {                                               // voice box (Adam's apple)
    pen('muscle', 4);
    const top = H([0, -1.12, 0.22]), low = T([0, -2.1, 0.27]), bump = between(top, low, 0.36);
    bump.at[0] += rot([0, 0, 0.1], ...torso)[0];
    trace([between(top, low, 0.25), bump, between(top, low, 0.5)]);
  }
}

