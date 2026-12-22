# Soft side with two marks and a straight cut

Used by the head Lesson, Step 15 (`soft-side`), after the [jaw and chin](jaw-method.md) and before the face rules.

## Method

Work in the flat view, at the top of the side slice nearer to you. There the edge is seen almost from the side in a three-quarter view, and no other marks are in the way.

1. Split the line from the slice centre up to the top edge of the flat side into four equal parts. The first part down from the edge gives the mark on the flat side.
2. Swing the same length over the edge onto the ball, straight towards the top of the head. That is the second mark.
3. Join the marks with a straight line: the cut.
4. Bend the cut out into a soft curve.
5. Draw a full circle through the lower mark, round the slice centre. It is three quarters as big as the slice, so on paper it is the same oval, smaller.
6. From the upper mark follow the old edge to the front and to the back. Low down, a quarter of R above the nose base, the soft edge starts to get narrower, and at the height of the nose base it is gone. Copy it across.

A first version put the marks at the front, on the brow line, and drew only the front of both curves. The user found it hard to read there, so the marks moved to the top and the inner circle is drawn in full.

The Step comes this late because the levels, the jaw line and the jaw corner are measured from the hard edge of the side slice.

## Why the two lengths are equal

A quarter of the half line is 0.165 R. The second length is measured over the ball, along a circle of radius R, so it is an angle of 0.165 radians. The straight way between its ends is 0.0002 R shorter, so a swing round the edge arrives at the mark.

## The form

`softSideField` in `field.ts` replaces the hard corner between the flat side and the face with a smooth blend 0.112 R wide. It takes 0.028 R off the edge and runs from mark to mark: at both marks the form is as it was, within 0.0003 R. The blend is full down to 0.25 R above the nose base, narrows from there and is nothing at the nose base, so the jaw and the chin do not change. It goes all the way round the flat side, except at the bottom.

The two rings are square to the ear-to-ear axis, one through each mark. The inner one is a full circle on the flat side. The outer one runs from the front over the top to the back and ends where the blend starts to narrow. Above the brow line it is a circle on the ball; below it, at the front, the jaw stands out from the ball, so the ring follows the jaw.

`FACE_FORM` and `faceField` name the form that the features are built on and the lines of the face are laid on. A Step that changes the bare head changes these two. The outline of the side slice and the lines through S stay on the old hard edge, because the levels and the ear are measured from them: at the edge they stand 0.028 R off the form.

## Where the numbers come from

Loomis, [Drawing the Head and Hands](https://archive.org/details/andrew-loomis-drawing-the-head-hands), plates and text viewed:

- Plate 1 slices the sides off the ball and leaves the edge hard.
- Plate 9 (basic and secondary planes) puts narrow planes between the front and the side of the head, drawn with straight lines. It gives no width.
- Page 31: "squaring the planes, softening them only enough to relieve their broken-stone effect". That is the order here: a straight cut first, then the soft curve.

No source found gives marks for this edge. The quarter, the width of the blend and the height where it ends are this Guide's choice. The caption gives no length in R, and no number is recorded as `loomis`.

## Where it holds

- On the 3D form: the two lengths are equal at any lens.
- On paper: the four parts are equal in the flat view only. The two lengths usually look different, because they run in different directions, so the learner judges the second one by eye.
