# Jaw, chin and face rules with a ruler

Used by the head Lesson, Step 11 (`jaw-near-side`), Step 12 (`jaw-far-side`), Step 13 (`chin-shape`), Step 14 (`chin-under`) and Step 18 (`face-rules`), after the [side slices and levels](side-slice-method.md). Steps 15 (`soft-side`), 16 (`cheekbone`) and 17 (`cheek-line`) have their own file: [soft side, cheekbone and cheek line](soft-side-method.md).

## Chin point C

1. From F go straight down, parallel to the up-down axis.
2. From the middle of the chin ring (the end of the up-down axis, carried on down) go forward, parallel to the radius to F.
3. They meet at C, two gaps below F and as far forward as F.

Loomis (*Drawing the Head and Hands*, Plate 1): "We drop the middle line straight down off the ball" and mark the nose base and the chin on it, in spaces equal to the forehead.

## Jaw corner J

1. From S go straight down. Split the way to the bottom of the slice into two equal parts and add one more: 0.99 R, halfway between the nose base and the chin.
2. Rule a line in to the up-down axis, parallel to the ear-to-ear axis, in four equal parts. The first mark in is J, three quarters of the way out, the same share as S on the way to E.
3. For J′ carry that line on through the axis and go as far again.

## Ends of the chin

A quarter of R each side of C: the first of the four parts of the ear-to-ear axis, carried forward beside the radius to F, then down beside the line from F. Every leg belongs to a Parallel family, so the length stays the same.

## Round chin

1. Cut the corner: mark the middle of the way from C to the end of the chin, and the first of four equal parts from that end to the jaw corner. Join the two marks with a short straight line. The other end is the same.
2. Soften the cut: one curve on each side, from the bottom of the side slice through the jaw corner, along the jaw line, just inside the cut and under the middle of the chin. At the chin it leans 30° forward from the lowest edge, so that it fits a level head and still goes round the front of the chin when the head is tipped up. It runs a little behind C, because the front edge is round too. The 30° is our choice.
3. Rub out the corners.

The user found an earlier version with a ball for the chin hard to follow; a cut needs only two marks and a ruler. Where the marks lie is this Guide's choice.

## Under the chin

The underside lies between the two jaw lines and runs from the chin back to the ball. It meets the ball a little below and behind the line from J to J′, which is inside the head. The jaw line is the edge where the side of the face turns under. At the chin the front rolls into the underside: one curve in the middle plane goes down the face, round the chin and back under it. The underside slopes up towards the back by about 18°, so it shows only when the head is tipped up more than that.

## Face rules

| Rule | Height | Ends on | Dots, in % of the rule from the middle to its end |
|---|---|---|---|
| Eyes | halfway from the top of the ball to the chin | the up-down lines through S and S′ | 25 inner corner, 50 pupil, 75 outer corner |
| Nose base | the nose base level | the bottoms of the side slices | 25 wing |
| Mouth | a third of the way from the nose base to the chin | the jaw lines | 45 corner |

Each rule is a straight chord through the up-down axis; its wrap is the level curve round the front of the face. A dot on the wrap is straight ahead of its place on the chord, so the share is measured along the chord, not along the curve. The Stage draws the straight half on the side facing the learner and a line forward from each mark to its dot. The up-down axis carries two equal halves marked ½, from the top of the ball to the middle of the chin ring; the eye rule runs through the place where they meet. The percentages count from the axis.

## Where the numbers come from

Sources: Andrew Loomis, [Drawing the Head and Hands](https://archive.org/details/andrew-loomis-drawing-the-head-hands), Plates 1, 18 and 19; Proko, [How to Draw the Head from Any Angle](https://proko.com/course-lesson/how-to-draw-the-head-from-any-angle/notes).

- Loomis: the equal gaps, the face line dropped from the ball, the jaw line that "connects about halfway around the ball", the eyes at half the height of the head, and the pupils at the quarter points of a face "about two units wide".
- Proko: the jaw starts "about halfway into the oval, or a little bit farther back".
- This Guide's choice, because neither source gives a number: the place of J, the width of the chin, the nose wing, the mouth height and the mouth corner. They are recorded as `measured`, but the test of the percentages is weak: the dots are placed from the same percentages.

## The form

`jawField` in `field.ts` is the tightest skin round the ball, both jaw corners and the front edge of the chin, cut by the two flat sides. So the line from F to C, the line from J to the chin and the front edge of the chin lie exactly on it. `field.spec.ts` checks this. `jawShapeField` rounds that skin below the mouth; from the mouth up it is the same, so the chin does not move the face rules and their marks. Step 15 softens its sides and Step 16 adds the cheekbone, and every later form is built on that one (`faceField`): the wraps of the face rules lie on it, and their straight chords still end on the lines of the block.

## Where it holds

- On the 3D form: exact at any lens.
- On paper: equal parts are equal in the flat view only.
- In a level side view the lines that run left and right are dots.
