# Animal definitions

One file per animal. Each file registers its definition in the shared register `window.ANIMALS`, and `animals.html` loads the files with script tags and builds its dropdown from the register. They are `.js` files and not `.json` on purpose: `fetch()` of a local file is blocked on `file://`, and the project must work when you open `index.html` straight from disk.

To add an animal: make `animals/<id>.js`, add one `<script src="animals/<id>.js"></script>` line to `animals.html` before `animal.js`, and it shows up in the dropdown. The order of the script tags is the order of the dropdown.

## Format

```js
(window.ANIMALS ||= {}).cat = { name: 'Cat', params: { /* ... */ } };   // a standard animal
(window.ANIMALS ||= {}).bug = { name: 'Bug', parts: [ /* ... */ ] };    // any list of parts
```

### `params`: a standard animal

A head ball with a snout, ears, eyes and a tail, and a pear (two legs) or a barrel (four legs) for the body. The values move the sliders of the same name; the line of action, sweetness, steps and construction lines all belong to this kind.

| key | values |
| --- | --- |
| `snoutShape` | `ball`, `cylinder`, `cone` |
| `snoutLong`, `snoutWide` | 30 to 180, 60 to 150 (percent) |
| `earType` | `pointed`, `round`, `long`, `hanging` |
| `earSize`, `eyeSize`, `eyeApart` | percent (50 to 160, 60 to 160, 60 to 150) |
| `tailType` | `none`, `puff`, `stub`, `long`, `bushy` |
| `teeth` | `none`, `buck` |

### `parts`: a list of parts

For animals that are not a head and a body (insects, say). Each part is `{ id, shape, size, at, rotate, parent, attach, colour }`:

- `shape: 'ellipsoid'` with `size: [rx, ry, rz]` (its radii), or `shape: 'tube'` with `size: [length, radius]` (a round-ended cylinder along its own +y).
- A part has its own frame: x right, y up, z forward (for a tube, up is its length). `rotate: [rx, ry, rz]` turns that frame, in degrees, about x, then y, then z.
- No `parent`: `at: [x, y, z]` puts the part in the animal's space (y up, the head side is +z).
- With `parent` (the `id` of an earlier part): `attach: [x, y, z]` says where on the parent this part is fixed, in the parent's frame and in its size. On an ellipsoid `[0, 0, 1]` is the front pole; on a tube `y` runs from 0 to 1 along its length, and `x` and `z` count radii. The child's frame starts as its parent's, so a leg fixed to a body follows when the body is turned.
- `colour` is optional (`[r, g, b]`). The animal is scaled to fill the page.
- `label` and `group` are optional. The list of parts (which parts show their vanishing points) is built from the parts of the chosen animal: `label` is the name in the list (default: the `id` with a capital), and parts with the same `group` get one quick-pick button, for example `group: 'Front left leg'` on its upper leg, lower leg and foot. Standard animals name their parts themselves (with the Joint bend slider above 0 the upper and lower part of a leg are separate forms; at 0 they are two halves of one): head, snout, ears, body, neck, tail, and for each leg its upper and lower half and its foot (on two legs also arms and hands).

```js
(window.ANIMALS ||= {}).bug = { name: 'Bug', parts: [
  { id: 'body', shape: 'ellipsoid', size: [1, 0.8, 1.6], at: [0, 1, 0] },
  { id: 'head', shape: 'ellipsoid', size: [0.6, 0.6, 0.6], parent: 'body', attach: [0, 0.2, 1.1] },
  { id: 'leg', shape: 'tube', size: [1.4, 0.08], parent: 'body', attach: [0.9, -0.3, 0], rotate: [0, 0, -120] },
] };
```
