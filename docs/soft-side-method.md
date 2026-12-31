# Soft side, cheekbone and cheek line

Used by the head Lesson, Step 20 (`soft-side`), Step 21 (`cheekbone`) and Step 22 (`cheek-line`), after the [jaw and chin](jaw-method.md) and before the face rules.

## Soft side: method

Work in the flat view, at the top of the side slice nearer to you. There the edge is seen almost from the side in a three-quarter view, and no other marks are in the way.

1. Split the line from the slice centre up to the top edge of the flat side into four equal parts. The first part down from the edge gives the mark on the flat side.
2. Swing the same length over the edge onto the ball, straight towards the top of the head. That is the second mark.
3. Join the marks with a straight line: the cut.
4. Bend the cut out into a soft curve.
5. Draw a full circle through the lower mark, round the slice centre. In the flat view it is the same ellipse as the slice, three quarters as big: its major axis lies on the major axis of the slice and its minor axis on the ear-to-ear axis (`projection.spec.ts`).
6. From the upper mark follow the old edge to the front and to the back. Close the line under the edge, just above the jaw corner. Copy it across.

A first version put the marks at the front, on the brow line, and drew only the front of both curves. The user found it hard to read there, so the marks moved to the top and the inner circle is drawn in full.

The Step comes this late because the levels, the jaw line and the jaw corner are measured from the hard edge of the side slice.

## Why the two lengths are equal

A quarter of the half line is 0.165 R. The second length is measured over the ball, along a circle of radius R, so it is an angle of 0.165 radians. The straight way between its ends is 0.0002 R shorter, so a swing round the edge arrives at the mark.

## Soft side: the form

`softSideField` in `form/soft-side.ts` replaces the hard corner between the flat side and the face with a smooth blend 0.112 R wide. It takes 0.028 R off the edge and runs from mark to mark: at both marks the form is as it was, within 0.0003 R. It goes all the way round the flat side, at the same width. The jaw corners and the chin do not move, because they lie further in than the blend reaches.

A first version narrowed the blend low down and ended it at the nose base. The bottom of the flat side lies at that height, so a crease of about 30° stayed under the ear and forward along the jaw. The user saw it, and `field.spec.ts` now checks that the skin has no crease there.

The two rings are square to the ear-to-ear axis, one through each mark. The inner one is a full circle on the flat side. The outer one is closed too: the softening is zero on it all the way round, and its lowest place is 0.11 R above the jaw corner (0.02 R with the widest Jaw width, 0.16 R with the narrowest). Above the brow line it is a circle on the ball; below it, at the front, the jaw stands out from the ball, so the ring follows the jaw.

`FACE_FORM` in `field.ts` names the form that the features are built on and the lines of the face are laid on. A Step that changes the bare head changes it. The lines through S stay straight on the old flat side, because the levels and the ear are measured from them. At the edge they stand 0.028 R off the form, and from Step 21 on the ridge of the cheekbone covers part of the lower one. Step 20 still shows the old outline of the side slice. From Step 21 on a faint copy laid on the skin (`side-slice-on-skin`) takes its place.

## Cheekbone: method

Work on the side nearer to you, in the flat view.

1. Halve the line from the slice centre down to the bottom of the side slice. It runs from the height of the brow line to the nose base, so its middle, the **back mark**, is halfway between them.
2. Go forward round the face at the same height to the outer line of the soft side: **K**, the cheek point.
3. From K follow the face down to the height of the nose base, no further out to the side: the **lower mark**. The face goes back a little on the way, so this line is a curve and has no family.
4. Join the lower mark to the back mark with a soft curve.
5. Between these lines model one smooth hill. Copy it across.

## Cheekbone: the form

`cheekboneField` pushes the skin of the soft side form out by at most 0.05 R, at K. The push is nothing at the lower mark and at the nose, and a low ridge of 0.02 R is left at the back mark. Towards the ear the hill gets narrower, so the end of the eye rule does not move. The setting Cheekbones changes how far the hill stands out, from nothing to 0.1 R. Its marks keep their height and how far out to the side they are, so it breaks no rule and gets no Shape note; with no hill the captions still hold, because they say that some heads show none. A bone built from bars was tried in the prototype and looked like a pipe.

K, the marks and the lines lie on the skin after it has grown. On Neutral the mouth corner does not move, and the wing of the nose and the tail of the brow move less than 0.002 R (`parts/soft-side.spec.ts`).

## Soft cheek: the form

The setting Cheeks moves the skin of the cheekbone form in or out, by at most its own value: 0.14 R in (hollow) to 0.18 R out (full). It is a wide, soft hill round a line from under the cheekbone down and forward to beside the corner of the mouth, and it fades to nothing before the nose, the mouth and the ear. A first version with a narrow edge looked like a pocket cut into the cheek. At 0 the form is the one described above. The places are in `SOFT_CHEEK` in `form/soft-side.ts`.

- **Stays:** the mouth, nose, ears, eyes, jaw, the lines of the neck, and K and the back mark within 0.006 R.
- **Follows the cheek:** the cheek line, the wrapped nose base rule and mouth rule, and the side slice on the skin.
- **Keeps its standard place:** the lower mark, `cheek-down` and `cheek-under`. They belong to the bone, so they lie on the form `cheekbone-alone`, the head with Cheeks at 0. Over the hollowest cheek the mark stands about 0.1 R off the skin, under the fullest one it lies about 0.15 R deep. The Stage draws a covered mark with a white ring and its lines lighter. The Shape note of that Step says it in words, for the mark and its two lines, because "follow the face down" is true of the bone only there.
- **The neck** is built on the learner's own cheek. Built on the bone alone, its hidden upper end came out of a hollow cheek by up to 0.11 R. That end also sinks deeper where the cheek is hollow. With the widest neck on the widest jaw, the soft join of neck and jaw still fills the lowest part of a hollow a little, by about 0.01 R.
- **A full cheek** can stand out to the side more than the cheekbone, so the Box can get wider.

### Compared with

- MakeHuman, `targets/cheek/l-cheek-volume-decr` and `-incr` (CC0), front, side and turned. Both lie inside our area. At full strength they move the skin 0.07 R in and 0.09 R out, so our ends go about twice as far. Their full cheek is highest nearer to the eye, ours nearer to the mouth. On both, the far side of a turned face bulges below the cheekbone.
- Gray, plate 378, side view. The soft gap lies between the front edge of the chewing muscle (masseter) and the corner of the mouth, under the muscle from the cheekbone to that corner (zygomaticus). Our hollow covers it. Its back end also runs over the front of the masseter, where a real cheek is firmer.
- Hollow, photos: Abraham Lincoln, November 1863 (Wikimedia Commons), seen nearly from the front. The hollow starts right under the cheekbone and runs down and forward to beside the mouth, as ours does. The photo also shows a deep fold beside the mouth, which we leave out.
- Full, photos: Alfred Hitchcock as a baby, 1899 (Wikimedia Commons), turned. The cheek is fullest at the height of the mouth and hangs to the jaw line. Ours is fullest a little higher, between the nose base and the mouth, and stops above the jaw.
- Full, side view: a drawing, not a photo: "Child's head, with fat cheeks", about 1900 (Wellcome Collection, V0009521ER).
- Not compared with a photo: a hollow cheek turned or straight from the side, and a full cheek straight from the front or the side. For those views only MakeHuman, Gray and the drawing were used.

## Cheek line: method

One curve through three marks. It shows where the front of the face turns to the side; the form does not change.

1. The first mark is on the brow line, where the outer line of the soft side crosses it.
2. The second is K.
3. The third is the mark on the straight jaw line where the cut across the corner of the chin ended, a quarter of the way from the end of the chin to the jaw corner. The chin is round now, so go in from that mark (about 0.09 R along the drawn line, 0.07 to 0.10 R on the shapes a learner can set; on Neutral the mark is 0.06 R off the nearest skin) to the round jaw line and end there.

The curve has no family and is drawn lightly, because the face rolls over it. The caption says how it helps with shading: with the light in front, the side behind the line gets darker. There is no light control.

## The far cheek in the outline

Step 39 says that when the head is turned a little less than halfway to the side and not tipped much, the far side of the face goes in from the cheekbone to the chin, and that on most heads the cheekbone stands out a little on that side. With the setting Cheekbones below about −45% it no longer stands out, but the face still goes in. With Cheeks above about 0.17 R on Neutral cheekbones, and sooner on flat ones, the cheek reaches as far out as the cheekbone, so the caption says that a full cheek fills the far side out and that it goes in only below the cheek. `model.spec.ts` checks this on paper, in the flat view, at yaw 25, 30, 35 and 40 with the head tipped by -20, 0 and 20. Near the front view (yaw 5) the ear is what stands out there, and at yaw 15 with the head tipped by 45 or more the sentence is not true. Turned halfway (yaw 45) the outline at K is 1.024 R from the up-down axis, but it is about as far out at the brow. Turned further, the brow stands out more than the cheekbone and the nose starts to cross the outline, so the sentence does not hold there.

## Where the numbers come from

Loomis, [Drawing the Head and Hands](https://archive.org/details/andrew-loomis-drawing-the-head-hands), plates and text viewed:

- Plate 1 slices the sides off the ball and leaves the edge hard.
- Plate 9 (basic and secondary planes) puts narrow planes between the front and the side of the head, drawn with straight lines. It gives no width.
- Plate 14 (creating any desired type) draws the line of the cheek on the square and the wide head: from beside the brow out over the cheekbone, then in towards the mouth and the chin. That is the path of the cheek line; the places of its marks are this Guide's choice.
- Page 31: "squaring the planes, softening them only enough to relieve their broken-stone effect". That is the order here: a straight cut first, then the soft curve.

No source found gives marks for this edge. The quarter, the width of the blend and the height where it ends are this Guide's choice.

No source found gives an exact height for the cheekbone or how far it stands out either. The user chose 0.05 R from three sizes side by side (branch `prototype/cheekbone`). Also read as text for the cheekbone: Bridgman, Life Drawing Academy, a student's recap under Proko's Planes and Forms, canmom.art, finearttutorials.com and gridmakerpro.com.

The captions give no length in R, and no number is recorded as `loomis`.

## Where it holds

- On the 3D form: the two lengths are equal at any lens.
- On paper: the four parts of Step 20 and the two halves of Step 21 are equal in the flat view only. The two lengths marked ¼ usually look different, because they run in different directions, so the learner judges the second one by eye.
