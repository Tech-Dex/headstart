import { framesOf, type Bend } from './bend.ts';
import type { Head } from './field.ts';
import { pitLevelUnder } from '#lib/guides/head/form/ball.ts';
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
export const MAX_SHIFT = { head: 1.25, figure: 2.35 };

// 100% zoom with the neck on is this part of the size of the head alone, or less where the figure would not fit
export const FIGURE_ZOOM = 0.72;
const MARGIN = 1.03;
// a nod turns places of the torso to the edge that are not in the list below
const NOD_MARGIN = 0.03;
const FULL_NOD_MARGIN_FROM = 15;
// shortcut: a part of the body nearer to the eye than this, in R, is fitted as if it were this far away, so from below a strong lens cuts the shoulders off; move the eye back when that view must show them
const NEAREST = 0.85;

// the furthest places of the torso on its right side, from the pit of the neck; measure them again when
// scripts/torso-grid.ts makes another torso
const TORSO: readonly Vec3[] = [
	[0.9, -1.56, -1.3],
	[0.9, -1.56, 0.96],
	[1.26, -1.56, 0.82],
	[1.8, -1.56, 0.45],
	[1.7, -1.56, -1.05],
	[2.18, -1.56, -0.7],
	[2.32, -1.56, -0.35],
	[2.15, -1.56, 0.06],
	[2.09, -0.93, 0.17],
	[1.92, -0.28, 0.05],
	[1.95, -0.15, -0.3],
	[1.67, -0.13, -0.79],
	[2.14, -0.42, -0.24],
	[2.14, -0.6, -0.72],
	[2.26, -0.85, 0],
	[0.99, 0.1, -0.97],
	[1.1, -0.95, -1.33]
];
// with MARGIN, the ball that holds the hair of every style; measure it again when a style stands out further
const HAIR = { middle: [0, 0.02, -0.04] as Vec3, round: 1.37 };
const NOSE: Vec3 = [0, -0.35, 1.25];

// the head, and how it turns and leans against the body
export type OnBody = { head: Head; bend: Bend };

function* figureOf({ head, bend }: OnBody): Generator<Vec3> {
	const { chin } = head.LEVELS;
	const { toHead } = framesOf(bend);
	const pit = pitLevelUnder(chin);
	yield NOSE;
	yield [0, chin, 0.8];
	for (const [x, y, z] of TORSO) yield* [toHead([x, pit + y, z]), toHead([-x, pit + y, z])];
}

// The zoom and the shift that draw the learner's picture. With a head on its neck, 100% zoom shows the whole
// figure in the middle of the Stage. The eye stays where it is, so the perspective of the head does not change.
export function framed(
	onBody: OnBody | undefined,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number,
	shift: Shift
): { zoom: number; shift: Shift; pixelsPerShift: number } {
	const scale = pixelsPerR(camera, size, 1);
	if (!onBody) return { zoom, shift, pixelsPerShift: scale * zoom };
	const eye = camera.kind === 'perspective' ? eyeDistance(camera.fov, size) : undefined;
	// with room for hair, also without it, so the picture keeps its size when the Finished look goes on;
	// a lens shows the edge of the ball a little larger
	const [hairX, hairY, hairZ] = rotated(HAIR.middle, pose);
	const near = eye ? eye / (eye - hairZ) : 1;
	const round = eye
		? (HAIR.round * eye) / Math.sqrt((eye - hairZ) ** 2 - HAIR.round ** 2)
		: HAIR.round;
	let [left, right] = [near * hairX - round, near * hairX + round];
	let [bottom, top] = [near * hairY - round, near * hairY + round];
	for (const place of figureOf(onBody)) {
		const [x, y, z] = rotated(place, pose);
		const larger = eye ? eye / Math.max(NEAREST, eye - z) : 1;
		[left, right] = [Math.min(left, larger * x), Math.max(right, larger * x)];
		[bottom, top] = [Math.min(bottom, larger * y), Math.max(top, larger * y)];
	}
	const room = Math.min(size.width / (right - left), size.height / (top - bottom)) / scale;
	const margin =
		MARGIN + NOD_MARGIN * Math.min(1, Math.abs(onBody.bend.nod) / FULL_NOD_MARGIN_FROM);
	const fit = Math.min(FIGURE_ZOOM, room / margin);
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
