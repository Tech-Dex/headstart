// Gesture views for the body guide: a flowing sketch, and the three steps that show the body's asymmetry.
// Uses the body page's own camera and vector helpers.

// a smooth curve through screen points (Catmull-Rom)
function flowing(pts, steps = 10) {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[i + 1], d = pts[Math.min(i + 2, pts.length - 1)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t ** 3)));
    }
  }
  return out.concat([pts[pts.length - 1]]);
}
console.assert(flowing([[0, 0], [10, 0], [20, 0]]).every(p => Math.abs(p[1]) < 1e-9) && flowing([[0, 0], [10, 5]]).length === 11, 'flowing line');

// a pencil stroke: light at both ends, heavier in the middle
function stroke(pts, width, alpha = 0.9, colour = '#2b2b2b') {
  const line = flowing(pts);
  g.save();
  g.strokeStyle = colour; g.globalAlpha = alpha; g.lineCap = 'round';
  for (let i = 1; i < line.length; i++) {
    g.lineWidth = width * (0.3 + 0.7 * Math.sin(Math.PI * i / line.length));
    g.beginPath(); g.moveTo(...line[i - 1]); g.lineTo(...line[i]); g.stroke();
  }
  g.restore();
}

// points in the chest, hip and head frames
const inFrame = (f, o) => (x, y, z) => add(o, add(mul(f.x, x), add(mul(f.y, y), mul(f.z, z))));
const sizeAt = p => { const { d } = camera(); return S * d / (d - view(p)[2]); };       // pixels per unit there

// The edges of a limb, one curve per bone and side. The sides differ: a full curve on one, a flatter one on the other.
function limbEdges(joints, front, back, frame) {
  const curves = [];
  const at = (i, t) => mix(joints[i], joints[i + 1], t);
  for (let i = 0; i + 1 < joints.length; i++) {
    const a = screen(joints[i]), b = screen(joints[i + 1]), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const n = [-dy / l, dx / l];
    const forward = swing(frame.z, mul(frame.y, -1), sub(joints[i + 1], joints[i]));
    const f = screen(add(at(i, 0.5), forward)), m = screen(at(i, 0.5));
    const lean = n[0] * (f[0] - m[0]) + n[1] * (f[1] - m[1]) >= 0 ? 0 : 1;      // which screen side is the front
    const sides = [[], []];
    for (const [k, t] of [0.04, 0.34, 0.66, 0.93].entries()) {
      const p = at(i, t), c = screen(p), s = sizeAt(p);
      for (const side of [0, 1]) {
        const r = (side === lean ? front : back)[i][k] * s * (side ? -1 : 1);
        sides[side].push([c[0] + n[0] * r, c[1] + n[1] * r]);
      }
    }
    curves.push(...sides);
  }
  return curves;
}

function sketch(P, chest, hips, torso) {
  // line of action first, very light
  const low = P.ankleL[1] <= P.ankleR[1] ? 'L' : 'R';
  stroke([add(P.head, mul(chest.y, 0.55)), P.neck, P.chest, P.pelvis, P['knee' + low], P['ankle' + low]].map(screen), 4, 0.25);

  // head: a loose oval, drawn a little past its start, then the jaw
  const H = inFrame(chest, P.head);
  stroke(range(14).map(i => { const a = i / 12 * 2 * Math.PI + 1.2; return screen(add(P.head, add(mul(chest.y, 0.48 * Math.sin(a)), add(mul(chest.x, 0.36 * Math.cos(a)), mul(chest.z, 0.4 * Math.cos(a)))))); }), 5);
  stroke([H(0.3, -0.1, 0.1), H(0.14, -0.44, 0.32), H(-0.14, -0.44, 0.32), H(-0.3, -0.1, 0.1)].map(screen), 4, 0.7);

  // torso: the two edges of the real shape at this angle
  const a = screen(P.neck), b = screen(P.pelvis), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const rings = [0, 1, 2, 4, 6].map(i => torso[i].map(screen));       // few points: long smooth edges
  for (const side of [1, -1]) stroke(rings.map(ring => ring.reduce((best, p) => side * (p[0] * n[0] + p[1] * n[1]) > side * (best[0] * n[0] + best[1] * n[1]) ? p : best)), 8);
  const C = inFrame(chest, P.chest), K = inFrame(hips, P.pelvis);
  stroke([C(-0.55, -0.45, 0.28), C(0, -0.74, 0.44), C(0.55, -0.45, 0.28)].map(screen), 4, 0.6);   // under the rib cage
  stroke([C(0, 0.25, 0.32), C(0, -0.4, 0.45), C(0, -1.0, 0.34), K(0, -0.3, 0.3)].map(screen), 3, 0.5);                                  // centre line
  stroke([K(-0.6, 0.12, 0.2), K(0, -0.36, 0.36), K(0.6, 0.12, 0.2)].map(screen), 4, 0.7);
  stroke([C(-0.7, 0.24, 0), C(0, 0.3, 0.3), C(0.7, 0.24, 0)].map(screen), 4, 0.6);             // shoulders

  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    const j = name => P[name + k];
    const far = view(j('shoulder'))[2] < view(P.chest)[2] - 0.2 ? 0.55 : 0.9;
    const arm = limbEdges([j('shoulder'), j('elbow'), j('wrist')], [[0.22, 0.23, 0.2, 0.13], [0.17, 0.2, 0.13, 0.09]], [[0.2, 0.19, 0.17, 0.12], [0.14, 0.13, 0.1, 0.08]], chest);
    for (const side of arm) stroke(side, 6, far);
    const legFar = view(j('knee'))[2] < view(P.pelvis)[2] - 0.2 ? 0.55 : 0.9;
    const leg = limbEdges([j('hip'), j('knee'), j('ankle')], [[0.36, 0.36, 0.27, 0.19], [0.17, 0.16, 0.12, 0.09]], [[0.34, 0.29, 0.22, 0.17], [0.2, 0.28, 0.14, 0.1]], hips);
    for (const side of leg) stroke(side, 7, legFar);
    // hands and feet: two soft strokes each
    const wrist = j('wrist'), tip = add(j('hand'), mul(norm(sub(j('hand'), wrist)), 0.08)), middle = mix(wrist, tip, 0.55);
    for (const z of [0.13, -0.08]) stroke([wrist, add(middle, mul(chest.z, z)), tip].map(screen), 4, far);
    const ankle = j('ankle'), toe = add(j('toe'), mul(norm(sub(j('toe'), ankle)), 0.12)), heel = add(ankle, [0, -0.19, -0.12]);
    stroke([add(ankle, [0, 0.02, -0.07]), heel, mix(heel, toe, 0.55), toe].map(screen), 5, legFar);
    stroke([add(ankle, [0, 0, 0.09]), add(mix(ankle, toe, 0.55), [0, 0.07, 0]), toe].map(screen), 4, legFar);
  }
}

// The body's asymmetry, best seen from the side. step: 'tilts', 'zigzag' or 'curves'
function rhythm(step, P, chest, hips) {
  const H = inFrame(chest, P.head), N = inFrame(chest, P.neck), C = inFrame(chest, P.chest), K = inFrame(hips, P.pelvis);
  const k = view(P.kneeL)[2] >= view(P.kneeR)[2] ? 'L' : 'R';                    // the nearer leg
  const knee = P['knee' + k], hip = P['hip' + k], ankle = P['ankle' + k];
  const thigh = (t, z) => add(mix(hip, knee, t), mul(hips.z, z)), shin = (t, z) => add(mix(knee, ankle, t), mul(hips.z, z));
  const blue = '#0c8599';
  const straight = (pts, width) => {
    g.save(); g.strokeStyle = blue; g.lineWidth = width; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); pts.map(screen).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); g.restore();
  };
  if (step === 'tilts') {
    // each big form leans the opposite way to the one above it
    for (const [name, a, b] of [['head', H(0, 0.45, -0.05), H(0, -0.45, 0.2)], ['rib cage', C(0, 0.35, -0.18), C(0, -0.75, 0.18)],
      ['pelvis', K(0, 0.5, 0.16), K(0, -0.25, -0.22)], ['upper leg', thigh(0.12, 0.02), thigh(0.95, 0.04)], ['lower leg', shin(0.08, -0.02), shin(0.98, -0.12)]]) {
      straight([a, b], 14);
      const [x, y] = screen(mix(a, b, 0.5));
      g.save(); g.fillStyle = '#212529'; g.font = '30px system-ui'; g.fillText(name, x + 110, y + 10); g.restore();
    }
  } else if (step === 'zigzag') {
    straight([H(0, 0.45, 0.2), N(0, 0.1, -0.3), C(0, -0.3, 0.5), K(0, -0.05, -0.52), thigh(0.62, 0.34), shin(0.3, -0.24), ankle], 6);
  } else {
    // C curves that take turns: front, back, front, back: they lead the eye down the figure
    for (const pts of [
      [H(0, 0.5, 0.05), H(0, 0.15, 0.5), H(0, -0.45, 0.38)],                     // face
      [N(0, 0.25, -0.2), C(0, -0.15, -0.55), C(0, -0.95, -0.28)],                // upper back
      [C(0, 0.3, 0.3), C(0, -0.45, 0.56), K(0, 0.1, 0.4)],                       // chest and belly
      [K(0, 0.45, -0.28), K(0, -0.1, -0.64), thigh(0.3, -0.26)],                 // buttock
      [thigh(0.08, 0.34), thigh(0.5, 0.44), thigh(0.98, 0.2)],                   // front of the thigh
      [shin(0.02, -0.14), shin(0.3, -0.33), shin(0.85, -0.12)],                  // calf
    ]) stroke(pts.map(screen), 9, 1, blue);
  }
}
