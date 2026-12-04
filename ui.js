// Shared page layout for the guides. It only MOVES the existing controls, so their ids and events keep working.
(() => {
  const PAGES = [['head', 'Head'], ['torso', 'Torso'], ['body', 'Body'], ['hand', 'Hand'], ['foot', 'Foot'], ['light', 'Light']];
  const FACE = ['type', 'hair', 'eyeStyle', 'eyeAct', 'stance', 'gazeX', 'gazeY', 'open', 'mouthStyle', 'expr'];
  // per page: hint, then control groups as [title, ids]
  const CONFIG = {
    head: ['Drag the head, or use the sliders.', [['Angle', ['yaw', 'up', 'roll', 'body']], ['Light', ['lightAround', 'lightUp', 'values']], ['Face and hair', FACE], ['View', ['zoom', 'zoomReset', 'reset', 'save']]]],
    torso: ['Drag to turn the torso; drag up or down to move eye height.', [['Torso', ['body', 'bend', 'lean', 'eye', 'lens']], ['Head angle', ['lock', 'yaw', 'up', 'roll']], ['Face and hair', FACE], ['Light', ['lightAround', 'lightUp', 'values']], ['View', ['zoom', 'zoomReset', 'reset', 'save']]]],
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
  if (page === 'head')                       // settings come along: see store.js
    main.append(el('a', { className: 'button', href: 'torso-guide.html', textContent: 'Continue on the torso with this head →' }));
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
})();
