# Code design

The Standard that `mattpocock-skills:code-review` checks code against. Terms (module, interface, depth, seam, adapter) are those of the `codebase-design` skill. Visual rules are in [design.md](design.md).

## Modules

- Build deep modules: much behaviour behind a small interface. Before adding a module, apply the deletion test: if deleting it moves no complexity into its callers, do not add it.
- One seam per concern. Add a seam only where two adapters vary across it; one adapter is a hypothetical seam.
- Callers and tests cross the same interface. A test that has to reach past the interface means the module has the wrong shape.

## State

- Shared state lives in a runes class in a `.svelte.ts` file, shared by context (`createContext`), as `src/lib/state/theme.svelte.ts` does.
- No module-level singleton holding state. No `svelte/store`.

## Imports

- Import from `src/lib` through `#lib` only (`#lib/guides/index.ts`, never `$lib` or a `../` path).
- The one exception: `./` for a file in the same folder.

## Three.js

- Import `three` dynamically inside `onMount`, so it stays out of the first-load bundle and never runs during prerender.
- Pin `three` to an exact version in `package.json` (no `^` or `~`).

## Maths and tests

- Pure maths (geometry, projection, Claims) lives in plain `.ts` files with no Svelte or DOM imports, and its tests sit next to it (`x.ts` and `x.spec.ts`).
- Runes classes are tested through their public interface in `*.svelte.spec.ts`.
- No component tests. Pages and components are covered by the Playwright smoke run.

## Known limits

- Every known limit gets a comment in the form `// shortcut: <the limit>, <when to upgrade>`. A limit without one is a review finding.

## Design patterns

Named as in the [refactoring.guru catalogue](https://refactoring.guru/design-patterns). Use a pattern when the problem it solves is already in the code, not in case it comes. A pattern that enters the code gets a row here in the same commit.

### In use

| Pattern | Where we use it | When to use it |
|---|---|---|
| Observer (behavioural) | Svelte runes: `$state` is the subject, `$derived`, `$effect` and the template are observers. `persisted()` also observes the `storage` event through `createSubscriber`, so another tab's change reaches this one; `Theme` observes `prefers-color-scheme` through `MediaQuery`. | Every value the UI must follow. Use runes, never a hand-written listener list or `svelte/store`. Wrap an outside event source (storage, media query, resize) with `createSubscriber` or a `svelte/reactivity` class. |
| Facade (structural) | `Theme` hides `persisted`, `MediaQuery` and the `data-theme` write behind `current`, `next` and `toggle()`. `persisted()` hides key versioning, JSON parsing and cross-tab sync behind one `.value`. | When callers would otherwise have to know several browser APIs or an ordering rule. This is the deep-module rule in pattern terms. |
| Strategy (behavioural) | `persisted()` takes a `Backend` (storage plus event target). The default is `localStorage` and `window`; tests pass an in-memory one. | When a module touches a browser API that tests cannot use, or when two real implementations exist. Not for a variation nobody needs yet. |
| Composite (structural) | Components nest through `children` snippets (`Button.svelte`, the root layout), so a parent treats one child and a tree of children the same way. | Every component that wraps content. Pass content as a snippet, not as a string prop with markup in it. |
| Proxy, virtual (structural) | `Stage.svelte` shows an empty frame and loads `#lib/guides/head/scene.ts` (which imports `three`) with `import()` in `onMount`; the 3D view fills the frame when the chunk arrives. | Anything heavy the first frame does not need. Keeps `three` out of the first-load bundle (Stage budget: 3D chunk at most 250 kB gzip, first frame within 2 s). |
| Flyweight-style cache (structural) | `formQueue()` in `forms.ts` keeps the full meshes of the learner's current shape, one per form, so Back reuses the same geometry instead of meshing again. It drops them when the shape changes, or for the neck its turn, lean or nod, and never keeps a rough mesh. `headOf()` keeps the head of each shape value in a `WeakMap`, so the lines and the pointer share one. The neck makes its own (1 to 3 ms), because its shape has two values that the head does not know. | Any result that is costly to build and is asked for again with the same key. Stage budget: Back is instant. |
| Memento (behavioural) | `HeadSettings` keeps the Starting point and the shape that a change of Starting point replaced, and `undoStart()` puts them back. It lasts until the shape changes again and is not saved. | One step back from a choice that replaces the learner's work. |

### Avoided

| Pattern | Why not | Use instead |
|---|---|---|
| Singleton (creational) | A module-level instance is shared by every request during prerender and by every test, so state leaks between them. | A runes class created once in the root layout and shared by context (`setTheme(new Theme())`, `getTheme()`). |
| Template Method (behavioural) | Needs class inheritance; a base class couples every subclass to its steps. No `extends` in this codebase. | Composition: pass a function or an object (Strategy). |
| Observer through `svelte/store` | Two reactivity systems for one job. | Runes (see Observer above). |

## House patterns

The patterns this codebase uses. Reach for one of these before inventing a new one; a new pattern gets a row here in the same commit.

| Pattern | How we use it | When to use it |
|---|---|---|
| Runes class shared by context | A class with `$state` fields and getters (`Theme` in `src/lib/state/theme.svelte.ts`). `createContext` gives a typed `[get, set]` pair; the root layout calls `setTheme(new Theme())` once, components call `getTheme()`. | State that more than one component reads or changes. Not for state one component owns: keep that in a local `$state`. |
| Injected adapter with a real default | `persisted()` takes a `Backend` (storage plus event target) that defaults to `localStorage` and `window`; tests pass a fake. Keys are `headstart:v<version>:<scope>`, so a shape change bumps the version instead of reading old data. | A module that touches a browser API (storage, timers, workers). Not for a seam with only one adapter in sight. |
| Data constants plus pure queries | `GUIDES` and `GROUPS` are `readonly` arrays in `src/lib/guides/index.ts`; queries (`readyGuides`, `guidesInGroup`, `neighbours`) are pure functions whose list argument defaults to `GUIDES`, so tests pass their own list. | Content that changes by editing data, not code: Guides now, Lessons and Steps later. |
| Routes built from data | `[guide]/[...rest]/+page.ts` lists prerender `entries` from `readyGuides()` and its `load` throws `error(404)` for anything else. | Every route that depends on content. Never a hand-written page list. |
| Thin components | Props with `$props()`, content through `children` snippets, extra attributes passed on with `...rest` (`Button.svelte`). Logic lives in `.ts` modules, not in the component. | Every component. When a component grows logic, move it to a `.ts` module with tests. |
| Lazy Guide model | A `ready` Guide in `GUIDES` carries `model: () => import(...)`; only the guide route and the Claim test call it, so Home and Learn never load lesson data. Hovering a Guide link preloads it (SvelteKit `preload-data`), which is wanted. | Any Guide content (model, lessons, lines). Never import a Guide model statically from `#lib/guides/index.ts`. |
| Lazy 3D | `Stage.svelte` imports `scene.ts` with `import()` inside `onMount`. Only `scene.ts` and the modules that it alone imports (`painted-skin.ts`, `strand-material.ts`, `figure-veil.ts`, `page-renderer.ts`) import `three`. | Any code that needs WebGL or is part of the 3D chunk. |
| Part on the form before | Each part of the head has a module in `head/form/`. Its function (`noseOn(browsField, ...)`) takes the field of the form before and returns its `places`, its `forms` and the places that can stand out furthest (`standsOut`). The join with the form before lives in the later part. `field.ts` puts the parts in order; callers use only `headOf()`. The neck has more, smaller parts: `neck-parts.ts` returns a bare field for each, with its strands where lines need them, except `collarbonesOn()`, which joins the bones itself because their lines need the same skin, and `neck-grown.ts` joins them in the order of `NECK_FORMS`. The caller gives it the torso: `neck.ts` all of it for the mesh, `skin-lines.ts` the small piece under the lines of the page. | A new part of the head or a new form of one. |
| Worker for heavy work | `mesh.worker.ts` runs the pure mesher (`mesher.ts`) off the main thread; `scene.ts` keeps the old form until the new one arrives. `formQueue()` runs one build and lets at most one wait; a newer order takes its place. | Any work that can take longer than one frame (16 ms). |
| Second worker for a second form | `neck.worker.ts` builds the neck and the torso, so the head never waits for them. It starts when the neck is first shown, and only then does the page load the torso grid. The first neck on the Stage is a rough one, with a rough torso, and the full one takes its place; until the full one of the current order is there the Stage is `aria-busy`, unless a slider or a drag is held, so a test, a screenshot and Save wait for it. The neck is built again for another shape, turn, lean or nod, and `orderKey()` in `forms.ts` holds all four. Until it is ready, the page bends the last built one to the pose (`rebent()` in `form/neck-bend.ts`), so the neck never lags behind the head; the worker sends along what that needs, for the mesh and for the lines on the neck, because working it out on the page made a pause of 100 ms for each new neck. A new neck waits for the next frame, so a drag draws once for both. The form `tube` stands alone and has no torso. For the others the torso is built again only for another neck width or another form of the Step; otherwise it moves with the pit of the neck. `scripts/torso-grid.ts` makes the grid. | A form beside the head that the learner can switch on. |
| Third worker for hair | `hair.worker.ts` grows the hair, and the brow hairs with the lashes, beside the head and the neck. It starts when the Finished look is first shown, and nothing of it loads before. Each of the two has its own `formQueue()`, and the order holds only the settings that it follows (`hairOnly()`, `browsAndEyesOnly()` in `shape.ts`), so another slider builds nothing. With the neck on, the order of the hair also has the pose of the head (`bend`), Neck width and the Adam's apple (`hairOnNeck()`). The Stage is `aria-busy`, and Save waits, until the hair of the current order is on it, unless a slider or a drag is held. [finished-look.md](finished-look.md) says how hair grows. | A part of the look that is costly to make. |
| Worker for one PNG | `pngOf()` in `src/lib/png.ts` sends the picture of a canvas to `png.worker.ts` and gets the PNG file back. Each picture has a worker of its own that ends with it, so nothing has to be kept or stopped. [ora-file.md](ora-file.md#drawing) says why not on the page. | Every PNG file that the page makes. |
| Worked out when read | `kept({ get points() { ... } })` in `lesson.ts`: each getter runs when something first reads it, then keeps its value. The lines of the head use it, so a line that no Step on screen draws costs nothing. Spreading such an object reads every getter. | Values that are costly to make and often not read. |
| Same object while nothing changed | `resolveHead()` in `model.ts` keeps the Lessons and lines of the head for the last two shapes (a memo: that of the learner, and Neutral for each change of page) and makes only the records of the body again for another turn, lean, nod or neck width. The Stage compares the lines by identity and draws only the new ones again (`onlyMoved()` in `scene.ts`), with the materials and buffers that they had (`reused()`): three.js needs longer to set up new ones than the page needs for the line. A line on the skin works out its places only when a Step draws it, and once for each form. | Data that is made again on every move of a drag. |
| Colours painted on the form | `paintedSkin()` in `painted-skin.ts` colours lips and eyes in the material of the head, from the places that `paintOf()` in `look.ts` gives, and the scalp under hair on the head and the neck. Another shape, gaze or tone sets uniforms and compiles nothing. The places are those of the form on the Stage (`formHead` in `scene.ts`), not of the slider. | A colour on a part of the form. No new mesh. |
| Figure faded as one surface | `figure-veil.ts` is one quad that the scene draws after the figure and before the lines. It multiplies what is on the canvas by the strength of the figure and leaves the depth alone. At full strength it is not drawn. | Anything that must make the whole figure weaker. Not a transparent material for each part: the far side and the roots of the hair would show. |
| File beside the settings | `ImageStore` in `src/lib/state/image-store.svelte.ts` keeps the file of the Reference image in IndexedDB, and `HeadSettings` keeps the rest in `localStorage`. The store is opened only after a choice, Remove, or when the saved settings say that there is an image. The root layout makes the one instance, so a file that the browser does not store outlives a change of page. | A file or other large data of the learner. Small values go in `persisted()`. |
| Second renderer for a page | `page-renderer.ts` draws the scene of the Stage on a canvas of its own at the size of a page, so the Stage keeps its size and its picture while a file is made. `drawPage()` in `scene.ts` draws the boxes, the lines, the dressed figure and the grey one one after another, with the names and the Cone of vision over them in 2D, and puts all back in one task. It starts with the first ORA file, and between two pages its canvas is one pixel, which frees the memory of the graphics card. | A picture of the scene at another size than the Stage. Not for one of the same size: `png()` copies the canvas of the Stage. |
| Loaded with the first save | `Stage.svelte` imports `save-ora.ts` with `import()` when the learner saves an ORA file, and that brings the writer, the skeleton and the page in `src/lib/ora/`. Those know nothing about the head: a Guide gives `drawingTemplate()` its own layers and `oraFile()` the finished PNG files. | Code for an action that many learners never take. |
| `shortcut:` comment | `// shortcut: <the limit>, <when to upgrade>`, as in `src/routes/+layout.svelte` for the latin-only fonts. | Every known limit that ships. |

## Stage budget

Decided in the wayfinder ticket "Stage performance budget" (private tracker), 2026-12-20. The mesh numbers were changed on 2026-12-22, when the head had eyes, brows and a nose: one number of 500 ms became the two below.

| What | Budget |
|---|---|
| Target device | Mid-range laptop with integrated graphics, Chromium at 1280x800, device pixel ratio capped at 2 |
| Rotate | Drag-to-rotate holds 60 fps |
| Mesher | Always in a worker, never on the main thread |
| Step change | The old form stays on screen until the new one is ready (never a blank Stage); the new form shows within 400 ms |
| First mesh of a page | Within 600 ms. The worker starts cold, so the first form of a page takes about twice as long as the same work later |
| Back | Built forms are cached for the current shape, so Back is instant |
| Shape slider | A new shape is on the Stage within 300 ms while the slider is held, with at most 50 ms of it for the lines on the main thread |
| Neck switched on | A rough neck is on the Stage within 2 s of switching it on in the Free view, and the full one takes its place (decided 2026-12-30; it was 2.7 s) |
| Hair after a drag | No number of its own: with the neck on, it is on the Stage before the full neck of the same release |
| First frame | First Stage frame within 2 s of navigation (cold cache, fast connection) |
| 3D chunk | `three` plus Stage code at most 250 kB gzip |
| While loading | The Rail and caption show with an empty Stage frame; no spinner |

How each number is measured:

- **Size**: `pnpm check:all` runs `scripts/size-report.ts`, which prints the 3D chunk gzip size against 250 kB and marks it "over".
- **Timings**: the Stage code sets `performance.mark`/`measure` for first frame and each mesh build. A local Playwright script, `pnpm timing` (`scripts/stage-timing.ts`, against a running `pnpm preview`; `--look` measures with the Finished look on), runs real-GPU Chromium with CDP CPU throttling at 4x, prints those timings and the fps over a scripted drag, with the Strong lens without and with the cone of vision, and once with the eyes on the viewer, then drags a Shape slider on the last Step and prints the rough mesh, the lines, the new shape on the Stage and the full mesh after release, and names the machine. Then it switches the look on with Long in the Free view and prints the first hair, the fps over the same drag, and the hair while and after the same slider is dragged. At the end it switches the neck on and prints its first builds with the torso, the wait until the rough neck and then the full one is on the Stage, the fps over the same drag, the fps, the bend, the rough and the full neck while and after the head is dragged against the body, and the rough and the full build while and after Neck width is dragged. Then it puts Long on that neck and drags the head against the body, Neck width and Chin length, a Shape slider that the neck follows too: for each it prints the hair while it is dragged, the last hair and the wait for it after the release, and the rough and the full neck of the same drag, and for the head also the fps. Then it prints the fps while a Reference image is moved behind the see-through figure with the neck and Long, and of the usual drag with the image locked: with the neck and Long, with the neck, and with the head alone. Then it prints the time from the click to the finished ORA file, for the first and the second file, with the neck and an image, first with Long and then without hair. `--slider <name>` drags another Shape slider than Ear length. On the server, which has no screen, run `xvfb-run -a pnpm timing`; it needs `/dev/dri` in the container and the packages `libegl1`, `libegl-mesa0`, `libgles2`, `procps` and `util-linux`. Check that the `gpu:` line names the Arc: SwiftShader or llvmpipe means software, and the numbers do not count. Under Xvfb Chromium still puts the page together in software (`chrome://gpu`, "Compositing"), so it reads the Stage back from the GPU for each frame: about 8 ms of a frame at 4x, which a laptop with a screen does not spend. Run it without a time limit: a limit closes the browser in the middle and looks like "Page crashed". Start `pnpm preview` again after each build: an older one does not serve the new files, so the Stage never gets ready and the script times out. It is not part of `check:all` or CI, because CI WebGL is software. fps is a rough guide: the GPU cannot be throttled. CDP cannot throttle a worker, so on Linux the script pins the mesh worker, and later those of the neck and the hair, to one CPU shared with three busy loops: a worker that works alone gets a quarter of it, and a warm mesh build takes 4.0x as long. Workers that work at the same time share that CPU too, so hair and neck in one drag print longer than on a laptop, where each has a core of its own. A cold first mesh is slowed less (2.5x to 3.8x), probably because V8's helper threads stay at full speed, so read that number as a lower bound. On another system the `cpu slowdown:` line says that only the main thread is slowed, and the mesh times are those of the machine itself.

A break never fails a check. It goes in the Done report's Budget line: which number, by how much, why, and what would fix it. The user accepts or rejects. Only the user raises a number, and only after the slow part is measured and made faster where it can be.

The numbers are a target, not a limit. They will slip as the form grows (shape, neck, hair): each phase makes its slow parts as fast as is reasonable, and a number still missed after that is reported and does not block the phase.
