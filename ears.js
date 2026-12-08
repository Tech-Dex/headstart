// The ear, shared by the head, torso and ear guides.
// A point of the ear is given by t (angle round the ear: 0 front, PI/2 top, PI back) and k (1 = outer edge, 0 = middle).
const EAR_IDS = ['earSize', 'earOut', 'earTilt', 'earLobe', 'earTip', 'earRim'];
const earSet = (id, other) => $(id) ? +$(id).value : other;      // pages or moments without the slider get the default

// styles: which inner lines are drawn, and how deep the inner shapes are for the light
const EAR_STYLES = {
  real: { depth: 1 },
  anime: { depth: 0.55 },                       // rim, a Y ridge and a small flap
  minimal: { depth: 0.3 },                      // two strokes
  chibi: { depth: 0.3, round: 1.3 },            // round and almost empty
  elf: { depth: 0.55, tip: 80 },                // pointed; picking it also moves the tip slider
};
const earStyle = () => $('earStyle') ? $('earStyle').value : 'real';

function earPoint(side, t, k) {
  const size = earSet('earSize', 100) / 100, tilt = rad(earSet('earTilt', 0));
  const near = (angle, wide) => Math.exp(-(((Math.atan2(Math.sin(t - angle), Math.cos(t - angle))) / wide) ** 2));
  const c = Math.cos(t);
  let u = 0.17 * (EAR_STYLES[earStyle()].round || 1) * k * c * (1 - 0.3 * Math.max(0, -Math.sin(t)));         // toward the face
  let v = 0.35 * k * Math.sin(t);                                        // up
  const tip = earSet('earTip', 0) / 100 * k ** 3 * near(2.0, 0.45);      // pointed (elf) top
  u -= 0.09 * tip; v += 0.16 * tip;
  v -= (earSet('earLobe', 100) / 100 - 1) * 0.09 * k ** 2 * near(4.9, 0.55);       // longer or shorter lobe
  [u, v] = [u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt)];    // top leans back
  const y = -0.35 + earSet('earUp', 0) / 100 + size * v;                 // earUp: whole ear higher or lower on the head
  // a tilted flat plate: touches the head in front, stands off at the back (no crease for the light to catch)
  const out = size * earSet('earOut', 100) / 100 * 0.15 * k * (1 - c) / 2 * (1 + 0.25 * Math.sin(t));
  return [side * (widthAt(y) + out), y, -0.18 + earSet('earFwd', 0) / 100 + size * u];
}

// the lines inside the ear, as [t, k] points, used for drawing and for the lesson
const earArc = (from, to, k) => range(24).map(i => [from + (to - from) * i, typeof k === 'function' ? k(i) : k]);
// rounds off a line given by a few points
const smoothLine = pts => pts.length < 3 || pts.length > 8 ? pts : pts.slice(1).flatMap((c, i) => {
  const a = pts[Math.max(i - 1, 0)], b = pts[i], d = pts[Math.min(i + 2, pts.length - 1)];
  return range(6).map(t => b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t ** 3)));
});
const EAR_LINES = () => Object.fromEntries(Object.entries(earShapes()).map(([part, pts]) => [part, smoothLine(pts)]));
const earShapes = () => {
  const rim = 1 - 0.18 * earSet('earRim', 100) / 100, style = earStyle();
  const all = {
    rim: earArc(-0.15, 4.0, rim),                                                // helix: the folded outer edge
    ridge: earArc(1.0, 4.4, i => 0.52 - 0.08 * Math.sin(Math.PI * i)),           // antihelix
    fork: [[2.0, 0.46], [1.55, 0.55], [1.05, 0.66]],                             // its second branch at the top
    tragus: [[0.25, 0.8], [-0.05, 0.55], [-0.35, 0.5], [-0.6, 0.62], [-0.75, 0.85]],    // flap in front of the opening
    bowl: [[-0.6, 0.55], [-1.3, 0.48], [-2.1, 0.36], [-3.18, 0.22], [-4.18, 0.2], [-5.28, 0.3], [-6.08, 0.42]],     // concha
  };
  if (style === 'anime' || style === 'elf') return {
    rim: earArc(0.3, 3.5, rim), ridge: earArc(1.7, 4.1, i => 0.45 - 0.1 * Math.sin(Math.PI * i)),
    fork: [[2.3, 0.4], [1.2, 0.2], [0.5, 0.34]], tragus: [[-0.2, 0.62], [-0.55, 0.4], [-0.95, 0.55]], bowl: [],
  };
  if (style === 'minimal') return {              // the rim, and one stroke with a branch
    rim: earArc(0.4, 3.4, rim), ridge: [[1.8, 0.45], [2.8, 0.25], [3.9, 0.2], [4.7, 0.4]], fork: [[2.8, 0.25], [0.4, 0.15]], tragus: [], bowl: [],
  };
  if (style === 'chibi') return { rim: [], ridge: earArc(0.7, 4.6, 0.5), fork: [], tragus: [], bowl: [] };
  return all;
};
