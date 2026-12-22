# Soft side with two marks and a straight cut

Used by the head Lesson, Step 15 (`soft-side`), after the [jaw and chin](jaw-method.md) and before the face rules.

## Method

Work at the height of the brow line, on the side nearer to you.

1. Split the line from the slice centre forward to the edge of the flat side into four equal parts. The first part back from the edge gives the mark on the flat side.
2. Swing the same length round the edge, forward onto the brow line. That is the second mark.
3. Join the marks with a straight line: the cut.
4. Bend the cut out a little into a soft curve.
5. From both marks follow the old edge up and down. Below the drawn curves the soft edge gets narrower, and at the height of the nose base it is gone. Copy it across.

The Step comes this late because the levels, the jaw line and the jaw corner are measured from the hard edge of the side slice.

## Why the two lengths are equal

A quarter of the half line is 0.165 R. The second length is measured along the brow line, which is a circle of radius R, so it is an angle of 0.165 radians. The straight way between its ends is 0.0002 R shorter, so a swing round the edge arrives at the mark.

## The form

`softSideField` in `field.ts` replaces the hard corner between the flat side and the face with a smooth blend 0.112 R wide. It takes 0.028 R off the edge and runs from mark to mark: at both marks the form is as it was, within 0.0003 R. The blend is full down to 0.25 R above the nose base, narrows from there and is nothing at the nose base, so the jaw and the chin do not change. It goes all the way round the flat side, also at the top and the back; the Stage draws only the front part.

The two rings are square to the ear-to-ear axis, one through each mark. They end where the blend starts to narrow, and as far above the brow line. The ring through the mark on the brow line is a circle on the ball above the brow line; below it the jaw stands out from the ball, so the ring follows the jaw.

`FACE_FORM` and `faceField` name the form that the features are built on and the lines of the face are laid on. A Step that changes the bare head changes these two. The outline of the side slice and the lines through S stay on the old hard edge, because the levels and the ear are measured from them: at the edge they stand 0.028 R off the form.

## Where the numbers come from

Loomis, [Drawing the Head and Hands](https://archive.org/details/andrew-loomis-drawing-the-head-hands), plates and text viewed:

- Plate 1 slices the sides off the ball and leaves the edge hard.
- Plate 9 (basic and secondary planes) puts narrow planes between the front and the side of the head, drawn with straight lines. It gives no width.
- Page 31: "squaring the planes, softening them only enough to relieve their broken-stone effect". That is the order here: a straight cut first, then the soft curve.

No source found gives marks for this edge. The quarter, the width of the blend and the height where it ends are this Guide's choice. The caption gives no number, and none is recorded as `loomis`.

## Where it holds

- On the 3D form: the two lengths are equal at any lens.
- On paper: the four parts are equal in the flat view only. The two lengths usually look different, because they run in different directions, so the learner judges the second one by eye.
