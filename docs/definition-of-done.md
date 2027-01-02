# Definition of done

An agent never calls a ticket done on its own. It posts a **Done report** (see `GLOSSARY.md`) and stops. The user accepts or rejects.

## Evidence

Collect the evidence that fits the change:

| Change | Evidence |
|---|---|
| No UI or lesson change (docs, config, pure maths) | A |
| UI change without lesson content | A + B |
| Lesson change (steps, lines, captions) | A + B + C |

- **A. Checks.** A full `pnpm check:all` run that passes. Quote its last lines. It covers format, lint, svelte-check, Vitest (with the Claim test), build and the Playwright smoke run. Playwright already fails on console errors, and the Claim test already checks 3D parallels, so neither needs a separate check.
- **B. Screenshots.** For every lesson step the change touches, the Playwright screenshots at 1280x800 and 390x844. Open and view each one yourself before you write the report. Write one sentence per step on what it shows. A passing test does not prove that the drawing teaches the right thing. When the change touches the form, also run `pnpm shots <lesson>/<step>` and compare the form with a reference picture in the front, side and turned views before you ask the user. Its options: `--shape low|neutral|high|<setting>=<value>,...` (again for each shape to compare), `--pages` for the whole page at both sizes, `--zoom <part>` for a close-up, the address `free` for the Free view and `--neck` for the neck and shoulders there (`--zoom pit`, `nape` or `shoulder` switches them on), `--turn <degrees>`, `--lean <degrees>` and `--nod <degrees>` for the head against the body, whose front, side and turned views they keep (in the Free view, where they switch the neck on, or in the Neck Lesson), `--look` for the Finished look, `--skin <tone>`, `--hair <style>` and `--hair-colour <colour>` for its choices (again for each one to compare), `--image <file>` with `--image-size <n>`, `--image-at <right>,<up>`, `--image-flip`, `--image-opacity <n>` and `--see-through <n>` for a Reference image (`src/lib/design/test-image.png` is ours), `--back` for the view from the back, `--gaze <right>,<up>` or `--gaze viewer` for the eyes, `--out <name>` for a before and an after.
- **C. Caption table.** One row per Claim in each caption added or changed (a caption with no Claim gets one row): the caption text, the Claim it makes (what the line is parallel to, or the number and its drawn reference), and the screenshot that shows it. No test can check that the caption text matches the line data. Draft it with the `drawing-reviewer` agent after `mattpocock-skills:code-review`, then check every row against the screenshots yourself, and fix each false Claim and each mark that cannot be found. Run `drawing-reviewer` again on every caption or line changed after its review.

## The Done report

Post it under `## Comments` in the ticket file. It holds:

- the commit SHA;
- each command run and its result;
- every step that failed or was skipped, stated plainly with its output;
- screenshot paths (Playwright's output folder, gitignored, never committed; CI uploads them as one artifact per Playwright job);
- for B, the local `pnpm preview` URL of each changed step, so the user can open the live Stage and rotate it;
- for C, the caption table;
- each open question, numbered, with a proposed answer, so the user can reply "all as proposed";
- Budget: timings and size when the Stage, mesher or 3D bundle changed; any break announced with its cause and put to the user (numbers in [code-design.md](code-design.md#stage-budget)). Give the median of three runs, beside the value at the start of the phase. When a number is 15% over that start value, profile it before asking the user to accept.

## Acceptance

- Do not set `Status: resolved` yourself. Set it only after the user accepts.
- If the user rejects, turn the correction into a rule in a repo file (`CLAUDE.md`, `GLOSSARY.md`, `docs/adr/` or a `docs/` topic file). Show the exact line and ask before you write it. The ticket stays open.

Decided in the wayfinder ticket "AI proof of work" (private tracker), 2026-12-20.
