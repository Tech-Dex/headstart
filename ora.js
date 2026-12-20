// OpenRaster (.ora) writer: a layered image that Krita, PhotoCraft, MyPaint and GIMP can open. No dependencies.
// An .ora is a zip: "mimetype" first and stored, stack.xml (the layers, top first), data/*.png, mergedimage.png, Thumbnails/thumbnail.png.
// Use: ORA.build({ width, height, layers: [{ name, canvas, visible, opacity }, { name, children: [...] }] }).then(blob => ...)
// layers (and the children of a group) are listed bottom first, as they are painted. Every layer canvas is width x height.
const ORA = (() => {
  const TABLE = [...Array(256).keys()].map(n => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = bytes => { let c = 0xFFFFFFFF; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const text = s => new TextEncoder().encode(s);
  const le = (n, size) => Uint8Array.from({ length: size }, (_, i) => Math.floor(n / 2 ** (8 * i)) & 255);
  const join = parts => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };

  // a zip with every file stored (no compression). files: [{ name, data: Uint8Array }]
  function zip(files) {
    const DATE = 33, TIME = 0, local = [], central = [];                       // 1980-01-01 00:00: the same bytes every time
    let at = 0;
    for (const { name, data } of files) {
      const n = text(name), crc = crc32(data);
      const head = join([le(0x04034b50, 4), le(20, 2), le(0x0800, 2), le(0, 2), le(TIME, 2), le(DATE, 2), le(crc, 4), le(data.length, 4), le(data.length, 4), le(n.length, 2), le(0, 2), n]);
      central.push(join([le(0x02014b50, 4), le(20, 2), le(20, 2), le(0x0800, 2), le(0, 2), le(TIME, 2), le(DATE, 2), le(crc, 4), le(data.length, 4), le(data.length, 4), le(n.length, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(at, 4), n]));
      local.push(head, data);
      at += head.length + data.length;
    }
    const dir = join(central);
    return join([...local, dir, le(0x06054b50, 4), le(0, 2), le(0, 2), le(files.length, 2), le(files.length, 2), le(dir.length, 4), le(at, 4), le(0, 2)]);
  }

  const png = canvas => new Promise((ok, fail) => canvas.toBlob(b => b ? b.arrayBuffer().then(a => ok(new Uint8Array(a))) : fail(new Error('no PNG')), 'image/png'));
  const escape = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

  // items are layers { name, canvas, visible, opacity, selected } or groups { name, children: [items], visible, opacity }, all bottom first
  const flatten = (items, to, alpha) => { for (const it of items) { if (it.visible === false) continue; const a = alpha * (it.opacity ?? 1); if (it.children) flatten(it.children, to, a); else { to.globalAlpha = a; to.drawImage(it.canvas, 0, 0); } } to.globalAlpha = 1; };

  // PhotoCraft's OpenRaster reader (crates/io/src/ora.rs) decodes every <layer> PNG and charges w x h x 8 bytes (RGBA16) against
  // a 1 GiB budget, counting a PNG once per layer that uses it. Save ORA stays under CAP_BYTES, 900 MiB, to keep a margin.
  const DECODED_PER_PIXEL = 8, CAP_BYTES = 900 * 2 ** 20;
  // the smallest rectangle holding every pixel with alpha > 0 ({ x, y, w, h }), or null when the canvas is empty
  const contentBox = c => {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w * 4 + 3; x < w; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };

  // layers: the items above; ppi: pixels per inch, written as xres and yres; merged: a canvas for mergedimage.png (left out: the layers laid on top of each other with their opacity)
  async function build({ width, height, ppi, layers, merged }) {
    const files = [{ name: 'mimetype', data: text('image/openraster') }];        // first, and not compressed
    let n = 0, charged = 0;                                                      // charged: the decoded size PhotoCraft will count (see DECODED_PER_PIXEL)
    const stored = new Map();                                                    // canvas -> { full, crop }: one PNG per canvas and mode, which every layer using it points to
    const place = async (canvas, full) => {                                      // the PNG of a layer: its whole canvas, or cropped to its pixels (x, y = where it starts)
      const cache = stored.get(canvas) ?? {}, key = full ? 'full' : 'crop';
      stored.set(canvas, cache);
      if (!cache[key]) {
        let src = canvas, x = 0, y = 0;
        if (!full) {
          const box = contentBox(canvas);
          src = Object.assign(document.createElement('canvas'), { width: box ? box.w : 1, height: box ? box.h : 1 });   // an empty layer is a 1x1 transparent PNG
          if (box) { src.getContext('2d').drawImage(canvas, -box.x, -box.y); x = box.x; y = box.y; }
        }
        const file = `data/layer${n++}.png`;
        files.push({ name: file, data: await png(src) });
        cache[key] = { file, x, y, w: src.width, h: src.height };
      }
      return cache[key];
    };
    const walk = async items => {                                                // the stack lists the top item first
      const xml = [];
      for (const it of items) {
        const common = `name="${escape(it.name)}" visibility="${it.visible === false ? 'hidden' : 'visible'}" opacity="${it.opacity ?? 1}"`;
        if (it.children) xml.push(`<stack ${common} x="0" y="0">\n${await walk(it.children)}\n</stack>`);
        else {
          const p = await place(it.canvas, !!it.full);
          charged += p.w * p.h * DECODED_PER_PIXEL;
          xml.push(`<layer ${common} src="${p.file}" x="${p.x}" y="${p.y}"${it.selected ? ' selected="true"' : ''} composite-op="svg:src-over"/>`);
        }
      }
      return xml.reverse().join('\n');
    };
    const body = await walk(layers);
    if (charged > CAP_BYTES) throw new Error(`ORA would decode to ${Math.round(charged / 2 ** 20)} MiB, over the ${CAP_BYTES / 2 ** 20} MiB limit`);
    files.splice(1, 0, { name: 'stack.xml', data: text(`<?xml version="1.0" encoding="UTF-8"?>\n<image version="0.0.3" w="${width}" h="${height}"${ppi ? ` xres="${ppi}" yres="${ppi}"` : ''}>\n<stack>\n${body}\n</stack>\n</image>\n`) });
    if (!merged) { merged = Object.assign(document.createElement('canvas'), { width, height }); flatten(layers, merged.getContext('2d'), 1); }
    files.push({ name: 'mergedimage.png', data: await png(merged) });
    const k = Math.min(1, 256 / width, 256 / height), thumb = document.createElement('canvas');
    thumb.width = Math.max(1, Math.round(width * k)); thumb.height = Math.max(1, Math.round(height * k));
    thumb.getContext('2d').drawImage(merged, 0, 0, thumb.width, thumb.height);
    files.push({ name: 'Thumbnails/thumbnail.png', data: await png(thumb) });
    return new Blob([zip(files)], { type: 'image/openraster' });
  }
  // ---- Save ORA for a page -------------------------------------------------------------
  // A page calls ORA.page() once with what it draws. This code adds the size and white-background controls and the
  // Save ORA (layers) button after the page's Save PNG button (ui.js moves them into the Save group), and writes the file.
  //   size: [width, height] of the page at 1x. file: the name, or a function returning it.
  //   snap(key, scale): a canvas of the page at that scale with one layer drawn (key = the page's own name for it).
  //   begin(scale) / end(): optional, around one export (for a page that draws straight at the big size).
  //   guides: the page's own layers for "5 Guides", bottom first. An item is one of:
  //     { name, key, opacity, keep }                 the page's layer `key`; left out when empty, unless keep
  //     { name, make: (scale, shot) => canvas, ... } a canvas made from others (shot(key) = the layer at this scale; null = left out)
  //   reference: optional, one item for a "6 Reference" group under everything (above Background), e.g. a picture the page draws under its drawing.
  //   max: the largest size this page can draw (1, 2 or 3; default 3). Larger sizes are shown disabled.
  //   The rest of the skeleton is the same on every page (the template): 2 Color, 3 Line art, 4 Sketch, 5 Guides with
  //   "My guide lines", and 6 Reference with "Paste references here". Empty layers are always kept. The drawing layers (draw: 2 Color,
  //   3 Line art, 4 Sketch) keep their full canvas; every other layer is cropped to its pixels (an empty one is a 1x1 PNG).
  //   Sizes whose expected decoded size would pass CAP_BYTES are disabled, and build() refuses to write a file over it.
  //   opacity and visible may be functions, read at export time. Opacity is the layer's, the canvas itself is at full strength.
  const pause = () => new Promise(done => setTimeout(done, 0));            // let the page breathe between the big steps
  const isEmpty = c => !new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer).some(v => v);
  // a copy of a canvas at a bigger size, smoothed. For pages that draw at their own size and scale each layer up.
  const upscale = (src, scale) => {
    const c = Object.assign(document.createElement('canvas'), { width: src.width * scale, height: src.height * scale }), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };
  // the template's groups, bottom first; the page's own layers go into 5 Guides
  const skeleton = spec => [
    ...(spec.reference ? [{ name: '6 Reference', children: [spec.reference] }] : []),
    // draw: a layer the user paints on, kept at full canvas size; the other empty layers are helpers and are written as 1x1
    { name: '2 Color', children: [{ name: 'Flat color', empty: true, draw: true }, { name: 'Shadows', empty: true, draw: true }] },
    { name: '3 Line art (use black)', children: [{ name: 'Lines', empty: true, draw: true }] },
    { name: '4 Sketch (use blue)', children: [{ name: 'Rough sketch', empty: true, draw: true, opacity: 0.4, selected: true }, { name: 'Clean sketch', empty: true, draw: true, opacity: 0.6 }] },     // Rough sketch is the selected layer
    { name: '5 Guides (hide when done)', children: [{ name: 'My guide lines', empty: true, opacity: 0.35 }, ...spec.guides] },
    { name: '6 Reference', children: [{ name: 'Paste references here', empty: true }] },
  ];
  async function exportPage(spec, scale, white) {
    const W = spec.size[0] * scale, H = spec.size[1] * scale, val = v => typeof v === 'function' ? v() : v;
    const blank = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
    const empties = blank(), taken = new Map();                                 // one empty canvas serves every empty layer (ora.js makes it into a PNG once)
    const shot = key => { if (!taken.has(key)) taken.set(key, spec.snap(key, scale)); return taken.get(key); };   // a layer is drawn once per export
    if (spec.begin) await spec.begin(scale);
    try {
      await pause();
      const walk = items => items.flatMap(item => {
        if (item.children) { const kids = walk(item.children); return kids.length ? [{ name: item.name, children: kids }] : []; }
        if (item.empty) return [{ name: item.name, canvas: empties, full: !!item.draw, opacity: val(item.opacity) ?? 1, visible: true, selected: !!item.selected }];
        const canvas = item.make ? item.make(scale, shot) : shot(item.key);
        if (!canvas || (!item.keep && isEmpty(canvas))) return [];
        return [{ name: item.name, canvas, opacity: val(item.opacity) ?? 1, visible: val(item.visible) ?? true }];
      });
      const layers = walk(skeleton(spec));
      if (white) {
        const paper = blank(), b = paper.getContext('2d');
        b.fillStyle = '#fff'; b.fillRect(0, 0, W, H);
        layers.unshift({ name: 'Background', canvas: paper, visible: true });
      }
      return await build({ width: W, height: H, ppi: 100 * scale, layers });
    } finally {
      if (spec.end) spec.end();
    }
  }
  function page(spec) {
    const [W, H] = spec.size, save = document.getElementById('save'), max = spec.max || 3;
    const leaves = items => items.reduce((n, it) => n + (it.children ? leaves(it.children) : 1), 0);
    // the expected decoded size, before anything is drawn: every layer counted at full canvas size (an upper bound: cropping only makes it smaller)
    const layerCount = leaves(skeleton(spec)) + 1;                                // + the optional white background
    const decoded = s => layerCount * (W * s) * (H * s) * DECODED_PER_PIXEL;
    const fits = s => decoded(s) <= CAP_BYTES;
    const top = Math.max(1, ...[1, 2, 3].filter(s => s <= max && fits(s)));       // the largest size allowed here
    const size = Object.assign(document.createElement('select'), { id: 'oraSize' });
    const why = s => s > max ? '' : !fits(s) ? `Too large to open in PhotoCraft: about ${Math.round(decoded(s) / 2 ** 20)} MiB decoded, the limit is ${CAP_BYTES / 2 ** 20} MiB` : '';
    size.innerHTML = [1, 2, 3].map(s => {
      const off = s > max || !fits(s), tip = why(s), label = s > max ? ' — not on this page yet' : off ? ' — too large for PhotoCraft' : '';
      return `<option value="${s}"${off ? ' disabled' : ''}${s === top ? ' selected' : ''}${tip ? ` title="${tip}"` : ''}>${s}× (${W * s} × ${H * s}, ${100 * s} ppi)${label}</option>`;
    }).join('');
    const note = document.createElement('small');
    const big = [1, 2, 3].filter(s => s <= max && !fits(s));
    note.textContent = (max < 3 ? ` ${max}× only on this page for now` : '') + (big.length ? ` ${big.map(s => s + '×').join(', ')} too large for PhotoCraft` : '');
    const white = Object.assign(document.createElement('input'), { id: 'oraWhite', type: 'checkbox' });
    const button = Object.assign(document.createElement('button'), { id: 'saveOra', textContent: 'Save ORA (layers)' });
    const sizeLabel = document.createElement('label'), whiteLabel = document.createElement('label');
    sizeLabel.append('Size of the ORA file ', size, note);
    if (top < 3) addEventListener('load', () => { size.value = String(top); });   // a size saved on another page can not be used here
    whiteLabel.append(white, ' White background layer');
    const head = Object.assign(document.createElement('div'), { id: 'oraHead', className: 'ora-head', textContent: 'Layered file (ORA)' });
    save.after(head, sizeLabel, whiteLabel, button);
    document.addEventListener('click', async e => {
      const b = e.target.closest?.('#saveOra');
      if (!b) return;
      const name = b.textContent;
      b.disabled = true; b.textContent = 'Saving…';
      try {
        const blob = await exportPage(spec, Math.min(+size.value || 1, top), white.checked), a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = typeof spec.file === 'function' ? spec.file() : spec.file;
        a.click();
        URL.revokeObjectURL(a.href);
      } catch (err) { alert(`Save ORA: ${err.message}`); }
      finally { b.disabled = false; b.textContent = name; }
    });
  }
  return { build, zip, crc32, page, upscale };
})();
