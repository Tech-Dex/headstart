// Shared page layout for the guides. It only MOVES the existing controls, so their ids and events keep working.
(() => {
  const PAGES = [['head', 'Head'], ['eye', 'Eyes'], ['torso', 'Torso'], ['body', 'Body'], ['hand', 'Hand'], ['foot', 'Foot'], ['light', 'Light']];
  const FACE = ['type', 'hair', 'eyeStyle', 'eyeAct', 'stance', 'gazeX', 'gazeY', 'open', 'mouthStyle', 'expr'];
  const EYE_SHAPE = ['eyeWide', 'eyeTilt', 'irisSize', 'lashLen', 'lashCurl'];
  // per page: hint, then control groups as [title, ids]
  const CONFIG = {
    head: ['Drag the head, or use the sliders.', [['Angle', ['yaw', 'up', 'roll', 'body']], ['Light', ['lightAround', 'lightUp', 'values']], ['Face and hair', FACE], ['Eye shape', EYE_SHAPE], ['View', ['reset', 'save']]]],
    eye: ['Drag the iris to change where the eye looks; drag anywhere else to turn the view. Your head uses these eye settings.', [['Eye', ['type', 'eyeStyle', 'eyeAct', 'open', 'gazeX', 'gazeY', 'stance']], ['Eye shape', EYE_SHAPE], ['Angle', ['viewTurn', 'viewUp', 'viewTilt']], ['View', ['both', 'reset', 'save']]]],
    torso: ['Drag to turn the torso; drag up or down to move eye height.', [['Torso', ['body', 'bend', 'lean', 'eye', 'lens']], ['Head angle', ['lock', 'yaw', 'up', 'roll']], ['Face and hair', FACE], ['Eye shape', EYE_SHAPE], ['Light', ['lightAround', 'lightUp', 'values']], ['View', ['reset', 'save']]]],
    body: ['Drag a dot to pose; drag empty space to turn the view.', [['View', ['yaw', 'pitch', 'lens', 'reset', 'save']], ['Pose', ['[data-pose]', 'chestTwist', 'hipTwist', 'chestTilt', 'hipTilt']]]],
    hand: ['Drag to turn the hand.', [['View', ['yaw', 'pitch', 'roll', 'lens', 'left', 'reset', 'save']], ['Pose', ['[data-pose]', 'f0', 'f1', 'f2', 'f3', 'f4', 'spread']]]],
    foot: ['Drag to turn the foot.', [['View', ['yaw', 'pitch', 'roll', 'bend', 'lens', 'left', 'reset', 'save']]]],
    light: ['Light and shadow on simple forms.', [['Form', ['form', 'turn', 'tip', 'tilt', 'upright']], ['Light', ['around', 'height', 'steps']], ['View', ['eye', 'lens', 'lines', 'axes', 'arrow', 'save']]]],
  };
  const page = PAGES.map(p => p[0]).find(p => location.pathname.includes(p + '-guide'));
  if (!page) return;
  const [hint, groups] = CONFIG[page];
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const cv = document.getElementById('c');
  const old = [...document.body.children].filter(n => !['SCRIPT', 'STYLE', 'META', 'TITLE', 'LINK'].includes(n.tagName));

  // header
  const nav = el('nav', {}, el('a', { href: 'index.html', textContent: 'Home' }));
  for (const [id, name] of PAGES) {
    const link = el('a', { href: id + '-guide.html', textContent: name });
    if (id === page) link.setAttribute('aria-current', 'page');
    nav.append(link);
  }
  nav.append(el('a', { href: 'resources.html', textContent: 'Resources' }));
  const header = el('header', {}, el('a', { className: 'brand', href: 'index.html', textContent: 'headstart' }), nav);

  // zoom: one vertical slider, fixed at the top right of every guide. Head and torso already have the controls.
  const own = !document.getElementById('zoom');               // pages without their own: zoom the canvas here
  const zoom = document.getElementById('zoom') || el('input', { id: 'zoom', type: 'range', min: 60, max: 300, value: 100 });
  const zoomText = zoom.parentElement?.querySelector('output') || el('output', { textContent: '100%' });
  const zoomBack = document.getElementById('zoomReset') || el('button', { id: 'zoomReset' });
  zoom.setAttribute('aria-label', 'Zoom');
  zoom.setAttribute('orient', 'vertical');
  zoomBack.textContent = '100%';
  zoomBack.title = 'Reset zoom';
  zoomBack.removeAttribute('style');
  for (const n of [zoom, zoomBack]) { const label = n.closest('label'); if (label) label.replaceWith(n); else n.remove(); }
  const move = el('button', { id: 'pan', textContent: '✋', title: 'Move the view: drag to pan (or hold Space, or use the middle button)' });
  move.setAttribute('aria-label', 'Move the view');
  move.setAttribute('aria-pressed', 'false');
  move.onclick = () => move.setAttribute('aria-pressed', move.getAttribute('aria-pressed') !== 'true');
  const zoomBox = el('div', { className: 'zoombox' }, el('span', { textContent: 'Zoom' }), el('label', {}, zoom, zoomText), zoomBack, move);
  let applied = '100';                                       // do not resize (and lose the scroll) needlessly
  const applyZoom = force => {
    document.body.classList.toggle('zoomed', zoom.value !== '100');
    if (own) zoomText.textContent = zoom.value + '%';
    if (zoom.value === applied && force !== true) return;
    applied = zoom.value;
    if (own) resize();                                        // head and torso size themselves when they draw
    // keep looking at the same spot of the drawing
    const stage = cv.parentElement;
    stage.scrollLeft = spot[0] * stage.scrollWidth - stage.clientWidth / 2;
    stage.scrollTop = spot[1] * stage.scrollHeight - stage.clientHeight / 2;
  };
  let spot = [0.5, 0.5];                                      // middle of the view, as a share of the whole
  const resize = () => {
    cv.style.width = cv.style.maxWidth = cv.style.maxHeight = '';
    if (zoom.value === '100') return;
    const fit = cv.getBoundingClientRect().width;             // the size that fits the window = 100%
    cv.style.width = fit * zoom.value / 100 + 'px';
    cv.style.maxWidth = cv.style.maxHeight = 'none';
  };
  // panning: dragging moves the view instead of turning or posing. Caught before the page sees the pointer.
  const wirePan = stage => {
    let space = false, from = null;
    const panning = e => e.button === 1 || space || move.getAttribute('aria-pressed') === 'true';
    stage.addEventListener('pointerdown', e => {
      if (e.target !== cv || !panning(e)) return;
      e.stopPropagation(); e.preventDefault();
      from = [e.clientX, e.clientY];
      stage.setPointerCapture(e.pointerId);
    }, true);
    stage.addEventListener('pointermove', e => {
      if (!from) return;
      e.stopPropagation();
      stage.scrollLeft -= e.clientX - from[0];
      stage.scrollTop -= e.clientY - from[1];
      from = [e.clientX, e.clientY];
    }, true);
    for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => from = null, true);
    stage.addEventListener('scroll', () => {
      if (zoom.value === applied && applied !== '100')
        spot = [(stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth, (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight];
    });
    addEventListener('keydown', e => {
      if (e.code !== 'Space' || e.target.closest?.('input, select, button, summary, a')) return;
      e.preventDefault(); space = true; stage.classList.add('panning');
    });
    addEventListener('keyup', e => { if (e.code === 'Space') { space = false; stage.classList.remove('panning'); } });
    addEventListener('blur', () => { space = false; stage.classList.remove('panning'); });
  };

  if (own) zoomBack.onclick = () => { zoom.value = 100; applyZoom(); };

  const aside = el('aside');
  for (const [title, ids] of groups) {
    const box = el('details', { className: 'group', open: true }, el('summary', { textContent: title }));
    for (const id of ids) {
      const found = id.startsWith('[') ? [...document.querySelectorAll(id)] : [document.getElementById(id)];
      for (const node of found) {
        if (node) box.append(node.closest('label') || node);
        else console.error('layout: missing control ' + id);
      }
    }
    aside.append(box);
  }
  const parts = document.getElementById('parts');
  if (parts) aside.append(el('details', { className: 'group', open: true }, el('summary', { textContent: 'Show / hide' }), parts));

  // what is left on the page: practice bars go above the preview, explanations below it
  const main = el('main', {}, el('p', { className: 'hint', textContent: hint }));
  const rest = old.filter(n => n !== cv && n.tagName !== 'H3' && !aside.contains(n) && !header.contains(n));
  const bar = n => n.querySelector('#build, #start');
  for (const n of rest.filter(bar)) { n.removeAttribute('style'); n.className = 'card'; main.append(n); }
  // settings come along on these buttons: see store.js
  const go = { head: [['eye', 'Build the eyes →'], ['torso', 'Continue on the torso with this head →']], eye: [['head', '← Back to the head with these eyes']] }[page];
  if (go) main.append(el('div', { className: 'go' }, ...go.map(([to, text]) => el('a', { className: 'button', href: to + '-guide.html', textContent: text }))));
  main.append(el('div', { className: 'stage' }, cv));
  const text = rest.filter(n => !bar(n) && n.tagName !== 'DIV');
  if (text.length) main.append(el('div', { className: 'card' }, ...text));
  for (const n of rest) if (n.tagName === 'DIV' && !bar(n)) {
    if (n.querySelector('input, select, button')) console.error('layout: control left outside the groups: ' + n.textContent.trim().slice(0, 60));
    n.remove();
  }
  old.filter(n => n.tagName === 'H3').forEach(n => n.remove());

  if (page === 'head' || page === 'torso') document.body.classList.add('zoomable');
  document.body.prepend(header, el('div', { className: 'layout' }, aside, main));
  document.body.append(zoomBox);
  wirePan(cv.parentElement);
  // after the page's own handlers (and after a stored value is restored)
  for (const type of ['input', 'click']) addEventListener(type, () => setTimeout(() => applyZoom()), true);
  addEventListener('load', () => applyZoom());
  addEventListener('resize', () => applyZoom(true));
})();
