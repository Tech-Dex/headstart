# headstart: project notes for Claude

Interactive drawing guides (head, eyes, ears, nose, mouth, torso, body, hand, foot, hair, cloth folds, perspective, organic forms, light, colour, composition) that a learner can rotate and follow step by step. Plain HTML, CSS and JavaScript. No dependencies, no build step. Open `index.html` to run it.

- Repo: `Tech-Dex/headstart`, branch `master`, MIT licence. Live site: GitHub Pages. **A push to `master` publishes the site.**
- The README states the project is made by a drawing beginner with AI help and asks professional reviewers to open issues. Keep captions honest: a wrong line teaches the wrong thing.

## Working rules

- Do not commit or push unless asked. Confirm wording before anything public (issues, posts).
- Conventional Commits (`feat:`, `fix:`, `docs:`, `style:`, `chore:`). Use the repo's local git identity (noreply), not a global personal email.
- `.planning/` is local working notes and is gitignored. Never commit it.
- Every lesson that builds a form must teach the **middle plane and centre line first** and keep them visible, as the organic worm lesson does. Check each new or changed lesson's step list for it.
- Read real tutorials (Drawabox, Proko and others) before building a guide for a new topic. Each page lists its sources at the bottom (`SOURCES` in `ui.js`).
- **Never claim a line is parallel, converging or in a vanishing point unless it truly is.** Say what each drawn line is parallel to.
- Prefer extending an existing page over adding new files.

## Layout

| File | Role |
|---|---|
| `index.html`, `learn.html`, `resources.html` | Home, learning path, resources. Only `index.html` has the beginner/review footer notice. |
| `*-guide.html` | One page per guide. |
| `ui.js` | Builds the page layout by **moving existing controls** into groups (CONFIG per page), plus `SOURCES`. Control ids and events keep working. Head Angle group: `['yaw','up','roll','body','lens']`. |
| `store.js` | Remembers settings in `localStorage`; stores and restores a view. |
| `eyes.js`, `ears.js`, `noses.js`, `mouth.js` | Shared feature drawing used by head, torso and the feature guides, so a feature looks the same everywhere. |
| `asaro-guide.html`, `asaro.js`, `asaro-face.js`, `asaro-mesh.js` | The Asaro head page and its own code (see Asaro head). |
| `shade.js` | Light and shadow. |
| `ora.js` | OpenRaster (.ora) writer (store-only zip, no dependencies) and `ORA.page`, the shared Save ORA of animals, head, body and hand: size and white-background controls, the button. Layers are cropped to their pixels, except the drawing layers (2 Color, 3 Line art, 4 Sketch), which keep the full canvas; empty helper layers are 1x1. Sizes whose decoded size would pass 900 MiB (PhotoCraft reads at most 1 GiB) are disabled. A page only lists its layers (`key`, `opacity`, `make`) and `snap(key, scale)`, which draws one layer. Group names follow `templates/DrawingTemplate.pcraft`. The skeleton (2 Color, 3 Line art, 4 Sketch, 5 Guides with My guide lines, 6 Reference) is the same on every page; a page gives `guides`, an optional `reference` (bottom, above Background) and `max`. Animals draw at the big size (`begin`/`end` in `animal.js`, max 3); head, body and hand are `max: 1`, because `shade.js` depends on the canvas size. |
| `forms.js`, `surface.js`, `lessons.js`, `flat.js`, `gesture.js` | Shared 3D forms, surface drawing, the lesson runner (hair and cloth), flat helpers, body gesture poses (CMU mocap). |
| `style.css` | Shared look. |
| `HOW-TO-DRAW.md`, `templates/` | Written notes, drawing templates, brushes, warm-up sheet. |
| `media/` | Demo GIFs and logo. |

## head-guide.html (largest page, about 1200 lines)

- Math: `rot(p, yaw, up, roll)` = yaw about Y, then pitch about the view X axis, then roll. Drawing is **orthographic**: `flat` maps to `cx + R*x`, `cy - R*y` with `R = 340`, `cy = 480`. `shape()` remaps by head type. `ball(x, y) = [x, y, sqrt(1 - 0.5x^2 - y^2)]`. `face(x, y)` is a point on the face.
- Tutorial is the `STEPS` array plus the `step` index. Reference lines block is `before && step >= 3 && step < 14`. Step 5 lines stay (faded) through step 13. Eyebrows is step index 10. Step 12 is the mouth (rectangle, near and far corner, live measurements).
- The tutorial uses the user's selected type, mouth style and eye style (an anime type falls back to neutral until its own steps exist).
- Surface-bent construction: level lines on the face are parallel to the **blue brow ellipse** (`PARTS.brow`), upright lines are parallel to the **red centre line** (`PARTS.centre`). Eye squares follow the same rule. Eye arch rule: corners, peak (upper about 3/5, lower about 2/5 of the half-square), quarter points at 3/4 of peak height.
- Eye sockets (`eyes.js`): `SINK = 0.06` sets the eyeball and socket floor back. `eyeVisible()` follows the line of sight out of the head ellipsoid `0.5x^2 + y^2 + z^2 = 1` and requires the exit point inside the socket rim. `drawEye(..., { occlude: true })` cuts hidden points; lashes are exempt. Head and torso use it. `eye-guide.html` uses `- SINK` for centres but no occlusion.
- Vanishing-point overlay (`persp` toggle, `lens` slider, default 0 = off). Camera at distance `D` in R units: `VP = [cx - R*D*dx/dz, cy + R*D*dy/dz]`. Horizon `y = cy + R*D*ahead_y/ahead_z`, `ahead = rot([0,0,1], 0, up, 0)`. **Only real vanishing points, one line per axis (the centre line).** Axes with `|dz| < 0.08*|d|` (parallel to the picture) or a VP farther than 2.5 canvas widths get no lines. It is annotation only, since the drawing is orthographic.
- Save ORA (head, body, hand, animals): the reference image is its own layer in `6 Reference` (under `5 Guides`, from the original file, placed by `paintRef`), hidden when `refPng` is off. `only` and `LAYER_OF` pick which layer each part is drawn in.
- Reference image (head page only): file input `refFile`, kept as the original Blob in IndexedDB `headstart-ref` (not localStorage, no re-encode, PNG alpha stays). `drawRef()` runs last in `draw()` with `destination-over`, so it sits behind head and hair. Position `refX`/`refY` (hidden inputs, canvas px from the head centre), `refSize` (% of canvas width, original ratio), `refOpacity`, `refMode` (turn head, or image mode: drag moves the image and the wheel sizes it), `refFlip`, `refCentre`, `angleLock` (disables the angle sliders and drag-turn). Also `lookAt` (eyes aim at the viewer: sets gazeX = -yaw, gazeY = up, clamped) and `earUp`/`earFwd` (ear position on the head, read in `earPoint`). `chinH`, `chinPt`, `jawW` adjust a copy of the chosen head type in `draw()` (chin length, chin point, jaw width; 0 / 100% / 100% = the preset, and the sliders are head page only). `cheekRound` (default 45) rebuilds `PIECES` with `makePieces(round, sides)` each draw: on the far side only, the front jaw points move outward so the cheek is a curve (near side keeps the jaw line: no double chin). Changing the head type resets `chinH`, `chinPt`, `jawW`, `cheekRound`, `refPng` (include in Save PNG). `store.js` skips `type=file` inputs.
- Face-on inset (eye and mouth) appears when the head is strongly turned (`max(zOf(+-1)) < 0.6`).

## hair-guide.html

Ribbon lesson axes: x = red VP, y = green VP (vertical), z = blue VP (depth). The ribbon's two edges sit **straight above each other** along the green VP, never offset in depth (`arrowEdge`, `twistEdge`, `show.rungs`).

## Lessons learned (do not repeat)

1. Eye square edges are parallel to the blue brow ellipse and the red centre line, **not** the purple axis.
2. The jaw corner move is two legs, not simply parallel to the centre-to-face-point radius.
3. The first vanishing overlay misled: the horizon ignored pitch, dots marked where a line leaves the page, parallel axes were drawn converging. Fixed by the rules above.
4. Eyes sank too much from the side at first. Tuned `SINK` 0.08 to 0.06, opening tolerance 1.1 to 1.8, lashes exempt.
5. An apostrophe inside a single-quoted caption string broke the whole page (blank render). Use the typographic apostrophe or double quotes.
6. `PARTS.ear` does not exist. Use the literal `'#7048e8'`.
7. Recurring defects: forms shipped without the middle plane, a feature drawn twice (two noses), outlines showing back lines, numbers with no visible meaning. Check for them before calling a change done.
8. Check every new caption claim geometrically against the drawing.

## Conventions for guides

- Every number or proportion in a caption needs a drawn reference (bar, bracket, labelled line) showing what it means, such as "58% of half". Add a visual cue as well as text.
- Tutorials ("Play" lessons) share one pattern: Back / Next / Close lesson buttons, no "play again" button, Play hidden while a lesson runs, start from the **current angle**. Later steps keep earlier reference lines and say what each new line is parallel to.
- Controls: vertical zoom slider top right with reset, pan by dragging when zoomed (both axes), "Store this view" / "Back to stored view" on every rotatable guide, coloured two-column Show toggle lists, a fast low-detail render while dragging and a full render on release.
- Settings carry between pages (head, torso, eyes, mouth) through `store.js`, including show/hide choices. `learn.html` links set sensible defaults.
- Features attach to the head the same way everywhere (shared modules).
- Realism options sit beside simplified ones: lips (anime, soft, realistic pillow forms), eyebrows (cartoon, semi, hairy), several eye styles, head types (neutral man/woman, anime man/woman with their own proportions and steps).
- Hidden parts are dotted, the final outline never shows back lines through the front.

## Asaro head (separate page, rebuilt from scratch)

`asaro-guide.html` is its own page (marked Alpha / in development with a notice at the top; the Home and Learn cards say so too) and shares no drawing code with the default head, so `head-guide.html`, `torso-guide.html` and `shade.js` are untouched. "Asaro head" is a link in the top nav of every page. The last step of the head tutorial links to it. Realistic only: no anime types or styles, no hair. Neck, shoulders, neck muscles, collarbone and veins are line drawings (`drawBody` in `asaro-face.js`, the same points as the default head, hidden behind the head through the depth buffer); the Turn the body slider moves them.
- `asaro-mesh.js`: the model reduced to flat triangles (half stored, 640 vertices; ears, nose, eye sockets and lips kept so they catch light), measured from "Asaro-head" by ivan4akir (CC BY 4.0). Only this reduced shape is kept, never the original mesh (`.planning/asaro-ref/` is gitignored; `.planning/tools/asaro/` has the scripts that made it: `node qem.js <model dir> 640 half.json`, then paste into `asaro-mesh.js`).
- `asaro.js`: mirrors the mesh, height maps `surfZ(x, y)` (front of the face) and `surfX(y, z)` (side), `contour(y)` (the mesh cut by a level plane), `MIDLINE`, and one raster pass into a depth buffer: light and shadow (`paintShade`), `seen(p, ang)` for hidden lines, `paintOutline`.
- `asaro-face.js`: every line is a curve read off the model in head units (top y = 1, chin y = -1.4), given in (x, y) on the face or (z, y) on the side and lifted onto the mesh. Eyes, brows, nose, mouth, ears, jaw, centre line, brow line (a level contour), plus lesson lines (ball, side cuts, block, levels, plane corners). Lines are drawn only where `seen()`.
- A guided lesson (`TOUR`, 25 steps), copied from the default head lesson: it starts from the angle the user set (only tips up to -15 if flat), no step sets an angle, and every guide is drawn in ball units so it follows the angle. Ball with a measuring rod, face point, middle line (the ball equator, the eye line on this head) with long/short axes, tangent at the face point copied through the centre as the ear-to-ear axis with E and E′, centre line, side cuts at S/S′ (3/4 of the way, circle 2/3 of the ball radius) with the h, 2/3 and radius-in-3-parts bars, measured levels, block, levels as rings on the ball at fractions of R (brow +1/3, nose -1/2, mouth -2/3, chin -1 1/8, rounded from measurements), the block, then the plane cut in 10 small steps (`cut: 1..10` in `TOUR`, drawn by the `cutN` block in `drawFace`: level rules, % dots, corner lines, tint, then sockets, nose, mouth and chin each as marks then lines) with % of half-width rules (`PL` in `asaro-face.js`: front plane at 50% then 33% at the chin, sockets 18-75%, nose wings 29%, mouth 46%, chin 34%), names, two and three values, features. Each step sets angle, Show list and values, bolds what is new (`focus`), fades the rest, and ends with an "On paper" sentence. Ball lines (`centre`, `brow`) are smooth; `profile` and `browline` are the same lines on the real mesh. Level heights are measured, not equal steps: keep captions to that. The sources teach Loomis first and use Asaro for planes and value; none gives Asaro-specific proportions, so those come from the model.
- Plane corners toggle (`creases`): `PLANE_EDGES` in `asaro-face.js`, computed from the full model, not guessed. Pipeline in `.planning/tools/asaro/` (needs Python with numpy, scipy, trimesh, shapely, networkx): `vsa.py <modelDir> 32 s32.json` (variational shape approximation into 32 flat planes; each border is the straight line where the two fitted planes meet), `gaps.py s32.json 12 gap12.json` (sharp edges of 12 degrees or more that no line covers; adds the glabella), merge the two lists into `final.json`, `node inject.js final.json`. `curv.py lines.json` checks each line: it lies on creases (median dihedral 8 degrees or more) and within 0.06 of the surface. `gaps.py ... 5` finds nothing real left uncovered. More planes (48, 64) cut straight across planes, so 32 stays. Lines are drawn at the original model's coordinates, lifted 0.04 along the way they face, hidden by `seen(p, ang, 0.07)` and `onHead`. Hand-placed points, k-means and detection on the reduced mesh were all wrong.
- Edit a feature: change its point list in `asaro-face.js`. Check by screenshot at yaw 0, 30 and 90 against a render of the model.

## Known gaps and ideas (not started)


- Footer notice only on the homepage.
- Ear and nose guides do not follow the user's custom shapes yet.
- Anime head types have no guided steps of their own.
- Eye "how to" fractions are neutral-head values.
- No Open Graph / share-card tags.
- A "Perspective grid" generator on Resources.

## Screenshots, GIFs and testing

No browser test suite and no ffmpeg. Local tooling lives in `.planning/tools/gif/` (gitignored):
- `cap.js`: Edge headless `--screenshot` of a **temporary copy** of a page with an injected script (scenes: `headtoggle`, `head`, `hair`, `hand`, `colour`). Run `ONLY=<scene> node cap.js`. Window 1300x1000. Writes `frames/`.
- `enc.js`: encodes frames into GIFs in `media/` with `gifenc` and `pngjs` (`ONLY=<scene> node enc.js`).
- `st.js`, `stz.js`, `pv.js`, `pm.js`, `pm3.js`, `ph.js`, `pr2.js`: probe scripts that set `step`, `yaw`, `lens` and crop screenshots.
- Run `npm install` in that folder first. To crop a target reliably use a taller window and a scale factor of 3.
- Verify a changed page by screenshot and check the console: a syntax error in an inline script renders a blank page.
