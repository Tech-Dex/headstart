import { headIn, type Head } from '#lib/guides/head/field.ts';
import { towardEye, type Camera, type Pose, type StageSize } from '#lib/guides/head/projection.ts';
import type { Vec3, View } from '#lib/guides/lesson.ts';
import { mirrored } from './parts/marks.ts';

// degrees from straight ahead, as seen on the Stage from the front
export type Gaze = Readonly<{ right: number; up: number }>;

export const STRAIGHT: Gaze = { right: 0, up: 0 };
export const GAZE_REACH = 30;

// how far the drawn dot of a pupil stands out of the eyeball
const DOT = 0.025;

export function withinReach({ right, up }: Gaze): Gaze {
	const shrink = Math.min(1, GAZE_REACH / (Math.hypot(right, up) || 1));
	return { right: right * shrink, up: up * shrink };
}

// the eyes turn by the length of the gaze, towards its place on a dial
function wayOf({ right, up }: Gaze): Vec3 {
	const angle = Math.hypot(right, up);
	const turn = (angle * Math.PI) / 180;
	const aside = Math.sin(turn) / (angle || 1);
	return [right * aside, up * aside, Math.cos(turn)];
}

// `out` is how far in front of the eyeball
export function pupilsAt({ EYE: { centre, radius } }: Head, gaze: Gaze, out = 0) {
	const way = wayOf(gaze);
	const on = ([x, y, z]: Vec3): Vec3 => [
		x + (radius + out) * way[0],
		y + (radius + out) * way[1],
		z + (radius + out) * way[2]
	];
	return { pupil: on(centre), 'far-pupil': on(mirrored(centre, -1)) };
}

export const isPupil = (id: string): id is keyof ReturnType<typeof pupilsAt> =>
	id === 'pupil' || id === 'far-pupil';

// one aim for both eyes, from the middle between them
export function atViewer({ EYE }: Head, pose: Pose, camera: Camera, size: StageSize): Gaze {
	const [, y, z] = EYE.centre;
	const [right, up, ahead] = towardEye([0, y, z], pose, camera, size);
	const aside = Math.hypot(right, up);
	const angle = (Math.atan2(aside, ahead) * 180) / Math.PI;
	return withinReach({
		right: (right / (aside || 1)) * angle,
		up: (up / (aside || 1)) * angle
	});
}

export function describeGaze(gaze: Gaze) {
	const [right, up] = [Math.round(gaze.right), Math.round(gaze.up)];
	const words = [
		...(right ? [`${right > 0 ? 'right' : 'left'} ${Math.abs(right)}°`] : []),
		...(up ? [`${up > 0 ? 'up' : 'down'} ${Math.abs(up)}°`] : [])
	];
	return words.join(', ') || 'straight ahead';
}

// every other Step measures from pupils that look straight ahead
export const showsGaze = (step: { slug: string } | undefined) => !step || step.slug === 'outline';

// what the pointer can find: the pupils where they look, without one that a lid covers
export function aimed(view: View, gaze: Gaze): View {
	if (!gaze.right && !gaze.up) return view;
	const head = headIn(view);
	const field = head.fieldOf(view.form);
	const pupils = pupilsAt(head, gaze);
	const fronts = pupilsAt(head, gaze, DOT);
	return {
		...view,
		points: view.points
			.filter(({ id }) => !isPupil(id) || field(fronts[id]) > 0)
			.map((point) => (isPupil(point.id) ? { ...point, at: pupils[point.id] } : point))
	};
}
