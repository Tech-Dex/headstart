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

// The page supplies g, line(points, open), fill(points, alpha, colour), the pen colour,
// and may supply show(part) to draw only some of: parting, upper, lower, inside, shade.
function drawMouth({ g, line, fill, colour, show = () => true }) {
  const { expr, style, at, top, bottom, under, lipTop, lipEnd, lipLow } = mouthShape();
  const edge = (f, from = -1, to = 1) => line(range(32).map(t => from + (to - from) * t).map(u => at(u, f(u))), true);
  const u = range(32).map(t => 2 * t - 1);
  const curve = f => u.map(v => at(v, f(v)));
  const band = (a, b, alpha, tone) => fill(curve(a).concat(curve(b).reverse()), alpha, tone);
  const teethEdge = (open, deep) => v => Math.max(open(v), top(v) - deep * (1 - v * v));
  const teeth = expr !== 'surprised';
  const sides = open => { if (expr === 'shout') for (const s of [-1, 1]) line([at(s, top(s)), at(s, open(s))], true); };

  if (style !== 'real' && style !== 'soft') {          // anime: no lip colour, a thin line; open mouths are one flat shape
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
  if (lips && show('upper')) {
    band(lipTop, top, soft ? 0.25 : type.tint + 0.15);                 // upper lip is darker: it faces down
    if (!soft) { g.lineWidth = 3; edge(lipTop); }
  }
  if (lips && show('lower')) {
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
    g.lineWidth = soft ? 5 : 7; edge(top);
    g.lineWidth = 4;
    for (const side of [-1, 1]) line([at(side * 1.05, top(side) + 0.018), at(side * 0.96, top(side) - 0.012)], true);   // corners
  }
  if (lips && show('shade')) {                          // shadow under the lower lip, small shine on it
    g.lineWidth = 5; edge(v => lipEnd(0) - 0.045 - 0.012 * (1 - (v / 0.45) ** 2), -0.45, 0.45);
    g.strokeStyle = '#ffffff'; edge(v => under(v) - lipLow * 0.45, -0.28, -0.02);
    g.strokeStyle = colour;
  }
  g.lineWidth = 5;
}
