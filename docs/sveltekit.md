# SvelteKit facts and pitfalls

- `#lib/*` maps to `./src/lib/*` with no folder index: import `#lib/guides/index.ts`, not `#lib/guides`. Vite resolves the short form, so Vitest passes, but svelte-check and ESLint fail.
- Git Bash turns `BASE_PATH=/headstart` into a Windows path and the build fails with `config_paths_base_invalid`. Set `MSYS2_ENV_CONV_EXCL=BASE_PATH` first, or use PowerShell.
- Unknown URLs: adapter-static writes `404.html` (`fallback`), the SPA shell. The app loads, finds no page, and `src/routes/+error.svelte` sends a 404 to Home. `pnpm preview` renders the same error page on the server, so the smoke run covers the redirect but not the shell; the shell was checked once by hand on a Pages-like server under `/headstart/`.
- In the guide route, `params.rest` keeps its trailing slash (`construction/ball/`) under `trailingSlash: 'always'`; strip it before splitting.
- Vitest's `node` environment compiles Svelte for the server, where `$effect` and `flushSync` do nothing. The unit project uses `vitest-environment.ts` (Node globals, `viteEnvironment: 'client'`) plus `resolve.conditions: ['browser']`; both are needed. Runes tests are named `*.svelte.spec.ts`.
- `svelte-kit sync`, `vite build` and Vitest all rewrite `.svelte-kit/types/route_meta_data.json`, and not in one step, so two at once can read a half-written file. `pnpm check:all` therefore builds first, and `part:types` runs svelte-check without the sync that `pnpm check` does.
- A long-running `pnpm dev` can serve two copies of one module after an edit (two `?t=` values for `head.svelte.ts`). A component with the old copy then fails with `missing_context`, while the build works. Touch the component that fails, or restart `pnpm dev`; the code is not at fault.
