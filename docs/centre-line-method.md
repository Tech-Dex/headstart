# Square-line method: the centre line with a ruler

Used by the head Lesson, Step 7 (`centre-line`), after the [chord method](chord-method.md) has given the ear-to-ear axis.

## Problem

The learner has the circle, the ear-to-ear axis and the face point F. Guessing the angle of the centre line's ellipse is hard.

## Method

1. Draw a line through the middle of the circle, at a right angle on paper to the drawn ear-to-ear axis: the square line.
2. Mark the two dots where it meets the circle.
3. Draw the centre line: an ellipse from dot to dot through F.

## Why it is true

The middle plane is square to the ear-to-ear axis and cuts the ball in a circle through its middle. Seen flat, a circle becomes an ellipse whose long axis is square to the drawn direction of the line that is square to the circle, here the ear-to-ear axis. The long axis is as long as the ball is wide, so it ends on the paper circle.

## Where it holds

- Flat view (orthographic): exact, for any pose.
- With a lens: the line through the two true dots is still at a right angle to the drawn ear-to-ear axis, but it slides off the middle of the circle, away from the ear nearer to the learner. At the default pose the slide is 0.12 of the circle's radius with the Mild lens (28°) and 0.27 at 60°. With the head facing the learner straight on there is no slide.
- A strong lens with the head turned far to the side shows the whole centre line inside the circle: there are no dots.
- Full side view: the ear-to-ear axis points straight at the learner and has no angle on paper. In the flat view the centre line is then the circle itself. The method has no use, and the Stage hides the square line and the dots.

The Stage always draws the true dots (`endDots` in `src/lib/guides/head/projection.ts`), so with a lens they sit off the square line. `projection.spec.ts` checks the right angle, the slide and the side view.
