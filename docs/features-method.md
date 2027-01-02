# Eyes, brows, nose, mouth and ears with a ruler

Used by the head Lesson, Step 25 (`corner-line`), 26 (`eyeballs`), 27 (`eye-heights`), 28 (`eye-hollows`), 29 (`eyelids`), 30 (`lid-thickness`), 31 (`brows`), 32 (`nose`), 33 (`nose-shape`), 34 (`mouth-width`), 35 (`mouth-depth`), 36 (`mouth`), 37 (`ears`), 38 (`ear-inside`) and 39 (`outline`), after the [jaw and face rules](jaw-method.md). Each Step teaches one thing, shows only the marks it needs, and marks points before it joins them.

## Corner line and eyeballs

1. Split the radius to F into four. From the third mark go straight down to the height of the eyes.
2. Through that end rule the corner line, parallel to the ear-to-ear axis.
3. The lines that carry the 25, 50 and 75% marks forward from the straight half of the eye rule cross the corner line. Mark the same places there. On a standard head the four corners split the line into three equal parts: an eye, a gap, an eye. The simple Lesson starts from these three parts (`eye-thirds`).
4. The middle of the ball is the middle mark and the ball reaches the two corner marks, on a standard head 25, 50 and 75%: its radius is a quarter of half the eye rule, 0.1875 R.
5. In the flat view the outline is a circle of that radius from every side, but the marks on the corner line move closer together on paper when the head turns. So the size comes from R, the radius of the circle, which does not change either: split R into four, take three parts as one length and split it into four again. One of these is the radius of the ball, 3/16 R. With a lens this length on paper is wrong, so the Stage hides the ruler.
6. The front of the ball is about 0.01 R or less from the pupil dot on the face, where the line from the middle mark arrives.

The setting Eye spacing moves the ball, its corners, the hollow, the lids and the brow together, out or in by up to 0.04 R, so 25, 50 and 75% and the three equal parts are only the standard places. The ball keeps its size and its two corners. The Shape note gives the height of the Eyes on `face-rules`, where the bar stands on the proportion line, and their way out on `face-dots`, at the pupil dot.

The learner can aim the eyes (Shape tab, part Eyes). This turns the drawn pupils over their balls by the same angle, up to 30° from straight ahead, in the Free view and on `outline` only (`gaze.ts`). Every mark above and below is measured from eyes that look straight ahead, and no Step before `outline` moves the pupil. The lids do not follow the eyes: on a standard head the lower lid covers the middle of the pupil from about 12° down.

## Eye hollows

The edge is an oval on the front of the face, given by four marks.

| Mark | Where |
|---|---|
| Top, bottom | the first mark and the end of the eye heights line |
| Inner side | halfway from the up-down axis to the 25% mark on the straight eye rule, carried forward |
| Outer side | halfway from the 75% mark to the end of the straight eye rule, carried forward |

The eye heights line touches the front of the ball, parallel to the up-down axis, from the height of the brow line to as far below the eyes, halved three times, so in eight equal parts. Its top is found from the third mark on the radius to F: across to straight above the 50% mark, then forward to straight above the front of the ball.

The cut goes straight back from the oval, parallel to the radius to F, as far as the corner line. At the outer mark the face bends back, so the cut gets shallow: it runs out on a standard head, and up to 0.06 R of depth is left with small, close hollows.

The setting Hollow size moves both sides and the bottom by up to 0.03 R and leaves the top, so these three marks are only standard places. Eye spacing moves the sides too: they go 0.04 R with the ball, but the middle between the axis or the end of the rule and the learner's own corner mark goes only half as far. At their largest the hollows stay 0.04 R apart and 0.02 R inside the flat sides. `eyeStandards` in `parts/eyes.ts` holds the places of the rules.

## Eyelids

1. The edge on the eyeball: from the inner to the outer corner mark on the corner line, over the second mark of the eye heights line for the upper lid and under the fifth for the lower lid.
2. A bigger ball round the same middle. Split the radius of the eyeball into four and carry it on by one part: that is the radius of the bigger ball (15/64 R). Like the radius itself this holds from every side in the flat view, and no length has to be carried across.
3. The edge on the bigger ball: every point of the first edge, one part further out from the middle of the ball. So the strip between the two edges is equally wide all the way round, and it shows from the front too.

The Stage shades the strip, because the mesh grid (0.03 R) is nearly as coarse as the lid.

The setting Eye opening moves the upper lid by up to 0.02 R and the lower by up to 0.01 R, so the second and the fifth mark are only their standard heights. At its most open the front edge of the upper lid comes close to the skin under the brow and stays free of it. A low, flat brow holds the upper lid down, so that this edge stays 0.01 R under the middle line of the brow (`LID_ROOM` in `form/eyes.ts`); the note on `eyelids` gives the height that is left.

## Brows

| Mark | Height | Place |
|---|---|---|
| Start | the first mark on the eye heights line | straight above the inner corner |
| Peak | the brow line | above the middle between pupil and outer corner |
| Tail | as high as the start | on the straight line from the wing dot past the outer corner dot |

From the line through the eye corners go up, then forward: both legs belong to a Parallel family. The tail line belongs to none. It passes the outer corner dot at 0.011 R in 3D, so it holds at any angle. Shape settings that move the tail or the skin under the dot can make that 0.016 R.

Eye spacing moves the brow with the eye, but not the wing. Seen from the front the line from the wing then reaches the height of the brow rule up to 0.01 R beside the real tail, so that is its standard place (`browStandards` in `parts/brows.ts`). It is taken as far forward as the real tail. Nose width moves the wing and not the brow, with the same effect: up to 0.01 R.

The setting Brow height moves the whole brow up or down by up to 0.04 R, and Brow arch moves only the peak, by up to 0.04 R; at its low end the brow is flat. So the brow rule, the brow line and the lines up and forward give only the standard places. Those are as far forward as the learner's marks, up to 0.07 R in front of the skin, so that the bars run straight up and down. Brow thickness changes only the hair of the Finished look: no mark, line or form.

### The bone under the brow

From the `brows` Step on, a wide, soft bone swells over each eye (`bonePush` in `form/brows.ts`). It has no edge, and the hair of the brow lies on it.

| | At the start | At the tail |
|---|---|---|
| How far the face comes forward | 0.026 R | 0.012 R |

- It runs out 0.16 R above the line `brow`, 0.10 R below it and 0.15 R past both ends, so it is gone before the Centre line. To the side it runs out softly from 0.75 to 0.45 R in front of the ear-to-ear axis: a hard stop there showed as a line by the ear.
- The line `brow` stops at its two ends. The middle of the bone turns level there over 0.06 R, or the skin above the ends would have a kink.
- Brow height, Brow arch and Eye spacing move it, because it follows the line `brow`. Its size is the same on every head, and Brow thickness does not change it.
- These sizes are set by eye on a prototype. Checked against upright sections of the MakeHuman base mesh, 0.19, 0.42 and 0.6 R from the middle: at the height of the Brow line the two are at most 0.015 R apart, ours further out. The [side of the skull in Gray's Anatomy](https://commons.wikimedia.org/wiki/File:Gray188.png) and [nine police photographs by Bertillon](https://commons.wikimedia.org/wiki/File:Bertillon_-_Criminal_profiles.jpg), eight of them in profile, show a soft swell too, strong on some heads and hardly visible on others, and no thin bump along the brow.
- The bone pushes the face out before the hollow is cut, so the hollow, the lids and the nose are built on it and it needs no join of its own. The lids go 0.02 R in under the brow line on every head.

On a low brow the line `brow` lies on the edge of the hollow. On the skin it would bend in and out, seen from above, so there it passes in front of the skin: up to 0.012 R on Man and at the end of each slider, which is less than the hair stands out. With every setting at its low end it is up to 0.023 R, a little more than the hair. Its three marks stay on the skin.

From the `brows` Step on, the hollow and the ball of the lids stop at a low brow. Before that Step no brow is drawn, so the top of the hollow stays at its mark; only the height of the upper lid already leaves room for a low brow (see Eyelids). A high brow leaves both as they are.

## Nose

A wedge with a flat underside.

1. Root: where the eye rule crosses the line down from F. Base: where the nose base rule crosses it. Wings: the 25% dots of the nose base rule. The simple Lesson places them as far out as the inner corners of the eyes; Eye spacing moves the corners and not the wings, so there it is only their standard place (`noseStandards` in `parts/nose.ts`).
2. Tip: carry the radius to F down to the nose base, split it into four and go one part further. On a standard head the nose sticks out ¼ R, half of its length.
3. Wing to wing is parallel to the ear-to-ear axis. The bridge, the sides and the lower edges are parallel to nothing.

The setting Nose width moves both wings out or in by up to 0.03 R, so 25% and the inner corners of the eyes are only their standard place. Nose stands out moves the tip forward or back by up to 0.04 R. Nose tip turns the tip and the flat underside about the nose base by up to 15°, so the tip goes up or down by up to 0.07 R and a little back. The quarter of R in front of the base is then only the standard place of the tip (`standardTip` in `parts/nose.ts`), and the Stage shows one bar forward or back and one up or down.

## Shape the nose

The wedge gives size and place; this Step makes it look like a nose.

1. A ball for the tip, from the base to the tip (radius 1/8 R), on the underside. A ball half as big in each wing, out to the wing mark.
2. Soft curves over them: one line down the middle from the root to the front of the tip, both sides of the bridge, under the tip, round the outer side of each wing, a nostril between the tip and each wing.
   The middle line takes the place of the straight top line of the wedge and gives the shape from the side; from the front it is no edge. The side lines show where the front turns into the side, which helps with shading.
3. The wedge and the balls are rubbed out; the Free view leaves them out too.

The balls follow the learner's tip and wings, and the nostrils and the curve under the tip turn with the tip. So the edge of a nostril stays within 0.04 R of the flat underside, as on a standard head. The setting Nose bridge bends the middle line in or out by up to 0.04 R between the root and the tip. It moves no mark, and the straight bridge of the wedge stays. The bend runs out softly at the root and the tip. Inside the rounded nose the wedge ends under the centre of the ball (`shapeSide` in `form/nose.ts`), so the tip is as round as the ball and shows no corner. The wedge stops at the brow line, so the soft join of the nose does not run up the forehead.

The order (wedge, tip, wings, nostrils, choose the lines to keep) follows Proko, [How to Draw a Nose](https://www.proko.com/course-lesson/how-to-draw-a-nose-anatomy-and-structure/notes), and the Tuts+ page below. Neither gives sizes: the balls, the nostrils and the curves are this Guide's choice, and the caption says that real noses differ.

## Mouth

1. Width: the 45% marks of the mouth rule, carried forward to the face, are the standard place of the corners; Chin length moves the real ones up to 0.01 R away, Jaw width up to 0.02 R and Mouth width up to 0.04 R. The straight line between them is parallel to the ear-to-ear axis and the middle plane halves it. Each half is 0.28 R on a standard head; the bars and the caption take this number from the head.
2. Depth: the teeth stand in a curve, like the front of a barrel, and the lips lie over them. On a standard head the mouth comes forward a third as far as the nose, 0.083 R: go straight forward from the nose base as far as the tip, split that line into three, go straight down from the first mark to the height of the mouth, and draw the bend from corner to corner through that mark. The corners stay on the face. The setting Mouth comes forward moves the front by up to a quarter of that, 0.02 R. The setting Nose stands out does not move the mouth. So the third is only the standard place of the front; Nose stands out moves that place by up to 0.01 R (`mouthStandards` in `parts/mouth.ts`).
3. Heights: halve the three parts between the nose base and the chin, which makes six. The marks go on the line through the front of the mouth, not on the face behind it, and a light curve round the mouth at the first and the third mark keeps its height all the way round. With the head tipped, marks on the face or straight marks no longer meet the lips on paper; these curves do. The upper lip reaches the first mark, the mouth is at the second, a third of the way down as on the face rules, the lower lip reaches the third, halfway to the chin. The setting Chin length moves the chin and with it all six marks, so the lips get a little higher or lower too. The settings Upper lip and Lower lip make one lip up to 25% higher or lower, 0.03 R, so the first and the third mark are only their standard heights, and the light curves go round at the learner's own two heights (`lipPoints` in `parts/mouth.ts`).
4. The line of the mouth first, along the bend, then the upper lip with two peaks and a dip, then the lower lip. On a standard head the upper lip stands a little in front of the lower one. The settings Upper lip and Lower lip also move a lip: a higher one stands out more, so with a thin upper and a full lower lip the lower one is as far forward or a little further.

The line of the mouth bends round the face, so in a turned view its far half looks shorter. The straight line through the corners keeps equal halves in the flat view.

## Ears

1. Height: from the brow line, which is as high as S and E, to the nose base. The front edge is on the up-down line through S.
2. Back corner: from the middle between S and E go back, parallel to the radius to F. From the middle between S and the back end of the slice go out, parallel to the ear-to-ear axis. They meet at the corner, so no length is carried.
3. From the corner straight down is the back line. The ear touches it at its widest place. The top is round, the lobe half as wide.

The setting Ear length keeps the top of the ear at the brow line and moves the lobe, so the nose base is only the standard place of the lobe. The six marks split the ear that the learner set.

The setting Ears stand out turns the ear about its front edge, so it stays as wide. The back corner moves off the place where the two halves meet, out or in and a little forward or back, so that meeting point is only its standard place. The back line starts at the learner's corner.

On the `ears` Step the Stage then draws the [Standard mark](design.md#standard-mark) of each moved mark. `earStandards` in `parts/ears.ts` holds the places of the rule, and `movedMark` in `lesson.ts` compares them with the real ones.

The inside comes in its own Step, on six equal marks down the front edge: the Y ridge starts at the fourth mark, beside the back edge, and splits at the second; the rim starts in the bowl near the third; the front flap starts at the third and goes down; the lobe is below the fourth. The bowl in front of the ridge is the deepest place.

The ear is a thin sheet that stands free of the head from the rim in to its root near the front edge, the lobe and its bottom edge too. The skull behind it does not change; only the bowl may go into it. The rim is 0.045 R thick, the sheet 0.055 R and the lobe 0.033 R; only behind the deep bowl the ear is thicker, so that the bowl has a floor when the ears stand out far. The bowl is about 0.068 R deep at every value of Ears stand out: where the ears lie flat it goes into the skull, inside the ear only. The parts that cross the bowl reach down to its floor, so there is no air under them. The gap closes when Ears stand out is at its low end. The sheet is about as thin as one step of the mesh grid, so across the ears the grid layers lie half as far apart. No Step draws the back; it shows when the learner turns the head.

The ear leans back because the lobe sits further forward than the top. Its top and bottom edges on the plate belong to no family and are not drawn.

## Outline

The outline is where the surface turns away from the eye, so it is a Paper line that depends on the view. `contour` in `projection.ts` finds it on the mesh for the current pose and lens. It includes the edges of the nose, lips and ears in front of the head; the Stage hides the parts behind the form. Picking finds only the outer edge.

## Where the numbers come from

- Loomis, [Drawing the Head and Hands](https://archive.org/details/andrew-loomis-drawing-the-head-hands): the lids are "covers over the two balls"; the bridge of the nose "must lie on the middle line at the top and extend out from the middle line at the bottom".
- Tuts+, [Basics of the Face](https://design.tutsplus.com/tutorials/human-anatomy-fundamentals-basics-of-the-face--cms-20417): one eye between the eyes, the hollow at the root of the nose level with the eyes. RapidFireArt, [Eyes](https://rapidfireart.com/2017/09/08/): three equal spaces, the eyes in the outer two.
- Wacom, [How to draw a nose](https://wacom.com/en-kr/discover/draw/how-to-draw-a-nose): a pyramid with the wings at its lower corners, as wide as the gap between the eyes.
- Westmore's brow rule, as cited in [Facial Plast Surg 2013; 29(01)](https://thieme-connect.de/products/ejournals/html/10.1055/s-0033-1333841): the start above the inner corner and the wing, the peak above the outer edge of the iris, the tail on the line from the wing past the outer corner. Read through a search summary only.
- Wacom, [How to draw a mouth](https://wacom.com/en-br/discover/draw/how-to-draw-a-mouth): the mouth "lies on the first subdividing line between nose and chin" (checked against measured people in the [jaw and face rules](jaw-method.md#where-the-numbers-come-from)), is at most as wide as the distance between the pupils, and its line is drawn first. Tuts+ (above): the peaks of the upper lip; "nearly always thinner than the lower".
- Proko, [How to Draw Ears](https://www.proko.com/course-lesson/how-to-draw-ears-anatomy-and-structure/notes): from the brow to the bottom of the nose, starting "about center of the cranium"; it leans back at the top and stands out at the back, not at the front.
- Proko, [How to Draw Lips](https://www.proko.com/course-lesson/how-to-draw-lips-anatomy-and-structure/notes): "the lips wrap around the cylinder" of the teeth, and their centre "gets pushed outward". The ears page (above) names the inner parts: the Y, the bowl, the flap and a rim that starts "at about the halfway mark".
- The back of the ear: Gray's Anatomy (1918), [the back of the cartilage](https://commons.wikimedia.org/wiki/File:Gray905.png) (a round bulge in the middle, the back of the bowl, with a thin rim round it) and [a section through the ear](https://commons.wikimedia.org/wiki/File:Gray907.png) (thicker towards the head); sections through the MakeHuman base mesh. StatPearls, [Otoplasty](https://www.ncbi.nlm.nih.gov/books/NBK538320/), gives 20 to 30° between skull and rim and about 90° for the back of the bowl; read through a search summary only. The thickness of the rim, the sheet and the lobe is this Guide's choice.
- How far the mouth comes forward: no drawing source gives a number. The third of the nose is the user's choice (2026-12-25; it was a half), checked against the straight line from the tip of the nose to the front of the chin. The average that orthodontists quote from Ricketts (1957, adults of European descent) has the upper lip about 4 mm and the lower lip about 2 mm behind that line; other groups have fuller lips. These numbers come from the excerpt of a web search: the papers behind it could not be opened, so read one before a caption uses them. Here the lips are about 5 mm and 1 mm behind.
- This Guide's choice, because no source gives a number: how far the upper lip stands in front of the lower, the marks of the inner parts of the ear, the place of the mouth corners, the lip heights, and the width, the shape and the stand-out of the ear. The upper lip is as high as the lower one at its peaks and lower only at the dip.
- Also this Guide's choice: the depth and the size of the eyeball, the edge and the depth of the hollow, the lid heights and thickness, the height of the brow ends, the exact place of the peak and how far the nose sticks out.

## Face chords set to Straight

The rules and their percentage dots then move to straight lines inside the head. Steps 31 and 32 build on the front of the face, so they show their own marks there (`wing`, `outer-mark`), which do not move.

## The form

`eyesField`, `lidsField`, `browsField`, `noseField`, `noseShapeField`, `mouthBendField`, `mouthField`, `earsField` and `earsInsideField` each add one feature to the form before, in the file of its part in `head/form/`; `noseShapeField` replaces the wedge and `earsInsideField` the plain ear. `browsField` is made in `form/eyes.ts`: it cuts the same hollow and lids into a face that the bone has pushed out. The mesher lays every vertex on the surface and halves the triangles where the surface bends, so small features stay smooth on the 0.03 R grid. The grid cannot follow a sharp edge: triangles fold over there and show as teeth. So the rim of each hollow, the joins between hollow, eyeball and lids, and every edge and join of the ear are round, 0.012 to 0.05 R wide (`RIM`, `JOIN`, `EAR_SOFT`, `EAR_GAP_SOFT` and `EAR_ROUND`). The joins with the eyeball end in a point at the eye corners, which are marks. Each lip is one roll whose middle and thickness change without a joint from the middle to the corner (`mouthField`); a chain of straight pieces showed as upright ridges. The fold between the lips is round too (`LIP_FOLD`). Sharp edges elsewhere are still a little rough very close up.

## Where it holds

- On the 3D form: exact at any lens, except where a distance is given above.
- On paper: equal parts are equal in the flat view only.
