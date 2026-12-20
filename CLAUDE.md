# headstart

Interactive drawing guides (head, features, body, perspective, light, colour and more) that a learner can rotate and follow step by step.

- Repo: `Tech-Dex/headstart`, MIT. Live site: GitHub Pages. **A push to `master` publishes the site.**
- The README says a drawing beginner made this with AI help and asks professionals to open issues. Keep captions honest: a wrong line teaches the wrong thing.
- Refactor work happens on branch `revamp`. `master` and the live site stay untouched until `revamp` rebuilds every guide; it then ships as one drop-in replacement. Until then `revamp` runs and is tested locally only.

## Working rules

- The agent may run git commands (commit, push) on its own, except to `master`, which publishes the site: ask first.
- Confirm wording before anything public (issues, posts).
- Conventional Commits. Use the repo's local git identity (noreply), not a global personal email.
- Before adding or updating any tool or dependency, check its latest version (`npm view <pkg> version`, nodejs.org for Node) and use the latest stable release. Node is the latest LTS.
- Prefer mattpocock skills for every step they cover. Drop other workflow skills when they overlap.
- When the next step is a user-invoked skill (`/to-spec`, `/to-tickets`, `/implement`, `/implement-spec`), say so and give the exact command; do not do its work inline.
- End every session with a restart block: what is saved and pushed (`.work/` included) and what is not, then the exact commands to run next (`git -C .work pull`, `/clear`, the skill and its argument), so a fresh context loses nothing.

## Drawing rules (old pages and new code)

- Every lesson that builds a form teaches the **middle plane and centre line first** and keeps them visible, as the organic worm lesson does. Check each new or changed lesson's step list.
- **Claim a line is parallel, converging or in a vanishing point only when it truly is.** Say what each drawn line is parallel to. Check every new caption against the drawing.
- Read real tutorials (Drawabox, Proko and others) before building a guide for a new topic. Each page lists its sources.
- Give every number in a caption a drawn reference (bar, bracket, labelled line).
- A lesson step never sets the angle, lens, size or any learner setting. It draws on the head the learner set up, including settings added later, and its caption numbers come from that head.

## Legacy code

Before reading or changing any current page or shared script, read [docs/legacy.md](docs/legacy.md): file layout, per-page maths, guide conventions, past mistakes, screenshot testing. Porting a page counts.

Legacy code is on `master`; read it in the `.legacy/` worktree (`git worktree add .legacy master`), never copy it into `revamp`.

## Refactor state

Every stack and phase decision is **open**, including SvelteKit, Three.js and Bits UI. The earlier plan and the Three.js spike results in `.planning/2026-12-11-headstart-revamp/` (spike code in `spikes/` there and on branch `experimental-threejs`) are evidence to weigh. The wayfinder map decides.

## How work is split

| What | Skill | Lives in |
|---|---|---|
| Deciding: the map and its decision tickets | `wayfinder` | `.scratch/<effort>/` |
| Doing: one multi-step task or ticket session | `planning-with-files` | `.planning/<date>-<slug>/` |
| Terms and lasting decisions | `domain-modeling` | `GLOSSARY.md`, `docs/adr/` |

- A decision has one home: its wayfinder ticket. Planning files link to the ticket.
- `.planning/` holds several plans. Set `PLAN_ID=<slug>` before resuming one.
- `.planning/` and `.scratch/` are local and gitignored. Keep them uncommitted.

## Agent skills

### Issue tracker

Local markdown under `.scratch/`; nothing goes to GitHub Issues. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.
