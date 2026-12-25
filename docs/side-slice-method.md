# Side slices and levels with a ruler

Used by the head Lesson, Step 8 (`slice-centre`, point 1), Step 9 (`slice-long-axis`, points 2 and 3), Step 10 (`slice-short-axis`, points 4 and 5), Step 11 (`side-slices`, the ellipses and the lines through S and S′) and Step 12 (`levels`), after the [square-line method](centre-line-method.md).

## Side slice

1. Split the ear-to-ear axis from the middle of the ball to the nearer ear point into four equal parts. The third mark is the slice centre, S or S′.
2. Take R, the upper half of the square line, and split it into three equal parts.
3. Through S rule the major axis, at a right angle on paper to the ear-to-ear axis. From the second mark on R go across, parallel to the ear-to-ear axis: where that line meets the major axis, the major axis ends. It is as long the other way.
4. From the ear point rule h, at a right angle on paper to the ear-to-ear axis, up to the circle. Split it into three equal parts.
5. From the second mark on h go across to the major axis, then swing that length round S onto the ear-to-ear axis both ways, towards the middle of the ball and away from it. The minor axis ends at these two points. S is the middle of the ellipse, so the back point is as far from S as the front point at any yaw. When the head turns far to the side the back point lies past the drawn end of the ear-to-ear axis: make the axis longer. When the head is turned only a little (level: less than about 41°), the edge of the cut stays inside the circle at the back, and that edge is the new outline of the form.

R, h and the major axis are parallel on the paper, because all three are at a right angle to the drawn ear-to-ear axis (`squareTo` in the lesson data). This holds at any lens. Carrying the lengths across is only right in the flat view, so the Stage draws those two lines only there. They end within 0.006 R of the true ends. Bold bars marked ⅔ R and ⅔ h show the same length on its source and on every line it is brought to. R is the upper half of the square line, so in the flat view it is half of the centre line's major axis.

Why it is true: a flat cut 3/4 R from the middle leaves a circle of radius √(1 − 9/16) R = 0.661 R, close to 2/3 R. Seen flat, its major axis keeps that length. Its minor axis is shortened by the depth of the ear-to-ear axis, and h is R shortened by the same amount.

The 2/3 oval is Proko's rule. Loomis only says "a fairly thin slice on each side", so 3/4 is this Guide's choice, and the numbers are recorded as `measured`.

## Levels

The hairline and the nose base are the level circles through the tops and the bottoms of both slices. Each is 0.661 R from the brow line and 0.75 R in radius, the same two numbers as the slice with their roles swapped. The chin level is the nose base circle copied down by the same gap, so the three gaps of the face are equal, as Loomis asks.

The setting Chin length moves the chin level and the end of the proportion line, so one more equal gap is only the standard place of the chin.

The nose base and chin circles give heights only. The face stands further forward than they do.

## Where it holds

- On the 3D form: exact at any lens. The ticks on the proportion line are at the true heights.
- On paper: the ruler lengths are for the flat view. With a lens the minor axis still lies on the ear-to-ear axis, but the major axis moves off S and h no longer gives the width. At the default pose with the Strong lens the error is large.
- Level side view (yaw 90°, up 0°): the ear-to-ear axis has no direction on paper. The Stage hides R, h and both axes.

`projection.spec.ts` checks the flat view rules and compares the drawn axes with the projected circles at a flat and a strong lens.

## The proportion line

It stands at the head's right on the screen, not on one side of the head: the Stage turns it back by the yaw (`placed` in `projection.ts`), so the form never hides it. Above a yaw of 50° the face points right and the nose would reach it, so it stands on the left, behind the head, with its names on its left (`besideSide`). Below −50° the face points left, away from it, so it stays on the right. It still tilts and rolls with the head, so it stays parallel to the up-down axis.
