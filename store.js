// Small settings store: one object in localStorage. Every change is saved at once, and open pages follow along.
(() => {
  const KEY = 'headstart';
  // the head is the same head on the head and torso pages, so these settings are shared between them
  const HEAD = ['yaw', 'up', 'roll', 'body', 'open', 'gazeX', 'gazeY', 'expr', 'mouthStyle', 'type', 'stance', 'browStyle', 'hair', 'eyeStyle', 'eyeAct', 'lightAround', 'lightUp', 'values',
    'eyeWide', 'eyeTilt', 'irisSize', 'lashLen', 'lashCurl',
    'chinH', 'chinPt', 'jawW', 'cheekRound', 'earSize', 'earUp', 'earFwd', 'earOut', 'earTilt', 'earLobe', 'earTip', 'earRim', 'earStyle',
    'noseStyle', 'noseLong', 'noseOut', 'noseWide', 'noseAnime',
    'mouthWide', 'lipUpper', 'lipLower', 'mouthBow', 'mouthCorner', 'mouthOpen'];
  const page = (location.pathname.match(/(\w+)-guide|(animals|items)\.html/) || []).slice(1).find(Boolean);   // animals.html and items.html are not called -guide
  if (!page) return;
  const headPage = ['head', 'asaro', 'torso', 'eye', 'ear', 'mouth', 'nose'].includes(page);
  // head and torso also share what is shown or hidden; the Asaro page keeps its own show/hide state (its parts differ)
  const parts = id => (page === 'head' || page === 'torso') && id.startsWith('show-');
  const bucket = id => (headPage && HEAD.includes(id)) || parts(id) ? 'shared' : page;
  const controls = () => [...document.querySelectorAll('input[id]:not([type=file]), select[id]')];
  const get = el => el.type === 'checkbox' ? el.checked : el.value;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = state => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ } };
  const lesson = () => typeof before !== 'undefined' && before;     // head page: the lesson changes settings for a while
  const seen = {};                                                  // what this page last read or wrote

  // only write what changed HERE, so a page left open in another tab cannot overwrite newer settings
  function save(everything) {
    if (lesson()) return;
    const state = read();
    for (const el of controls()) {
      if (!everything && seen[el.id] === get(el)) continue;
      (state[bucket(el.id)] ||= {})[el.id] = seen[el.id] = get(el);
    }
    write(state);
  }
  let headAngle;                                                    // eye, ear and mouth pages: the head angle last copied
  function restore() {
    if (lesson()) return;
    const state = read();
    for (const el of controls()) {
      const value = state[bucket(el.id)]?.[el.id] ?? state[page]?.[el.id];
      if (value !== undefined) {
        if (el.type === 'checkbox') el.checked = value === true;
        else if (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === value)) el.value = value;
      }
      seen[el.id] = get(el);
    }
    // the eye page starts at the head's angle; turning the eye there never moves the head
    const shared = state.shared || {}, angle = [shared.yaw, shared.up, shared.roll].join();
    if (['eye', 'ear', 'mouth', 'nose'].includes(page) && shared.yaw !== undefined && angle !== headAngle) {
      headAngle = angle;
      if (page === 'nose') {                                          // no roll here, and its tilt counts downwards
        document.getElementById('turn').value = shared.yaw;
        document.getElementById('tilt').value = -(shared.up || 0);
      } else for (const [view, head] of [['viewTurn', 'yaw'], ['viewUp', 'up'], ['viewTilt', 'roll']])
        document.getElementById(view).value = shared[head];
    }
    // redraw once. A slider is used on purpose: the Head type menu would also reset the eye and mouth styles
    const slider = document.querySelector('input[type=range]:not([id^=light])');
    slider.dispatchEvent(new Event('input'));
    slider.dispatchEvent(new Event('change'));
  }

  // some browsers keep separate storage for each local file, so head <-> torso links also carry the head along
  const carried = new URLSearchParams(location.hash.slice(1)).get('head');
  if (carried) {
    try { const state = read(); state.shared = { ...state.shared, ...JSON.parse(carried) }; write(state); } catch { /* bad link */ }
    history.replaceState(null, '', location.pathname);
  }
  // a learning path link (#fresh&id=value): forget what this page remembered and start from the lesson's settings
  const lessonLink = new URLSearchParams(location.hash.slice(1));
  if (lessonLink.has('fresh')) {
    const state = read();
    delete state[page];
    if (headPage) delete state.shared;
    for (const [id, value] of lessonLink) {
      const el = document.getElementById(id);
      if (el?.matches('input, select')) (state[bucket(id)] ||= {})[id] = el.type === 'checkbox' ? value === '1' : value;
    }
    write(state);
    history.replaceState(null, '', location.pathname);
  }
  restore();
  if (lessonLink.has('lesson')) document.getElementById('lesson')?.dispatchEvent(new Event('change'));

  for (const type of ['input', 'change', 'click', 'pointerup', 'keyup', 'wheel'])
    addEventListener(type, e => { if (e.isTrusted || type === 'click') save(); });
  if (headPage) addEventListener('click', e => {
    const link = e.target.closest?.('a[href*="head-guide"], a[href*="asaro-guide"], a[href*="torso-guide"], a[href*="eye-guide"], a[href*="ear-guide"], a[href*="mouth-guide"], a[href*="nose-guide"]');
    if (!link) return;
    if (lesson()) stopBuilding();
    save(true);                                                       // "this head": send all of it
    link.href = link.getAttribute('href').split('#')[0] + '#head=' + encodeURIComponent(JSON.stringify(read().shared));
  }, true);
  addEventListener('pagehide', () => save());
  addEventListener('storage', e => { if (e.key === KEY) restore(); });               // changed in another tab
  addEventListener('pageshow', e => { if (e.persisted) restore(); });                // Back button
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') restore(); });
})();
