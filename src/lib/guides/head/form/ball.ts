import type { Vec3 } from '#lib/guides/lesson.ts';
import { size, type Field } from './maths.ts';

export const BALL_RADIUS = 1;
export const SLICE_OUT = 0.75 * BALL_RADIUS;
export const SLICE_RADIUS = Math.sqrt(BALL_RADIUS ** 2 - SLICE_OUT ** 2);
// the hairline and the nose base cut the ball in circles this wide; the chin copies them
export const LEVEL_RADIUS = Math.sqrt(BALL_RADIUS ** 2 - SLICE_RADIUS ** 2);
// halfway from the top of the ball to the chin of Neutral
export const EYE_LEVEL = (BALL_RADIUS - 2 * SLICE_RADIUS) / 2;
// keeps a line clear of the meshed form under it
export const LIFT = 0.004;

// the pit of the neck: a third of the head's height below the chin
export const pitLevelUnder = (chin: number) => chin - (BALL_RADIUS - chin) / 3;
// how far it is in front of the ear-to-ear axis
export const PIT_FORWARD = 0.3;
// how far each shoulder point is from the pit
export const SHOULDER_OUT = 2 * BALL_RADIUS;
export const pitUnder = (chin: number): Vec3 => [0, pitLevelUnder(chin), PIT_FORWARD];

export const knobUnder = (chin: number): Vec3 => [0, chin - 0.1, PIT_FORWARD - 1.1];
export const NECK_WIDTH = 1.2 * BALL_RADIUS;
// the setting Neck width is a share
export const neckWidthBy = (change: number) => NECK_WIDTH * (1 + change);
// where the right side of a neck of this width meets its base, halfway from the pit to the knob
export const neckSideUnder = (chin: number, width: number): Vec3 => {
	const [, y, z] = pitUnder(chin);
	const [, high, back] = knobUnder(chin);
	return [width / 2, (y + high) / 2, (z + back) / 2];
};

const ring = (at: (angle: number) => Vec3): Vec3[] =>
	Array.from({ length: 97 }, (_, i) => at((i / 96) * 2 * Math.PI));
export const browCircle = () =>
	ring((a) => [BALL_RADIUS * Math.sin(a), 0, BALL_RADIUS * Math.cos(a)]);
export const middleCircle = () =>
	ring((a) => [0, BALL_RADIUS * Math.sin(a), BALL_RADIUS * Math.cos(a)]);
export const sliceCircle = (side: 1 | -1) =>
	ring((a) => [side * SLICE_OUT, SLICE_RADIUS * Math.sin(a), SLICE_RADIUS * Math.cos(a)]);
export const levelCircle = (y: number) =>
	ring((a) => [LEVEL_RADIUS * Math.sin(a), y, LEVEL_RADIUS * Math.cos(a)]);

const ballField: Field = ([x, y, z]) => size(x, y, z) - BALL_RADIUS;
const slicedField: Field = (p) => Math.max(ballField(p), Math.abs(p[0]) - SLICE_OUT);

export const ballForms = {
	// no form is drawn yet, but the lines already follow the ball
	none: ballField,
	ball: ballField,
	sliced: slicedField
};
