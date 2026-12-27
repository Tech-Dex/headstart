# Jaw, chin and face rules with a ruler

Used by the head Lesson, Step 13 (`chin-point`), Step 14 (`jaw-near-side`), Step 15 (`jaw-far-side`), Step 16 (`jaw-side`), Step 17 (`jaw-turn`), Step 18 (`chin-shape`), Step 19 (`chin-under`), Step 23 (`face-rules`) and Step 24 (`face-dots`), after the [side slices and levels](side-slice-method.md). Steps 20 (`soft-side`), 21 (`cheekbone`) and 22 (`cheek-line`) have their own file: [soft side, cheekbone and cheek line](soft-side-method.md).

## Chin point C

1. From F go straight down, parallel to the up-down axis.
2. From the middle of the chin ring (the end of the up-down axis, carried on down) go forward, parallel to the radius to F.
3. They meet at the standard place of C, two gaps below F and as far forward as F.

The setting Chin comes forward moves C and both ends of the chin forward or back together by up to 0.1 R, and the skin bends between the mouth and the chin; this range is set by eye, no measured source was read.

Loomis (*Drawing the Head and Hands*, Plate 1): "We drop the middle line straight down off the ball" and mark the nose base and the chin on it, in spaces equal to the forehead.

## Jaw corner J

1. From S go straight down. Split the way to the bottom of the slice into two equal parts and add one more: 0.99 R, halfway between the nose base and the standard place of the chin.
2. Rule a line in to the up-down axis, parallel to the ear-to-ear axis, in four equal parts. The first mark in is J, three quarters of the way out, the same share as S on the way to E.
3. For J′ carry that line on through the axis and go as far again.

The setting Jaw width moves J and J′ out or in at the same height, by up to 0.06 R, so three quarters of the way out is only their standard place.

## Ends of the chin

A quarter of R each side of the standard place of C: the first of the four parts of the ear-to-ear axis, carried forward beside the radius to F, then down beside the line from F. Every leg belongs to a Parallel family, so the length stays the same.

The setting Chin width moves both ends by up to 0.05 R, so a quarter of R is only their standard place. `jawStandards` in `parts/jaw.ts` holds the places of the rules for C, for J and for the ends of the chin.

## Side of the jaw

1. Rule a line from the front end of the front-back line through S to the end of the chin. Shade everything between it and the jaw line with one light tone.
2. Halve the lower front quarter of the slice edge: rule a straight line from that front end to the bottom of the slice, mark its middle, and go from S through the middle, just past the edge. Rule a second line from there to the end of the chin.
3. On this head the darkest part starts lower. Halve the rest of the edge by eye, so that a quarter of it is left below, and move the second line down to there. The Stage slides it down with the darker tone.
4. Shade below the moved line once more, then blend the tones.

Where the dark part starts differs a lot from face to face; the caption says that this is one example.

The skin turns slowly here, so none of the lines is an edge. On `jawField` it has turned 46° from straight ahead along the first line, 68° along the second, 84° along the moved one, and 85° on the flat part above the jaw line. `parts/jaw.spec.ts` checks these numbers. The settings Chin length, Chin width and Jaw width change the last two to between 80° and 85°, and the first two by 1°. With Chin comes forward the three lines bend with the skin below the mouth, by up to 0.07 R off the straight line, and the first two can change by up to 4°. `shape.spec.ts` checks the three lines on every tested shape.

All lines lie on the form. The flat side runs up to 0.064 R past the edge of the slice there (0.04 to 0.09 R on the shapes a learner can set), so the second line and the moved one start just past the edge; from the edge itself a straight line would sink into the form.

The first line is from Loomis: Plate 9, basic planes, one straight line from the side of the head to the end of the chin, and Plate 1, bottom row; both are read from the drawings, his text gives no rule. Fine Art Tutorials, [Loomis method](https://finearttutorials.com/guide/loomis-method/), drops a line "from the corner of the near side brow down to the near side corner of the chin to represent the plane change". The second line, its move and the two tones are this Guide's choice; no source was found for them. The [cheek line](soft-side-method.md) later refines the first line: it bends through K.

## Round chin

1. Cut the corner: mark the middle of the way from C to the end of the chin, and the first of four equal parts from that end to the jaw corner. Join the two marks with a short straight line. The other end is the same.
2. Soften the cut: one curve on each side, from the bottom of the side slice through the jaw corner, along the jaw line, just inside the cut and under the middle of the chin. At the chin it leans 30° forward from the lowest edge, so that it fits a level head and still goes round the front of the chin when the head is tipped up. It runs a little behind C, because the front edge is round too. The 30° is our choice.
3. Rub out the corners.

The user found an earlier version with a ball for the chin hard to follow; a cut needs only two marks and a ruler. Where the marks lie is this Guide's choice.

## Under the chin

The underside lies between the two jaw lines and runs from the chin back to the ball. It meets the ball a little below and behind the line from J to J′, which is inside the head. The jaw line is the edge where the side of the face turns under. At the chin the front rolls into the underside: one curve in the middle plane goes down the face, round the chin and back under it. The underside slopes up towards the back by about 18° (15° with the shortest chin, 22° with the longest), so it shows only when the head is tipped up more than that.

## Face rules

| Rule | Height | Ends on | Dots, in % of the rule from the middle to its end |
|---|---|---|---|
| Eyes | halfway from the top of the ball to the chin | the up-down lines through S and S′ | 25 inner corner, 50 pupil, 75 outer corner |
| Nose base | the nose base level | the bottoms of the side slices | 25 wing |
| Mouth | a third of the way from the nose base to the chin | the jaw lines | 45 corner |

Each rule is a straight chord through the up-down axis; its wrap is the level curve round the front of the face. A dot on the wrap is straight ahead of its place on the chord, so the share is measured along the chord, not along the curve. The Stage draws the straight half on the side facing the learner and a line forward from each mark to its dot. The gap from the nose base to the chin is split into three equal parts twice, on the line down to C and on the proportion line, which gets the tick Mouth at the first mark. On the face the mouth rule covers that mark, so it is a dot, labelled ⅓. The up-down axis carries two equal halves marked ½, from the top of the ball to the middle of the chin ring; the eye rule runs through the place where they meet. The percentages count from the axis.

The setting Chin length moves the chin (C, its two ends and the chin ring) and the mouth, which stays a third of the way down. The eyes and the jaw corners stay. So halfway from the top of the ball to the chin is only the standard place of the eyes, and 45% only that of the mouth corners: the mouth keeps its width while the mouth rule gets shorter or longer. Jaw width changes the length of the mouth rule too, so it moves that standard place by up to 0.02 R. Chin width does not: the mouth rule ends above J. Eye spacing moves the three dots of the eye rule by up to 0.04 R, so 25, 50 and 75% are only their standard places; the wing stays. Nose width moves the wing by up to 0.03 R, so 25% is only its standard place. Mouth width moves the corner of the mouth by up to 0.04 R. `chinStandard` in `parts/slices.ts` and `faceStandards` in `parts/face-rules.ts` hold the places of the rules.

## Where the numbers come from

Sources: Andrew Loomis, [Drawing the Head and Hands](https://archive.org/details/andrew-loomis-drawing-the-head-hands), Plates 1, 18 and 19; Proko, [How to Draw the Head from Any Angle](https://proko.com/course-lesson/how-to-draw-the-head-from-any-angle/notes).

- Loomis: the equal gaps, the face line dropped from the ball, the jaw line that "connects about halfway around the ball", the eyes at half the height of the head, and the pupils at the quarter points of a face "about two units wide".
- Proko: the jaw starts "about halfway into the oval, or a little bit farther back".
- Wacom, [How to draw a mouth](https://wacom.com/en-br/discover/draw/how-to-draw-a-mouth): the mouth "lies on the first subdividing line between nose and chin", so "the distance from mouth to chin should be about twice the distance from mouth to nose". This is the third of the mouth rule. Two checks agree:
  - Measured people: 0.32 of the way, men and women alike. This adds the averages of nose base to upper lip and of the red of the upper lip, and divides by nose base to chin: (15.7 + 7.64) / 72.3 mm and (14.0 + 7.56) / 66.5 mm ([Kesterke et al. 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4841054/), Table S6).
  - MakeHuman, the mean of man and woman: 0.31. Its heights are rounded to 0.01 R, so this can be off by about 0.02.
- This Guide's choice, because no source gives a number: the place of J, the width of the chin, the nose wing and the mouth corner. They are recorded as `measured`, but the test of the percentages is weak: the dots are placed from the same percentages.

## The form

`jawField` in `form/jaw.ts` is the tightest skin round the ball, both jaw corners and the front edge of the chin, cut by the two flat sides. So the line from F to the standard place of C, the line from J to the chin and the front edge of the chin lie exactly on it. A chin that comes forward takes the skin along (`takenAlong` in the same file): not at all from the mouth up and at the jaw corners, fully at the front of the round chin, and evenly along the line from J, which stays straight. The line from F to the standard place of C then leaves the skin below the mouth. `field.spec.ts` checks this. The skin leaves the ball where the direction from the middle points past the plane that touches the ball and holds a mark of the jaw, so that place follows the jaw. `jawShapeField` rounds that skin below the mouth; from the mouth up it is the same, so that rounding does not move the face rules and their marks. Step 20 softens its sides and Step 21 adds the cheekbone, and every later form is built on that one (`FACE_FORM` in `field.ts`): the wraps of the face rules lie on it, and their straight chords still end on the lines of the block. The nose rule ends on the edge that Step 20 softens, so there its wrap ends 0.019 R inside the chord.

## Where it holds

- On the 3D form: exact at any lens.
- On paper: equal parts are equal in the flat view only.
- In a level side view the lines that run left and right are dots.
