// Eyes, shared by the head, torso and eye guides, so an eye looks the same everywhere.
const TYPES = {
  neutral: { jaw: 1, chin: 1, up: 0.1, low: 0.07, brow: 0.045, arch: 1, lift: 0, lipUp: 0.032, lipLow: 0.048, tint: 0.35, neck: 1, lash: 0.018 },
  // anime: eyes, nose and mouth sit lower (eyeY/noseY/mouthY), smaller nose and mouth, pointed chin
  animeWoman: { sex: 'woman', jaw: 0.74, chin: 1, point: 0.55, eyeY: -0.32, noseY: -0.77, mouthY: -0.97, chinY: -1.27, nose: 0.3, mouth: 0.68, up: 0.118, low: 0.08, brow: 0.026, arch: 1.2, lift: 0.015, lipUp: 0.018, lipLow: 0.028, tint: 0.3, neck: 0.7, lash: 0.03 },
  animeMan: { sex: 'man', jaw: 0.95, chin: 1, point: 0.75, eyeY: -0.28, noseY: -0.78, mouthY: -1.02, chinY: -1.42, nose: 0.55, mouth: 0.82, up: 0.09, low: 0.062, brow: 0.055, arch: 0.55, lift: -0.01, lipUp: 0.014, lipLow: 0.022, tint: 0.15, neck: 0.95, lash: 0.012 },
  woman: { sex: 'woman', jaw: 0.8, chin: 0.93, up: 0.118, low: 0.08, brow: 0.032, arch: 1.35, lift: 0.015, lipUp: 0.045, lipLow: 0.068, tint: 0.55, neck: 0.82, lash: 0.03 },
  man: { sex: 'man', jaw: 1.12, chin: 1.05, up: 0.082, low: 0.058, brow: 0.068, arch: 0.55, lift: -0.02, lipUp: 0.022, lipLow: 0.036, tint: 0.2, neck: 1.2, lash: 0.01 },
};
const SINK = 0.06;   // how far the eyeball sits back inside its socket, so a turned head shows the eye receding toward the temple
// eye styles change the shape; eye actions change what the lids do
const EYES = {   // w width, up/low lid height, tilt outer corner. Anime ones: flat: lid squareness, rx/ry iris, flick: lash tail
  real: { w: 1, up: 1, low: 1, tilt: 0, iris: 0.4, anime: false },
  calm: { w: 1.13, up: 0.6, low: 0.85, tilt: 0.004, anime: true, flat: 0.42, rx: 0.07, ry: 0.092, flick: 0.012, shine: 'small' },
  cat:  { w: 1.2, up: 1.15, low: 0.95, tilt: 0.024, anime: true, flat: 0.68, rx: 0.074, ry: 0.105, flick: 0.045, shine: 'two' },
  star: { w: 1.17, up: 1.45, low: 1.3, tilt: 0.008, anime: true, flat: 0.68, rx: 0.095, ry: 0.128, flick: 0.035, shine: 'star' },
};
const ACTIONS = {                 // open: how far open (per eye), lid: lid height, glare: inner corners pulled down
  normal: {}, wide: { lid: 1.22, iris: 0.82 }, sleepy: { open: () => 0.45 }, wink: { open: s => s > 0 ? 0 : 1 },
  happy: { open: () => 0, curve: -1.8 }, closed: { open: () => 0 }, glare: { open: () => 0.7, glare: 0.05 },
};
// shape sliders from the eye builder, as 0..2 around 1; pages without them get the default
const setting = id => $(id) ? $(id).value / 100 : 1;

// Draw one eye (s: -1 or 1). The page supplies its own on, line, fill, flat, ang, R and ball.
// eyebrow hairs as [t, k] pairs: t along the brow (0 at the nose), k across it (-0.5 lower edge, 0.5 upper).
// Near the nose they stand up; further out the lower ones sweep up and the upper ones down, meeting in the middle.
function browHairs(count) {
  const jitter = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) - 0.5; };     // same every redraw
  const hairs = [];
  for (let i = 0; i < count; i++) for (const row of [0, 1]) {
    const n = 2 * i + row, t = Math.min(0.97, (i + 0.5 * row) / count);
    const from = (row ? 0.25 : -0.5) + 0.2 * jitter(n);
    const out = Math.min(1, t / 0.35);                           // 0 at the head of the brow (hairs stand up) to 1 (they lie along it)
    const to = from + 0.75 * (1 - out) + (row ? -0.35 : 0.55) * out;
    const run = 0.025 + (0.085 + 0.03 * jitter(n + 7)) * out;
    hairs.push([[t, from], [t + run * 0.5, from + (to - from) * 0.65 + 0.08 * jitter(n + 3)], [Math.min(1.04, t + run), to]]);
  }
  return hairs;
}
console.assert(browHairs(20).length === 40 && String(browHairs(5)) === String(browHairs(5)) && browHairs(20).every(h => h[2][0] > h[0][0]), 'brow hairs are steady and grow outward');

// Is a point of the eye (sunk into its socket) in sight? Follow the line of sight out: it must leave the face through the socket opening,
// not through the solid brow, cheek or side of the head. Points on or above the surface are always in sight.
function eyeVisible(p, s, ang) {
  const w = [rot([1, 0, 0], ...ang)[2], rot([0, 1, 0], ...ang)[2], rot([0, 0, 1], ...ang)[2]];     // the view direction in head coordinates
  const c = 0.5 * p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - 1;
  if (c > -0.004) return true;
  const a = 0.5 * w[0] ** 2 + w[1] ** 2 + w[2] ** 2, b = 2 * (0.5 * p[0] * w[0] + p[1] * w[1] + p[2] * w[2]);
  const t = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
  const dx = Math.abs((p[0] + t * w[0] - s * 0.33) / 0.23), dy = Math.abs((p[1] + t * w[1] + 0.2) / 0.2);
  return dx ** (2 / 0.7) + dy ** (2 / 0.7) <= 1.8;                                              // the socket rim is this squarish oval, a little generous so the lids still show from the side
}

function drawEye(s, { on, line: line0, fill: fill0, flat, ang, R, ball, occlude }) {
    let lashes = false;                                             // lashes stick out of the socket, so they stay in sight
    const vis = p => !occlude || lashes || eyeVisible(p, s, ang);
    const line = (pts, hide) => {                                   // lines are cut where the socket hides them
      if (!occlude) return line0(pts, hide);
      let run = [];
      for (const p of pts) { if (vis(p)) run.push(p); else { if (run.length > 1) line0(run, hide); run = []; } }
      if (run.length > 1) line0(run, hide);
    };
    const fill = (pts, alpha, colour) => fill0(occlude ? pts.filter(vis) : pts, alpha, colour);
    const eye = EYES[$('eyeStyle').value], act = ACTIONS[$('eyeAct').value];
    const open = $('open').value / 100 * (act.open ? act.open(s) : 1);
    const HALF = 0.15 * eye.w * setting('eyeWide'), lidUp = type.up * eye.up * (act.lid || 1), lidLow = type.low * eye.low * (act.lid || 1);
    const bow = u => 1 - u * u;                                    // u: -1 inner/outer corner .. 1
    const base = u => -0.23 - 0.04 * (act.curve || 1) * (1 - Math.min(1, open)) * bow(u)   // a shut eye curves down, a happy one up
      + (eye.tilt + (setting('eyeTilt') - 1) * 0.04) * u * s - (act.glare || 0) * Math.max(0, -u * s);
    const upper = u => base(u) + lidUp * open * bow(u) ** (eye.flat || 1);      // anime lids are flatter on top
    const lower = u => base(u) - lidLow * open * bow(u) ** (eye.flat ? 0.6 : 1);
    // the eyeball sits behind the face; the lids wrap around it
    const C = [s * 0.32, -0.23, ball(0.32, -0.23)[2] - 0.14 - SINK], BALL = 0.16;
    // bigger eyes stretch the same smooth dome, so tall lids do not kink
    const tall = Math.max(1, lidUp / 0.12, lidLow / 0.1);
    const onEye = (dx, y) => [C[0] + dx, y, C[2] + Math.sqrt(Math.max(0, 0.17 ** 2 - (dx / eye.w) ** 2 - ((y - C[1]) / tall) ** 2))];
    const lid = f => range(24).map(t => 2 * t - 1).map(u => onEye(HALF * u, f(u)));
    const gx = rad(+$('gazeX').value), gy = rad(+$('gazeY').value);
    const gaze = [Math.sin(gx) * Math.cos(gy), Math.sin(gy), Math.cos(gx) * Math.cos(gy)];
    const side1 = [Math.cos(gx), 0, -Math.sin(gx)];
    const side2 = [-Math.sin(gx) * Math.sin(gy), Math.cos(gy), -Math.cos(gx) * Math.sin(gy)];
    // circle on the eyeball around the gaze direction; angle is its size seen from the eye centre
    const aim = (angle, t) => C.map((c, i) => c + BALL * (Math.cos(angle) * gaze[i] + Math.sin(angle) * (Math.cos(t) * side1[i] + Math.sin(t) * side2[i])));
    // draw only the part of an eyeball line that faces us
    const onBall = pts => {
      g.beginPath();
      let pen = false;
      for (const p of pts) {
        if (rot(p.map((v, i) => v - C[i]), ...ang)[2] < 0 || !vis(p)) { pen = false; continue; }
        g[pen ? 'lineTo' : 'moveTo'](...flat(rot(shape(p), ...ang)));
        pen = true;
      }
      g.stroke();
    };
    if (on('eyeball') && rot(C, ...ang)[2] > -0.1 && vis(C)) {
      const [x, y] = flat(rot(shape(C), ...ang));
      g.beginPath(); g.arc(x, y, BALL * R, 0, 2 * Math.PI); g.stroke();
      g.lineWidth = 3;
      onBall(ring(t => aim(Math.PI / 2, t)));                                  // equator of the gaze
      onBall(range(36).map(t => aim(Math.PI * t, Math.PI / 2)));               // lines through the pupil
      onBall(range(36).map(t => aim(Math.PI * t, -Math.PI / 2)));
      onBall(range(36).map(t => aim(Math.PI * t, 0)));
      onBall(range(36).map(t => aim(Math.PI * t, Math.PI)));
      g.lineWidth = 5; onBall(ring(t => aim(0.42, t)));
      g.lineWidth = 5;
    }
    if (on('eyes') && eye.anime) {      // modern anime: heavy upper lid, short lower line, tall iris cut by the lid
      const o = range(24).map(t => 2 * t - 1);                       // -1 inner corner, 1 outer corner
      const along = (f, dy) => o.map(v => onEye(HALF * v * s, f(v * s) + dy(v)));
      const thick = v => (0.002 + 0.028 * (v + 1) / 2) * (open > 0.05 ? 1 : 0.6);      // thin at the nose, heavy outside
      const gx = Math.sin(rad(+$('gazeX').value)) * 0.07, gy = Math.sin(rad(+$('gazeY').value)) * 0.07;
      const clip = (x, y) => {
        const dx = Math.max(-0.96 * HALF, Math.min(0.96 * HALF, x)), u = dx / HALF;
        return onEye(dx, Math.max(lower(u), Math.min(upper(u), y)));
      };
      const k = (act.iris || 1) * setting('irisSize'), rx = eye.rx * k, ry = eye.ry * k, cy = -0.23 + gy;
      const oval = (x, y, a, b, top) => ring(t => clip(x + a * Math.cos(t), Math.max(top === undefined ? -9 : top, y + b * Math.sin(t))));
      if (open > 0.05 && rot(C, ...ang)[2] > 0) {
        fill(oval(gx, cy, rx, ry), 0.35);
        fill(oval(gx, cy, rx, ry, cy + ry * 0.2), 0.55);            // darker upper part, in the lid's shadow
        g.lineWidth = 3; line(oval(gx, cy, rx, ry), true);
        fill(oval(gx, cy, rx * 0.42, ry * 0.45), 0.95);             // pupil
        if (eye.shine === 'star') {
          fill(range(8).map(t => { const a = t * 2 * Math.PI, r = Math.round(t * 8) % 2 ? 0.014 : 0.052; return clip(gx + r * Math.sin(a), cy + r * 1.15 * Math.cos(a)); }), 1, '#ffffff');
          fill(oval(gx + rx * 0.45, cy + ry * 0.35, 0.024, 0.028), 1, '#ffffff');
          fill(oval(gx - rx * 0.45, cy - ry * 0.45, 0.014, 0.012), 1, '#ffffff');
        } else {
          fill(oval(gx + rx * 0.42, cy + ry * 0.2, eye.shine === 'two' ? 0.022 : 0.014, eye.shine === 'two' ? 0.027 : 0.016), 1, '#ffffff');
          if (eye.shine === 'two') fill(oval(gx - rx * 0.4, cy - ry * 0.45, 0.012, 0.01), 1, '#ffffff');
        }
      }
      fill(along(upper, () => 0).concat(along(upper, thick).reverse()), 1, '#212529');
      const end = onEye(HALF * s, upper(s));                         // lash tail at the outer corner
      fill([end, [end[0] + s * eye.flick, end[1] + eye.flick * 0.45, end[2] - 0.02], onEye(HALF * 0.6 * s, upper(0.6 * s) + thick(0.6))], 1, '#212529');
      if (open > 0.05) {
        g.lineWidth = 4; line(range(16).map(t => -0.35 + 1.25 * t).map(v => onEye(HALF * v * s, lower(v * s))), true);
        g.lineWidth = 2.5; line(range(16).map(t => -0.6 + 1.2 * t).map(v => onEye(HALF * v * s, upper(v * s) + thick(v) + 0.028)), true);   // crease
      }
      g.lineWidth = 5;
    }
    if (on('eyes') && !eye.anime) {
      if (eye.anime) g.lineWidth = 12;                // anime: heavy upper line
      line(lid(upper), true); g.lineWidth = 5; line(lid(lower), true);
      if (open > 0.05) {                      // iris and pupil follow the gaze, cut off where the lids cover them
        const clip = p => {
          const dx = Math.max(-0.93 * HALF, Math.min(0.93 * HALF, p[0] - C[0])), u = dx / HALF;
          return onEye(dx, Math.max(lower(u), Math.min(upper(u), p[1])));
        };
        const size = eye.iris * (act.iris || 1) * setting('irisSize');
        const disc = (r, dx, dy) => ring(t => clip(aim(r, t).map((v, i) => v + [dx, dy, 0][i])));
        if (eye.anime && rot(C, ...ang)[2] > 0) {      // filled iris, dark pupil, two shines
          fill(disc(size, 0, 0), 0.4); fill(disc(size * 0.5, 0, -0.005), 0.9);
          fill(disc(0.17, 0.04, 0.045), 1, '#ffffff'); fill(disc(0.08, -0.035, -0.045), 1, '#ffffff');
        }
        line(ring(t => clip(aim(size, t))), true);
        g.lineWidth = 8; line(ring(t => clip(aim(0.13, t))), true);
        g.lineWidth = 3; line(ring(t => clip(aim(0.07, t).map((v, i) => v + [0.035, 0.03, 0][i]))), true);     // highlight
        g.lineWidth = 5;
      }
    }
    if (on('socket')) {              // a hollow: rim on the face, a smaller floor set back, joined by short walls
      const soft = v => Math.sign(v) * Math.abs(v) ** 0.7;
      const rim = t => ball(s * 0.33 + 0.23 * soft(Math.cos(t)), -0.2 + 0.2 * soft(Math.sin(t)));
      const floor = t => { const [x, y, z] = ball(s * 0.32 + 0.17 * soft(Math.cos(t)), -0.23 + 0.12 * soft(Math.sin(t))); return [x, y, z - 0.12 - SINK]; };
      line(ring(rim), true);
      g.lineWidth = 3; line(ring(floor), true);
      for (let k = 0; k < 8; k++) line([rim(k * Math.PI / 4), floor(k * Math.PI / 4)], true);
      g.lineWidth = 5;
    }
    if (on('lashes') && !eye.anime) {
      lashes = true;
      const thick = o => type.lash * (0.35 + 0.65 * (o + 1) / 2) * (open > 0.05 ? 1 : 0.7);     // o: -1 inner, 1 outer corner
      const top = range(24).map(t => 2 * t - 1);
      fill(top.map(o => onEye(HALF * o * s, upper(o * s))).concat([...top].reverse().map(o => onEye(HALF * o * s, upper(o * s) + thick(o)))));
      const long = setting('lashLen'), curl = setting('lashCurl');
      const kind = type.sex === 'woman' ? 1.35 : type.sex === 'man' ? 0.6 : 1;
      // one lash: leaves the lid pointing away from the eyeball, fans outward, then curls up (upper) or down (lower)
      const strand = (o, lid, dir, length, rise, width) => {
        const root = onEye(HALF * o * s, lid(o * s) + rise);
        const away = root.map((v, i) => v - C[i]), far = Math.hypot(...away) || 1;
        const n = away.map(v => v / far), L = length * long * kind;
        const at = t => [root[0] + L * (0.7 * n[0] * t + s * o * 0.7 * t),
          root[1] + L * dir * (curl * 0.95 * t * t - 0.2 * t),
          root[2] + L * 0.7 * n[2] * t];
        for (let k = 0; k < 8; k++) {                            // thick at the root, thin at the tip
          g.lineWidth = Math.max(0.8, width * Math.sqrt(R / 340) * (1 - k / 8.5));
          line([at(k / 8), at((k + 1) / 8)], true);
        }
      };
      const shut = open <= 0.05, few = type.sex === 'man';
      (few ? [-0.1, 0.35, 0.65, 0.9] : [-0.75, -0.5, -0.25, 0, 0.22, 0.42, 0.6, 0.75, 0.88, 0.97]).forEach((o, i) =>
        strand(o, upper, shut ? -1 : 1, 0.062 * (0.5 + 0.5 * (o + 1) / 2) * (i % 2 ? 0.85 : 1), thick(o) * 0.6, 4));
      if (!shut) for (const o of few ? [0.6] : [-0.2, 0.1, 0.38, 0.62, 0.82]) strand(o, lower, -1, 0.028 * (0.7 + 0.3 * o), 0, 2);
      g.lineWidth = 5;
      lashes = false;
    }
    if (on('brows')) {                  // a tapered shape: thick near the nose, pointed at the outer end
      const stance = $('stance').value, name = stance === 'doubt' ? (s > 0 ? 'raised' : 'flat') : stance;
      const arch = u => 0.05 * type.arch * Math.sin(Math.PI * u * 0.8);
      const height = {                                             // u: 0 at the nose, 1 at the outer end
        relaxed: u => -0.075 + arch(u), raised: u => -0.025 + 1.2 * arch(u), angry: u => -0.15 + 0.12 * Math.min(1, u * 1.6) - 0.03 * u * u,
        worried: u => -0.005 - 0.11 * u ** 0.8, surprised: u => -0.03 + 0.07 * Math.sin(Math.PI * u), flat: u => -0.095 + 0.008 * u,
      }[name];
      const u = range(24), width = t => type.brow * Math.min(1, 0.55 + 4 * t) * (1 - 0.85 * t * t);
      const at = (t, dy) => ball(s * (0.12 + 0.42 * t), height(t) + type.lift + Math.max(0, lidUp - type.up) * 0.9 + (eye.anime ? 0.03 : 0) + dy);
      const look = $('browStyle') ? $('browStyle').value : 'flat';
      const shape = u.map(t => at(t, width(t) / 2)).concat([...u].reverse().map(t => at(t, -width(t) / 2)));
      if (look === 'flat') {                                       // cartoon: one solid shape
        fill(shape);
        g.lineWidth = 3;
        line(u.map(t => at(t, width(t) / 2)), true);
      } else {                                                     // a soft mass under the hairs; fewer, over a darker one, when semi-real
        fill(shape, look === 'soft' ? 0.4 : 0.14);
        g.lineWidth = look === 'soft' ? 2.5 : 1.8;
        for (const hair of browHairs(look === 'soft' ? 16 : 44)) line(hair.map(([t, k]) => at(t, k * width(t))), true);
      }
      if (name === 'angry' || name === 'worried')                  // crease between the brows
        line([ball(s * 0.05, -0.02), ball(s * 0.075, -0.13)], true);
      g.lineWidth = 5;
    }
    if (on('lids')) {
      g.lineWidth = 11; line(lid(upper), true);                    // upper lid, the heavy line
      g.lineWidth = 5; line(lid(lower), true);
      line(lid(u => -0.23 + (0.06 + 0.07 * bow(u))), true);        // crease above the eye
      g.lineWidth = 3; line(lid(u => lower(u) - 0.016 * open * bow(u)), true);      // thickness of the lower lid
      g.lineWidth = 5;
    }
  return { upper, lower, onEye, HALF, open };
}
