// The lesson runner shared by the hair and clothing guides. surface.js draws; each page says what.
// guide({ shapes(lesson), lessons: { name: { set, text, steps: [[caption, flags]] } }, guides(lesson, shapes, flags),
//   finish: building lines for the free view, file: name of the saved PNG,
//   axes(lesson): { along, flat } of the middle plane the form is built on; every lesson shows it first })
function frame(path, t) {                                          // tangent and two directions square to it
  const T = unit(sub(path(Math.min(1, t + 0.002)), path(Math.max(0, t - 0.002))));
  const side = Math.abs(T[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1], N = unit(cross(side, T));
  return { T, N, B: cross(T, N) };
}
const dots = (points, colour, size = 9) => { for (const p of points) { g.fillStyle = colour; g.beginPath(); g.arc(...project(p), size, 0, 2 * Math.PI); g.fill(); } };
const curve = (at, colour, width = 3, dash = [], steps = 48) => line([...Array(steps + 1).keys()].map(i => project(at(i / steps))), colour, width, dash);
const BOXED = 'Box it first: red edges run to the red vanishing point, blue to the blue one, green to the green one. Arrows show the way to a point that is off the page.';

// lines across the middle plane, a dot where the centre line passes: how the curve is placed
function stations(box, path, along, flat) {
  for (let k = 0; k <= 4; k++) {
    const where = box[0][along] + (box[1][along] - box[0][along]) * k / 4;
    const end = side => { const p = [0, 0, 0]; p[along] = where; p[flat] = box[side][flat]; return project(p); };
    line([end(0), end(1)], AXIS_COLOURS[flat], 2.5);
    let best = 0;
    for (let t = 0; t <= 1.0001; t += 0.01) if (Math.abs(path(t)[along] - where) < Math.abs(path(best)[along] - where)) best = t;
    if (Math.abs(path(best)[along] - where) < 0.15) dots([path(best)], '#2b8a3e', 8);
  }
}

function guide({ shapes: build, lessons, guides, finish, file, axes }) {
  const first = Object.keys(lessons)[0];
  let step = 0, shown = first;
  function draw() {
    const lesson = $('lesson').value, shapes = build(lesson), steps = lessons[lesson].steps;
    const show = step ? steps[step - 1][1] : { surface: true, contours: $('contours').checked, shade: $('shade').checked, ...($('helpers').checked ? { middle: true, ...finish } : {}) };
    const { along, flat } = axes(lesson), other = 3 - along - flat;
    const bounds = evened(boundsOf(shapes), [other]);               // even, so the middle plane is the form's middle
    for (const [side, sign] of [[0, -1], [1, 1]]) if (Math.abs(bounds[side][other]) < 0.5) bounds[side][other] = sign * 0.5;
    const helpers = flags => {
      if (flags.middle) middleOfBox(bounds, flat, along);
      if (flags.stations) stations(bounds, shapes[0].path, along, flat);
      guides(lesson, shapes, flags);
    };
    clearPage();
    perspectiveBox(bounds, step > 1 ? 0.5 : 1);
    if (show.surface) { paint(shapes, show); perspectiveBox(bounds, 0.18); }
    // helper lines from earlier steps stay on the page, faded
    const before = step ? Object.assign({}, ...steps.slice(0, step - 1).map(s => s[1])) : {};
    g.save(); g.globalAlpha = 0.4;
    helpers(Object.fromEntries(Object.entries(before).filter(([k]) => !show[k] && !['surface', 'contours', 'shade'].includes(k))));
    g.restore();
    helpers(show);
    $('explain').textContent = lessons[lesson].text;
    $('start').hidden = !!step;
    for (const id of ['back', 'next', 'stop']) $(id).hidden = !step;
    $('say').textContent = step ? `${step} / ${steps.length}. ${steps[step - 1][0]}` : `${steps.length} steps.`;
  }
  function start(name) {
    $('lesson').value = shown = name; step = 0;
    for (const [id, v] of Object.entries(lessons[name].set)) $(id).value = v;
    draw();
  }
  $('lesson').onchange = () => { if ($('lesson').value !== shown) start($('lesson').value); else draw(); };
  $('reset').onclick = () => start($('lesson').value);
  $('start').onclick = () => { step = 1; draw(); };
  $('next').onclick = () => { step = Math.min(lessons[$('lesson').value].steps.length, step + 1); draw(); };
  $('back').onclick = () => { step = Math.max(1, step - 1); draw(); };
  $('stop').onclick = () => { step = 0; draw(); };
  for (const el of document.querySelectorAll('input')) el.oninput = draw;
  $('values').oninput = draw;
  let drag = null;
  cv.style.touchAction = 'none';
  cv.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, turn: value('turn'), tilt: value('tilt') }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => {
    if (!drag) return;
    const per = 250 / cv.getBoundingClientRect().width;
    $('turn').value = ((drag.turn + (e.clientX - drag.x) * per + 540) % 360) - 180;
    $('tilt').value = drag.tilt + (e.clientY - drag.y) * per;
    draw();
  };
  cv.onpointerup = cv.onpointercancel = () => { if (drag) { drag = null; $('turn').dispatchEvent(new Event('change', { bubbles: true })); } };
  $('save').onclick = () => cv.toBlob(blob => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); URL.revokeObjectURL(a.href); });
  // self-checks: open the page with #test
  if (location.hash === '#test') for (const name of Object.keys(lessons)) {
    start(name);
    for (const s of build(name)) for (const u of [0, 0.3, 1]) for (const v of [0, 0.5, 1]) console.assert(s.at(u, v).every(Number.isFinite), name + ': surface point is a number');
    console.assert(lessons[name].steps[1][1].middle, name + ': the middle comes right after the box');
    for (step = 1; step <= lessons[name].steps.length; step++) draw();
  }
  start(first);
}
