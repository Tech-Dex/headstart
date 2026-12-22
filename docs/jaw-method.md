# Jaw, chin and face rules with a ruler

Used by the head Lesson, Step 11 (`jaw-near-side`), Step 12 (`jaw-far-side`), Step 13 (`chin-shape`) and Step 14 (`face-rules`), after the [side slices and levels](side-slice-method.md).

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

1. Draw a ball for the chin between two heights that are already there: the line from J to J′ and the chin. Its front touches the line down from F.
2. Draw the jaw again over the block, one soft curve on each side: from the bottom of the side slice round the jaw corner, along the jaw and round the ball to the middle of the chin.
3. Rub out the hard edges. C, J and J′ stay as marks of the block; the round form passes inside C.

The size of the ball and how round the corners are is this Guide's choice.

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

`jawField` in `field.ts` is the tightest skin round the ball, both jaw corners and the front edge of the chin, cut by the two flat sides. So the line from F to C, the line from J to the chin and the front edge of the chin lie exactly on it. `field.spec.ts` checks this. `jawShapeField` rounds that skin below the mouth; from the mouth up it is the same, so the face rules and their marks do not move. Every later form is built on it.

## Where it holds

- On the 3D form: exact at any lens.
- On paper: equal parts are equal in the flat view only.
- In a level side view the lines that run left and right are dots.
