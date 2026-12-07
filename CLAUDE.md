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
| `shade.js` | Light and shadow. |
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
