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

## Major and minor axis

In the flat view both axes of each ellipse lie on lines the learner has already drawn. The Stage draws and labels both axes before the ellipse (`ellipseAxes`); with a lens they follow the true ellipse, so the major axis moves off its line. It moves less than the two dots do: the dots mark where the ellipse meets the circle, the major axis where the ellipse is widest. In the flat view these are the same place. The gap grows as the learner looks further up or down (brow line) or turns the head to the side (centre line). `projection.spec.ts` checks this.

| Ellipse | Major axis (long) | Minor axis (short) |
|---|---|---|
| Brow line (Step 5) | the level line, from dot to dot | on the upright line |
| Centre line (Step 7) | the square line, from dot to dot | on the ear-to-ear axis |

## Where it holds

- Flat view (orthographic): the dots are exact for every pose where the ear-to-ear axis has a direction on paper.
- Near a side view F comes close to one of the dots, so F says little about how wide the ellipse is. When F lies on the circle it says nothing.
- With a lens: the line through the two true dots is still at a right angle to the drawn ear-to-ear axis, but it slides off the middle of the circle, away from the ear nearer to the learner. At the default pose the slide is 0.12 of the circle's radius with the Mild lens (28°) and 0.27 at 60°. With the head facing the learner straight on there is no slide.
- With a lens, close to a side view, the whole centre line lies inside the circle and there are no dots. With the head level this starts between 75° and 80° of yaw with the Mild lens, and between 65° and 70° at 60°.
- Level side view (yaw 90°, up 0°): the ear-to-ear axis points straight at the learner and has no direction on paper. In the flat view the centre line is then the circle itself. The Stage hides the square line and the dots.

Where the dots exist, the Stage draws the true ones (`endDots` in `src/lib/guides/head/projection.ts`), so with a lens they can sit off the square line. `projection.spec.ts` checks the right angle, the slide, the missing dots and the level side view.
