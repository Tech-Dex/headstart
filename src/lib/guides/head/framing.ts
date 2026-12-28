import type { Head } from './field.ts';
import { BALL_RADIUS as R, pitLevelUnder } from '#lib/guides/head/form/ball.ts';
import {
	eyeDistance,
	pixelsPerR,
	rotated,
	type Camera,
	type Pose,
	type Shift,
	type StageSize
} from './projection.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

// How far the learner can move the picture, in R. A part of the head stays on the Stage at every zoom, lens and pose.
// The figure can be moved far enough to see a shoulder at 300%, so there its thin side can leave the Stage.
export const MAX_SHIFT = { head: 1.25, figure: 2.1 };

// 100% zoom with the neck on: in the flat view the figure fits at this size in every pose, so a turn never resizes it
export const FIGURE_ZOOM = 0.6;
const MARGIN = 1.08;
// shortcut: parts of the body nearer to the eye than this, in R, are not fitted, so from below a strong lens cuts the shoulders off; move the eye back when that view must show them
const NEAREST = 0.85;

// the furthest places of the torso on its right side, from the pit of the neck
const TORSO: readonly Vec3[] = [
	[0.9, -1.54, -1.3],
	[0.9, -1.54, 0.96],
	[1.26, -1.54, 0.82],
	[2.18, -1.54, -0.7],
	[2.32, -1.54, -0.35],
	[2.15, -1.54, 0.06],
	[2.09, -0.93, 0.17],
	[1.92, -0.28, 0.05],
	[1.95, -0.15, -0.3],
	[1.67, -0.13, -0.79],
	[2.14, -0.42, -0.24],
	[0.99, 0.1, -0.97]
];
const D = R / Math.SQRT2;
const SKULL: readonly Vec3[] = [
	[0, R, 0],
	[0, D, D],
	[0, D, -D],
	[0, 0, -R],
	[0.6, 0.6, 0.53],
	[0.6, 0.6, -0.53],
	[0.87, 0, -0.3],
	[0, -0.35, 1.25]
];

function* figureOf({ LEVELS: { chin } }: Head): Generator<Vec3> {
	const pit = pitLevelUnder(chin);
	for (const [x, y, z] of [...SKULL, [0, chin, 0.8] as const])
		yield* [
			[x, y, z],
			[-x, y, z]
		] as Vec3[];
	for (const [x, y, z] of TORSO)
		yield* [
			[x, pit + y, z],
			[-x, pit + y, z]
		] as Vec3[];
}

// The zoom and the shift that draw the learner's picture. With a head on its neck, 100% zoom shows the whole
// figure in the middle of the Stage. The eye stays where it is, so the perspective of the head does not change.
export function framed(
	carried: Head | undefined,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number,
	shift: Shift
): { zoom: number; shift: Shift; pixelsPerShift: number } {
	const scale = pixelsPerR(camera, size, 1);
	if (!carried) return { zoom, shift, pixelsPerShift: scale * zoom };
	const eye = camera.kind === 'perspective' ? eyeDistance(camera.fov, size) : undefined;
	let [left, bottom, right, top] = [Infinity, Infinity, -Infinity, -Infinity];
	for (const place of figureOf(carried)) {
		const [x, y, z] = rotated(place, pose);
		const larger = eye ? eye / Math.max(NEAREST, eye - z) : 1;
		[left, right] = [Math.min(left, larger * x), Math.max(right, larger * x)];
		[bottom, top] = [Math.min(bottom, larger * y), Math.max(top, larger * y)];
	}
	const room = Math.min(size.width / (right - left), size.height / (top - bottom)) / scale;
	const fit = Math.min(FIGURE_ZOOM, room / MARGIN);
	const moved = FIGURE_ZOOM / fit;
	return {
		zoom: zoom * fit,
		shift: {
			right: moved * shift.right - (left + right) / 2,
			up: moved * shift.up - (bottom + top) / 2
		},
		pixelsPerShift: scale * zoom * FIGURE_ZOOM
	};
}
