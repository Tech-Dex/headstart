# Finished look

The cosmetic surface of the head: skin, lips and eyes. It teaches nothing and carries no Claim. What the switch does on the page is in [design.md](design.md#states). Brow hairs and hair are not built yet.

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

## Pitfalls

- `fade()` in `scene.ts` changes only the plain material. A Step that fades its form in never shows the look.
- Changing the material's text means another shader program. Put what changes into a uniform.
