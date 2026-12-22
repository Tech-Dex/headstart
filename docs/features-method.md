# Eyes, brows and nose with a ruler

Used by the head Lesson, Step 14 (`eyes`), Step 15 (`brows`) and Step 16 (`nose`), after the [jaw and face rules](jaw-method.md). Each Step marks points first, then joins them.

## Eyes

Each eye is a ball in a hollow, so its corners lie behind the marks on the eye rule.

1. Split the radius to F into four. From the third mark go straight down to the height of the eyes.
2. Through that end rule the corner line, parallel to the ear-to-ear axis. All four eye corners lie on it, and its three equal parts are an eye, a gap, an eye.
3. From the marks on the eye rule go straight back, parallel to the radius to F, to that line: the corners.
4. The eyeball fits between the corners; the pupil is at its front, less than 0.01 R from the pupil dot of the eye rule.
5. Split the way from the height of the brow line down to the pupil into four and add one part. The upper lid peaks at the second mark, the lower lid at the end.
6. Join corner, mark and corner with curves on the ball.

## Brows

| Mark | Height | Place |
|---|---|---|
| Start | one part of the lid line under the brow line | straight above the inner corner |
| Peak | the brow line | above the middle between pupil and outer corner |
| Tail | as high as the start | on the straight line from the wing dot past the outer corner dot |

From the line through the eye corners go up, then forward: both legs belong to a Parallel family. The tail line belongs to none. It passes the outer corner dot at less than 0.01 R in 3D, so it holds at any angle.

## Nose

A wedge with a flat underside.

1. Root: where the eye rule crosses the line down from F. Base: where the nose base rule crosses it. Wings: the 25% dots of the nose base rule.
2. Tip: carry the radius to F down to the nose base, split it into four and go one part further. The nose sticks out ¼ R, half of its length.
3. Wing to wing is parallel to the ear-to-ear axis. The bridge, the sides and the lower edges are parallel to nothing.

## Where the numbers come from

- Loomis, [Drawing the Head and Hands](https://archive.org/details/andrew-loomis-drawing-the-head-hands): the lids are "covers over the two balls"; the bridge of the nose "must lie on the middle line at the top and extend out from the middle line at the bottom".
- Tuts+, [Basics of the Face](https://design.tutsplus.com/tutorials/human-anatomy-fundamentals-basics-of-the-face--cms-20417): one eye between the eyes, the hollow at the root of the nose level with the eyes. RapidFireArt, [Eyes](https://rapidfireart.com/2017/09/08/): three equal spaces, the eyes in the outer two.
- Wacom, [How to draw a nose](https://wacom.com/en-kr/discover/draw/how-to-draw-a-nose): a pyramid with the wings at its lower corners, as wide as the gap between the eyes.
- Westmore's brow rule, as cited in [Facial Plast Surg 2013; 29(01)](https://thieme-connect.de/products/ejournals/html/10.1055/s-0033-1333841): the start above the inner corner and the wing, the peak above the outer edge of the iris, the tail on the line from the wing past the outer corner. Read through a search summary only.
- This Guide's choice, because no source gives a number: the depth of the eyes, the lid heights, the height of the brow ends, the exact place of the peak and how far the nose sticks out.

## Face chords set to Straight

The rules and their percentage dots then move to straight lines inside the head. Steps 15 and 16 build on the front of the face, so they show their own marks there (`wing`, `outer-mark`), which do not move.

## The form

`eyesField`, `browsField` and `noseField` in `field.ts` each add one feature to the form before. The mesher rounds sharp edges by up to one cell (0.03 R), so the rim of each hollow looks a little rough close up.

## Where it holds

- On the 3D form: exact at any lens, except where a distance is given above.
- On paper: equal parts are equal in the flat view only.
