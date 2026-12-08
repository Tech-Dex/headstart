// The Asaro head: mesh, surface lookups, contours, a depth buffer for shading and hidden lines, and the outline.
// Everything is in head units: top of the head y = 1, chin y = -1.4, x to the right, z toward the face. The guide is orthographic.
// asaro-mesh.js holds half of the head (x >= 0); it is mirrored here.
const rad = d => d * Math.PI / 180;
function rot([x, y, z], yaw, up, roll) {                 // yaw about Y, then pitch about the view X axis, then roll
  const a = rad(yaw), b = rad(up), c = rad(roll);
  [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  [y, z] = [y * Math.cos(b) + z * Math.sin(b), -y * Math.sin(b) + z * Math.cos(b)];
  [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
  return [x, y, z];
}
console.assert(rot([0, 0, 1], 0, 25, 0)[1] > 0 && rot([0, 0, 1], 45, 0, 0)[0] > 0, 'rotation signs');

// ---- the mesh: every triangle is one flat plane of the head
const TRIS = (() => {
  const V = ASARO_MESH.V.map(v => v.slice()), twin = new Map();
  const mirror = i => {
    if (V[i][0] === 0) return i;
    if (!twin.has(i)) { V.push([-V[i][0], V[i][1], V[i][2]]); twin.set(i, V.length - 1); }
    return twin.get(i);
  };
  const faces = ASARO_MESH.F.map(f => f.slice());
  for (const f of ASARO_MESH.F) faces.push([mirror(f[0]), mirror(f[2]), mirror(f[1])]);
  return faces.map(f => f.map(i => V[i]));
})();

// outward flat normal of every plane (the mesh's winding is not consistent, so turn each one away from the middle of the head)
const NORMALS = TRIS.map(t => {
  const u = t[1].map((x, i) => x - t[0][i]), w = t[2].map((x, i) => x - t[0][i]);
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const len = Math.hypot(...n) || 1, c = [0, 1, 2].map(i => (t[0][i] + t[1][i] + t[2][i]) / 3 - (i === 1 ? -0.2 : 0));
  n = n.map(v => v / len);
  return n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0 ? n.map(v => -v) : n;
});

// ---- where the surface is. Two height maps built once from the mesh:
// FRONT: highest z at (x, y), for the face. SIDE: highest x at (y, z), for the right side of the head (ears, side planes).
const GS = 0.0125, GX0 = -0.95, GNX = 153, GY0 = -1.45, GNY = 200, GZ0 = -1.2, GNZ = 193;
function heightMap(nu, nv, u0, v0, pick) {                // pick(tri) -> [[u, v, h] x3]; keeps the largest h per cell
  const m = new Float32Array(nu * nv).fill(-Infinity);
  for (const t of TRIS) {
    const [A, B, C] = pick(t), d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    if (Math.abs(d) < 1e-12) continue;
    const i0 = Math.max(0, Math.floor((Math.min(A[0], B[0], C[0]) - u0) / GS)), i1 = Math.min(nu - 1, Math.ceil((Math.max(A[0], B[0], C[0]) - u0) / GS));
    const j0 = Math.max(0, Math.floor((Math.min(A[1], B[1], C[1]) - v0) / GS)), j1 = Math.min(nv - 1, Math.ceil((Math.max(A[1], B[1], C[1]) - v0) / GS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = u0 + i * GS, v = v0 + j * GS;
      const a = ((B[1] - C[1]) * (u - C[0]) + (C[0] - B[0]) * (v - C[1])) / d, b = ((C[1] - A[1]) * (u - C[0]) + (A[0] - C[0]) * (v - C[1])) / d, c = 1 - a - b;
      if (a < -1e-6 || b < -1e-6 || c < -1e-6) continue;
      m[j * nu + i] = Math.max(m[j * nu + i], a * A[2] + b * B[2] + c * C[2]);
    }
  }
  return m;
}
const FRONT = heightMap(GNX, GNY, GX0, GY0, t => t.map(v => [v[0], v[1], v[2]]));
const SIDE = heightMap(GNZ, GNY, GZ0, GY0, t => t.map(v => [v[2], v[1], v[0]]));
function sample(m, nu, nv, u0, v0, u, v) {                 // bilinear; -Infinity outside the head
  const fu = (u - u0) / GS, fv = (v - v0) / GS, i = Math.floor(fu), j = Math.floor(fv);
  if (i < 0 || j < 0 || i >= nu - 1 || j >= nv - 1) return -Infinity;
  const c = [m[j * nu + i], m[j * nu + i + 1], m[(j + 1) * nu + i], m[(j + 1) * nu + i + 1]];
  if (c.some(h => h === -Infinity)) return Math.max(...c);
  const tx = fu - i, ty = fv - j;
  return c[0] * (1 - tx) * (1 - ty) + c[1] * tx * (1 - ty) + c[2] * (1 - tx) * ty + c[3] * tx * ty;
}
const surfZ = (x, y) => sample(FRONT, GNX, GNY, GX0, GY0, x, y);          // front of the face at (x, y)
const surfX = (y, z) => sample(SIDE, GNZ, GNY, GZ0, GY0, z, y);            // right side of the head at (y, z)
console.assert(Math.abs(surfZ(0, 0.5) - 1.0) < 0.35 && surfZ(0, -0.45) > 1.25 && Math.abs(surfX(-0.3, -0.2) - 0.87) < 0.12, 'surface lookups');

// a curve given in (x, y) on the face, lifted onto the surface: densified so it follows the planes
function onFace(pts, lift = 0.006, step = 0.02) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], n = q ? Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)) : 1;
    for (let k = 0; k < n; k++) {
      const t = k / n, x = p[0] + (q ? (q[0] - p[0]) * t : 0), y = p[1] + (q ? (q[1] - p[1]) * t : 0);
      out.push([x, y, surfZ(x, y) + lift]);
    }
  }
  return out;
}
function onSide(pts, side, lift = 0.006, step = 0.02) {      // a curve given in (z, y) on the side of the head
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], n = q ? Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)) : 1;
    for (let k = 0; k < n; k++) {
      const t = k / n, z = p[0] + (q ? (q[0] - p[0]) * t : 0), y = p[1] + (q ? (q[1] - p[1]) * t : 0);
      out.push([side * (surfX(y, z) + lift), y, z]);
    }
  }
  return out;
}

// the mesh cut by a level plane: the points where it crosses, ordered round the head (the line you would draw level across the face)
const contourCache = new Map();
function contour(y) {
  const key = y.toFixed(3);
  if (contourCache.has(key)) return contourCache.get(key);
  const pts = [];
  for (const t of TRIS) for (let i = 0; i < 3; i++) {
    const a = t[i], b = t[(i + 1) % 3];
    if ((a[1] - y) * (b[1] - y) < 0) { const k = (y - a[1]) / (b[1] - a[1]); pts.push([a[0] + (b[0] - a[0]) * k, y, a[2] + (b[2] - a[2]) * k]); }
  }
  pts.sort((p, q) => Math.atan2(p[0], p[2]) - Math.atan2(q[0], q[2]));
  contourCache.set(key, pts);
  return pts;
}
// the middle line of the head: the mesh's edges that lie on x = 0, in order from the top down the face to the chin and back up behind
const MIDLINE = (() => {
  const next = new Map();
  const link = (p, q) => { if (!next.has(p)) next.set(p, new Set()); next.get(p).add(q); };
  for (const t of TRIS) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (a[0] === 0 && b[0] === 0) { link(a, b); link(b, a); } }
  const ends = [...next.keys()].filter(p => next.get(p).size === 1), path = [], seen = new Set();
  let cur = ends.length ? ends.reduce((m, p) => (p[1] > m[1] ? p : m)) : [...next.keys()][0];   // start at the top end
  while (cur && !seen.has(cur)) { seen.add(cur); path.push(cur); cur = [...next.get(cur)].find(q => !seen.has(q)); }
  return path;
})();
console.assert(MIDLINE.length > 10, 'middle line of the mesh');

// ---- drawing: one pass puts every plane into a depth buffer. It gives the light and shadow, and tells which points are in front.
let buf = null;                                            // { W, H, S, depth, normal, ang }
function raster(ang, S, cw, ch) {
  const W = Math.round(cw * S), H = Math.round(ch * S), cx = cw / 2, depth = new Float32Array(W * H).fill(-1e9), normal = new Float32Array(W * H * 3);
  for (let k = 0; k < TRIS.length; k++) {
    const p = TRIS[k].map(v => rot(v, ...ang)), n = rot(NORMALS[k], ...ang);
    if (n[2] <= 0) continue;                               // turned away
    const s = p.map(q => [(cx + RS * q[0]) * S, (CY - RS * q[1]) * S, q[2]]);
    const ar = (s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[1][1] - s[0][1]) * (s[2][0] - s[0][0]);
    if (Math.abs(ar) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(s[0][0], s[1][0], s[2][0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(s[0][0], s[1][0], s[2][0])));
    const y0 = Math.max(0, Math.floor(Math.min(s[0][1], s[1][1], s[2][1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(s[0][1], s[1][1], s[2][1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const l0 = ((s[1][0] - x) * (s[2][1] - y) - (s[1][1] - y) * (s[2][0] - x)) / ar, l1 = ((s[2][0] - x) * (s[0][1] - y) - (s[2][1] - y) * (s[0][0] - x)) / ar, l2 = 1 - l0 - l1;
      if (l0 < -1e-4 || l1 < -1e-4 || l2 < -1e-4) continue;
      const z = l0 * s[0][2] + l1 * s[1][2] + l2 * s[2][2], i = y * W + x;
      if (z <= depth[i]) continue;
      depth[i] = z; normal[i * 3] = n[0]; normal[i * 3 + 1] = n[1]; normal[i * 3 + 2] = n[2];
    }
  }
  buf = { W, H, S, depth, normal, cx };
}
// is a head point in front, not hidden behind another part of the head?
function seenAt(q, tol = 0.03) {                                  // q: a point already turned to the view; is it in front of the head's depth buffer?
  const x = Math.round((buf.cx + RS * q[0]) * buf.S), y = Math.round((CY - RS * q[1]) * buf.S);
  if (x < 1 || y < 1 || x >= buf.W - 1 || y >= buf.H - 1) return q[2] > 0;
  let best = -1e9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) best = Math.max(best, buf.depth[(y + dy) * buf.W + x + dx]);
  return q[2] >= best - tol;
}
function onHead(p, ang) {                                          // is there any of the head under this point? (so a line does not run out into the air)
  const q = rot(p, ...ang), x = Math.round((buf.cx + RS * q[0]) * buf.S), y = Math.round((CY - RS * q[1]) * buf.S);
  return x >= 0 && y >= 0 && x < buf.W && y < buf.H && buf.depth[y * buf.W + x] > -1e8;
}
function seen(p, ang, tol = 0.03) { return seenAt(rot(p, ...ang), tol); }
function paintShade(g, cw, ch, light, steps, rough) {
  const { W, H, depth, normal } = buf, levels = steps === 2 ? [0.25] : steps === 3 ? [0.17, 0.62] : [...Array(10).keys()].map(t => 0.04 + 0.09 * t);
  const image = new ImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    if (depth[i] === -1e9) continue;
    const lit = normal[i * 3] * light[0] + normal[i * 3 + 1] * light[1] + normal[i * 3 + 2] * light[2];
    let band = 0;
    while (band < levels.length && lit >= levels[band]) band++;
    const t = band / levels.length;
    image.data.set([150 + 100 * t, 130 + 102 * t, 128 + 86 * t, 255], i * 4);
  }
  const sheet = document.createElement('canvas');
  sheet.width = W; sheet.height = H;
  sheet.getContext('2d').putImageData(image, 0, 0);
  g.save(); g.imageSmoothingEnabled = !rough; g.drawImage(sheet, 0, 0, cw, ch); g.restore();
}
// a thick stroke round every plane, then the insides cut away: only the outer edge of the head is left
let outlineLayer = null;
function paintOutline(g, ang, cw, ch, colour) {
  outlineLayer ||= document.createElement('canvas');
  outlineLayer.width = cw; outlineLayer.height = ch;
  const o = outlineLayer.getContext('2d'), cx = cw / 2, path = t => { o.beginPath(); t.forEach((p, i) => { const q = rot(p, ...ang); o[i ? 'lineTo' : 'moveTo'](cx + RS * q[0], CY - RS * q[1]); }); o.closePath(); };
  o.lineJoin = 'round'; o.strokeStyle = colour; o.lineWidth = 12;
  for (const t of TRIS) { path(t); o.stroke(); }
  o.globalCompositeOperation = 'destination-out';
  for (const t of TRIS) { path(t); o.fill(); o.lineWidth = 1; o.strokeStyle = '#000'; o.stroke(); }
  o.globalCompositeOperation = 'source-over';
  g.drawImage(outlineLayer, 0, 0);
}
const RS = 340, CY = 480;                                  // pixels per head unit, and the canvas row of y = 0
