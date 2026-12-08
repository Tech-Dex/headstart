// Light and shadow, shared by the head and torso guides.
// The head is a surface of small planes:
// the nose is a pyramid whose side planes run up into the eye sockets, between brow and eye
const bump = (x, y, cx, cy, rx, ry) => Math.exp(-((((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** 2));
function relief(x, y) {                    // how far the front of the face is pushed out (+) or in (-)
  const depth = type.eyeY ? 0.4 : 1, a = Math.abs(x);       // anime faces have shallow sockets
  return depth * (-0.15 * bump(a, y, 0.3, -0.2, 0.2, 0.15)    // eye socket
      + 0.06 * bump(x, y, 0, 0.02, 0.55, 0.09)                // brow ridge
      + 0.04 * bump(a, y, 0.46, -0.4, 0.17, 0.12))            // cheekbone
    + 0.035 * bump(x, y, 0, -0.94, 0.22, 0.09)                // lips
    + 0.04 * bump(x, y, 0, -1.25, 0.2, 0.12);                 // chin
}
// front of the face surface at (x, y), without the nose
function faceZ(x, y) {
  const k = Math.max(1, SMOOTH.findIndex(r => r[0] <= y)), a = SMOOTH[k - 1], b = SMOOTH[k], t = (y - a[0]) / (b[0] - a[0]);
  const [w, front, back] = [1, 2, 3].map(n => a[n] + (b[n] - a[n]) * t), d = (front - back) / 2;
  const sin = Math.min(1, Math.abs(x) / w) ** (1 / 0.7);
  return (front + back) / 2 + d * Math.sqrt(1 - sin * sin) ** 0.7 + relief(x, y);
}
function nosePoints() {
  const on = (x, y, lift = 0) => [x, y, faceZ(x, y) + lift];
  const side = s => ({ brow: on(s * 0.17, -0.03), root: on(s * 0.045, -0.12, 0.03), eye: on(s * 0.13, -0.24),
    cheek: on(s * 0.17, -0.6), wing: on(s * NOSE.wing, NOSE.wingY, 0.03), edge: [s * 0.045, NOSE.tip[1] + 0.06, NOSE.tip[2] - 0.01] });
  return { left: side(-1), right: side(1), under: on(0, NOSE.under[1] - 0.02, 0.02) };
}
let rough = false;                          // true while something is being dragged: draw coarse
const NOSE_FACES = 11;                      // flat planes added after the surface patches
function shadeMesh() {
  // The shading must fill exactly what the final outline surrounds, so both use the same shapes:
  // the slices down to the nose, then the neck block and the jaw wedge.
  const N = rough ? 48 : 96, rows = [];                  // fewer patches while moving
  const upper = SMOOTH.filter(r => r[0] >= -0.701);
  for (let i = 0; i < upper.length; i++) {
    const next = upper[i + 1];
    for (const f of next ? [0, 0.5] : [0]) rows.push(upper[i].map((v, j) => next ? v + (next[j] - v) * f : v));
  }
  // direction round the head for column q: more points on the face
  const angle = q => { const u = 2 * q - 1; return Math.PI * Math.sign(u) * Math.abs(u) ** 1.4; };
  const grid = rows.map(([y, w, front, back]) => range(N).map(q => {
    const c = Math.cos(angle(q)), sn = Math.sin(angle(q)), d = (front - back) / 2;
    return [w * Math.sign(sn) * Math.abs(sn) ** 0.7, y, (front + back) / 2 + d * Math.sign(c) * Math.abs(c) ** 0.7];
  }));
  const last = upper[upper.length - 1][0];
  const reshape = v => shape(v, true), heights = rows.map(r => r[0]);
  grid.forEach(row => row.forEach((v, q) => row[q] = reshape(v)));
  const neck = NECKBLOCK.map(reshape), wedge = WEDGE.map(reshape);
  for (const y of [-0.74, -0.78, -0.82, -0.86, -0.899, -0.94, -0.99, -1.04, -1.09, -1.15, -1.2, -1.25, -1.3, -1.35, -1.399]) {
    if (y >= last) continue;
    const piece = y > -0.9 ? neck : wedge, cut = [];             // cross-section of that piece at this height
    const at = reshape([0, y, 0])[1];
    heights.push(y);
    for (const a of piece) for (const b of piece) {
      if (a[1] > at && b[1] <= at) { const t = (a[1] - at) / (a[1] - b[1]); cut.push([a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]); }
    }
    const edge = hull(cut), zs = edge.map(p => p[1]), zc = (Math.min(...zs) + Math.max(...zs)) / 2;
    const row = range(N).map(q => {                               // where a ray from the middle leaves the section
      const dx = Math.sin(angle(q)), dz = Math.cos(angle(q));
      let reach = 0;
      edge.forEach(([x1, z1], i) => {
        const [x2, z2] = edge[(i + 1) % edge.length], ex = x2 - x1, ez = z2 - z1, det = ex * dz - ez * dx;
        if (Math.abs(det) < 1e-9) return;
        const t = (ex * (z1 - zc) - ez * x1) / det, u = (dx * (z1 - zc) - dz * x1) / det;
        if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) reach = Math.max(reach, t);
      });
      return [dx * reach, at, zc + dz * reach];
    });
    for (const [x, z] of edge) {                                  // put a sample exactly on every corner
      const turn = Math.atan2(x, z - zc);
      let near = 1;
      for (let q = 1; q < N; q++) if (Math.abs(angle(q / N) - turn) < Math.abs(angle(near / N) - turn)) near = q;
      row[near] = [x, at, z];
    }
    grid.push(row);
  }
  // hollows and ridges only change how the light falls, never the contour
  grid.forEach((row, i) => { for (const v of row) v.dent = v[2] > 0.3 ? relief(v[0], heights[i]) : 0; });
  const faces = [];
  for (let i = 1; i < grid.length; i++) for (let j = 0; j < N; j++)
    faces.push([grid[i - 1][j], grid[i - 1][j + 1], grid[i][j + 1], grid[i][j]]);
  faces.push(grid[grid.length - 1]);                                            // underside of the chin
  const cap = faces.length - 1;                                  // underside of the chin
  const n = nosePoints(), L = n.left, R = n.right, tip = NOSE.tip;
  faces.push([L.root, R.root, R.edge, tip, L.edge]);                            // front plane of the bridge
  for (const S of [L, R]) {
    faces.push([S.brow, S.root, S.eye]);                                        // link: brow into the socket
    faces.push([S.root, S.edge, S.cheek, S.eye]);                               // side plane, down into the cheek
    faces.push([S.edge, S.wing, S.cheek], [S.edge, tip, S.wing]);
    faces.push([tip, n.under, S.wing]);                                         // underside
  }
  for (let i = cap + 1; i < faces.length; i++) faces[i] = faces[i].map(reshape);     // nose planes
  faces[cap] = grid[grid.length - 1];
  console.assert(faces.length === (grid.length - 1) * N + 1 + NOSE_FACES, 'nose plane count');
  return faces;
}
// Normals for the head surface, in view space: one per corner, so the light changes smoothly; nose planes stay flat.
// Ears: rings from the outer edge to the middle. [size of ring, how far it stands out]: edge, rim, groove,
// inner ridge (antihelix), then down into the bowl (concha). The edge matches the drawn ear outline.
const EAR_RINGS = [[1, 0.004], [0.88, 0.065], [0.74, 0.008], [0.6, 0.06], [0.46, 0.05], [0.32, -0.012], [0.16, -0.016], [0.02, 0]];
function earTriangles(ang) {
  const around = rough ? 20 : 48, tris = [];
  for (const side of [-1, 1]) {
    const lit = [];
    const grid = EAR_RINGS.map(([k, stand], i) => range(around).map(u => {
      const t = u * 2 * Math.PI, p = earPoint(side, t, k);
      // the inner ridge fades out toward the face, where the ear opens
      const open = i === 3 || i === 4 ? Math.min(1, 0.25 + Math.max(0, 0.6 - Math.cos(t))) : 1;
      // the flap in front of the opening (tragus) stands up too
      const flap = 0.07 * Math.exp(-(((Math.atan2(Math.sin(t + 0.3), Math.cos(t + 0.3))) / 0.4) ** 2) - ((k - 0.6) / 0.18) ** 2);
      const relief = ((i === 1 ? stand * earSet('earRim', 100) / 100 : stand * open) + flap) * EAR_STYLES[earStyle()].depth;
      lit[i] = lit[i] || [];                       // ridges tilt the light only, so the contour never changes
      lit[i].push(rot(shape([p[0] + side * relief, p[1], p[2]], true), ...ang));
      return rot(shape(p, true), ...ang);
    }));
    const normals = grid.map(ring => ring.map(() => [0, 0, 0])), faces = [];
    for (let i = 1; i < grid.length; i++) for (let j = 0; j < around; j++)
      faces.push([[i - 1, j], [i - 1, j + 1], [i, j + 1]], [[i - 1, j], [i, j + 1], [i, j]]);
    const out = rot([side, 0, 0], ...ang);
    for (const face of faces) {
      const [a, b, c] = face.map(([i, j]) => lit[i][j]);
      const u = b.map((v, m) => v - a[m]), v = c.map((w, m) => w - a[m]);
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map(x => -x);
      for (const [i, j] of face) normals[i][j % around] = normals[i][j % around].map((x, m) => x + n[m]);
    }
    for (const face of faces) tris.push(face.map(([i, j]) => {
      const n = normals[i][j % around], len = Math.hypot(...n) * (n[2] < 0 ? -1 : 1) || 1;     // seen from behind: face us
      return { at: grid[i][j], n: n.map(x => x / len) };
    }));
  }
  return tris;
}
let headKept = {};
function headTriangles(ang) {
  const key = [rough, $('type').value, ...['chinH', 'chinPt', 'jawW', 'cheekRound'].map(id => $(id)?.value), ...ang, earStyle(), ...NOSE_IDS.map(id => $(id).value), ...EAR_IDS.map(id => earSet(id, ''))].join();
  if (headKept.key !== key) headKept = { key, tris: buildHead(ang).concat(earTriangles(ang)) };
  return headKept.tris;
}
function buildHead(ang) {
  const centre = [0, -0.2, 0];
  const sub3 = (a, b) => a.map((v, k) => v - b[k]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const normal = p => {                       // Newell: any polygon, pointing away from the head
    const mid = [0, 1, 2].map(k => p.reduce((s, v) => s + v[k], 0) / p.length);
    const nm = [0, 1, 2].map(k => p.reduce((s, v, i) => {
      const w = p[(i + 1) % p.length], j = (k + 1) % 3, l = (k + 2) % 3;
      return s + (v[j] - w[j]) * (v[l] + w[l]);
    }, 0));
    const out = Math.sign(dot(nm, sub3(mid, centre))) || 1, len = Math.hypot(...nm) || 1;
    return sub3(rot(mid.map((v, k) => v + out * nm[k] / len), ...ang), rot(mid, ...ang));
  };
  const faces = shadeMesh();
  const normals = faces.map(f => normal(f.map(v => [v[0], v[1], v[2] + (v.dent || 0)])));
  const patches = faces.length - NOSE_FACES - 1, sums = new Map();
  for (let i = 0; i < patches; i++) for (const v of faces[i])
    sums.set(v, (sums.get(v) || [0, 0, 0]).map((c, k) => c + normals[i][k]));
  const out = [];
  faces.forEach((f, i) => {
    const corners = f.map(v => {
      const n = i < patches ? sums.get(v) : normals[i], len = Math.hypot(...n) || 1;
      return { at: rot(v, ...ang), n: n.map(c => c / len) };
    });
    for (let k = 2; k < corners.length; k++) out.push([corners[0], corners[k - 1], corners[k]]);
  });
  return out;
}
// Rounded surface around a set of points (view space): for many directions take the point furthest that way.
// Its contour is the same convex shape the final outline draws.
const directions = (rows, cols) => {
  const at = (i, j) => {
    const a = Math.PI * i / rows, b = 2 * Math.PI * (j % cols) / cols;
    return [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)];
  };
  const dirs = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) dirs.push(at(i, j));
  const tris = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * cols + j, b = i * cols + (j + 1) % cols;
    tris.push([a, b, a + cols], [b, b + cols, a + cols]);
  }
  return { dirs, tris };
};
const FINE = directions(14, 28), COARSE = directions(8, 16);
function hullTriangles(points) {
  const { dirs, tris } = rough ? COARSE : FINE;
  const corner = dirs.map(d => {
    let best = points[0], far = -Infinity;
    for (const p of points) { const s = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; if (s > far) { far = s; best = p; } }
    return best;
  });
  const out = [];
  for (const [i, j, k] of tris) {
    const a = corner[i], b = corner[j], c = corner[k];
    if (a === b || b === c || a === c) continue;
    const u = [0, 1, 2].map(m => b[m] - a[m]), v = [0, 1, 2].map(m => c[m] - a[m]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n) * (n[2] < 0 ? -1 : 1);
    if (!len) continue;
    n = n.map(m => m / len);
    out.push([{ at: a, n }, { at: b, n }, { at: c, n }]);
  }
  return out;
}
console.assert(hullTriangles([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]).every(t => t.every(c => c.at.length === 3 && c.n[2] >= 0)), 'hull surface faces the viewer');

// While a slider or the canvas is being dragged the shading is drawn coarse; letting go draws it in full.
const settle = () => { if (rough) { rough = false; draw(); } };
addEventListener('input', e => { if (e.target.type === 'range') rough = true; }, true);       // before the page's own handler
addEventListener('pointermove', e => { if (e.target.id === 'c' && e.buttons) rough = true; }, true);
for (const type of ['change', 'pointerup', 'pointercancel']) addEventListener(type, settle, true);

// An orange dot where the light comes from, with an arrow toward the head. Hollow when the light is behind.
function drawLight([x, y, z], flat, [middle, reach] = [-0.2, 2.2]) {       // what the light points at, and how far out the dot sits
  const clamp = (v, max) => Math.max(40, Math.min(max - 40, v));
  const [hx, hy] = flat([0, middle, 0]), [ux, uy] = flat([x * reach, middle + y * reach, 0]);
  const px = clamp(ux, cv.width), py = clamp(uy, cv.height), dx = hx - px, dy = hy - py, len = Math.hypot(dx, dy);
  g.save();
  g.setLineDash([]);
  g.strokeStyle = g.fillStyle = '#f08c00'; g.lineWidth = 5;
  g.beginPath(); g.arc(px, py, 20, 0, 2 * Math.PI);
  if (z >= 0) g.fill(); else g.stroke();
  if (len > 90) {                                         // no arrow when the light is straight ahead or behind
    const ex = dx / len, ey = dy / len, tx = px + ex * 100, ty = py + ey * 100;
    g.beginPath(); g.moveTo(px + ex * 26, py + ey * 26); g.lineTo(tx, ty);
    for (const side of [-1, 1]) { g.moveTo(tx, ty); g.lineTo(tx - ex * 22 + side * ey * 13, ty - ey * 22 - side * ex * 13); }
    g.stroke();
  }
  g.font = '28px system-ui'; g.textAlign = 'center';
  g.fillText(z >= 0 ? 'light' : 'light (behind)', clamp(px, cv.width - 60), py > 80 ? py - 30 : py + 52);
  g.restore();
}

// Draw triangles with a depth buffer, add ridges (muscles, bones, veins) and paint the light values.
// flat: view point -> canvas pixel. body: triangles whose facets are smoothed away (neck and torso). ridges: { pts: [{ at, seen }], width (canvas px), height }
function paintShade(head, flat, body = [], ridges = [], mark) {
  const S = (body.length ? 0.38 : 0.5) * (rough ? 0.4 : 1), W = Math.round(cv.width * S), H = Math.round(cv.height * S);   // drawn small and scaled up: quick enough to drag
  const depth = new Float32Array(W * H).fill(-1e9), N = new Float32Array(W * H * 3);
  const raster = tris => { for (const t of tris) {
    const [a, b, c] = t.map(v => flat(v.at).map(u => u * S));
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area;
      const v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area, w = 1 - u - v;
      if (u < -0.002 || v < -0.002 || w < -0.002) continue;
      const i = y * W + x, z = u * t[0].at[2] + v * t[1].at[2] + w * t[2].at[2];
      if (z <= depth[i]) continue;
      depth[i] = z;
      for (let k = 0; k < 3; k++) N[i * 3 + k] = u * t[0].n[k] + v * t[1].n[k] + w * t[2].n[k];
    }
  } };
  // average the normals over their neighbours, along rows then columns, using covered pixels only
  const smooth = radius => {
    const old = new Float32Array(N.length);
    for (const [lines, length, step, jump] of [[H, W, 1, W], [W, H, W, 1]]) {
      old.set(N);
      for (let l = 0; l < lines; l++) {
        const sum = [0, 0, 0];
        const add = (p, sign) => {
          const i = l * jump + p * step;
          if (p >= 0 && p < length && depth[i] > -1e9) for (let k = 0; k < 3; k++) sum[k] += sign * old[i * 3 + k];
        };
        for (let p = -radius; p < length; p++) {
          add(p + radius, 1); add(p - radius - 1, -1);
          const i = l * jump + p * step;
          if (p >= 0 && depth[i] > -1e9) { N[i * 3] = sum[0]; N[i * 3 + 1] = sum[1]; N[i * 3 + 2] = sum[2]; }
        }
      }
      for (let i = 0; i < W * H; i++) if (depth[i] > -1e9) {      // back to unit length
        const len = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
        if (len) for (let k = 0; k < 3; k++) N[i * 3 + k] /= len;
      }
    }
  };
  if (body.length) { raster(body); smooth(Math.round(18 * S)); smooth(Math.round(18 * S)); }
  raster(head);                                                   // after smoothing, so the face stays crisp
  // a ridge only tilts the surface that is already there, so it can never change the contour
  for (const { pts, width, height, hide } of ridges) {      // hide: skip pixels this much nearer than the ridge
    const half = width * S / 2, done = new Map();                 // pixel -> nearest point on this ridge
    for (let s = 1; s < pts.length; s++) {
      if (!pts[s - 1].seen || !pts[s].seen) continue;
      const a = flat(pts[s - 1].at).map(u => u * S), b = flat(pts[s].at).map(u => u * S);
      const ex = b[0] - a[0], ey = b[1] - a[1], len2 = ex * ex + ey * ey || 1;
      for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - half)); y <= Math.min(H - 1, Math.max(a[1], b[1]) + half); y++)
        for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - half)); x <= Math.min(W - 1, Math.max(a[0], b[0]) + half); x++) {
          const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / len2));
          const dx = x - a[0] - ex * t, dy = y - a[1] - ey * t, d = Math.hypot(dx, dy) / half, i = y * W + x;
          const taper = Math.min(1, 4 * Math.min(s - 1 + t, pts.length - 1 - (s - 1 + t)) / (pts.length - 1));
          const covered = hide && depth[i] > pts[s - 1].at[2] + (pts[s].at[2] - pts[s - 1].at[2]) * t + hide;
          if (d < 1 && !covered && depth[i] > -1e9 && (!done.has(i) || d < done.get(i)[0])) done.set(i, [d, dx / half, dy / half, taper]);
        }
    }
    for (const [i, [d, dx, dy, taper]] of done) {                 // rounded cross-section: tilt grows to the sides
      const tilt = height * taper * 2.6 * (1 - d * d);
      const len = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
      N[i * 3] = N[i * 3] / len + dx * tilt;
      N[i * 3 + 1] = N[i * 3 + 1] / len - dy * tilt;              // screen y points down
      N[i * 3 + 2] /= len;
    }
  }
  const a = rad(+$('lightAround').value), h = rad(+$('lightUp').value), steps = +$('values').value;
  const light = [Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)];
  const levels = steps === 2 ? [0.25] : steps === 3 ? [0.17, 0.62] : range(10).map(t => 0.06 + 0.84 * t);
  const image = new ImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    if (depth[i] === -1e9) continue;
    const x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2];
    const lit = (x * light[0] + y * light[1] + z * light[2]) / (Math.hypot(x, y, z) || 1);
    let band = 0;
    while (band < levels.length && lit >= levels[band]) band++;
    const t = band / levels.length;
    image.data.set([150 + 100 * t, 130 + 102 * t, 128 + 86 * t, 255], i * 4);
  }
  const sheet = document.createElement('canvas');
  sheet.width = W; sheet.height = H;
  sheet.getContext('2d').putImageData(image, 0, 0);
  g.save();
  g.imageSmoothingEnabled = !rough;
  g.drawImage(sheet, 0, 0, cv.width, cv.height);
  g.restore();
  drawLight(light, flat, mark);
}
