# Stack: SvelteKit, Bits UI, plain Three.js

The revamp is a SvelteKit (latest) app with Svelte 5 runes, built by adapter-static with every page prerendered, so it can be served from GitHub Pages. UI primitives come from Bits UI (headless, styled with plain CSS through data attributes, no Tailwind). The stage uses plain Three.js with `WebGLRenderer`, not Threlte: the drawing techniques (two-pass `Line2` hidden lines, custom shaders, raycast picking, workers) are imperative Three.js, and Threlte would wrap them without removing code.

## Consequences

- `three` is pinned to an exact version and imported dynamically in `onMount`, so prerender never runs Three.js code.
- Bits UI covers Tabs, Popover, Command in Dialog and Toolbar. Ranges, radios and selects are native. The mobile bottom sheet and the light dial are built by hand (Bits UI has no drawer).
- State is Svelte 5 runes in `.svelte.ts` classes, shared through context, never a module singleton. No `svelte/store`, no state library. The guide and lesson step live in the URL path; the learner's settings live in localStorage under a versioned key per guide, synced across tabs by the `storage` event; hover and selection live in component memory. Settings saved by the old pages are not read.
- The layout is the official `sv create` scaffold (TypeScript), with `src/lib/components`, `src/lib/stage`, `src/lib/guides/<guide>`, `src/lib/state` and `src/lib/styles`.
- `#lib` (the `package.json` subpath import) is the only import alias. SvelteKit 3 removed `$lib`; do not re-add it through the deprecated `alias` option.
- The revamp is tested locally only and replaces the old site in one go, once every guide is rebuilt. Unknown URLs redirect to home.

## When to reopen

- Threlte: pages grow many small, independent 3D widgets.
- Bits UI: no release for 6 months, no support for a new Svelte major, or an accessibility bug it will not fix.
- SvelteKit: static prerender on GitHub Pages breaks.
- WebGPU: an effect we need cannot be built on WebGL.
