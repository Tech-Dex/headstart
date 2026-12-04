// A small renderer for parametric surfaces, shared by the organic forms and nose guides.
// Uses the page's controls: turn, tilt, lightAround, lightUp, values. A surface is { at(u, v), nu, nv, closed, rings, colour }.
const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d');
const rad = d => d * Math.PI / 180, W = cv.width, H = cv.height;
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map(v => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const along = (...terms) => terms.reduce((sum, [v, k]) => add(sum, mul(v, k)), [0, 0, 0]);

// ---- camera: x right, y up, z toward you
const ZOOM = 150;
const far = () => 24 - 0.18 * +$('lens').value;                  // eye distance: shorter = wider lens
const view = p => {
  const a = rad(+$('turn').value), b = rad(+$('tilt').value), [x, y, z] = p;
  const x1 = x * Math.cos(a) + z * Math.sin(a), z1 = z * Math.cos(a) - x * Math.sin(a);
  return [x1, y * Math.cos(b) - z1 * Math.sin(b), y * Math.sin(b) + z1 * Math.cos(b)];
};
const screen = v => { const D = far(), k = ZOOM * D / (D - v[2]); return [W / 2 + v[0] * k, H / 2 - v[1] * k]; };
const project = p => screen(view(p));

const value = id => +$(id).value;

// ---- drawing
const lightFrom = () => { const a = rad(value('lightAround')), e = rad(value('lightUp')); return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
function tone(colour, normal) {
  let lit = Math.max(0, dot(normal, lightFrom()));
  const levels = value('values');
  lit = levels === 2 ? (lit > 0.12 ? 1 : 0) : levels === 3 ? (lit > 0.6 ? 1 : lit > 0.12 ? 0.55 : 0) : lit;
  return `rgb(${colour.map(c => Math.round(c * (0.55 + 0.45 * lit))).join()})`;
}
function line(points, colour, width = 2, dash = []) {
  g.beginPath(); g.setLineDash(dash); g.strokeStyle = colour; g.lineWidth = width; g.lineJoin = g.lineCap = 'round';
  points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); g.setLineDash([]);
}
function note(text, [x, y], colour) {
  const k = g.getTransform().a;
  g.save(); g.font = `bold ${20 / k}px system-ui, sans-serif`; g.lineWidth = 6 / k; g.strokeStyle = '#fff'; g.lineJoin = 'round';
  const left = k < 1 ? x : Math.max(10, Math.min(x, W - 10 - g.measureText(text).width));
  g.strokeText(text, left, y); g.fillStyle = colour; g.fillText(text, left, y); g.restore();
}
// the solid forms, painted far to near; outlines and contour lines go with the patch they sit on
function paint(shapes, { shade, contours }) {
  const patches = [];
  for (const s of shapes) {
    const points = [...Array(s.nu + 1).keys()].map(i => [...Array(s.nv + 1).keys()].map(j => view(s.at(i / s.nu, j / s.nv))));
    const flat = points.map(row => row.map(screen));
    const cell = [...Array(s.nu).keys()].map(i => [...Array(s.nv).keys()].map(j => {
      const [a, b, c, d] = [points[i][j], points[i + 1][j], points[i + 1][j + 1], points[i][j + 1]];
      let normal = unit(cross(sub(c, a), sub(d, b)));
      const middle = mul(add(add(a, b), add(c, d)), 0.25), front = dot(normal, sub([0, 0, far()], middle)) > 0;
      return { normal: front ? normal : mul(normal, -1), front, depth: middle[2] };
    }));
    const ringRows = s.rings.map(u => Math.round(u * s.nu));
    for (let i = 0; i < s.nu; i++) for (let j = 0; j < s.nv; j++) {
      const q = [flat[i][j], flat[i + 1][j], flat[i + 1][j + 1], flat[i][j + 1]];
      const here = cell[i][j], edges = [], rings = [];
      const differs = other => other && other.front !== here.front;
      if (differs(cell[i + 1]?.[j])) edges.push([q[1], q[2]]);
      if (differs(cell[i][j + 1] || (s.closed ? cell[i][0] : null))) edges.push([q[3], q[2]]);
      if (!s.closed && !s.noRim) {                                 // the rim of a blade is part of its outline
        if (j === 0) edges.push([q[0], q[1]]);
        if (j === s.nv - 1) edges.push([q[3], q[2]]);
        if (j === s.nv / 2 && !s.noMid) rings.push([q[0], q[1]]);              // midrib
      }
      if (contours && ringRows.includes(i)) rings.push([q[0], q[3]]);
      if (contours && i === s.nu - 1 && ringRows.includes(s.nu)) rings.push([q[1], q[2]]);
      // the underside of a leaf or petal is a little darker, so a fold reads
      const colour = !s.closed && !s.noRim && dot(unit(cross(sub(s.at((i + 0.5) / s.nu, (j + 0.5) / s.nv + 0.01), s.at((i + 0.5) / s.nu, (j + 0.5) / s.nv - 0.01)), sub(s.at((i + 0.51) / s.nu, (j + 0.5) / s.nv), s.at((i + 0.49) / s.nu, (j + 0.5) / s.nv)))), [0, 1, 0]) < -0.2
        ? s.colour.map(c => c * 0.86) : s.colour;
      patches.push({ q, depth: here.depth, fill: shade ? tone(colour, here.normal) : '#fff' });
      // lines are sorted a little nearer than their patch, or the next patch would paint over half of them
      // the far half of a ring is simply painted over by the nearer patches
      for (const l of rings) patches.push({ l, depth: here.depth + Math.min(0.12, (s.thick || 1) * 0.12), colour: '#5c4a44', width: 2.5 });
      for (const l of edges) patches.push({ l, depth: here.depth + 0.12, colour: '#222', width: 3.5 });
    }
  }
  patches.sort((a, b) => a.depth - b.depth);
  for (const p of patches) {
    if (p.l) { line(p.l, p.colour, p.width); continue; }
    g.beginPath(); p.q.forEach((point, i) => g[i ? 'lineTo' : 'moveTo'](...point)); g.closePath();
    g.fillStyle = g.strokeStyle = p.fill; g.lineWidth = 1.2; g.fill(); g.stroke();
  }
}

// ---- the perspective box a form lives in, with its lines to the vanishing points
// shrink the picture about its middle, to bring far-off points into view
const zoomOut = () => { const k = +$('pull').value / 100; g.setTransform(k, 0, 0, k, W / 2 * (1 - k), H / 2 * (1 - k)); };
const clearPage = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); zoomOut(); };
// where all lines running in direction d meet; null when they stay parallel on the page
function vanishing(d) {
  const [x, y, z] = view(d);
  return Math.abs(z) < 0.02 ? null : [W / 2 - ZOOM * far() * x / z, H / 2 + ZOOM * far() * y / z];
}
function boundsOf(shapes) {
  const low = [Infinity, Infinity, Infinity], high = low.map(v => -v);
  for (const s of shapes) for (let u = 0; u <= 20; u++) for (let v = 0; v <= 16; v++) s.at(u / 20, v / 16).forEach((c, i) => { low[i] = Math.min(low[i], c); high[i] = Math.max(high[i], c); });
  return [low, high];
}
const AXIS_COLOURS = ['#d6336c', '#2b8a3e', '#1971c2'], AXIS_NAMES = ['red', 'green', 'blue'];
// the first point where the way from a to b leaves the page (with a margin); null when b is on it
function leaves(a, b) {
  const k = g.getTransform().a, inset = 40 / k;
  const low = [W / 2 - W / 2 / k + inset, H / 2 - H / 2 / k + inset], high = [W / 2 + W / 2 / k - inset, H / 2 + H / 2 / k - inset];
  let t = 1;
  for (const i of [0, 1]) { const d = b[i] - a[i]; if (d) t = Math.min(t, Math.max(0, ((d > 0 ? high[i] : low[i]) - a[i]) / d)); }
  return t < 1 ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : null;
}
// arrowheads where lines run off the page, and one label saying which point they are going to
function towards(froms, v, axis) {
  const k = g.getTransform().a, colour = AXIS_COLOURS[axis];
  let place = null, way = null;
  for (const from of froms) {
    const exit = leaves(from, v);
    if (!exit) continue;
    const long = Math.hypot(v[0] - from[0], v[1] - from[1]), d = [(v[0] - from[0]) / long, (v[1] - from[1]) / long], size = 18 / k;
    g.fillStyle = colour; g.beginPath(); g.moveTo(...exit);
    for (const side of [1, -1]) g.lineTo(exit[0] - d[0] * size - side * d[1] * size / 2, exit[1] - d[1] * size + side * d[0] * size / 2);
    g.fill();
    if (!place || exit[1] < place[1]) { place = exit; way = d; }
  }
  if (!place) return;
  const text = `to ${AXIS_NAMES[axis]} VP ${Math.abs(way[0]) > Math.abs(way[1]) ? (way[0] > 0 ? '→' : '←') : (way[1] > 0 ? '↓' : '↑')}`;
  g.save(); g.font = `bold ${20 / k}px system-ui, sans-serif`; const wide = g.measureText(text).width; g.restore();
  note(text, [place[0] - (way[0] > 0.3 ? wide : 0), place[1] + (way[1] < -0.7 ? 24 / k : -16 / k)], colour);
}
function perspectiveBox([low, high], alpha) {
  if (!$('pbox').checked) return;
  const corner = n => project([0, 1, 2].map(i => (n & 1 << i ? high : low)[i]));
  g.save(); g.globalAlpha = alpha;
  for (let axis = 0; axis < 3; axis++) {
    const v = vanishing([0, 1, 2].map(i => +(i === axis))), froms = [];
    for (const n of [0, 1, 2, 3, 4, 5, 6, 7].filter(n => !(n & 1 << axis))) {
      const ends = [corner(n), corner(n | 1 << axis)];
      if (v && $('vps').checked) {
        const away = p => Math.hypot(p[0] - v[0], p[1] - v[1]);
        const from = away(ends[0]) > away(ends[1]) ? ends[0] : ends[1];
        froms.push(from);
        line([from, v], AXIS_COLOURS[axis] + '99', 1.5);
      }
      line(ends, AXIS_COLOURS[axis], 3);
    }
    if (v && $('vps').checked) {
      g.fillStyle = AXIS_COLOURS[axis]; g.beginPath(); g.arc(...v, 8 / (+$('pull').value / 100), 0, 2 * Math.PI); g.fill();
      note(`${AXIS_NAMES[axis]} VP`, [v[0] + 12, v[1] - 12], AXIS_COLOURS[axis]);
      if (alpha > 0.3) { g.globalAlpha = 1; towards(froms, v, axis); g.globalAlpha = alpha; }
    }
  }
  g.restore();
}

// ---- how the box places the other lines
const between3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// the same room on both sides of 0 along these axes, so the middle of the box is where the form's middle is
function evened([low, high], axes) {
  for (const i of axes) { high[i] = Math.max(high[i], -low[i]); low[i] = -high[i]; }
  return [low, high];
}
// cross the diagonals of the two faces square to axis `along`... the crossings give the middle (perspective lesson 8)
function middleOfBox([low, high], flat, along) {
  const other = 3 - flat - along;
  const at = (a, f, o) => { const p = [0, 0, 0]; p[along] = a ? high[along] : low[along]; p[flat] = f; p[other] = o ? high[other] : low[other]; return project(p); };
  for (const end of [0, 1]) {
    line([at(end, low[flat], 0), at(end, high[flat], 1)], '#e8590c', 1.5, [8, 6]); line([at(end, high[flat], 0), at(end, low[flat], 1)], '#e8590c', 1.5, [8, 6]);
  }
  // the middle plane: halfway across `other`, running the whole length
  const mid = (a, f) => { const p = [0, 0, 0]; p[along] = a ? high[along] : low[along]; p[flat] = f; return project(p); };
  for (const f of [low[flat], high[flat]]) line([mid(0, f), mid(1, f)], AXIS_COLOURS[along], 3.5, [16, 7]);
  for (const a of [0, 1]) line([mid(a, low[flat]), mid(a, high[flat])], AXIS_COLOURS[flat], 3.5, [16, 7]);
}
// an ellipse sits in a square drawn to the vanishing points: it touches the middle of each side
function squareAround(at) {                                       // at(v): the circle in space, v from 0 to 1
  const four = [0, 0.25, 0.5, 0.75].map(at), centre = mul(add(four[0], four[2]), 0.5);
  const corners = four.map((p, i) => sub(add(p, four[(i + 1) % 4]), centre)).map(project);
  line([...corners, corners[0]], '#7048e8', 2);
  line([corners[0], corners[2]], '#7048e8', 1, [6, 6]); line([corners[1], corners[3]], '#7048e8', 1, [6, 6]);
  for (const p of four) { g.fillStyle = '#7048e8'; g.beginPath(); g.arc(...project(p), 5, 0, 2 * Math.PI); g.fill(); }
}

// how to get that ellipse right by hand: its two axes, and four more points on the square's diagonals
function ellipseHelp(at) {
  const points = [...Array(360).keys()].map(i => project(at(i / 360)));
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let major = [points[0], points[180]];
  for (let i = 0; i < 360; i++) for (let j = i + 90; j < i + 270; j++) if (far(points[i], points[j % 360]) > far(...major)) major = [points[i], points[j % 360]];
  const centre = [(major[0][0] + major[1][0]) / 2, (major[0][1] + major[1][1]) / 2];
  const half = far(...major) / 2, u = [(major[1][0] - major[0][0]) / half / 2, (major[1][1] - major[0][1]) / half / 2], n = u[1] < 0 ? [u[1], -u[0]] : [-u[1], u[0]];
  const short = Math.min(...points.map(p => far(p, centre)));
  const out = k => [centre[0] + n[0] * k, centre[1] + n[1] * k];  // n points down the page
  line(major, '#d6336c', 3, [10, 6]);
  line([out(-short), out(short)], '#2b8a3e', 6);
  line([out(18), [out(18)[0] + u[0] * 18, out(18)[1] + u[1] * 18], [centre[0] + u[0] * 18, centre[1] + u[1] * 18]], '#343a40', 2);
  for (const v of [1, 3, 5, 7]) { g.fillStyle = '#e8590c'; g.beginPath(); g.arc(...project(at(v / 8)), 7, 0, 2 * Math.PI); g.fill(); }
  const low = Math.max(...points.map(p => p[1])), left = centre[0] - half;
  note('1. green = short (minor) axis: lies along the form’s own axis', [left, low + 45], '#2b8a3e');
  note('2. red = long (major) axis: at a right angle to green', [left, low + 75], '#d6336c');
  note('3. touch the middle of all four sides of the square', [left, low + 105], '#7048e8');
  note('4. pass the orange points: about 7/10 from centre to each corner', [left, low + 135], '#e8590c');
}

// a form turned its own way gets its own small box, with its own vanishing points. box: { to(point), low, high }
function ownBox({ to, low, high }) {
  const corner = n => to([0, 1, 2].map(i => (n & 1 << i ? high : low)[i]));
  const origin = to([0, 0, 0]);
  for (let axis = 0; axis < 3; axis++) {
    const direction = sub(to([0, 1, 2].map(i => +(i === axis))), origin), v = vanishing(direction);
    for (const n of [0, 1, 2, 3, 4, 5, 6, 7].filter(n => !(n & 1 << axis))) {
      const ends = [corner(n), corner(n | 1 << axis)].map(project);
      if (v && $('vps').checked) {
        const away = p => Math.hypot(p[0] - v[0], p[1] - v[1]);
        line([away(ends[0]) > away(ends[1]) ? ends[0] : ends[1], v], '#7048e855', 1.5, [10, 8]);
      }
      line(ends, '#7048e8', 2);
    }
  }
  // its axis: through the middle of its bottom and top, and on to its own point
  const foot = project(to([0, low[1], 0])), head = project(to([0, high[1] + 0.7, 0])), up = vanishing(sub(to([0, 1, 0]), origin));
  if (up && $('vps').checked) {
    line([head, up], '#2b8a3e66', 2, [14, 6, 3, 6]);
    g.fillStyle = '#7048e8'; g.beginPath(); g.arc(...up, 8 / (+$('pull').value / 100), 0, 2 * Math.PI); g.fill();
    note('VP of the cap', [up[0] + 12, up[1] - 12], '#7048e8');
  }
  line([foot, head], '#2b8a3e', 4, [14, 6, 3, 6]);
  note('cap axis: its own box, its own points', [head[0] + 14, head[1]], '#2b8a3e');
}
