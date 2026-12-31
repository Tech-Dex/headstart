# Neck and shoulders

The form that carries the head: a torso, a neck and what lies on them. The Free view shows the finished form with the switch Neck and shoulders. The Neck Lesson shows it one part at a time.

The numbers are in R, the radius of the circle. "Up", "out" and "forward" are measured from the pit of the neck unless a line says otherwise.

## Places

| Place | Where | Follows |
|---|---|---|
| Pit of the neck | a third of the head's height below the chin, 0.3 forward of the ear-to-ear axis | the chin |
| Knob | 0.1 below the chin, 1.1 behind the pit | the chin |
| Shoulder points | 2.0 to each side, at the height of the pit | the pit; they stay 4.0 apart |
| Neck side at the jaw | half the neck width, further out or in with the jaw corner | the jaw corner |
| Neck side at the base | half the neck width, halfway from the pit to the knob | the chin |

The shoulder points are marks for the drawing, level with the pit from front to back too. The top of the shoulder on the form lies about 0.6 further back.

The pit, the knob, the shoulder points and the base stay with the body when the head moves. In between, each height of the neck follows a turn and a lean of the head by its own share: wholly from 0.5 below the ball's middle up, where the side muscles start, about 0.9 at the top of the trapezius, and about half at the corner of the throat. A nod starts 0.3 higher, or the back of the neck would leave the knob.

The head nods up to 45° down or back (`bend.ts`), first about its own ear-to-ear axis, then it turns, then it leans. It tips back about a place under and just behind the ear. Down to the chest it goes about a lower place, further forward: about the one under the ear the chin went into the throat. On a head that is turned or leaned as well the nod goes less far: 20° at 60° of turn, 15° at 30° of lean and 10° at both. Beyond that the pose looks like nobody's (user, 2026-12-31), although the form is right there: MakeHuman's skeleton gives the same outlines. The numbers are chosen by eye. A source says only that tipping back with a lean takes the most off the range of the neck, and gives no number for it. `nodLimit()` has the rule.

## Lines of the Lesson

The lines that place the marks of the body belong to the body. The model works them out on a head that is lined up with it, and then gives them the turn, the lean and the nod, in the frame of the head (`parts/pit.ts`). So a bar keeps its length in every pose, and its caption says to measure with the head straight above the body. A bar is in a Parallel family of the head only while it is parallel to its Reference line within the 0.5° of the Claim test: a turn alone keeps the upright bars parallel, a lean alone the ones that run forward, a nod alone the ones from side to side. Otherwise it is in a family of the body (`BODY_FAMILIES`), because the bars stay parallel to each other in every pose.

Step 1, `pit`: the height of the head stands as a line through C, straight in front of the face, in three equal bars. A fourth bar goes on down from C, and from its end a line goes straight back to the pit. The caption gives no number for the way back, because the sources differ: measured sizes and plates put the pit from about 0.1 to 0.5 in front of the ear-to-ear axis.

Step 2, `shoulder-line` (`parts/shoulders.ts`): the shoulder line through the pit, 2 R to each side. R comes from the ear-to-ear axis: it is marked there on both sides, and a thin line on each side carries it down from E and E′ to the first mark, and the second half is as long again. These two lines go 0.3 forward on the way down, so they are not parallel to the up-down axis and no text says so. Life Drawing Academy also halves the width of the shoulders at the pit and splits it in four equal parts, but no drawing source gives the width in heads: the 4 R lie between the measured 3.90 (women) and 4.17 (men).

The shoulder line is in the ear-to-ear family within the 0.5° of the Claim test. Beyond it the line has no family, and `comparedTo` gives its card the angle to the axis. The Body plane is a disc as large as the Middle plane, with the pit on its edge.

Steps 1 to 5 show no torso and no Body plane. A torso that appears before the shoulders are drawn looks like a part that the learner has to draw, and without it the plane cuts nothing. Both come with Step 6, `bone-gap`, whose caption says that the torso is given.

Step 3, `knob` (`parts/neck-base.ts`): a line runs straight back from C, and another straight down from the back of the ball. The knob is 0.2 in front of their corner and 0.1 below it. The caption gives no number for either and says "by eye": the measured height is 0.07 (men) to 0.16 (women) below the chin, and Life Drawing Academy puts the knob level with the chin in men. The measured place from front to back is 0.02 in front of the corner, ours 0.2, and the survey spreads by about 0.25.

Step 4, `neck-base`: the sides are level with the middle of the line from the pit to the knob. The standard half width, 0.6, is three fifths of the part of the shoulder line beside the pit, and two lines carry it up. No drawing source gives a neck width as a rule: the 1.2 lies between the measured 1.12 (women) and 1.27 (men). The oval runs through the four marks, inside the finished neck by up to 0.18. Its plane is parallel to nothing.

Neck width moves the side marks off their standard place. A Standard mark of the body has `toBody`, so its distance is measured along the body and stays the same in every pose. The lines of the head are kept while only Neck width changes: the page gives the width to the model next to the turn and the lean, not with the shape that waits for a new head.

Step 5, `neck-sides` (`parts/neck-sides.ts`): both sides from behind the jaw corner to the side marks, and the front from under the chin to the pit. The tops come from lines of the head Lesson (user, 2026-12-29). The Step shows again how the jaw corner was found (`jaw-drop`, `jaw-in`, `jaw-curve`); from it a short line runs straight back, 0.16, by eye nearly one of the four parts of `jaw-in` (0.1875). The neck can be wider or slimmer than the jaw, so the side starts beside its end. From C a line runs back along `chin-forward` to the front of the tube, a little past halfway to the up-down axis. These lines go with the head, so they stay true on a turned or leaned body. No text calls the sides parallel: the tube is narrower at the jaw than at the base on most heads. The three lines leave with Step 6, because the torso covers the foot of the tube there.

Step 6, `bone-gap` (`parts/collarbones.ts`): the gap is one eyeball (Proko), drawn as a bar on the shoulder line. The same bar stands on the eye that is nearer to the learner, and two thin lines join their ends. These two only say that the bars are equally long, so they need no arc on a turned body.

Step 7, `collarbones`: the user found the bone hard to draw on a turned body, because an S with only its two ends is a guess (2026-12-29). So straight lines find it first, and they work in every pose:

- **Bend**: from the first mark of the shoulder line, halfway to the shoulder point, 0.125 up, then a third of R straight back.
- **End**: from the shoulder point half of R straight back, then a quarter of R in, parallel to the shoulder line.
- **Three cuts**: along the shoulder line for half the gap, then to the bend, then to the end. The S rounds them, and rises above the outer one.

The two lines back are parallel to `pit-back` and give the angle of the turned body. Their lengths are shares of a part of the shoulder line, not of `pit-back`, which changes with the chin. They are read off the form and the caption says "by eye", because no drawing source gives them. The bend and the end lie within 0.05 of the bone on every tested shape. Each bone runs along the top of its ridge to the end of the bone on the form, 0.25 inside the shoulder point and 0.5 behind it.

Step 8, `bone-cylinder`: the bone itself, drawn as a cylinder (user, 2026-12-30: a contour alone does not show why it bows, and the learner has to see how the cylinder is drawn). The S lies on top of the bone, so the middle line is the S again, a little lower. At four places both axes come first and then the ellipse: the minor axis lies along the middle line, as in the lesson about organic forms on the old site. Then the cylinder grows along its middle. It is the bone of the form, with the same middle and thickness (`COLLARBONE_ROUND` in `form/neck-parts.ts`). Its first ring is 0.39 as wide as the gap between the bones.

- **Round forms** are lines of the kind `tube`: rings one after the other (`roundOf` in `form/strand.ts`), shaded, and they write their depth. `coveredBy` lets them show through the skin on them, 0.35 for the bone and 0.2 for the others, so the neck, the jaw and the back still cover them. They cannot be clicked, like a plane.
- **Axes of a small ring** (`ringAxis` of a line): its points are the ring, and `ringAxis()` in `projection.ts` picks the two diameters that are the long and the short axis for the view. They lie in space, so the body covers them like the ring. In the flat view they are exact; with the strongest lens they are within 4% of the widest and the narrowest width.
- **They are only in the Lesson**, not in the Free view (`ROUND_FORMS` in `model.ts`).

Step 9, `bone-contours`: four Cross contours over each bone, square to it (`CROSSES` in `form/skin-lines.ts`), 0.2 to each side. On Neutral they rise 0.04, 0.07, 0.06 and 0.03 over the torso without a bone, from the pit to the shoulder. The upper side of the bone faces up to 50° (near the pit) to 90° (from the middle on) above the front, the lower side within about 13° of straight ahead, except near the shoulder, where it faces halfway up. So the caption says "more upwards" and "more to the front". No text calls a bow the highest: near the shoulder the shoulder itself lifts the line. On a bone seen square on the lines are nearly straight on the page.

Over the bone the contour runs along its ring, at most 0.02 off it, and at its ends it is 0.12 to 0.18 away.

Step 10, `side-muscle` (`parts/side-muscle.ts`): both edges start on the ring of the nose base, 0.165 and 0.5 behind the ear-to-ear axis, so the back line of the ear lies halfway between them. The front edge ends beside the pit and the back edge at the inner end of the collarbone.

Step 11, `side-muscle-end`: the thirds of the collarbone are drawn on the bone in two colours, measured along it. The second end leaves the back edge of the muscle and reaches the bone inside the first third.

Step 12, `muscle-contours`: two level Cross contours round the side of the neck, 0.16 and 0.27 above the pit, over both ends of the muscle. The gap between the ends shows as a dip of the lower one only, and of the upper one not in every pose, so no text names it. The Step shows both ends as round forms first: the first end as a cord with its middle line, both axes and an ellipse at two places, the second as a flat band 0.23 wide and 0.04 thick. The ellipses are square to the cord, or their minor axis would not lie on its line; the contours stay level. Over the first end the lower one turns by about 50°, and by 70° on the working side of a neck turned 45°; over the second end by about 20°.

Step 13, `slope-start` (`parts/trapezius.ts`): the slope mark, from marks of earlier Steps. The lines that carried 0.6 up to the middle of the base of the neck go on as far again and end level with the knob, 0.6 beside it. The knob's own lines are shown again. From there it is 0.25 forward, by eye a little more than one fifth of R.

Step 14, `trapezius`: how high and how broad the muscle gets. The form grows here by up to 0.11 on the slope from the neck to the shoulder, by up to 0.17 at the back corner of the neck, and by up to 0.08 beside the middle of the back, which changes the outline at yaw -60. Earlier versions drew only some edges, and the user saw a form that grew without being taught (2026-12-29). A Step that adds to the form also shows the size and the place of all that it adds.

- **Shade** (`shadedWith` in the Step, `addedTo` in `form-mesh.ts`): the worker marks each place of the mesh that stands out from the form before it by more than 0.008. The Stage shades those places, so no part of the growth can be missed from any side, and the shade follows a drag. It costs about 80 ms more in the worker, for the forms in `SHADED_FORMS` only.
- **Two cuts**: from the top on the skull to the slope mark, and from there to the end of the collarbone. The top is on the ring of the nose base, behind the back edge of the side muscle by a third of the gap between its two edges.
- **Top edge**: the curve along the two cuts. From the front it is the outline of the shoulder. The straight slope lies within 0.08 of the height of the form on every tested shape. The lengths are read off the form, because no source gives the slope.
- **Line down the back**: from halfway between the top and the middle of the back to the knob. Seen nearly from the side it is about the outline of the back of the neck: at yaw 70 within 0.07 on Neutral and 0.09 on every tested shape, but at yaw 60 up to 0.14 and 0.16 inside it.

Step 15, `trapezius-edge`: the front edge, from the same top round the corner to the second third mark. The corner is the side mark of the base of the neck. The edge rounds its two cuts, up to 0.25 above the corner. The Hollow mark lies between the two muscles. No text calls an edge of these muscles parallel.

Step 16, `throat` (`parts/throat.ts`): the corner of the throat, the underside of the jaw back to it, and the front of the throat down to the pit. The form gains a low ridge in the middle, by up to 0.1 at the corner, and the Stage shades it.

- **Corner**: the place where the front of the neck and the underside of the jaw are deepest between each other. On a head that is lined up it is 0.05 to 0.11 above C and up to 0.15 in front of the end of `chin-back`, on every tested shape. The caption says "by eye", because no source gives a number. On a turned or leaned body its height over C goes from 0 to 0.19, and in a nod it goes further both ways, so the page looks for it in each pose (`frontOf` and `cornerLevel` in `form/skin-lines.ts`).
- **Looked for from inside**: a ray forward from the neck leaves the throat and enters the chin again. `surfaceDistance()` can then find the chin, so `frontOf` goes from inside to the first skin.
- **Width**: the ridge is 0.7 to 1.3 times as wide as the gap between the collarbones, which gives the caption a drawn reference.
- **Adam's apple**: a ball in the thickest place of the bump, with one ring and one Cross contour over it (user, 2026-12-30). Its line and its mark are in the Lesson only when the shape has `adamsApple`; the text is the same for all. The page gives `adamsApple` to the model next to the neck width, because the shape that waits for a new head leaves both out. The mark is about halfway from the corner to the pit. Gray puts the bump a finger's breadth below the hyoid; ours lies a little lower, so the caption gives no length.

Step 17, `vein`: one light line along the ridge of the form, on each side. It starts a little below the jaw corner, just behind the front edge of the side muscle, crosses the back edge and ends above the collarbone, outside the first third mark. Richer (pp. 76-77) and Gray give this path and the strain; the review of its variations is why the caption calls it only a common one. `light` of a line draws it one weight down, and unlike `helper` it stays a line of the drawing. Under it lies the vein as a thin cylinder with two rings; both axes come before each ring, a few pixels long until the learner zooms in. Two tiny Cross contours, 0.06 to each side, lie at 0.5 and 0.87 of its length. On Neutral they rise by 0.010 and 0.006. Higher up they meet the fold under the jaw in the furthest poses.

Step 18, `outline`: the outline of head, neck and torso as one line, with no line where one runs into the next (`outlinedFirst`). The Stage also draws the cut edge at the bottom of the torso, so the caption tells the learner to fade the lines out there. The muscles and the collarbones stay at normal weight the axes stay faint and the lines of the construction are gone.

Step 19, `turn-body`: draws nothing and turns nothing by itself. Its Turn note has Left, Straight and Right. Left and Right turn the body 45° and keep its lean; Straight sets both to zero. The caption is true for each of them, so it says "With Straight" and "When the body is turned".

### In the Free view

With Neck and shoulders on, the Free view draws its own lines of the head and those of the neck and the body from the last Step (`figureOf` in `model.ts`). So a line that the last Step shows or hides does the same there. Layers offers every other line of the neck too, except those that only carry a length: each `helper`, the four parts of the height, the width of the eyeball, the gap between the collarbones and the thirds of the bone, and except the Cross contours, which explain one form in one Step and would add 16 rows. The thirds also lie on the collarbone, so a click would find the bone. With the switch off, the Free view gets the records of the head alone.

### Lines on the skin

`tubeOn()` in `form/neck-tube.ts` is the part of the form that needs no torso, so the lines can use it without loading the torso grid.

- A line of the tube runs from a place that goes with the head to a place of the body. Both are laid on the straight tube, the way between them is put on its skin, and the result is bent as the form is. So a turned head gives a curve round the neck, and its top stays behind the jaw.
- The marks at the top go with the head exactly. The skin under them turns a little less, so the start of a line can lie up to 0.055 beside its mark.
- The lines on the bones and the muscles (`form/skin-lines.ts`) need the whole form. It is made on the page from the same parts (`grownOn()` in `form/neck-grown.ts`), with a small piece of the torso grid (`form/torso-near-grid.ts`, 25 kB). Run `node scripts/torso-near.ts` again after `scripts/torso-grid.ts`; `torso-near.spec.ts` fails if the two differ.
- A later part moves the skin under an earlier line. The line of a muscle is laid on the form of each Step (`onBody` of a line), and only when that Step draws it.
- The collarbone keeps the place where Step 7 draws it. A first version was laid on each form, and the user saw the bone move by up to 0.043 when the trapezius came. Now the muscles cover it by up to 0.05, and `coveredBy` of a line or a mark lets it show through skin of that depth.
- A muscle line is a curve through a few places of the strand, put on the skin, evened out and put on the skin again. Without the evening it had kinks where it crossed a crease. On a later form it only comes out with the skin.
- In the crease under the jaw a line of a muscle or the vein can lie up to 0.03 off the skin, in the furthest poses of slim necks. The front edge of the trapezius ends on the collarbone, 0.026 under the skin. Everywhere else a line is within 0.012.
- A Cross contour does not go to the nearest skin as a muscle line does: each of its places looks for the skin from inside the form, all in one plane, so it goes straight over the form. The worker sends its places only for the form of the Step that draws it.
- While a part is dragged, the lines have the pose of this moment and the neck is the last built one, bent to it. On a move of a quarter of the range they stay within 0.015 of each other for every tested shape, and on a jump over the whole range within 0.05 (the most is on a wide neck), until the rough neck comes. The lines of the muscles do not take the new pose at once: the muscles do not start to work in a bent neck, so new lines would lie up to 0.14 beside it. They stay on the neck of the Stage and bend with it (`followed` of a line), and are made again with the next neck. The neck worker works out the places of those lines and sends them along with the neck (`solvedLines` in `form/skin-lines.ts`), and `following` works out only once what a bend does not change. The bone does not move with a turn or a lean (by less than 0.001), so its line is always that of the straight neck. In the crease under the jaw they can be 0.025 further off.

When the head has moved on the body the lines of Steps 1 to 3 no longer start at C, E and E′. An arc (`arcOf` in `parts/body.ts`) joins each start to its mark: the way of the mark about `PIVOT`, with the turn, the lean and the nod growing together. A nod has a middle of its own, so there the arc is not a part of a circle about `PIVOT`. While head and body are lined up it has no length.

`BODY_FAMILIES` (`parts/body.ts`) also holds the lines that run from side to side of the body. The Box asks only for the axes of the head, not for these families. The Boxes of the neck and the torso (`bodyBoxEdges` in `parts/box.ts`) lie along the axes of the body. That of the neck is worked out from the marks of its base and the top of its tube, so in a nod or a lean it gets taller or deeper.

What belongs to a side of the body (a near-side label, a line in `nearOnly`) has `outward`, the way its side faces. Without it the Stage would take the near side of the head, which can be the other one.

## Forms

`NECK_FORMS` in `form/neck-forms.ts` lists them in the order of the Lesson. Each one is the form before it plus one part from `form/neck-parts.ts`. A Step names its form in `body`. No Step shows `torso`: it is there because the next forms are made from it.

| Form | What it adds |
|---|---|
| `tube` | a tube that stands alone on the tilted base, cut off along it. It goes through the pit, the knob and both side marks for every neck width, so it is not round when the neck is wide or slim |
| `torso` | the torso, its own neck cut off along the tilted base, and a round tube instead of the one before, leaning forward as it rises, joined softly with the torso. Under the jaw both tubes are 0.91 of the neck width, because the muscles fill the neck out to its width |
| `collarbones` | two shallow S curves and the hollow of the pit. The skin rises 0.19 from the middle on each side, so the gap between them is one eyeball (0.375). They end on top of the shoulder, 1.75 out and 0.6 behind the pit |
| `side-muscle` | on each side a cord from behind the ear to the pit, with a broad, thin sheet at the skull |
| `side-muscle-end` | the second, flat end, on the inner third of the collarbone (0.52 out): a strand so thick and deep that only a low part of it comes out |
| `trapezius` | from the base of the skull down the nape and out to the outer third of the collarbone (1.35 out) |
| `throat` | the corner under the chin and a low column down to the pit |
| `vein` | a ridge about 0.01 high, from the jaw corner across the side muscle to behind its second end (0.8 out) |

The Adam's apple is part of `throat`. It is a bump about 0.05 high from 0.18 to 0.56 below the chin, and it shows only when the shape has `adamsApple`. That follows the Starting point: Man has one, Neutral and Woman have none, and no slider changes it. Its middle line is straight: with a bent one the skin had a small corner in the middle of the bump, and a thinner, higher one looked like a knob.

## Neck width

A Shape setting in the part Face: a share of 1.2, from -15% to +15%, Man +6%, Woman -7%. The head does not know it (`headOnly` in `shape.ts`), so a change builds the neck and the torso again and never the head. The torso is built again only for another width, because its skin under the neck moves by up to 0.033; for another chin it only moves up or down. While the slider is held the torso is rough too.

The bones and the lower ends of the muscles are placed from the pit, because the torso is the same for every head with the same neck width. Only the second end of the side muscle moves with that width. The muscles get thicker and thinner with the neck width.

## The side muscle

It is laid on the tube, not modelled as a free cord: at rest it lifts the skin by about 0.02, so it hardly shows while the head looks ahead. When the head turns 60°, the muscle on the side away from the face runs straight from behind the ear to the pit and stands out more and more on the way down, and the other one goes round the neck and sinks in. Richer's plate 88 shows the same. Under the jaw corner the sheet, the cord and the second end meet. On the working side they lie deeper there: a first version lifted them all, and the user saw a lump on the outline and a hard edge down to the collarbone. A first prototype used a round cord all the way up; the user saw that it looked wrong behind the ear, where the real muscle is broad and thin.

The muscle that stands out is shortened and working. Never write that it is stretched.

## While a part is dragged

The neck on the Stage is always the last built one, bent to the pose of this moment by the same rule that builds it (`form/neck-bend.ts`). While a part or a slider is held a rough neck is built behind it, and after the release the full one.

- The worker lays each built neck out straight once and sends that along, so the page only bends it: about 3 ms on a main thread that is slowed four times.
- The skin within 0.3 of the head goes with the head as a whole. Without that, the skin under the chin turned only half as far as the jaw and stood up to 0.17 away from its place after a turn of 60°; now it is at most 0.10 on Neutral, where the muscle should work and only bends along.
- The muscles do not start to work or rest in a bent neck. That comes with the rough one.

What made the build faster, with the same visible skin (to about 0.0001): a part of the neck that is too far away to join is not worked out (`enough` in `Field`), a bent place is straightened once for all parts, and the mesher asks a block near the skin again in halves. The last one leaves every mesh of the head as it was, to the bit.

## Skin without lines

- A strand (`form/strand.ts`) measures the distance to a smooth curve. A first version measured to straight pieces of it, which left rings round the nape and the throat.
- Its radius follows the same kind of curve as its places.
- The neck is laid out straight, and then the space round it turns, leans and nods (`bentAbove()` in `form/neck-bend.ts`): not at all at the base, wholly at the skull. A tube along a bent middle line folded the skin on the inside of the bend. Over the shoulders the trapezius mixes back to its straight field, so the torso stays still (its skin moves by less than 0.006).
- The neck and the torso are built in the frame of the body, and the Stage group carries them to the head. Only the neck is built again for another turn, lean or nod.
- In a nod down the corner of the throat comes to lie lower on the neck and the chin covers more of the throat; tipped back it lies higher. The Adam's apple moves along, so that it stays between a third and two thirds of the way to the pit.
- A strand must not bend sharply under the skin. With a sharper bend of the trapezius at the shoulder, a long or wide neck had a crease there.
- A strand may skip its exact distance only for places further away than the widest join (0.5), or than the join that asks for it reaches (`enough`). With 0.3 the skin tore along the border of the two meshes.
- The grid of the torso ends 0.84 above the pit. Without the soft limit below that height (`GRID_TOP`) a faint line ran across the nape.
- The meshes of the neck and the torso overlap from 0.22 to 0.5 below the pit, on the smooth chest. Higher up, under the inner ends of the collarbones, the coarser torso came through in small specks. At the sides they overlap from 0.91 to 1.19 out, across the collarbone, where it is lower and no speck was seen. An overlap of 0.14 left a thin line across the chest and over the shoulder. It must not start nearer the neck, because there the skin follows the head, and the page keeps one torso for every head with the same neck width.

- The outline goes round each mesh on its own, so it would also draw the cut edge of a mesh that runs on under its neighbour. `outlinedFirst` leaves those triangles out; the two meshes change over halfway along their overlap.

`neck-skin.spec.ts` checks the skin on every form, and the finished form on Man and Woman and at both ends of the sliders for chin, jaw and neck width. `pnpm shots free --zoom pit`, `nape` or `shoulder` shows it close up.

## The cut across the collarbone

Measured square to the bone, in the middle of each third (Neutral, form `collarbones`), as the rise over a straight line between the two feet, and how far the skin turns over it:

| Third | Before ticket 18 | Now | MakeHuman, average man |
|---|---|---|---|
| inner | 0.031, 38° | 0.046, 62° | 0.002, 2° |
| middle | 0.052, 56° | 0.063, 82° | 0.010, 13° |
| outer | 0.076, 47° | 0.080, 53° | 0.072, 42° |

In the outer third most of the rise is the shoulder itself: without a bone it is 0.074. There the bone adds about 0.03.

- **Measured bones**: 11.6 mm (narrowest middle part), 23 to 25 mm (inner end) and 11 to 13 mm (outer end, from top to bottom; about 22 mm from front to back). With R about 98 mm that is 0.12, 0.24 and 0.12. So the middle now rises by half the thickness of the bone.
- **Gray and Richer**: the inner two thirds are rounded or like a prism, the outer third is flat from above to below. The whole upper surface lies right under the skin and shows.
- **MakeHuman** hardly shows a bone, because it is an average body of average weight. Here it was not followed.
- The second end of the side muscle turned by 39° over 0.15 before, sharper than the round first end (49° over 0.28), although the caption calls it flat. Now it turns by 20° over 0.18, and nearly the same on slim and wide necks.

## Compared with references

- **Richer, plate 108 (front) and 73 (side)**, scaled from the top of the head to the chin: our neck is a little narrower than his muscular man, and its slope into the shoulder lies near his line. Our nape is a little further forward.
- **Richer, plate 88 (head turned, seen from the front of the body)**: the side muscle away from the face runs nearly upright from the ear to the pit and stands out, as in the plate.
- **Richer, plate 87 (head bent down and back, seen from the side)**: down, the nape is long and round and the throat goes out of sight under the jaw; back, the nape is short, the throat is long and both side muscles show, as in the plate. His models go further than our 45°, and he also draws folds of the skin, which we leave out.
- **MakeHuman base mesh, nodded 45° down and back** with its own skeleton (0.2 of the nod at each of the three joints of the neck, 0.4 at the skull): the outlines of the head, throat and nape lie close from the front, the side and turned by 45°. MakeHuman's skull goes about 0.3 lower in the nod down, where its chin sinks into its own throat, and about 0.3 further back when tipped back.
- **MakeHuman base mesh**: front, side, turned and back outlines of the neck lie close, also under the ear and along the throat.
- **Distance round the neck**, at its thinnest from the chin down: Neutral 3.75, Man 3.96, Woman 3.54. The survey gives 3.75 (the middle of men and women), 3.98 and 3.52. `neck.spec.ts` keeps them within 5%, a little lower down.

A first finished neck was 4.10, 4.31 and 3.88 round, and the user found it too thick to look human. Its back was right. The throat and the front of its sides stood about 0.1 too far forward, and under the ear it was 0.06 too wide on each side. Making only the width smaller would not have found that: compare the cut across the neck with the reference, not only the front outline.

## Sources

The numbers, with a tag for measured, convention or own, come from the neck research of the revamp (private tracker). Its main sources:

- Paul Richer, *Artistic Anatomy*, translated by R. B. Hale, plates 73, 87, 88 and 108.
- Henry Gray, *Anatomy of the Human Body* (1918).
- George Bridgman, *Constructive Anatomy*.
- [ANSUR II](https://www.openlab.psu.edu/ansur2/) (2012), body measurements.
- Life Drawing Academy, [How to Draw Neck and Shoulders](https://lifedrawing.academy/drawing-lessons/how-to-draw-neck-and-shoulders).
- Proko, [How to Draw Neck Muscles, Anatomy and Motion](https://www.proko.com/course-lesson/how-to-draw-neck-muscles-anatomy-and-motion). Its video and that of the next one were not watched in full.
- Proko, [How to Draw Neck Muscles, Form](https://www.proko.com/course-lesson/how-to-draw-neck-muscles-form).
- Drawabox, [Lesson 2](https://drawabox.com/lesson/2), on contour lines. The page refuses automated requests, so only search extracts of it and of its reviews were read.
- Proko, [How to Draw Cross Contour on 3D Forms](https://www.proko.com/course-lesson/how-to-draw-cross-contour-on-3d-forms/notes). Only the teaser and the comments are free.
- The Virtual Instructor, [Cross Contour Lines](https://thevirtualinstructor.com/members/25-days-to-better-drawings-day-six-cross-contour-lines). Only the description is free.
- Sizes of the collarbone: [PMC7609512](https://pmc.ncbi.nlm.nih.gov/articles/PMC7609512/table/Tab3) (both ends), [MDPI](https://www.mdpi.com/2673-4036/6/2/9) (middle) and [a Turkish study](https://dergipark.org.tr/tr/download/article-file/535902) (outer end), read as search extracts; its cross-section: [Walters and others, 2010](https://www.scielo.org.za/j/saoj/a/FjwSQ5ry43wSHxc84M3bgvH/?lang=en).
- The [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh (CC0). The torso is made from it by `scripts/torso-grid.ts`.
