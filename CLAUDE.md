# headstart

Interactive drawing guides (head, features, body, perspective, light, colour and more) that a learner can rotate and follow step by step.

- Repo: `Tech-Dex/headstart`, MIT. Live site: GitHub Pages. **A push to `master` publishes the site.**
- The README says a drawing beginner made this with AI help and asks professionals to open issues. Keep captions honest: a wrong line teaches the wrong thing.
- Refactor work happens on branch `revamp`. `master` and the live site stay untouched until `revamp` rebuilds every guide; it then ships as one drop-in replacement. Until then `revamp` runs and is tested locally only.

## Commands

- `pnpm dev`: dev server with hot reload.
- `pnpm preview`: serve the production build (run `pnpm build` first).
- `pnpm check:all`: format, lint, svelte-check, unit tests, build, size report, Playwright smoke run. Stops at the first failure. Run it before every Done report.

## Working rules

- The agent may run git commands (commit, push) on its own, except to `master`, which publishes the site: ask first.
- Confirm wording before anything public (issues, posts).
- Conventional Commits. Use the repo's local git identity (noreply), not a global personal email.
- Before adding or updating any tool or dependency, check its latest version (`npm view <pkg> version`, nodejs.org for Node) and use the latest stable release. Node is the latest LTS.
- Comments in code and config: minimum to none. Write one only when the code cannot show why. No comments that restate the code.
- Prefer mattpocock skills for every step they cover. Drop other workflow skills when they overlap.
- When the next step is a user-invoked skill (`/to-spec`, `/to-tickets`, `/implement`, `/implement-spec`), say so and give the exact command; do not do its work inline.
- Before asking the user to accept a ticket, post a Done report as [docs/definition-of-done.md](docs/definition-of-done.md) describes. Only the user sets a ticket to `resolved`.
- Every correction from the user becomes a rule in a repo file (this file, `GLOSSARY.md`, `docs/adr/` or a `docs/` topic file), never only in agent memory. Show the exact line and ask before writing it.
- End every session with a restart block: what is saved and pushed (`.work/` included) and what is not, then the exact commands to run next (`git -C .work pull`, `/clear`, the skill and its argument), so a fresh context loses nothing.
- Commit and push (code and `.work`) after each finished step of a ticket, and keep the ticket's `## Comments` current, so a session can stop at any point and resume with `/clear` and the same command.
- Build tickets run one at a time with `/implement`. Propose `/implement-spec` only when tickets can run in parallel; the user decides.
- Write `mattpocock-skills:code-review` in full: bare `/code-review` starts the built-in reviewer.
- In a phase, build each ticket on its own branch, `revamp-<phase>-<NN>-<slug>`, made from the phase branch `revamp-<phase>`. After the user accepts the ticket, merge it into the phase branch with `git merge --no-ff`. Nothing goes to `revamp`, and no pull request is opened, before the whole phase is accepted.
- Merge a finished phase branch into `revamp` with `git merge --squash`, as one Conventional Commit for the phase. The phase branch keeps the step-by-step history. CI runs only on `revamp`, not on phase branches: after the merge, wait for the CI run and fix it if it is red. The phase is finished when that run is green.

## Drawing rules

- Steps follow how a beginner draws on paper: start flat (a circle and its centre cross), then build the 3D form. Name lines in words a beginner can draw ("the radius to F"), never terms like "rod".
- Every Lesson that builds a form sets up its construction before any feature: for the head, the circle, centre cross, F, radius to F, brow line and ear-to-ear axis, then the **Middle plane and Centre line**. From their Step on, the Middle plane and Centre line stay visible. Check each new or changed Lesson's Step list.
- Only that opening construction may show before the Middle plane. The Lesson lists it in `allowedBefore`; the Claim test fails on anything else.
- **Make a Claim (parallel, converging, vanishing point) only when it is true in the 3D form.** Say what each drawn line is parallel to.
- Only straight lines can be parallel. Never call a curve (the Brow line, the Centre line) parallel.
- The Claim test checks parallels and caption numbers in the lesson data. No test reads caption text: check it against the drawing by hand, in the Done report's caption table.
- When a Step draws an ellipse, the Stage draws and labels its major axis (the long one) and minor axis (the short one) before the ellipse itself, and the caption names the drawn line each one lies on. Say when this holds (for example, only in the flat view), and check it with a projection test.
- The rule about the major and minor axis does not apply to an oval drawn through marks, such as the edge of the eye hollow.
- One idea per Step: a caption has at most 150 words and an On paper text at most 35, and the Stage labels only the marks that Step uses.
- Shorten a text that is over its limit first. If it cannot be shortened without losing a Claim, it may go 8 words over, and the length test names that Step. If it is still longer, split the Step in two.
- Give every number in a caption a drawn reference (bar, bracket, labelled line).
- When a length is taken from another line, the Stage marks the same length on both lines and draws how it is carried across; the caption says which earlier line it comes from.
- A Simplified Lesson may leave out the lines that only carry a length across; its marks are placed by eye, and the Full Lesson shows how each length is carried.
- A Step never sets the angle, lens, size or any learner setting. It draws on the form the learner set up, including settings added later, and its caption numbers come from that form.
- When a shape setting moves a mark away from the place its drawing rule gives, the caption teaches the rule and says "the standard place"; the Stage draws the Standard mark pale, the real mark and a labelled bar between them, and the Shape note gives the distance.
- Explain a rounded form with marks and straight cuts the learner can draw, then soften them. Never only say "draw a ball and round it".
- Read real tutorials (Drawabox, Proko and others) before building a Guide for a new topic. Each Guide lists its sources.
- A rounded part of the form shows no corner, ridge or kink, on Neutral and at both ends of every slider: look at it close up from the front, the side and below, and let a test check how fast the skin turns.
- When building or changing a body form, compare it with the MakeHuman base mesh (CC0, `makehumancommunity/makehuman`, `makehuman/data/3dobjs/base.obj`) in the same view. It is a checker, never the truth: it is an artist's average, so always compare with other references too (anatomy plates, photos, measured sources).

## Revamp

- The stack is fixed by [docs/adr/0001-stack-sveltekit-bits-ui-plain-threejs.md](docs/adr/0001-stack-sveltekit-bits-ui-plain-threejs.md).
- Each effort (a Guide, the head extras) has its own wayfinder map, `.scratch/<effort>/map.md`. Decisions shared by all of them (stack, conventions, tests, site structure, line model) live in the tickets of the closed map, `.scratch/headstart-revamp/map.md`.
- `.planning/` is a read-only archive of earlier work. A phase that needs something from it promotes it into `docs/` and links it.

## Legacy code

Before reading or porting any legacy page or shared script, read [docs/legacy.md](docs/legacy.md): file layout, per-page maths, guide conventions, past mistakes, screenshot testing.

Legacy code is on `master`; read it in the `.legacy/` worktree (`git worktree add .legacy master`), never copy it into `revamp`.

## How work is split

| What | Skill | Lives in |
|---|---|---|
| Deciding: the map and its decision tickets | `wayfinder` | `.scratch/<effort>/` |
| Building: one phase | `/to-spec`, `/to-tickets`, then `/clear` + `/implement` per ticket (`/implement-spec` when tickets run in parallel), on branch `revamp-<phase>` | `.scratch/<phase>/` |
| Terms and lasting decisions | `domain-modeling` | `GLOSSARY.md`, `docs/adr/` |

- A decision has one home: its wayfinder ticket. A phase spec links to those tickets; it does not copy them.
- Session notes go under `## Comments` in the ticket file. Progress is commits plus the ticket's `Status:` line.
- Facts and pitfalls go in topic files under `docs/`, in the session that finds them.
- `.scratch/` and `.planning/` are junctions into `.work/`, the private repo `Tech-Dex/headstart-work`. Never commit them to this repo.

## Agent roles

- Implementer: `/implement` (calls `tdd`, then `mattpocock-skills:code-review`). Researcher: the `research` skill as a subagent. Planning: the user with `wayfinder`, `/to-spec`, `/to-tickets`.
- `drawing-reviewer` (`.claude/agents/`, read-only): checks every Claim and caption number of a changed Lesson against the drawing and drafts the Done report's caption table. It never fixes.
- Code rules live in `docs/code-design.md`, visual rules in `docs/design.md`. The Standards review reads both.
- Plugins: `.claude/settings.json` enables mattpocock skills and turns off superpowers and planning-with-files.

## Agent skills

### Issue tracker

Local markdown under `.scratch/`; nothing goes to GitHub Issues. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.
