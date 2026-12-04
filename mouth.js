// The mouth, shared by the head, torso and mouth guides, so it looks the same everywhere.
const MOUTH_IDS = ['mouthWide', 'lipUpper', 'lipLower', 'mouthBow', 'mouthCorner', 'mouthOpen'];
const mouthDefault = id => id === 'mouthCorner' ? 0 : 100;
const mouthSet = id => $(id) ? +$(id).value : mouthDefault(id);

// each expression: half width, then height of the upper and lower edge across the mouth (u from -1 to 1)
const MOUTHS = {
  neutral: [0.25, u => -0.94 - 0.016 * Math.exp(-((u / 0.18) ** 2)) + 0.008 * Math.exp(-(((Math.abs(u) - 0.35) / 0.2) ** 2))],
  smile: [0.28, u => -0.91 - 0.06 * (1 - u * u)],
  grin: [0.28, u => -0.9 - 0.025 * (1 - u * u), u => -0.9 - 0.18 * (1 - u * u)],
  laugh: [0.3, u => -0.89 - 0.008 * (1 - u * u), u => -0.89 - 0.25 * Math.sqrt(1 - u * u)],
  shout: [0.22, u => -0.87 - 0.03 * u ** 6, u => -1.13 + 0.07 * u ** 4],
  surprised: [0.12, u => -0.93 + 0.07 * Math.sqrt(1 - u * u), u => -0.93 - 0.1 * Math.sqrt(1 - u * u)],
  frown: [0.24, u => -0.97 + 0.05 * (1 - u * u)],
  pout: [0.17, u => -0.945 - 0.012 * Math.exp(-((u / 0.25) ** 2))],
  smirk: [0.25, u => -0.95 + 0.045 * u ** 3 + 0.015 * u * u],
  cat: [0.2, u => -0.93 - 0.05 * Math.sin(Math.PI * Math.abs(u))],
};

// the expression with the style and sliders applied. at(u, y) is the point on the tooth cylinder
function mouthShape() {
  const expr = $('expr').value, style = $('mouthStyle').value;
  const [wide, upper, lower] = MOUTHS[expr];
  const half = wide * ({ line: 0.85, cute: 0.55, big: 1.25, fang: 0.95, gap: 0.85 }[style] || 1) * mouthSet('mouthWide') / 100;
  const corner = u => 0.0006 * mouthSet('mouthCorner') * u * u;
  const top = u => upper(u) + corner(u);
  const bottom = lower && (u => top(u) + (lower(u) - upper(u)) * mouthSet('mouthOpen') / 100);
  const at = (u, y) => [half * u, y, 0.94 - 1.3 * (half * u) ** 2];
  const plump = expr === 'pout' ? 1.35 : 1;
  const lipUp = type.lipUp * plump * mouthSet('lipUpper') / 100, lipLow = type.lipLow * plump * mouthSet('lipLower') / 100;
  const dip = 0.35 * mouthSet('mouthBow') / 100;
  const under = bottom || top;
  const lipTop = v => top(v) + lipUp * (1 - v * v) * (1 - dip * Math.exp(-((v / 0.2) ** 2)));     // cupid's bow
  const lipEnd = v => under(v) - lipLow * Math.max(0, 1 - v * v) ** 0.8;
  return { expr, style, half, at, top, bottom, under, lipTop, lipEnd, lipLow };
}

// ---- realistic lips as forms: soft pillows with their own depth, like the organic forms.
// u: -1..1 across the mouth. t: 0 on the parting line (upper) or lower edge of the opening, 1 on the lip's outer border
const hump = (u, at, wide) => Math.exp(-(((u - at) / wide) ** 2));
function lipPoint(m, part, u, t) {
  const upper = part === 'upper', a = (upper ? m.top : m.under)(u), b = (upper ? m.lipTop : m.lipEnd)(u);
  const p = m.at(u, a + (b - a) * t);
  // upper: one pillow in the middle and one each side. lower: two pillows
  const pillows = upper ? 0.6 + 0.5 * hump(u, 0, 0.2) + 0.25 * (hump(u, 0.55, 0.25) + hump(u, -0.55, 0.25))
    : 0.7 + 0.35 * (hump(u, 0.32, 0.28) + hump(u, -0.32, 0.28));
  p[2] += (upper ? 0.045 : 0.052) * pillows * Math.max(0, 1 - u * u) ** 0.6 * Math.sin(Math.PI * 0.85 * t);
  return p;
}
const LIP_LIGHT = [-0.35, 0.75, 0.56];                  // on the head, from above: upper lip darker, lower lip catches it
function lipTone(m, part, u, t) {
  const at = (du, dt) => lipPoint(m, part, u + du, t + dt), minus = (a, b) => a.map((v, i) => v - b[i]);
  const x = minus(at(0.02, 0), at(-0.02, 0)), y = minus(at(0, 0.03), at(0, -0.03));
  let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const size = (Math.hypot(...n) || 1) * (n[2] < 0 ? -1 : 1);
  const lit = Math.max(0, n.reduce((sum, v, i) => sum + v / size * LIP_LIGHT[i], 0));
  return `rgb(${[212, 112, 118].map(c => Math.round(c * (0.66 + 0.4 * lit))).join()})`;
}
// far patches first, so a turned lip covers its own far side
function lipForm(m, part, { g, line, fill, depth }) {
  const cols = 24, rows = 6, patches = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const u0 = i / cols * 2 - 1, u1 = (i + 1) / cols * 2 - 1, t0 = j / rows, t1 = (j + 1) / rows;
    const u2 = Math.min(1, u1 + 0.012), t2 = Math.min(1, t1 + 0.03);          // a little overlap hides the seams
    const q = [[u0, t0], [u2, t0], [u2, t2], [u0, t2]].map(([u, t]) => lipPoint(m, part, u, t));
    patches.push({ q, far: depth(q[0]) + depth(q[2]), tone: lipTone(m, part, (u0 + u1) / 2, (t0 + t1) / 2) });
  }
  for (const p of patches.sort((a, b) => a.far - b.far)) fill(p.q, 1, p.tone);
  const pen = g.strokeStyle;
  g.strokeStyle = '#7a2f3d'; g.lineWidth = 2;              // contour lines: they wrap over each pillow
  for (const u of [-0.55, -0.3, 0, 0.3, 0.55]) line(range(10).map(t => lipPoint(m, part, u, t)), true);
  line(range(32).map(t => lipPoint(m, part, (2 * t - 1) * 0.9, 1)), true);          // soft border
  g.strokeStyle = pen;
}

// The page supplies g, line(points, open), fill(points, alpha, colour), the pen colour,
// and may supply show(part) to draw only some of: parting, upper, lower, inside, shade.
function drawMouth({ g, line, fill, colour, show = () => true, depth = () => 0 }) {
  const { expr, style, at, top, bottom, under, lipTop, lipEnd, lipLow } = mouthShape();
  const edge = (f, from = -1, to = 1) => line(range(32).map(t => from + (to - from) * t).map(u => at(u, f(u))), true);
  const u = range(32).map(t => 2 * t - 1);
  const curve = f => u.map(v => at(v, f(v)));
  const band = (a, b, alpha, tone) => fill(curve(a).concat(curve(b).reverse()), alpha, tone);
  const teethEdge = (open, deep) => v => Math.max(open(v), top(v) - deep * (1 - v * v));
  const teeth = expr !== 'surprised';
  const sides = open => { if (expr === 'shout') for (const s of [-1, 1]) line([at(s, top(s)), at(s, open(s))], true); };

  if (!['real', 'soft', 'form'].includes(style)) {          // anime: no lip colour, a thin line; open mouths are one flat shape
    const open = bottom && (style === 'big' ? v => top(v) + (bottom(v) - top(v)) * 1.35 : bottom);
    g.strokeStyle = '#212529';
    if (open && show('inside')) {
      band(top, open, 0.9, '#862e3c');
      if (teeth) band(top, teethEdge(open, 0.035), 1, '#ffffff');
      band(v => Math.min(top(v), open(v) + 0.055 * Math.max(0, 1 - (v / 0.6) ** 2)), open, 1, '#f783ac');                   // tongue
    }
    if (open && show('lower')) { g.lineWidth = 4; edge(open); sides(open); }
    if (show('parting')) {
      g.lineWidth = 5;
      if (style === 'gap' && !open) { edge(top, -1, -0.2); edge(top, 0.08, 1); } else edge(top);     // a broken line
      if (style === 'big') for (const side of [-1, 1])                 // little ticks at the corners
        line([at(side * 1.0, top(side) + 0.022), at(side * 1.08, top(side) - 0.012)], true);
      if (style === 'fang') {
        const tooth = [at(0.34, top(0.34)), at(0.46, top(0.46) - 0.062), at(0.6, top(0.6))];
        fill(tooth, 1, '#ffffff'); g.lineWidth = 3; line(tooth, true);
      }
    }
    if (!open && show('lower')) { g.lineWidth = 3; edge(() => top(0) - 0.07, -0.22, 0.22); }    // hint of the lower lip
    g.strokeStyle = colour; g.lineWidth = 5;
    return;
  }
  const soft = style === 'soft';                       // semi-anime: soft lip colour, no hard lip outline
  const lips = expr !== 'cat';
  const form = style === 'form';                       // realistic: the lips have volume
  if (lips && form && show('upper')) lipForm(mouthShape(), 'upper', { g, line, fill, depth });
  else if (lips && show('upper')) {
    band(lipTop, top, soft ? 0.25 : type.tint + 0.15);                 // upper lip is darker: it faces down
    if (!soft) { g.lineWidth = 3; edge(lipTop); }
  }
  if (lips && form && show('lower')) lipForm(mouthShape(), 'lower', { g, line, fill, depth });
  else if (lips && show('lower')) {
    band(under, lipEnd, soft ? 0.18 : type.tint * 0.65);
    if (!soft) { g.lineWidth = 3; edge(lipEnd, -0.8, 0.8); }
  }
  if (bottom && show('inside')) {
    band(top, bottom, 0.85, '#5c1a2e');                                                    // inside of the mouth
    if (teeth) { band(top, teethEdge(bottom, 0.045), 1, '#ffffff'); g.lineWidth = 3; edge(teethEdge(bottom, 0.045), -0.85, 0.85); }
    band(v => Math.min(top(v), bottom(v) + 0.06 * Math.max(0, 1 - (v / 0.65) ** 2)), bottom, 1, '#f06595');   // tongue
  }
  if (bottom && show('lower')) { g.lineWidth = 5; edge(bottom); sides(bottom); }
  if (show('parting')) {
    g.lineWidth = soft || form ? 5 : 7; edge(top);
    g.lineWidth = 4;
    for (const side of [-1, 1]) line([at(side * 1.05, top(side) + 0.018), at(side * 0.96, top(side) - 0.012)], true);   // corners
  }
  if (lips && show('shade')) {                          // shadow under the lower lip, small shine on it
    g.lineWidth = 5; edge(v => lipEnd(0) - 0.045 - 0.012 * (1 - (v / 0.45) ** 2), -0.45, 0.45);
    g.strokeStyle = '#ffffff';
    if (form) line(range(12).map(t => lipPoint(mouthShape(), 'lower', -0.34 + 0.26 * t, 0.42)), true);
    else edge(v => under(v) - lipLow * 0.45, -0.28, -0.02);
    g.strokeStyle = colour;
  }
  g.lineWidth = 5;
}

{                                                       // the lips stand out from the tooth cylinder, but meet it at the parting
  const flatMouth = { at: (u, y) => [u, y, 0], top: () => 0, under: () => 0, lipTop: () => 0.05, lipEnd: () => -0.05 };
  console.assert(lipPoint(flatMouth, 'lower', 0.3, 0.5)[2] > 0.04 && lipPoint(flatMouth, 'lower', 1, 0.5)[2] === 0, 'pillows swell in the middle, not at the corners');
}
