// Lesson runner for the flat (2D) guides: composition and colour.
// flat({ lessons: { name: { set, text, steps: [[caption, flags]], finish: flags } }, paint(lesson, flags), file })
const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
const value = id => +$(id).value;
function say(words, x, y, colour = '#212529', size = 26) {
  g.save(); g.font = `bold ${size}px system-ui, sans-serif`; g.textAlign = 'center';
  g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(words, x, y); g.fillStyle = colour; g.fillText(words, x, y); g.restore();
}
// parts of the picture that can be dragged; paint() registers them afresh each time
let grips = [];
const grip = (x, y, w, h, move) => grips.push({ x, y, w, h, move });
const set = (id, v) => { const el = $(id); el.value = Math.round(Math.min(+el.max, Math.max(+el.min, v))); };
// a slider drawn on the picture, tied to the input with the same id
function bar(id, name, y, h, colourAt) {
  const el = $(id), here = (el.value - el.min) / (el.max - el.min);
  for (let i = 0; i < 100; i++) { g.fillStyle = colourAt(i / 99); g.fillRect(150 + i * 9, y, 10, h); }
  g.strokeStyle = '#212529'; g.lineWidth = 5; g.strokeRect(150 + here * 891, y - 6, 12, h + 12);
  say(name, 600, y - 10, '#212529', 22);
  grip(130, y - 8, 940, h + 16, x => set(id, +el.min + (x - 150) / 900 * (el.max - el.min)));
}

function flat({ lessons, paint, file }) {
  const first = Object.keys(lessons)[0];
  let step = 0, shown = first;
  function draw() {
    const lesson = $('lesson').value, { steps, finish, text } = lessons[lesson];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    grips = [];
    paint(lesson, step ? steps[step - 1][1] : finish);
    $('explain').textContent = text;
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
  // dragging on the picture
  let held = null;
  const spot = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const under = ([x, y]) => grips.find(p => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
  cv.style.touchAction = 'none';
  cv.onpointerdown = e => { held = under(spot(e)); if (held) { cv.setPointerCapture(e.pointerId); held.move(...spot(e)); draw(); } };
  cv.onpointermove = e => { if (held) { held.move(...spot(e)); draw(); } else cv.style.cursor = under(spot(e)) ? 'pointer' : 'default'; };
  cv.onpointerup = cv.onpointercancel = () => { if (held) { held = null; for (const el of document.querySelectorAll('input[type=range]')) el.dispatchEvent(new Event('change', { bubbles: true })); } };
  $('save').onclick = () => cv.toBlob(blob => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); URL.revokeObjectURL(a.href); });
  // self-checks: open the page with #test
  if (location.hash === '#test') for (const name of Object.keys(lessons)) {
    start(name);
    for (step = 1; step <= lessons[name].steps.length; step++) draw();
  }
  start(first);
}
