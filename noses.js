// The nose settings, shared by the head, torso and nose guides, so the head wears the nose you shaped.
const NOSE_IDS = ['noseStyle', 'noseLong', 'noseOut', 'noseWide'];
// percentages; bump: how far the bridge swells out (hooked) or dips in (button)
const NOSE_STYLES = { straight: { long: 100, out: 100, wide: 100, bump: 0 }, button: { long: 78, out: 78, wide: 95, bump: -0.12 },
  hooked: { long: 112, out: 122, wide: 95, bump: 0.3 }, wide: { long: 95, out: 92, wide: 135, bump: 0 } };
const setNoseStyle = () => { const t = NOSE_STYLES[$('noseStyle').value]; $('noseLong').value = t.long; $('noseOut').value = t.out; $('noseWide').value = t.wide; };

// the nose on the head; both head noses and the shading use these points. Changed in place by shapeNose.
const NOSE = {};
function shapeNose({ long = 100, out = 100, wide = 100, bump = 0 } = {}) {
  const y = -0.7 - 0.3 * (long / 100 - 1), z = 0.97 + 0.15 * out / 100;
  Object.assign(NOSE, { tip: [0, y, z], under: [0, y - 0.04, 0.88 + 0.12 * out / 100], wing: 0.12 * wide / 100, wingY: y - 0.02,
    bridge: [0, -0.48, (0.97 + z) / 2 - 0.005 + 0.25 * bump * out / 100], bump: 0.25 * bump * out / 100 });
}
shapeNose();
console.assert(Math.abs(NOSE.tip[2] - 1.12) < 1e-9 && Math.abs(NOSE.under[2] - 1) < 1e-9 && NOSE.wing === 0.12 && Math.abs(NOSE.wingY + 0.72) < 1e-9, 'default nose is the head\'s own');
// head and torso call this at the start of every draw. pieces: the head's convex pieces, the nose last
function wearNose(pieces) {
  shapeNose({ long: +$('noseLong').value, out: +$('noseOut').value, wide: +$('noseWide').value, bump: NOSE_STYLES[$('noseStyle').value].bump });
  for (const id of NOSE_IDS.slice(1)) $(id).nextElementSibling.value = $(id).value + '%';
  pieces[pieces.length - 1] = noseSolid(nosePoints());
}

// the nose lines on the head, taken from the same points as the planes (nosePoints in shade.js), so they sit on them.
// a point on the middle of the bridge at height y: on the straight root-to-tip edge of the planes
function noseRidge(p, y) {
  const a = p.left.root, b = p.left.edge;
  return [0, y, a[2] + (b[2] - a[2]) * (y - a[1]) / (b[1] - a[1])];
}
// the nose's piece of the head outline: the very points the lines use, so the outline runs along them
function noseSolid(p) {
  const hump = noseRidge(p, -0.48);
  hump[2] += NOSE.bump;
  return [noseRidge(p, p.left.root[1]), hump, [0, p.left.edge[1], p.left.edge[2]], NOSE.tip, p.under, p.left.wing, p.right.wing];
}
// near: which side faces the viewer (1 or -1). anime: the same points cut down to the shorthand
function noseStrokes(p, near, anime) {
  const side = near > 0 ? p.right : p.left, top = noseRidge(p, -0.23), hump = noseRidge(p, -0.48);
  hump[2] += NOSE.bump;
  const front = [hump, [0, p.left.edge[1], p.left.edge[2]], NOSE.tip, p.under];
  if (anime) return { lines: [front], shadow: [hump, NOSE.tip, side.wing] };
  return { lines: [[top, ...front], [side.wing, p.under]], shadow: null };
}
const SAMPLE = { left: { root: [-1, -0.12, 1], edge: [-1, -0.64, 1.1], wing: [-1, 0, 0] }, right: { wing: [1, 0, 0] }, under: [0, -0.76, 1] };
console.assert(noseStrokes(SAMPLE, 1, true).lines.length === 1 && noseStrokes(SAMPLE, 1, false).lines.length === 2, 'anime nose is the shorter one');
console.assert(noseStrokes(SAMPLE, 1, false).lines[0].slice(1, 4).every(q => noseSolid(SAMPLE).some(v => String(v) === String(q))), 'outline and lines share the bridge and tip');
console.assert(Math.abs(noseRidge(SAMPLE, -0.38)[2] - 1.05) < 1e-9, 'the bridge line lies on the plane edge');

// the nose stands in front of the far eye: until g.restore(), nothing is drawn over the nose's planes.
// to: a head point to a point on the canvas
function noseFaces(p) {
  const L = p.left, R = p.right, tip = NOSE.tip;
  return [[L.root, L.edge, R.edge, R.root], [L.edge, tip, R.edge],
    ...[L, R].flatMap(S => [[S.brow, S.root, S.eye], [S.root, S.edge, S.cheek, S.eye], [S.edge, tip, p.under, S.wing, S.cheek]])];
}
// the far brow only goes behind the bridge itself, carried straight up to brow height
function bridgeFace(p) {
  const up = S => [S.root[0], 0, noseRidge(p, 0)[2]];
  return [up(p.left), up(p.right), p.right.root, p.right.edge, p.left.edge, p.left.root];
}
function clipBehindNose(g, p, to, faces = noseFaces(p)) {
  for (const face of faces) {                    // one clip per face: together they cut out all of them
    g.beginPath(); g.rect(-1e5, -1e5, 2e5, 2e5);
    face.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...to(q)));
    g.closePath(); g.clip('evenodd');
  }
}
console.assert(noseFaces({ left: {}, right: {}, under: [] }).length === 8, 'front, tip and three planes a side');
console.assert(bridgeFace(SAMPLE.right.root ? SAMPLE : { left: SAMPLE.left, right: SAMPLE.left }).length === 6, 'bridge up to brow height');
