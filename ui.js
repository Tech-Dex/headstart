// Shared page layout for the guides. It only MOVES the existing controls, so their ids and events keep working.
(() => {
  const PAGES = [['perspective', 'Perspective'], ['organic', 'Organic'], ['cloth', 'Folds'], ['hair', 'Hair'], ['head', 'Head'], ['asaro', 'Asaro head'], ['eye', 'Eyes'], ['nose', 'Nose'], ['ear', 'Ears'], ['mouth', 'Mouth'], ['torso', 'Torso'], ['body', 'Body'], ['hand', 'Hand'], ['foot', 'Foot'], ['animal', 'Animals'], ['items', 'Items'], ['light', 'Light'], ['colour', 'Colour'], ['composition', 'Composition']];
  const FACE = ['type', 'hair', 'eyeStyle', 'eyeAct', 'browStyle', 'stance', 'gazeX', 'gazeY', 'open', 'mouthStyle', 'expr'];
  const EYE_SHAPE = ['eyeWide', 'eyeTilt', 'irisSize', 'lashLen', 'lashCurl'];
  const EAR = ['earStyle', 'earSize', 'earOut', 'earTilt', 'earLobe', 'earTip', 'earRim'];
  const NOSE_SHAPE = ['noseStyle', 'noseLong', 'noseOut', 'noseWide', 'noseAnime'];
  const MOUTH = ['mouthWide', 'lipUpper', 'lipLower', 'mouthBow', 'mouthCorner', 'mouthOpen'];
  // further reading shown at the bottom of each guide: links found while building it
  const SOURCES = {
    colour: [
      ['Clip Studio: color theory for digital artists', 'https://clipstudio.net/how-to-draw/archives/161372'],
      ['Proko: color theory basics for digital painters', 'https://www.proko.com/course-lesson/color-theory-basics-for-digital-painters/notes'],
      ['Wacom: the nuts and bolts of color theory', 'https://community.wacom.com/en-us/the-nuts-and-bolts-of-color-theory-part-1/'],
    ],
    composition: [
      ['Don Corgi: art composition for beginners', 'https://doncorgi.com/blog/art-composition-for-beginners/'],
      ['Don Corgi: thumbnail sketches', 'https://doncorgi.com/blog/thumbnail-sketch/'],
      ['Tuts+: rules of composition', 'https://design.tutsplus.com/articles/rules-of-composition--cms-93912'],
    ],
    cloth: [
      ['Pluralsight: the 6 fold types for drawing clothing', 'https://www.pluralsight.com/blog/creative-professional/the-6-fold-types-every-illustrator-should-know-for-drawing-clothing'],
      ['Proko: pipe folds and diaper folds', 'https://www.proko.com/course-lesson/intro-to-pipe-folds-and-diaper-folds'],
      ['Proko: spiral folds', 'https://www.proko.com/lesson/spiral-folds'],
      ['Proko: drawing the folds on figures', 'https://www.proko.com/course-lesson/drawing-the-folds-on-figures'],
    ],
    hair: [
      ['Drawabox lesson 2: organic arrows', 'https://drawabox.com/lesson/2/organicarrows'],
      ['Clip Studio: how to draw hair', 'https://www.clipstudio.net/how-to-draw/archives/159719'],
      ['Tuts+: how to draw hair step by step', 'https://design.tutsplus.com/tutorials/how-to-draw-hair-step-by-step--cms-28970'],
      ['Proko: how to draw hair', 'https://proko.com/course-lesson/how-to-draw-hair/notes'],
      ['The Drawing Source: how to draw hair', 'https://thedrawingsource.com/how-to-draw-hair.html'],
    ],
    nose: [
      ['Proko: how to draw a nose, anatomy and structure', 'https://www.proko.com/course-lesson/how-to-draw-a-nose-anatomy-and-structure'],
    ],
    organic: [
      ['Alex Kincaid: how to draw leaves step by step', 'https://alex-kincaid-art.squarespace.com/blog/how-to-draw-leaves-step-by-step'],
      ['Alex Kincaid: disc-shaped flowers in perspective', 'https://alex-kincaid-art.squarespace.com/blog/drawing-disc-shaped-flowers-in-perspective'],
      ['Tuts+: how to draw flowers', 'https://design.tutsplus.com/tutorials/how-to-draw-flowers--cms-26762'],
      ['Tuts+: how to draw a leaf', 'https://design.tutsplus.com/tutorials/how-to-draw-a-leaf-step-by-step--cms-29685'],
      ['Tuts+: mushrooms with ink liners', 'https://design.tutsplus.com/tutorials/how-to-draw-mushrooms-with-ink-liners--cms-28574'],
      ['Clip Studio: how to draw flowers', 'https://tips.clip-studio.com/en-us/articles/6343'],
      ['Drawabox lesson 2: contour lines and organic forms', 'https://drawabox.com/lesson/2'],
    ],
    perspective: [
      ['Drawabox: 1, 2 and 3 point perspective', 'https://drawabox.com/lesson/1/8'],
      ['Drawabox: rotated boxes', 'https://drawabox.com/lesson/1/rotatedboxes'],
      ['Proko: how to draw cylinders and ellipses', 'https://proko.com/course-lesson/how-to-draw-cylinders-and-ellipses'],
      ['Eyes Training: guide to drawing spheres', 'https://eyes.training/guide-to-drawing-spheres/'],
      ['Drawabox: ellipses and the minor axis', 'https://www.drawabox.com/lesson/1/5'],
      ['Drawabox: 250 box challenge', 'https://drawabox.com/lesson/250boxes/3'],
      ['Proko: measure depth, keep track of space', 'https://www.proko.com/course-lesson/measure-depth-keep-track-of-imaginary-space'],
      ['Proko: depth with diagonal vanishing points', 'https://www.proko.com/course-lesson/measure-depth-with-diagonal-vanishing-points'],
      ['Tuts+: introduction to perspective', 'https://design.tutsplus.com/articles/technical-drawing-for-beginners-an-introduction-to-perspective--vector-21707'],
    ],
    head: [
      ['Proko: draw the head from any angle', 'https://proko.com/course-lesson/how-to-draw-the-head-from-any-angle'],
      ['Fine Art Tutorials: Loomis method', 'https://finearttutorials.com/guide/loomis-method/'],
      ['Proko: planes and forms of the head', 'https://www.proko.com/course-lesson/planes-and-forms-of-the-head/'],
      ['Asaro-head 3D model by ivan4akir (CC BY 4.0), measured for Asaro mode', 'https://sketchfab.com/3d-models/asaro-head-27a3328095ca412eaa5dde8a5da9ff3b'],
      ['John Asaro: planes of the head (Mark Hill class)', 'https://www.skillshare.com/en/classes/drawing-the-skull-and-planes-of-the-head/1072803000'],
      ['Tuts+: anime heads and faces', 'https://design.tutsplus.com/tutorials/how-to-draw-anime-heads-and-faces--cms-31884'],
      ['AnimeOutline: anime heads in different styles', 'https://animeoutline.com/how-to-draw-different-styles-of-anime-heads-faces'],
      ['Domestika: anime face proportions', 'https://www.domestika.org/en/blog/8861-anime-tutorial-face-proportions-for-beginners'],
      ['Easy Drawing Guides: anime head, front view', 'https://easydrawingguides.com/how-to-draw-an-anime-head-and-face-in-front-view/'],
      ['Art in Context: anime faces and heads', 'https://artincontext.org/how-to-draw-anime-faces-and-heads/'],
    ],
    eye: [
      ['Proko: eye anatomy and structure', 'https://www.proko.com/course-lesson/how-to-draw-eyes-anatomy-and-structure/'],
      ['Wacom: how to draw eyes', 'https://www.wacom.com/discover/draw/how-to-draw-eyes'],
      ['Tuts+: a realistic eye', 'https://design.tutsplus.com/tutorials/how-to-draw-a-realistic-eye--cms-27913'],
      ['The Drawing Source: eyelashes', 'https://thedrawingsource.com/how-to-draw-eyelashes.html'],
      ['RapidFireArt: eyelashes', 'https://rapidfireart.com/2016/11/30/how-to-draw-eyelashes/'],
      ['AnimeOutline: anime eyes', 'https://www.animeoutline.com/how-to-draw-anime-eyes/'],
      ['Easy Drawing Guides: anime and manga eyes', 'https://easydrawingguides.com/how-to-draw-anime-and-manga-eyes/'],
      ['Artlex: anime eyes', 'https://www.artlex.com/art-tutorials/how-to-draw-anime-eyes/'],
      ['Udemy: anime eyes in 9 steps', 'https://blog.udemy.com/learn-how-to-draw-anime-eyes-in-9-simple-steps/'],
    ],
    ear: [
      ['Proko: ear anatomy and structure', 'https://proko.com/course-lesson/how-to-draw-ears-anatomy-and-structure/notes'],
      ['Clip Studio: guide to drawing ears', 'https://clipstudio.net/how-to-draw/archives/160418'],
      ['Adobe: how to draw ears', 'https://www.adobe.com/creativecloud/illustration/discover/how-to-draw-ears.html'],
      ['AnimeOutline: anime and manga ears', 'https://www.animeoutline.com/how-to-draw-anime-and-manga-ears/'],
      ['Easy Drawing Guides: anime ears', 'https://easydrawingguides.com/how-to-draw-anime-ears/'],
      ['DragoArt: anime and manga ears', 'https://dragoart.com/tut/how-to-draw-anime-ears-draw-manga-ears-13532'],
    ],
    mouth: [
      ['Proko: lip anatomy and structure', 'https://www.proko.com/course-lesson/how-to-draw-lips-anatomy-and-structure'],
      ['Proko: lips step by step', 'https://www.proko.com/course-lesson/how-to-draw-lips-step-by-step'],
      ['The Drawing Source: lips step by step', 'https://thedrawingsource.com/draw-lips-step-by-step.html'],
      ['Easy Drawing Guides: teeth and lips', 'https://easydrawingguides.com/how-to-draw-teeth-and-lips/'],
      ['AnimeOutline: anime mouths', 'https://www.animeoutline.com/how-to-draw-anime-mouths-tutorial/'],
      ['Clip Studio: mouth and lips', 'https://clipstudio.net/how-to-draw/archives/161618'],
      ['Easy Drawing Guides: anime mouth expressions', 'https://easydrawingguides.com/how-to-draw-anime-mouth-expressions-and-lips/'],
    ],
    torso: [
      ['Quickposes: timed pose photos for practice', 'https://quickposes.com/'],
      ['Skillshare: construction of the body parts', 'https://www.skillshare.com/en/classes/beginner-figure-drawing-fundamentals-construction-of-the-body-parts/1017363198'],
    ],
    body: [
      ['Quickposes: timed pose photos for practice', 'https://quickposes.com/'],
      ['Proko: how to draw gesture', 'https://www.proko.com/course-lesson/how-to-draw-gesture'],
      ['Creative Bloq: gesture drawing', 'https://www.creativebloq.com/art/traditional-art/gesture-drawing'],
      ['Udemy: beginner figure drawing', 'https://www.udemy.com/course/beginner-figure-drawing-course/'],
      ['PoseMy.Art: 3D pose reference', 'https://posemy.art/'],
      ['CMU motion capture database (source of the action poses; funded by NSF EIA-0196217)', 'http://mocap.cs.cmu.edu/'],
    ],
    hand: [
      ['Tuts+: human anatomy, hands', 'https://design.tutsplus.com/tutorials/human-anatomy-fundamentals-how-to-draw-hands--cms-21440'],
      ['Proko: hand construction', 'https://www.proko.com/course-lesson/hand-construction-2'],
      ['RapidFireArt: hand construction', 'https://rapidfireart.com/2015/08/'],
    ],
    foot: [
      ['Tuts+: human anatomy, feet', 'https://design.tutsplus.com/tutorials/human-anatomy-fundamentals-how-to-draw-feet--cms-21733'],
      ['Proko: how to draw feet', 'https://www.proko.com/course-lesson/how-to-draw-feet/notes'],
      ['Creative Bloq: how to draw feet', 'https://www.creativebloq.com/illustration/how-draw-feet-61620980'],
    ],
    animal: [
      ['Preston Blair on Wikipedia: the animator behind the method (his book "Cartoon Animation", Walter Foster)', 'https://en.wikipedia.org/wiki/Preston_Blair'],
      ['Wikipedia: line of action', 'https://en.wikipedia.org/wiki/Line_of_action'],
    ],
    light: [
      ['Udemy: shading course', 'https://www.udemy.com/course/asfd-shading/'],
    ],
  };
  SOURCES.asaro = [
    ['Asaro-head 3D model by ivan4akir (CC BY 4.0): the shape and every measurement', 'https://sketchfab.com/3d-models/asaro-head-27a3328095ca412eaa5dde8a5da9ff3b'],
    ['Mark Hill: Drawing the Skull and Planes of the Head (Skillshare)', 'https://www.skillshare.com/en/classes/drawing-the-skull-and-planes-of-the-head/1072803000'],
    ['Sharpened Artist: Planes and Head Construction (ball, middle line, brow line, cut sides)', 'https://sharpenedartist.com/cpblog/portraitseriesl3'],
    ['Art Atelier: Loomis vs Reilly vs Asaro (planes and light)', 'https://artatelier.app/learn/loomis-vs-reilly-vs-asaro/'],
    ['Buesken Art: The Asaro Head (two values, then three)', 'https://bueskenart.com/asaro-head/'],
  ];
  // per page: hint, then control groups as [title, ids]
  const CONFIG = {
    colour: ['Press Play to be taught step by step.', [['Lesson', ['lesson', 'reset']], ['Colour', ['hue', 'sat', 'val', 'warm', 'scheme', 'grey']], ['View', ['save']]]],
    composition: ['Press Play to be taught step by step.', [['Lesson', ['lesson', 'reset']], ['Arrange', ['across', 'horizon', 'size']], ['Show', ['grid', 'squint']], ['View', ['save']]]],
    cloth: ['Drag to turn the cloth. Press Play to be taught step by step.', [['Lesson', ['lesson', 'folds', 'depth', 'bend', 'reset']], ['View', ['turn', 'tilt', 'save']], ['Perspective', ['pbox', 'vps', 'lens', 'pull']], ['Show', ['helpers', 'contours', 'shade']], ['Light', ['lightAround', 'lightUp', 'values']]]],
    hair: ['Drag to turn. Press Play to be taught step by step.', [['Lesson', ['lesson', 'length', 'wave', 'twist', 'count', 'reset']], ['View', ['turn', 'tilt', 'save']], ['Perspective', ['pbox', 'vps', 'lens', 'pull']], ['Show', ['helpers', 'contours', 'shade']], ['Light', ['lightAround', 'lightUp', 'values']]]],
    nose: ['Drag to turn and tip the head. Press Play to be taught step by step. Your head uses these nose settings.', [['Nose', [...NOSE_SHAPE, 'reset']], ['Angle', ['turn', 'tilt', 'save']], ['Perspective', ['pbox', 'vps', 'placing', 'lens', 'pull']], ['Show', ['block', 'spine', 'balls', 'contours', 'shade']], ['Light', ['lightAround', 'lightUp', 'values']]]],
    organic: ['Drag to turn the form. Press Play to be taught step by step.', [['Lesson', ['lesson', 'bend', 'wave', 'twist', 'fold', 'count', 'capTip', 'capSide', 'reset']], ['View', ['turn', 'tilt', 'save']], ['Perspective', ['pbox', 'vps', 'placing', 'lens', 'pull']], ['Show', ['spine', 'contours', 'through', 'shade']], ['Light', ['lightAround', 'lightUp', 'values']]]],
    perspective: ['Press Play to be taught step by step. Click a box to select it; drag boxes in your composition; drag to roll the round forms (12 to 14), Shift+drag to move the camera.', [['Lesson', ['lesson', 'turn', 'tilt', 'pair', 'slide', 'add', 'stack', 'remove', 'reset']], ['Light', ['shade', 'outline', 'lightAround', 'lightUp', 'values']], ['Camera', ['dragMode', 'orbit', 'pitch', 'eye', 'fov', 'out']], ['Show', ['axesShow', 'ellipses', 'planes', 'vps', 'deep', 'guides', 'hidden', 'grid', 'cone', 'save']]]],
    head: ['Drag the head, or use the sliders.', [['Angle', ['yaw', 'up', 'roll', 'body', 'angleLock', 'lens']], ['Reference image', ['refFile', 'refSize', 'refOpacity', 'refMode', 'refFlip', 'refCentre', 'refPng', 'refRemove', 'refX', 'refY']], ['Light', ['lightAround', 'lightUp', 'values']], ['Face and hair', ['lookAt', ...FACE, 'chinH', 'chinPt', 'jawW', 'cheekRound']], ['Eye shape', EYE_SHAPE], ['Nose shape', NOSE_SHAPE], ['Ear shape', [...EAR, 'earUp', 'earFwd']], ['Mouth shape', MOUTH], ['View', ['reset']], ['Save', ['save', 'oraHead', 'oraSize', 'oraWhite', 'saveOra']]]],
    ear: ['Drag to turn the view. Your head uses these ear settings.', [['Ear shape', EAR], ['Angle', ['viewTurn', 'viewUp', 'viewTilt']], ['Light', ['lightAround', 'lightUp', 'values']], ['View', ['reset', 'save']]]],
    mouth: ['Drag to turn the view. Your head uses these mouth settings.', [['Mouth', ['type', 'expr', 'mouthStyle']], ['Mouth shape', MOUTH], ['Angle', ['viewTurn', 'viewUp', 'viewTilt']], ['View', ['reset', 'save']]]],
    eye: ['Drag the iris to change where the eye looks; drag anywhere else to turn the view. Your head uses these eye settings.', [['Eye', ['type', 'eyeStyle', 'eyeAct', 'open', 'gazeX', 'gazeY', 'browStyle', 'stance']], ['Eye shape', EYE_SHAPE], ['Angle', ['viewTurn', 'viewUp', 'viewTilt']], ['View', ['both', 'reset', 'save']]]],
    torso: ['Drag to turn the torso; drag up or down to move eye height.', [['Torso', ['body', 'bend', 'lean', 'eye', 'lens']], ['Head angle', ['lock', 'yaw', 'up', 'roll']], ['Face and hair', FACE], ['Eye shape', EYE_SHAPE], ['Nose shape', NOSE_SHAPE], ['Ear shape', EAR], ['Mouth shape', MOUTH], ['Light', ['lightAround', 'lightUp', 'values']], ['View', ['reset', 'save']]]],
    body: ['Drag a dot to pose; drag empty space to turn the view.', [['View', ['mode', 'yaw', 'pitch', 'lens', 'reset']], ['Save', ['save', 'oraHead', 'oraSize', 'oraWhite', 'saveOra']], ['Pose', ['[data-pose]', 'chestTwist', 'hipTwist', 'chestTilt', 'hipTilt']], ['Light', ['lightAround', 'lightUp', 'values']]]],
    hand: ['Drag to turn the hand.', [['View', ['yaw', 'pitch', 'roll', 'lens', 'left', 'reset']], ['Save', ['save', 'oraHead', 'oraSize', 'oraWhite', 'saveOra']], ['Pose', ['[data-pose]', 'f0', 'f1', 'f2', 'f3', 'f4', 'spread']], ['Light', ['lightAround', 'lightUp', 'values']]]],
    foot: ['Drag to turn the foot.', [['View', ['yaw', 'pitch', 'roll', 'bend', 'lens', 'left', 'reset', 'save']], ['Light', ['lightAround', 'lightUp', 'values']]]],
    animal: ['Drag to turn and tip the animal. Press Play to be taught step by step.', [['Animal', ['preset', 'cute', 'reset']], ['Snout', ['snoutShape', 'snoutLong', 'snoutWide', 'teeth']], ['Ears', ['earType', 'earSize']], ['Eyes', ['eyeSize', 'eyeApart']], ['Body', ['legs', 'bend', 'tailType']], ['Line of action', ['curve', 'curveKind', 'lean']], ['Angle', ['turn', 'tilt']], ['Perspective', ['pbox', 'pparts', 'vps', 'vpParts', 'partList', 'onlyBoxes', 'horizon', 'lens', 'pull']], ['Show', ['construct', 'centre', 'eyeline', 'place', 'bodyOn', 'loa', 'contours', 'through', 'shade']], ['Light', ['lightAround', 'lightUp', 'values']], ['Save', ['save', 'oraHead', 'oraSize', 'oraWhite', 'saveOra']]]],
    light: ['Light and shadow on simple forms.', [['Form', ['form', 'turn', 'tip', 'tilt', 'upright']], ['Light', ['around', 'height', 'steps']], ['View', ['eye', 'lens', 'lines', 'axes', 'arrow', 'save']]]],
  };
  CONFIG.asaro = ['Drag the head, or use the sliders. This is the Asaro head, built from flat planes.', [['Angle', ['yaw', 'up', 'roll', 'body']], ['Light', ['lightAround', 'lightUp', 'values']], ['Eyes and brows', ['open', 'gazeX', 'gazeY', 'browLift']], ['Mouth', ['mouthCorner']], ['View', ['reset', 'save']]]];
  // the animal and item pages are not called -guide: one page of animals, one of things
  const FILE = { animal: 'animals.html', items: 'items.html' }, fileOf = id => FILE[id] || id + '-guide.html';
  const page = PAGES.map(p => p[0]).find(p => location.pathname.endsWith('/' + fileOf(p)));
  if (!page) return;
  const [hint, groups] = CONFIG[page];
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const cv = document.getElementById('c');
  const old = [...document.body.children].filter(n => !['SCRIPT', 'STYLE', 'META', 'TITLE', 'LINK'].includes(n.tagName));

  // header
  const nav = el('nav', {}, el('a', { href: 'index.html', textContent: 'Home' }), el('a', { href: 'learn.html', textContent: 'Learn' }));
  for (const [id, name] of PAGES) {
    const link = el('a', { href: fileOf(id), textContent: name });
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
  // Show groups look like the head's Show / hide list: two columns, each toggle in its own colour
  const TINT = { helpers: '#2b8a3e', contours: '#1098ad', shade: '#5f3dc4', through: '#c92a2a', spine: '#e8590c', axesShow: '#7048e8', ellipses: '#1864ab', planes: '#a61e4d', vps: '#0b7285', deep: '#862e9c', guides: '#2b8a3e', hidden: '#868e96', grid: '#e67700', cone: '#c2255c', block: '#e8590c', balls: '#1864ab', squint: '#5f3dc4', centre: '#2b8a3e', eyeline: '#d6336c', place: '#7048e8', bodyOn: '#e67700', loa: '#1971c2', outline: '#1098ad', values: '#5f3dc4' };
  const PALETTE = ['#1098ad', '#c92a2a', '#2b8a3e', '#7048e8', '#e8590c', '#1864ab', '#a61e4d', '#e67700'];
  for (const box of aside.querySelectorAll('details.group')) {
    if (box.firstChild.textContent !== 'Show') continue;
    const grid = el('div', { className: 'shows' });
    [...box.querySelectorAll('label')].filter(l => l.querySelector('input[type=checkbox]')).forEach((l, i) => {
      l.style.color = TINT[l.querySelector('input').id] || PALETTE[i % PALETTE.length];
      grid.append(l);
    });
    box.append(grid);
  }
  // store the view angle, turn away to explore, come back to the reference
  const VIEW = {
    perspective: ['turn', 'tilt', 'orbit', 'pitch', 'eye', 'fov'], organic: ['turn', 'tilt'], cloth: ['turn', 'tilt'], hair: ['turn', 'tilt'], nose: ['turn', 'tilt'],
    head: ['yaw', 'up', 'roll', 'body'], asaro: ['yaw', 'up', 'roll', 'body'], ear: ['viewTurn', 'viewUp', 'viewTilt'], mouth: ['viewTurn', 'viewUp', 'viewTilt'], eye: ['viewTurn', 'viewUp', 'viewTilt'],
    torso: ['body', 'bend', 'lean', 'eye', 'yaw', 'up', 'roll'], body: ['yaw', 'pitch'], animal: ['turn', 'tilt'], hand: ['yaw', 'pitch', 'roll'], foot: ['yaw', 'pitch', 'roll'], light: ['turn', 'tip', 'tilt'],
  }[page];
  if (VIEW) {
    const ids = () => VIEW.filter(id => document.getElementById(id));   // the page is not attached yet
    let saved = null;
    const store = el('button', { type: 'button', textContent: 'Store this view', title: 'Remember the current angle' });
    const back = el('button', { type: 'button', textContent: 'Back to stored view', title: 'Return to the angle you stored', disabled: true });
    store.onclick = () => { saved = ids().map(id => document.getElementById(id).value); back.disabled = false; store.textContent = 'View stored ✓'; setTimeout(() => store.textContent = 'Store this view', 1200); };
    back.onclick = () => ids().forEach((id, i) => { const n = document.getElementById(id); n.value = saved[i]; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); });
    const home = [...aside.children].find(d => VIEW.some(id => d.querySelector('#' + id))) || aside.firstChild;
    home.append(el('div', { className: 'viewkeep' }, store, back));
  }
  const parts = document.getElementById('parts');
  if (parts) aside.append(el('details', { className: 'group', open: true }, el('summary', { textContent: 'Show / hide' }), parts));

  // what is left on the page: practice bars go above the preview, explanations below it
  const main = el('main', {}, el('p', { className: 'hint', textContent: hint }));
  const rest = old.filter(n => n !== cv && n.tagName !== 'H3' && !aside.contains(n) && !header.contains(n));
  const bar = n => n.querySelector('#build, #start');
  for (const n of rest.filter(bar)) { n.removeAttribute('style'); n.className = 'card'; main.append(n); }
  // settings come along on these buttons: see store.js
  const go = { head: [['eye', 'Build the eyes →'], ['nose', 'Build the nose →'], ['ear', 'Build the ears →'], ['mouth', 'Build the mouth →'], ['torso', 'Continue on the torso with this head →']], eye: [['head', '← Back to the head with these eyes']], ear: [['head', '← Back to the head with these ears']], nose: [['head', '← Back to the head with this nose']], mouth: [['head', '← Back to the head with this mouth']] }[page];
  if (go) main.append(el('div', { className: 'go' }, ...go.map(([to, text]) => el('a', { className: 'button', href: to + '-guide.html', textContent: text }))));
  main.append(el('div', { className: 'stage' }, cv));
  const text = rest.filter(n => !bar(n) && n.tagName !== 'DIV');
  if (text.length) main.append(el('div', { className: 'card' }, ...text));
  for (const n of rest) if (n.tagName === 'DIV' && !bar(n)) {
    if (n.querySelector('input, select, button')) console.error('layout: control left outside the groups: ' + n.textContent.trim().slice(0, 60));
    n.remove();
  }
  old.filter(n => n.tagName === 'H3').forEach(n => n.remove());

  if (page === 'head' || page === 'torso' || page === 'asaro') document.body.classList.add('zoomable');
  document.body.prepend(header, el('div', { className: 'layout' }, aside, main));
  document.body.append(zoomBox);
  main.append(el('div', { className: 'card' }, el('b', { textContent: 'Learn more' }),
    el('ul', {}, ...SOURCES[page].map(([name, href]) => el('li', {}, el('a', { href, textContent: name, target: '_blank', rel: 'noopener' }))))));
  wirePan(cv.parentElement);
  // after the page's own handlers (and after a stored value is restored)
  for (const type of ['input', 'click']) addEventListener(type, () => setTimeout(() => applyZoom()), true);
  addEventListener('load', () => applyZoom());
  addEventListener('resize', () => applyZoom(true));
})();
