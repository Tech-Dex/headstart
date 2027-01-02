# Design

The visual Standard that `mattpocock-skills:code-review` checks pages and components against. Code rules are in [code-design.md](code-design.md). `/design` (run `pnpm dev`) is the living reference; the Claude Design artifact it came from is frozen and is not read for new work.

Decided in the wayfinder tickets "Design handoff conflict" and "Design system page" (private tracker), 2026-12-20.

## Tokens

- `src/lib/styles/tokens.css` is the only source of colour, size, space, radius, shadow and type. Components use `var(--…)` and the type classes. No hex, `rgb()`, `font-family` or `font-size` outside `tokens.css`.
- A raw size is allowed only where it belongs to one place and no token means the same thing: a page or panel max width, a grid column minimum, a gap, stroke or offset of 1 or 2px, an inline SVG's own `width`, `height` and `viewBox`, and a specimen swatch on `/design`. Every other size is a token. A raw size that two components need becomes a `--size-*` token.
- A new token goes into `tokens.css`; `/design` shows it without further work.

## Type

- One sans, Atkinson Hyperlegible (400 and 700), does all text. Titles are the same face at 700 (`display`, `title`, `heading`).
- IBM Plex Mono only for numbers that change (`readout`: `-35°`, `Step 7 of 25`). Never for labels.
- `body` for captions, `ui` for controls, `small` for hints (12px is the floor). Group labels use `label`: sentence case and bold, never uppercase, never tracked.
- A caption is split into short paragraphs, one for each thing the learner draws, of about 50 words at most. An On paper text is one paragraph.
- `lead` for the intro paragraph under a page title. `ui-strong` for control text, row titles and the EmptyState title.
- Sentence case everywhere: `Store this view`, not `Store This View`. The one exception is `◀ prev` and `next ▶` in the header.

## Colour

- Chrome is cool and neutral: page `ground`; Rail and menus `panel`; inputs, buttons and cards `raised`; wells, hover and pressed states `sunk`. Text is `ink`, secondary text `ink-muted`.
- Every control edge is `rule-strong`. `rule` is only for dividers and card borders.
- `ink` with `on-ink` text for every "on" state: the primary button, a selected segment, a pressed toggle, the current item. Every "on" state looks the same.
- Each Guide group owns one pastel (`tint-forms`, `tint-colour`, `tint-face`, `tint-body`, `tint-beyond`). It marks which group you are in, in four places only: the group chip in the header crumb, the group chip on a card, the current Guide in the menu, the active tick of a Lesson. Never a page background, a button or a decoration. Text on a pastel is `ink`.
- `tint-alert` is for a failed state and always comes with a word.
- `done` and `danger` have no use yet; the first component that uses one adds its rule here. `canvas-paper` is the Stage background, white in both themes.
- A control never gets a colour to draw attention to it. Its place and its words do that.
- The 18 `line-*` colours are for drawn lines only: on the Stage, and as swatches next to the layer they name. In a caption and an On paper text, the first mention of each line the Step newly draws is bold, with a 3px underline in the colour of that line; a `line-ink` line is bold only. Never an accent, a button, a link, the colour of text or a decoration. The one exception is the names "60°" and "90°" on the circles of the Cone of vision, which have the colour of their circle. A `line-*` colour never changes meaning.
- The six `skin-*`, the seven `hair-*` and the four `eye-*` colours belong to the Finished look: on the form, and the `skin-*` and `hair-*` ones on the swatches of Skin tone and Hair colour (`hair-lash` has none). Nowhere else. They are the same in both themes, because the paper is white in both.

## Shape and depth

- `radius-sm` on controls, `radius-md` on cards, menus and the Stage, `radius-pill` on chips and tags only, `radius-round` on the dial, swatches and dots.
- Borders, not shadows: panels and cards are a 1px rule. Only things that float over the Stage (menus, the Stage toolbar, the Lens note, the Proportion note, the Turn note, the Long lesson note, the Lens drawer) use `shadow-float`.
- A card only where the whole card is a link. Everything else is a row, a divider or a plain panel.

## States

- Focus: a solid 2px `focus` ring with a 2px offset on every interactive element.
- A scrollbar is a round `rule-strong` bar without a track or arrows, `ink-muted` on hover. The rules stand in the reset of `tokens.css`; Firefox takes the thin bar it offers, in the same colour.
- Hover is `sunk`. Disabled is 45% opacity and has no hover.
- A setting that differs from its default shows an `ink` dot and a reset arrow. A Shape slider compares with the value of the Starting point, the Shape tab with Neutral; the choice of Starting point itself has no dot and no arrow. The place of the picture has no field of its own: it shows on the dot of the Pose tab, Centre in the Stage toolbar resets it alone, and `Reset view` resets it with the rest of the view. Its tab shows the dot at its top right corner, so four tabs with a dot fit the Rail. In the part switch of the Shape tab a part with a moved slider shows the dot in the same corner, in the colour of its text, so it also shows on the chosen part.
- While the neck is on the Stage, 100% zoom shows the whole figure: head, neck and shoulders, in the middle, in every pose. Only the size and the place of the picture change; the eye keeps its distance, so the perspective of the head stays the same. It leaves room above the head for the hair of every style, also without the Finished look, so the picture keeps its size when the look goes on. With hair, the figure nearly fills the Stage. It gets a little smaller in a pose that needs more room, and much smaller when a lens brings a shoulder near the eye. A stronger lens than Mild, seen level or from below, can bring a shoulder so near the eye that the edge of the Stage cuts it off. A name on the proportion line that the upper edge would cut is hidden; its tick stays. The learner's zoom and moved picture are kept when the neck goes on or off. Move view reaches the pit and both shoulder points at every zoom, except a shoulder that such a lens cuts off. With the neck off it reaches less far, and a picture beyond that limit shows moved back in until the neck is on again.
- What a drag on the Stage does is one choice (`HeadSettings.drags`): it turns the head (or the part that Drag moves names), or it moves the picture while Move view is on. Move image is its third value, so two can never be on: it moves the Reference image. It is off again after a reload; the place of the picture is kept.
- Reference is the fourth tab, after Layers, remembered as the open one. Without an image it has only "Choose image" and "The image stays in this browser. It is never uploaded." With one it has, in this order, Replace and Remove, Move image, Image size (100%, from 20% to 400%), Image opacity (100%), Head see-through (70%), Flip, "Centre on the head" and the box "Include the image in Save PNG" (ticked), and the same line under them. Its dot shows while an image is loaded. The Reference image lies between the paper and all that the Stage draws, at first centred on the middle of the ball, its longer side as long as the shorter side of the Stage at 100% zoom. It follows the zoom and the moved picture, a turn of the head or another lens leaves it still, and with the neck on it stays with the head while the figure is fitted to the Stage.
- While Move image is on, a drag and the arrow keys move the image, and the wheel over the canvas sizes it about its middle instead of zooming. Its button then reads "Lock image" and looks "on"; it has no `aria-pressed`, because its name says what a press does. The name of the canvas says what the arrow keys move. The middle button still moves the view, a click still lights a line, and Lock head and Lock body do not stop it. It goes on when an image is chosen or replaced while the tab is open. It is off after a reload, after Remove, once the learner leaves the tab, and at 0% Image opacity, where the button is disabled with the same reason as Head see-through; it never comes back on by itself. The image stops where only its edge touches the ball. Flip mirrors it in its place. "Centre on the head" changes the place only and is disabled while the image is centred, so the place has no dot or arrow of its own.
- While the image shows, the whole figure fades as one surface, hair included: no far ear, far side or root of the hair shows through. Lines, points and names keep their strength, and the figure covers them as before. At 0% Image opacity the figure is solid, and Head see-through is disabled with the reason under it: "The image is at 0%. Raise Image opacity to use this." Replace keeps both sliders and the box for the PNG and sets place, size and flip back; Remove sets all of them back. The image and its settings are there again after a reload. A file that the browser cannot show leaves the image before it in place, and the tab says so on `tint-alert`. When the browser does not store the image, it stays until the page closes, also on another page of the site, and the tab says on `tint-alert`: "This browser does not store the image. It is gone when you close the page." No reset of the view, the body or the shape touches the image.
- Save is a menu at the foot of the Rail, beside `Reset view`, with one entry for each kind of file: "PNG", "ORA, A4 upright" and "ORA, A4 wide". It opens above its button, in the look of the Guides menu. It is disabled until the Stage has the form, with the neck on the full neck, and with the Finished look the hair. While a file is made the button reads "Saving…" and is disabled. A save that failed says so above the two buttons on `tint-alert`: "The file could not be saved.", with one more sentence where the reason is known. The message goes with the next save. The Stage never changes while a file is made.
- The PNG holds what the Stage shows, the Reference image under the see-through figure included. With "Include the image in Save PNG" unticked, or at 0% Image opacity, it is the picture of a page without an image, with a solid figure.
- The ORA file is the same picture on an A4 page, in layers for a drawing program: [ora-file.md](ora-file.md). The boxes, the dashes of a kept line and the Cone of vision are in one layer, and the names in another, so each can be hidden alone. It always has the Reference image while that shows; the box for the PNG does not touch it. When the graphics card cannot draw the page, the save fails with "The graphics card cannot draw a page this large." The file is never made smaller instead.
- Every Stage, in every Guide, takes the mouse the same way. A drag turns the form. The wheel zooms while the pointer is on the canvas, within the limits of the Zoom slider (while Move image is on it sizes the Reference image); everywhere else, the notes and buttons on the Stage included, it scrolls as usual. While the middle button is held, Move view is on, and its button shows it.
- A lock keeps an angle: Lock head stands above Yaw, Up and Roll in the Pose tab. The sliders that a lock stops are disabled, each with the reason under it and without a reset arrow. A drag, the arrow keys and both resets leave a locked angle alone. Lens, zoom, Move view and a click on a line stay free. The lock is kept after a reload, and only its own box or arrow switches it off.
- While the neck is on the Stage the Pose tab has two groups of sliders. **Whole figure** has Yaw, Up and Roll: they turn head and body as one, about the axes of the body, so a head that is nodded or turned never makes the figure wobble. **Head on the body** has Turn (60° either way), Nod (45° down and back) and Lean (30° either way): the head moves and the body stays still. Its range of Nod gets smaller on a head that is turned or leaned. A slider never changes what it means (user, 2026-12-31); one set of sliders for the head, the body and both was confusing. Without the neck there are only Yaw, Up and Roll, without a heading.
- Drag moves stands first in the Pose tab, only while the neck is on the Stage: Both, Head or Body. It sets only what a drag and the arrow keys move. Both is the default and turns the whole figure; Head moves the head over the still body, Body the body under the still head. A part that is dragged past a limit pulls the other one along, unless that one is locked. A nod pulls it no further than flat.
- Lock body stands beside Lock head, also only while the neck is on the Stage. With one part locked, a drag and Turn, Nod and Lean move the free part, the other two choices of Drag moves are disabled, and so are Yaw, Up and Roll, with the reason under them. With both locked every angle is. Switching the neck off releases Lock body and never moves the head.
- Under Lean stand Straight, Store body position and Back to body position. They move the body and never the head, and while the body is locked Straight and Back to body position are disabled, with the reason under them. Store view holds the head and the body, and Back to stored view brings both back; a view that was stored without a body turns the figure as one. `Reset view` turns the whole figure back and keeps the pose of the head on the body. A lock on either part keeps every angle through both, and `Reset view` never touches a stored position.
- The Turn note on the last Step of the Neck Lesson has Left, Straight and Right. Left and Right turn the body 45° against the head, the way a drag to that side does, and keep its lean and nod; Straight is the same as in the Pose tab. The pressed button shows the state, and at any other turn none is pressed, nor on a leaned or nodded head that is not turned. While the body is locked the three are disabled, with the reason under them. Opening the Step turns nothing.
- A switch that does not apply on this page is disabled, with the reason under it and without a reset arrow: Neck and shoulders in the Full and the Simplified Lesson. It keeps the learner's choice for the Free view. The Neck Lesson has the body in every Step, so there the switch is gone, Drag moves and Lock body are in the Pose tab, and the picture leaves room for the whole figure from Step 1 on.
- Cone of vision stands directly under Lens and its three buttons in the Pose tab, off by default, in the Free view and in every Lesson. It draws two circles over the picture: solid at 60°, dashed at 90°, each with its name, in `line-perspective`. Nothing is toned, and the picture never zooms by itself. The circles belong to the eye: they follow the lens, the zoom and a moved picture, and turning the head alone does not move them. Each name stands at the upper left of its circle, clear of the proportion line, at the upper right while that line is on the left, or at the next free place, always inside the Stage; a name with no free place is left out. The circles take no click, drag or wheel, and the saved PNG has them. In Flat the box is disabled, with the reason under it and without a reset arrow, and nothing is drawn; the choice is kept for the next lens, through `Reset view` and after a reload, and it still sets the dot of the Pose tab.
- The same switch draws the cone in the side view of the Lens drawer and in Mild and Strong of Compare lenses, in `line-perspective`: two lines from the eye for each angle, 60° solid and 90° dashed, open by the whole angle. The side view is to scale, so the cone of a very weak lens, whose eye is far away, lies beyond it. Under the words for the lens the Lens drawer says when a circle lies outside the picture, measured to the corner of the Stage furthest from the middle of the circles. All corners inside the 60° circle: "The whole picture lies inside the 60° cone. Zoom out or use a stronger lens to see its edge." All inside the 90° circle only: "The 90° circle lies outside the picture." Otherwise it says nothing. The drawer always keeps room for the longest sentence, so it keeps one size.
- Finished look stands first in Layers, off by default; [finished-look.md](finished-look.md) says how it is made. It gives the head, the neck and the torso skin, and the head redder lips, eyes with a white and an iris, brow hairs, lashes and the chosen hair. It shows in the Free view and on the Step Outline of every Lesson (`showsLook()` in `look.ts`). There it hides every line, point, name, band, shade and dash, clears a kept highlight, plays no draw-in and takes Replay away; the Cone of vision, the notes and the caption stay. On every other Step its box is disabled, with the reason under it and without a reset arrow, and the choice is kept. While it shows, Hairstyle (None, Cropped, Side part, Chin length, Long, Curls, Tied back, in a native select), Hair colour and Skin tone stand under it, the line "Switch off Finished look to see the construction lines." takes the place of Box, Face chords, Points and the lines, and the Hover box is disabled with the same text. None of those choices change. The picture keeps its size and place. The dot of Layers shows while the look is on and can show; a hidden choice sets no dot. Starting points, "Reset sliders", Undo and `Reset view` leave it alone.
- A choice among colours is a row of round swatches (`Swatches.svelte`), in a Field whose readout names the chosen one. Each swatch has its name for the keyboard, the screen reader and the pointer. The chosen one has a ring of `ink` with a gap inside it, so the mark shows on every colour.
- A dial sets two values in one movement: straight ahead or zero in the middle, the furthest at the edge. Its four ends carry the words up, down, left and right, its readout gives both values, and the arrow keys move it one step. While another control sets its values it is disabled and shows them.
- A slider whose two directions need a name has a word under each end: Nose tip (down, up), Nose bridge (dip, bump), Chin comes forward (back, forward) and Cheeks (hollow, full).
- A highlight draws its lines bold and dims everything else to 0.2 opacity; dashes to a vanishing point use `line-perspective`.
- No decorative motion. Menus and tabs switch instantly. The lens drawer slides to and from the edge of the Stage, and its compare panel fades in, so the learner sees where they went. The Stage draws a Step's new lines in, one after another, on load, `Next` and a forward jump, whatever the system motion setting; `Back` and a backward jump show the Step at once. Everything else respects `prefers-reduced-motion`.

## Standard mark

When the learner's shape moves a mark off the place of its drawing rule, the Step that places the mark shows the move. It looks the same in both Lessons.

- A pale tick (`faint`) at the standard place, a bar for each direction (`normal`) and a bold tick at the learner's mark, all in `line-ink`. The bold tick replaces the dot of the mark.
- A tick is 0.1 R long and stands at a right angle to its bar: upright on a level bar, level on an upright bar.
- One label in `ui-strong` beside the bold tick: the name, then the distance and the direction of each bar ("Back corner: 0.06 R out, 0.03 R forward"). It stands clear of the head on the left; on the right it stands above the names on the head, because the proportion line is there. The label of a mark at the bottom of a feature, such as the lobe, stands below it, on its outer side; that of the lower lip, in the middle plane, below it to the left. A label that would leave the Stage at a side or the bottom moves in as far as it must while a stroke of its mark is on the Stage; with the whole mark off the Stage, the label is hidden. Where the labels of moved marks would meet each other or the names beside them, one stands a line further off, and a third two lines (`labelClear`).
- On the near side the marks lie on top of the form. On the far side they are thinner and lighter where the form covers them, without a label. A mark in the middle plane, such as the tip of the nose, has no far side, so it always lies on top with its label.
- A mark on the proportion line has level ticks across the ruler, which reach past the bars of the gaps, and its bar stands there. The label of the chin stands under the ruler, that of the eyes to the right of it. The way out of the eyes shows on the face, on the Step that places the dots. The pupil stands for the whole eye there: its two corners move by the same length and get no bar of their own.
- They draw in after the lines of the rule: standard tick, bar, learner's tick. A highlight does not make the pale tick bolder.
- The Shape note says the same in words, one line for each mark. A mark that keeps its place while the Soft cheek moves off it, the lower mark of the cheekbone, gets a line without a distance, and no pale tick or bar. It stands under the On paper text, beside the caption, so it shows without scrolling the lesson bar.
- A move under 0.005 R shows nothing. The Free view never shows any of this.

## Icons

- No icon font, no emoji. Controls are words first.
- The only glyphs are typographic (`◀ ▶ ✕ ↺ − + ✓ ▾ →`), always next to a word or with an `aria-label`.
- The wordmark is `headstart` set in `type-wordmark`; there is no logo mark.

## Styles in components

- `tokens.css` is global: custom properties, the type classes and a small reset. Nothing else is global.
- Each component keeps its styles in its own scoped `<style>`. No shared stylesheet, no `hs-` classes.
- Bits UI parts are styled through their `class` prop or `data-*` attributes from the owning component's scoped style.

## The frame

Every Guide page uses the same frame. The head phase builds it.

- The header (`size-header`, a 1px `rule` under it) on top.
- The Rail on the left, `size-rail` wide; it never grows.
- The Stage takes the rest of the width and gets every pixel the header and Rail do not need.
- The lesson bar is docked under the Stage.
- The Stage keeps one size in the Free view and every Step. The lesson bar has a fixed height (`size-lesson-bar`) and scrolls inside itself when a caption is longer.
- At 1080px tall the page does not scroll; the tab body and the Stage do.
- The Free view has one start button for each Lesson, each with one line of text under it, so that the tabs below keep their room at 800 px of height.
- The Rail has the same five tabs on every page: Pose, Shape, Layers, Light, Reference. Light is hidden until it is built. One tab open at a time, one feature at a time. A tab shows at most six settings before it scrolls inside itself. The room for its scrollbar is always kept, so a control has the same width in every tab and part. The part Eyes of the Shape tab goes past this limit and scrolls: six sliders, then the Gaze with its dial and the box "Look at the viewer". On/off boxes such as Lock do not count, but the Pose tab goes past it while the neck is on the Stage and scrolls: Drag moves, Yaw, Up, Roll, Turn, Nod, Lean, Lens and Zoom. No tab scrolls sideways. The controls of the Pose tab look like those of the other tabs; do not squeeze them to save height (user, 2026-12-31). The part Face goes past the limit too while the neck is on the Stage, and scrolls: Neck width, its seventh slider, shows only then.
- "How to use these lessons" (generic numbers, can look robotic) shows only in the Free view of Guides in the Face and Body groups. Never on Home, and never in a Guide whose construction is exact, such as boxes or light.
- The mobile layout is not decided yet.

## Hand-drawn touch

- Two places only: the pencil underline under the Notice heading and the pencil arrow in EmptyState.
- Inline SVG strokes in `ink` or `ink-muted`.
- Never on controls, the Stage or captions, and nowhere else.

## Not this

These are banned. A "less AI" default is still a default.

- Cream or beige backgrounds, a serif display face, an italic or accent-coloured word in a title. A drawing tool is a tool, not a magazine.
- Purple or indigo accents and gradients, glass blur, glows, decorative shadows.
- Uppercase tracked labels above headings, `A · B · C` meta strings, monospace on small labels, an arrow on every link, `01 / 02 / 03` numbering on anything that is not a true sequence.
- Cards around everything, nested cards, one radius everywhere, a coloured stripe on one side of a box.
- Colour as decoration. If you cannot name what a hue means in one word (a group, a line, a state), remove it.
- Emoji, invented statistics, or copy that could belong to any product. Write the specific thing the button does.

## `/design`

- `/design` is the living reference. It runs under `pnpm dev` only and is absent from the production build.
- Every new component appears on `/design` in the same commit, with each state it has (default, hover, focus, pressed, disabled, changed), in a light and a dark column.
- `/design` renders each component through the same props and state the real page uses, never a display-only shortcut, so what `/design` shows is what the site shows.
- `/design`'s own specimen layout (page width, swatch size, grid columns) follows the raw-size rule under [Tokens](#tokens).
