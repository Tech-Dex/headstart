# How to start a drawing

## Files
- [`DrawingTemplate-landscape.pcraft`](static/templates/DrawingTemplate-landscape.pcraft): main template (A4 landscape, 3508x2480, 300 ppi), includes thirds, perspective guides and a cone of vision (see `static/templates/ConeOfVision-howto.png`)
- [`DrawingTemplate.pcraft`](static/templates/DrawingTemplate.pcraft): portrait version
- [`DrawingBrushes.json`](static/templates/DrawingBrushes.json): backup of the 5 brushes (group "Drawing")

## Every new drawing
1. Open a template.
2. **Immediately** do File > Save As with a new name, for example `2026-12-03-cup.pcraft`. Never save over the template.
3. Put a reference image in `6 Reference` if you copy from one.
4. Work through the steps below. Save often (Ctrl+S).

## Flow
Check the selected layer before each stroke.

| Step | Layer | Brush | Color |
|---|---|---|---|
| 1. Composition and big shapes | `My guide lines` | Draw - Sketch Pencil | any light color |
| 2. Rough sketch: loose, fast, no details | `Rough sketch` | Draw - Sketch Pencil | blue (automatic) |
| 3. Clean sketch: fix proportions | `Clean sketch` | Draw - Sketch Pencil | blue (automatic) |
| 4. Line art: long, confident strokes | `Lines` | Draw - Inker | black (automatic) |
| 5. Flat color | `Flat color` | Draw - Flat Fill | your colors |
| 6. Shadows | `Shadows` | Draw - Soft Shader | grey or muted blue |

- Hide `4 Sketch` when line art is done, and `5 Guides` when you finish (eye icon).
- `Thirds + center` is locked on purpose. Put important things near where the blue lines cross.
- For a pencil-only drawing, skip steps 4 to 6 and shade with Draw - 6B Shading Pencil on `Clean sketch`. Raise that layer's opacity to 100% and turn off its Color Overlay effect, or the pencil stays blue.

## Automatic colors
`Rough sketch`, `Clean sketch` and `Lines` have a Color Overlay effect. Anything painted there shows blue or black, whatever color is selected. Turn off the effect (eye icon under the layer) to use other colors.

## Keys
| Key | Action |
|---|---|
| `[` / `]` | Smaller / bigger brush |
| `,` / `.` | Previous / next brush |
| `Ctrl+Z` | Undo |
| `Ctrl+S` | Save |
| `R` | Rotate View Tool: drag to turn the canvas (pixels do not change). Use Reset View to go back. |
| `Ctrl+T` | Rotate or resize the selected part (changes pixels). Enter confirms. |
| `Ctrl+'` | Show or hide grid (or View > Show > Grid) |

These are Photoshop-style shortcuts, not all tested in PhotoCraft.

## Using Thirds + center
- **Blue lines (thirds):** put the most important thing, such as the eyes or face, on a blue line or where two cross. This often looks more alive than dead center.
- **Pink lines (center):** use them for symmetry or a front-facing portrait, and to check that both halves match.
- Pick one approach per drawing. It is a helper, not a rule.
- Show or hide it with the eye icon on `5 Guides`. It is locked, so draw your own lines on `My guide lines`.

## Rotating and checking
- Rotate the view to make a stroke comfortable, like turning paper.
- To rotate part of a drawing: select its layer, circle the part with Lasso, `Ctrl+T`, drag outside the box, Enter. Do it at sketch stage.
- Check proportions: Image > Image Rotation > Flip Canvas Horizontal, then flip back.

## Share a picture
File > Export, choose PNG. Hide guides and sketch first. Keep the `.pcraft` file for later edits.

## Brushes missing
Edit > Presets > Export/Import Presets > Import Presets > OK. In the File name box, type the full path of the downloaded `DrawingBrushes.json` and press Enter. This works up to PhotoCraft 0.23; version 0.24 took this entry out of the menu.

## Practice (about 20 minutes)
1. 5 min: straight lines, circles and ellipses. Draw from the shoulder.
2. 10 min: one simple object from a photo or your desk.
3. 5 min: compare with the reference and note one thing to improve.

## Perspective drawing
Use the landscape template. In `5 Guides`, hide `Thirds + center` and show `1-point (move me)` or `2-point (object 1)`.

The black line is the **horizon** (your eye height).

- **1-point** (facing straight on): horizontal edges flat, vertical edges upright, depth edges to the point.
- **2-point** (looking at a corner): vertical edges upright, other edges follow blue or pink lines.

**Move a point:** select its `(move me)` layer, use the Move tool (`V`) and drag. Hold `Shift` to keep it level on the horizon.

**One set per object:** select `2-point (object 1)`, press `Ctrl+J` to duplicate, rename it, then move its two points. Show only the set you are using. Objects standing flat on the ground share the same horizon, so slide points sideways only.

**3-point** (looking sharply up or down): show `3-point (object 1)`. Edges follow blue, pink and green lines. Nothing is drawn straight upright. The green point starts above the picture (looking up). For looking down, drag `3P VP height (move me)` below the horizon. The farther away it is, the weaker the effect.

## Head angle guide
1. Double-click `head-guide.html` (opens in your browser).
2. Drag the head, or use the Turn, Look up / down and Tilt sliders.
- **Body turn** turns shoulders and neck base separately from the head. Leave it at 0 to face the body front.
- Tick or untick the colored boxes to choose which lines to keep.
3. Press **Save PNG** (goes to Downloads, transparent background).
4. In PhotoCraft, use File > Place and pick the PNG. Move and resize it, press Enter.
5. Drag that layer into `5 Guides`, lower its opacity to about 40%, and draw on `Rough sketch`.

### Layered export (ORA)
On `animals.html`, `head-guide.html`, `body-guide.html` and `hand-guide.html`, press **Save ORA (layers)** instead of Save PNG. The pages share one export and one group skeleton (`ora.js`, `ORA.page`): each page only says which layers it has in `5 Guides`.
1. Open the `.ora` file in PhotoCraft (or Krita). The background is transparent.
2. The groups are the ones in the template, in the same order: `2 Color` (`Flat color`, `Shadows`), `3 Line art (use black)` (`Lines`), `4 Sketch (use blue)` (`Rough sketch`, `Clean sketch`), `5 Guides (hide when done)` and `6 Reference` (`Paste references here`). Everything is empty except `5 Guides`. It holds an empty `My guide lines` at the bottom, as in the template, and over it `Model` (40% opacity), `Construction` and `Perspective` (only the ones you switched on). `Rough sketch`, `Clean sketch` and `My guide lines` start at the template's opacity (40%, 60%, 35%). The template's own perspective and thirds layers are left out, because the page has its own perspective.
3. Hide `Model`, draw on `Rough sketch` (it is selected when the file opens), then show `Model` again to compare.
4. **Size** sets the file size (3× is 3600 × 2700, about A4 at 300 ppi). Tick **White background layer** to get a white `Background` layer at the bottom.
5. The blue and black are the Color Overlay effect of the template, a PhotoCraft feature that an `.ora` file cannot hold. Layers in the export paint in the color you pick. To get it back, add a Color Overlay effect to the layer in PhotoCraft (blue for `Rough sketch` and `Clean sketch`, black for `Lines`), or just pick the color yourself.

On head, body and hand the file has the same groups and empty layers as the animal's. Their own layers sit in `5 Guides`: `Model` (40%), `Construction`, and `Perspective` (body also `Gesture`). On head, a reference image you loaded is a `6 Reference` group at the bottom, just above `Background`, with the place, size, flip and opacity it has on the page. It is hidden when *Include image in saved PNG* is off, and the group is left out without an image. Head, body and hand export at 1× only for now (the size menu shows 2× and 3× as unavailable), because `shade.js` draws from the canvas size; `animals.html` offers 1×, 2× and 3×.

### Connecting the jaw to the skull
Tick **Jaw helper (1-4)** in `head-guide.html`. Draw in this order:
1. Point 1: just below the middle of the side oval (in front of the ear).
2. Point 2: jaw corner, straight down and a little forward.
3. Point 3: side of the chin.
4. Point 4: middle of the chin, on the center line.

Connect 1-2-3-4. The dashed side is the far side, mostly hidden by the face. The dotted line is the cheek, from cheekbone to chin.

**Point 2 height:** it is not on the brow line. It sits between the nose and mouth lines. The line joining both jaw corners tilts the same way as the brow line.

### Building the ellipses
Tick **Ellipse axes** in `head-guide.html`. Blue belongs to the brow line, red to the center line, grey to the side oval. Draw the long (solid) axis, then the short (dashed) axis at a right angle through its middle, then the oval through the four ends.

### Face outline on the far side
After the chin: far cheek out, a small dip inward at the eye, out again to the brow, then over the top along the skull circle. The far eye stays inside this line and looks narrower than the near eye.

### Eyelids
Tick **Eyelids** in `head-guide.html` and use **Eyes open**. The dotted oval is the eyeball. The lids wrap around it. Draw: eyeball, upper lid (heaviest line), lower lid (light), iris partly hidden under the upper lid, then the crease.

### How deep is the dip, and where is the far eye
Rules of thumb for a turned head:
1. The deepest point of the dip is level with the middle of the eye.
2. It is shallow: about a quarter of the near eye's width in from the cheek and brow.
3. The far eye sits just inside the dip, with a very small gap.
4. Far eye width: about three quarters of the near eye at 40 degrees, about half at 60. Its height stays the same.
5. At strong turns the brow and cheekbone stick out slightly past the skull circle.

Tick **Final outline** in `head-guide.html` to see it. It works at any angle.

Compare with: [Loomis method (Fine Art Tutorials)](https://finearttutorials.com/guide/loomis-method/), [3/4 view (Rapid Fire Art)](https://rapidfireart.com/2024/05/23/how-to-draw-a-face-from-the-3-4-view-loomis-method/), [Planes of the head (Proko)](https://www.proko.com/course-lesson/planes-and-forms-of-the-head/).

### Neck muscles and veins
Tick **Neck muscles and bones** or **Neck veins** in `head-guide.html`. Simplified shapes:
- **Big side muscle** (sternocleidomastoid): from behind the ear to the pit between the collarbones. It stands out when the head turns.
- **Trapezius:** from the back of the skull down to the shoulder.
- **Collarbones** and **voice box** (more visible on men).
- **Vein** (external jugular): from near the jaw corner, across the big muscle, down to the collarbone. Draw veins only for strain or strong emotion, with a light line.

## Body guide
Double-click `body-guide.html`.
- Drag an orange dot to pose. The big dot at the hips moves the whole figure.
- Shift+click a dot to point that limb toward you or away.
- Drag empty space to turn the view. **Lens** makes the perspective stronger.
- **Chest twist** and **Hip twist** turn the upper and lower torso.

Practice order: 1. stick figure (skeleton). 2. rib cage and hip boxes. 3. cylinders for limbs. 4. muscles.
Look at the rings on each cylinder: they show whether a limb points toward you or away.

## Gesture drawing
A fast sketch of the movement of a pose, not its details.
1. **Line of action:** one long curve from the head down to the weight-bearing foot. Use a C, S or straight line.
2. **Shoulder and hip tilt:** they often tilt opposite ways (contrapposto). One side of the torso stretches, the other pinches.
3. Head, rib cage and hips as simple shapes.
4. Arms and legs as single flowing lines.

In `body-guide.html`: pick a time, press **Start**, draw each pose in PhotoCraft. Then tick **Gesture lines** to compare (press Stop first, or the pose changes).
Progression: 30 seconds (line of action), 1 minute (add head, torso, hips), 2 minutes (rhythm and line weight).

Read: [Proko: How to draw gesture](https://www.proko.com/course-lesson/how-to-draw-gesture), [Creative Bloq: gesture drawing](https://www.creativebloq.com/art/traditional-art/gesture-drawing).

## Hands (`hand-guide.html`)
Draw in this order:
1. **Palm box**, narrower at the wrist.
2. **Thumb wedge:** a triangle from the side of the palm.
3. **Knuckle arcs:** joints sit on curves, not straight lines.
4. **Fingers** as three cylinders each (thumb: two). Middle is longest, little finger shortest.
5. **Outline**, then creases (palm) or tendons (back).

Use the finger sliders or a pose button, drag to turn, tick **Left hand** to mirror. Compare with your own other hand.

## Feet
A wedge (like a doorstop): round heel behind the ankle, wider and lower toward the toes, a curve under the arch.

Read: [Tuts+ hands](https://design.tutsplus.com/tutorials/human-anatomy-fundamentals-how-to-draw-hands--cms-21440), [Tuts+ feet](https://design.tutsplus.com/tutorials/human-anatomy-fundamentals-how-to-draw-feet--cms-21733), [Proko hand construction](https://www.proko.com/course-lesson/hand-construction-2).

**Final outline** (hand guide): only the outer edge of the hand. For a clean view, untick the other boxes. Fingers in front of the palm do not show in it; use **Outline with overlaps** for those.

## Foot guide (`foot-guide.html`)
Order: wedge, heel ball, ankle bones (inner higher than outer), arches, toe arcs, outline.

## Light and shadow (`light-guide.html`)
Draw the form, fill one flat shadow shape (2 values), add the cast shadow, then more values.

## Perspective in the hand, foot and light guides
**Lens** changes how strongly lines converge. **Perspective box** (hand, foot) wraps the shape in a box; dashed lines show where its edges head. In the light guide, the red line is the horizon (your eye level) and **Eye height** moves it.

## Cylinders: use the minor axis
The **minor axis** (shortest width of the ellipse) goes through the ellipse's centre and runs along the cylinder's centre line. This is the key perspective reference: draw the centre line first, then each ellipse across it, with its major axis at a right angle to that line. The alignment is a very close drawing rule.

## Head: final outline and neck
- **Solid** lines are visible. **Dotted or dashed** lines are hidden or on the far side: do not ink them.
- **Anime nose:** a short line with a small shadow beside it.
- **Neck:** the big front muscle runs from behind the ear to the pit of the neck and the collarbone. The trapezius runs from the back of the skull to the shoulder tip.

## Head: sockets, brows, mouth
Eye socket: rounded square from the brow ridge to the cheekbone; the eye sits inside it. Brows sit between the brow line and the eye. Mouth sits about one third of the way from nose to chin.

**Eyes:** the eyeball is a sphere sitting in the hollow of the socket; the lids wrap around it. Turn the gaze with the two sliders: both irises move together. Tick **Eyeballs** to see the spheres. **Mouth** has several expressions.

## Head types, brows, lashes
- **Woman (tendency):** narrower jaw, softer chin, larger eyes, thinner higher brows, longer lashes, fuller lips, thinner neck.
- **Man (tendency):** wider square jaw, narrower eyes, thick low straight brows, short lashes, thinner lips, thicker neck.
- These are drawing conventions, not rules: real faces mix them.
- **Brows** carry the emotion. Angry: inner ends down. Worried: inner ends up. Raised or surprised: both up.

## Far cheek helper (A-F)
In `head-guide.html`, tick **Far cheek helper**. A brow, B eye, C cheek, D mouth, E chin front (the corner where the edge turns under), F chin bottom. Each dotted line runs from the face's centre line to the edge; the percentage compares its length with the one at A. Draw the centre line and levels first, mark the six lengths, then join the dots with one smooth line.

**Unit bar:** the % is a length compared with the gap at A (the thick black bar). A thin copy of it sits under every level: if the dot falls short of the copy's end, that gap is shorter than the unit. The corner ruler marks half, 2/3 and 3/4.

## Neck and torso visibility (`head-guide.html`)
Solid lines face you; faint dotted lines are turned away. With the head turned and the body facing front, both big neck muscles stay largely visible. Turn the body to see parts disappear behind it. Tick **Torso** for the upper torso: rib cage, chest and shoulder muscles. Use **Zoom** to resize and scroll to move around.

**Woman, upper torso:** each breast is a soft dome resting on the chest muscle, fuller at the bottom and angled slightly outward. Draw the rib cage first, then the domes.

## Torso guide (`torso-guide.html`)
The upper torso moved here from the head guide. In the head guide, click **Torso guide (keeps this head)** to bring your head settings along.
Order: perspective lines (the shoulder line sets the angle), rib cage, shoulder joints, chest and shoulder muscles, outline.

In the torso guide, dragging turns the torso (left/right) and moves eye height (up/down). The head is **locked** at start; click the lock button to change it. Reset keeps a locked head.

**Torso bend and lean:** bend tips the chest forward or back, lean tips it to a side. The base of the neck stays put, so the lower torso swings. Watch how the shoulder line tilts when leaning.

**Torso outline:** muscles make the edge. Neck sides follow the side neck muscle, the neck-to-shoulder slope follows the trapezius (a curve, not a straight line), then the shoulder muscle rounds the arm.

## Head proportions
- Skull: a ball with the sides sliced off (side circle about 2/3 of the ball).
- S and S′ (side circle centres): on the ear-to-ear line, 3/4 of the way from the ball's centre to E and E′, equal distance each side.
- Equal thirds: hairline, brow, nose bottom, chin.
- Eyes about halfway from top of head to chin; five eye-widths across, one between the eyes.
- Nose about as wide as the gap between the eyes.
- Mouth one third from nose to chin; corners roughly under the pupils.
- Ears from brow line to nose line.
- Adult body about 7-8 heads tall; shoulders about 2-3 head widths.

These are conventions, not rules. In `head-guide.html`, **Show sphere building** plays the construction; **Step back / Next step** pause it.

## Building the ball in perspective
1. Circle.
2. Mark the **face point**: where the face looks. Brow line and centre line cross there.
3. Brow ellipse through it. Minor axis = head's up-down axis; major axis at a right angle.
4. Centre-line ellipse through it. Minor axis = ear-to-ear axis.
5. Side circle: same ear-to-ear minor axis.
Then thirds, jaw, features, outline.

**Finding the ear-to-ear axis:** draw the line touching the brow ellipse at the face point, then a parallel line through the ball's centre. It meets the brow ellipse at E and E′. Side-circle centres S and S′ sit on it, three quarters of the way out. The jaw starts at J, just below S; the hidden jaw starts at J′, below S′, and both meet at the chin.

**Size of the side slice (the ellipse round S):**
- Major axis: through S, square to the ear-to-ear line. Its length is 2/3 of the ball's width (2/3 of the radius each way), at any angle.
- Width: from E, draw square to the ear-to-ear line until you hit the ball's outline. Call that h. Half the slice's width, along the ear-to-ear line, is 2/3 of h.

**Getting the top and bottom of the slice:** take one ball radius (centre dot to circle edge), split it into 3, keep 2 parts. Through S, square to the ear line, mark that length once up and once down.

**Placing the jaw** (R = ball radius; "down" follows the brow ellipse's minor axis, "sideways" follows the ear line):
- J: 1/10 R below S.
- Corner: 9/10 R below S, then a little forward and a touch inward.
- Chin middle: 4/5 of the way from centre to face point, then drop two equal steps of 0.7 R (a bit more than 2/3 of the radius): the first reaches nose level, the second the chin. It lands on the centre line.
- Chin ends: 1/5 R each side of the middle.
- Hidden side: same from S′, dashed.

**Hidden jaw:** copy across, parallel to the ear line. J′ is the same drop below S′ as J below S. Far corner: from the near corner, 9/10 of the S to S′ length. Join it to the far chin end with a light dashed line; never ink it.

## Placing the features
Down = along the centre line; across = parallel to the ear line. One third = brow to nose.
- Eyes: 1/3 of a third below the brow. Pupils 1/3 R each side; eye about 0.3 R wide, one eye apart.
- Nose: bridge at eye level; tip forward on the nose line; wings 1/8 R each side, a bit behind the tip.
- Mouth: 1/3 of the way from nose to chin; corners 1/4 R each side, slightly inside the pupils.
- Ears: brow line to nose line, just behind S.
- Turned head: the far eye and far half of the mouth look narrower.

## Hair
Draw hair as a shape a bit bigger than the skull, then cut the hairline into it, then add a few strands flowing from the crown. `Hairstyle` in the head and torso guides shows examples. Hair behind the head is hidden by the head.

**Centre line:** one continuous line. It follows the ball down to eye level, then runs almost straight down the front of the face to the chin. The nose grows out of it.

## Eye styles and actions
- Anime big: taller lids, large filled iris, two shines, thick upper lash line, brows a bit higher.
- Anime sharp: long, low, outer corner raised. Gentle: outer corner drops.
- Wide: lids further apart, smaller iris. Sleepy: upper lid low. Happy: closed arcs curving up. Glare: inner corners pulled down.

## Anime head proportions (style conventions, sources vary)
- Eyes larger and lower than realistic; about one eye apart.
- Nose very small, about halfway from the eye line to the chin. Mouth small, between nose and chin.
- Woman: shorter face, narrow jaw, small pointed chin, thin neck.
- Man: longer face, more angular and broader chin, thicker neck, narrower eyes, heavier brows.

| Below the brow | Realistic | Anime woman | Anime man |
|---|---|---|---|
| Eyes | 0.23 R | 0.32 R | 0.28 R |
| Nose | 0.70 R | 0.77 R | 0.78 R |
| Mouth | 0.94 R | 0.97 R | 1.02 R |
| Chin | 1.40 R | 1.27 R | 1.42 R |

**Woman and man (realistic):** same eye, nose and mouth lines. Woman: narrower jaw, chin about 1.36 R, thinner arched brows, fuller lips, thinner neck. Man: squarer jaw, chin about 1.43 R, thick low brows, thinner lips, thicker neck.

## Modern anime eyes
Do not outline the whole eye. Draw a heavy, fairly flat upper lid with a small tail, only a short lower line, and a tall oval iris that the upper lid cuts off. Top of the iris darker, then pupil and highlights.
- Calm (Frieren-like): low lid, half-covered iris, one small shine.
- Cat-like (Maomao-like): outer corner raised, longer tail, two shines.
- Star (Oshi no Ko-like): tall eye, big iris, star shine.
These replace the older anime big / sharp / gentle styles.

## Anime mouths
No lip colour. Closed: one thin line, plus a very short line under it for the lower lip. Open: one flat dark shape with a band of teeth and a tongue. Variants: tiny (cute), wide with corner ticks (lively), a small triangle fang.

## Light and shadow on the head

- In the head guide, tick **Light and shadow**, or move a slider in the **Light** group.
- Start with **2 values**: decide only what is lit and what is in shadow. Add the half-tone later.
- The eye sockets are hollow, so the brow usually throws them into shadow.
- Tick **Nose to eye socket planes**. The nose is a pyramid: its side planes run up into the sockets under the brow, so their shadows often join into one shape. This is strongest on realistic heads and shallow on anime heads.
- The planes are simplified. There are no cast shadows (for example, the shadow the nose throws on the cheek).
- The torso guide has the same **Light** group. Ticked neck muscles, bones, veins and torso muscles show up as raised shapes in the shading.
- The orange dot shows where the light comes from. A hollow dot means the light is behind the head.

## Eyes, step by step

On the eye page, drag the iris to change where the eye looks. The head and torso follow.

Open the eye guide (or press **Build the eyes** on the head page) and press **Play from the ball**. **Back** and **Next** appear while the lesson runs. `r` is the radius of the eyeball.

1. **Ball:** a circle, then a level and an upright line wrapping around it; they cross at the front of the eye. The lesson uses the angle you have set.
2. **Corners:** on the level line; mark both corners just inside the circle.
3. **Heights:** upper lid top about 0.6 r above the centre, lower lid about 0.45 r below.
4. **Upper lid**, then 5. **lower lid** (flatter).
6. **Iris:** radius about 0.4 r; stop the line where a lid crosses it.
7. **Pupil and highlight.**
8. **Thickness:** lower lid rim, and the crease about 0.8 r above the centre.
9. **Shadow** under the upper lid.
10. **Lashes:** from the lid edge, out from the ball, then curl.
11. **Brow** last.

These numbers are the proportions this guide draws, a simplified convention.

## Zoom and move

Zoom with the slider at the top right. To move around while zoomed, press **✋** and drag, or hold **Space** while dragging, or drag with the middle mouse button.

## Ears, step by step

Open the ear guide (or press **Build the ears** on the head page) and press **Play from the placement**.

1. **Placement:** between the brow line and the nose line, on the side of the head.
2. **Tilt and width:** a long axis, usually leaning back; width about half the height.
3. **Outer edge.**
4. **Rim**, 5. **inner ridge** (a Y shape), 6. **front flap**, 7. **bowl**.
8. **Shadow:** the bowl is darkest.

The sliders (size, sticks out, leans back, lobe, pointed tip, rim width) also change the ears on the head and torso.

**Ear styles:** realistic, simplified anime (rim, Y ridge, small flap), two strokes, chibi (round, one curve) and elf (pointed). Simple styles skip lesson steps they do not need.

## Mouth, step by step

Open the mouth guide (or press **Build the mouth** on the head page) and press **Play from the placement**.

1. **Placement:** about one third of the way from the nose line to the chin line.
2. **Tooth cylinder:** the lips curve round the teeth.
3. **Corners** and middle.
4. **Parting line**, the most important line.
5. **Upper lip**, 6. **lower lip**.
7. **Inside** (open mouths): dark, teeth as one shape, tongue.
8. **Shadow and shine** (realistic lips).

Pick an expression and a style (realistic, soft semi-anime or anime). The sliders also change the mouth on the head and torso.

**How wide is each half?** Place the middle first. With the near half of a closed mouth as 100%, the far half is roughly: front 100%, turned 15° 85%, 30° 70%, 45° 50%, 60° 30%. The mouth guide shows the exact figure for your angle.

## Light on the hand and foot

Tick **Light and shadow** and move the light. Tick **Creases and tendons**, **Bones and joints** or (foot) **Heel ball and ankle bones** to see how those catch light and cast tone. Grooves and bumps appear only on the side facing you.

**The palm is not flat.** Curl the little finger and its side of the palm folds forward; the ring finger does so less, index and middle hardly at all. So the knuckles sit on a curve. Tick **Palm arches** on the hand guide to see it.

## Gesture, then light

Each gesture line is a **C** (bends one way), an **S** (bends, then bends back) or an **I** (nearly straight). The body guide writes the letter beside each line. Afterwards tick **Light and shadow**, and **Muscles** to see them catch the light, then **Final outline** for the edge of the whole figure.

## Gesture drawing and asymmetry

On the body guide, change **View mode**:

- **Gesture drawing:** long, flowing, tapered lines. The two sides of a limb differ: a full curve on one, a flatter one on the other.
- **Asymmetry 1, tilts:** head, rib cage, pelvis, upper leg and lower leg each lean differently from the one above.
- **Asymmetry 2, zig-zag:** joining their outer points gives a zig-zag.
- **Asymmetry 3, C curves:** curves take turns front and back and lead the eye down the figure.

## Boxes in perspective (`perspective-guide.html`)

- The horizon is your eye level. Level edges meet on it.
- One point: a face looks straight at you. Two point: a corner faces you. Three point: you also look up or down.
- Boxes turned differently have their own points; tilted edges leave the horizon.
- To repeat a length: on the side face, draw a line from a top corner through the middle of the far edge to the bottom line. Do it twice to leave one box of space.
- True middle of a face: cross its diagonals. Never measure it on the page.
- Equal doors on a wall: divide the near upright into equal parts, run lines to the vanishing point, draw one diagonal, and drop an upright wherever they cross.
- Depth on that wall: edges going into it run to a second point on the same horizon.
- Two points: from your eye folded down (the station point) draw two lines at a right angle to the horizon. Call that distance 1: at 30 degrees the points are 0.58 and 1.7 from the centre.
- Safe view circle: from the station point, draw lines 30 degrees to each side of straight up; circle the centre through where they meet the horizon.
- Cylinder: the minor axis of each ellipse lies on the spine; the major axis crosses it.
- Seam between two forms: slice both at the same level; the crossings are points of the seam. Finish with one heavier line round the outside.

## Organic forms

- Start with the centre line, then the form around it.
- Contour ellipses: short width along the centre line. Rounder where the form points at you.
- A worm is two equal balls joined by an even tube.
- A leaf follows its midrib; where it twists you see the underside.
- A flower is a disc, cone or cup around one axis before it is petals.

## Nose

- Block first: top plane, two sides, bottom plane. Then ball and two wings.
- Turned: the tip leaves the centre line and the far side thins.
- Head up: more bottom plane, tip closer to the eyes.

## Clothing folds

- Find what holds the cloth first: every fold starts there or pulls toward it.
- One point: drop. Several: pipe. Two: diaper.
- On a limb: zigzag when pushed together, spiral when wound, half-lock inside a sharp bend.

## Hair

- Skull and hairline first. Flow from the crown.
- Big shapes, then locks of unequal size, then very few strands.

## Composition

- Many tiny thumbnails before one large drawing.
- One focal point. Three or four values. Squint to check.
- Lead lines to the subject; no dead centre, no shapes that only just touch.

## Colour

- Value first, colour on top.
- The light has a colour; the shadow takes the colour of its surroundings.
- Few colours: one mostly, one less, one small accent.
