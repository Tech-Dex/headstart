# Finished look

The cosmetic surface of the head: skin, lips, eyes, hair, brow hairs and lashes. It teaches nothing and carries no Claim. What the switch does on the page is in [design.md](design.md#states).

All amounts and colours are set by eye, on the prototype that the user accepted on 2026-12-23. None comes from a source or a measurement. Only the places are exact: they are the named places of the learner's own head.

## Where it shows

`showsLook()` in `look.ts` is the one rule: the Free view and every Step with the slug `outline`. The page hands it to `HeadSettings.canLook`, and the Rail and the Stage both read `HeadSettings.lookShown`. `bareView()` is the view under the look: the same form, without a line, a mark or a shade.

## Skin

- The tone is the colour of the material. The head has a material of its own (`painted-skin.ts`); the neck and the torso keep the plain one in the same colour and under the same light, so the tone does not change where two meshes meet.
- Both materials are kept, so switching the look compiles the painted one once.

## Lips

- The red ends at the drawn edges of the lips, over a soft strip 0.014 R wide. `paintOf()` reads `lipEdges()` of the head at 33 even places from the middle to the corner, and the shader goes straight from one to the next, so Mouth width, Upper lip and Lower lip move the red with the lips.
- The red is half of the full red that the prototype could show: the skin tone with 0.875 of its red, 0.61 of its green and 0.65 of its blue, in linear light.
- A dark line, 0.45 darker, lies where the lips meet.

## Eyes

- The white goes on all that is less than 1.06 of the radius of the eyeball away from its middle. The lids stand at 1.25.
- The irises stand at the places of the drawn pupils (`pupilsAt()` in `gaze.ts`), so the Gaze and "Look at the viewer" need nothing of their own. The iris reaches 0.5 of the radius from its middle, the pupil 0.2, in a straight line.
- The lids do not follow the gaze (decided by the user, 2027-01-01, until the iris can be judged). Looking up or down, they cover much of the iris.

## Hair

- "Lock" alone means the lock of an angle on this page. Code and docs say "lock of hair"; the page never uses the word for hair.
- `hairOf(style, shape)` in `hair.ts` is the one function that grows hair. Its random numbers have a fixed seed, so the same order gives the same hair.
- **Hairline**: `HAIRLINE` in `look.ts`, a height for each angle round the head. In front it is at 0.68 R, just above the hairline of the Lessons (0.66 R). The roots stand above it, spread evenly, moved onto the learner's own skin.
- **Growth**: a lock of hair takes at most 14 steps, and a cut one goes on until it is cut, at most 28. It starts in the direction of its style, bends down with its gravity, and is pushed out of the head by the distance field of the finished form wherever it comes nearer than its lift. So another jaw, cheek or ear moves the hair.
- **Styles** are data: number of locks of hair, width, length, lift, first direction and gravity. Chin length and Long have a level where they are cut, measured from the learner's own chin: 0 and 0.28 R under it, with 0.02 R of chance. Tied back has a place to go to in place of gravity. Curls are separate: a spiral straight out from the scalp, whose end hangs down 0.22 R and is pushed out by an ear.
- **Chin length and Long** fall down both sides of a parting, at 0.26 R to the left side of the head and in the middle. Hair in front of the ear is moved back to one line from the temple to the ear, so no lock of hair hangs alone beside the face, and hair at the front edge lies closer, so no skin shows behind it. An ear also lifts the hair beside it, so ears that stand out push out the whole side and not a few locks of hair. It reaches 0.09 R further out than the ear: with less, single locks of hair hung alone outside the rest. Each lock of hair stops at the cut, at most 0.02 R above it, and keeps 0.7 of its width there; Curls keep 0.5, and the others end in a tip of 0.15.
- **Tied back** goes over the head to one place at the back, and hair from in front of the ear goes over the top of the ear first, or it would stick out through it. The bun is 34 more locks of hair, wound round a ball of 0.2 R. They start on no scalp.
- **Limits**, tested in the `hair-<style>.spec.ts` files: at most 0.3% of the places along the locks of hair lie more than 0.004 R under the skin, 3% for Curls and at most 0.018 R deep, and each root is at most 0.03 R from the skin, without the bun.
- **Mesh**: `hairMesh()` makes one strip for each lock of hair, three places wide, with a raised middle. `strand-material.ts` draws the single hairs and a band of shine on it, in the lights of the Stage.
- **Scalp**: under hair the skin has 0.8 of the hair colour above the hairline, on the head and on the neck at the nape, so no skin shows between the locks of hair. It is painted when the hair is on the Stage, and never with None.
- Hair grows on the head alone. With the neck on, the short styles end above it, and Chin length and Long still go through it.

## Brow hairs and lashes

`face-hairs.ts` makes both, with every hairstyle and with None.

- **Brow hairs**: 70 on each brow, inside its ridge and its round ends, 0.004 R over the skin. Near the nose they stand up, further out they lie along the brow. They have the hair colour.
- **Lashes**: 40 on the upper and 20 on the lower lid of each eye, rooted on the front edge of the lid that the Lessons draw (`onLid()` in `form/eyes.ts`), and longer towards the outer corner. They are very dark brown with every hair colour. Where the fold under a low brow covers the edge (Man has such a brow), the root stands at the end of the fold, up to 0.032 R from the edge.

## What builds what

Hair has a worker of its own, which starts with the first switch to the look. It makes two things, each with its own queue, so each is built only for what it follows:

| Made | Follows the sliders of |
|---|---|
| Hair | Face without Neck width, Ears, and the style |
| Brow hairs and lashes | Face without Neck width, Eyes, Nose |

A colour builds nothing. The queue keeps the styles that were built for this shape. None takes the hair away at once; otherwise the old hair stays until the new one is ready.

## Pitfalls

- `fade()` in `scene.ts` changes only the plain material. A Step that fades its form in never shows the look.
- Changing the material's text means another shader program. Put what changes into a uniform.
