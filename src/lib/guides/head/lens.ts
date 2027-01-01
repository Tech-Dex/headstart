import { BALL_RADIUS as R } from '#lib/guides/head/form/ball.ts';
import { CONES } from '#lib/guides/head/cone.ts';
import {
	eyeDistance,
	facesEye,
	project,
	rad,
	type Camera,
	type Pose,
	type ScreenPoint,
	type StageSize
} from '#lib/guides/head/projection.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

export const LENSES = [
	{
		label: 'Flat',
		fov: 0,
		words: 'To learn the construction. Lines that are parallel on the head stay parallel on paper.'
	},
	{ label: 'Mild', fov: 28, words: 'A head seen from close by.' },
	{
		label: 'Strong',
		fov: 50,
		words: 'A close-up, as in a selfie. Near parts look clearly bigger than far parts.'
	}
] as const;

export function describeLens(fov: number): { name: string; words: string } {
	const named = LENSES.find((lens) => lens.fov === fov);
	if (named) return { name: named.label, words: named.words };
	const next = LENSES.findIndex((lens) => lens.fov > fov);
	return {
		name: `Lens ${Math.round(fov)}°`,
		words:
			next === -1
				? 'Closer than Strong: an extreme close-up.'
				: `Between ${LENSES[next - 1]!.label} and ${LENSES[next]!.label}.`
	};
}

export const cameraOf = (fov: number): Camera =>
	fov === 0 ? { kind: 'orthographic' } : { kind: 'perspective', fov };

export function seenPath(points: Vec3[], pose: Pose, fov: number, stage: StageSize): string {
	const camera = cameraOf(fov);
	let pen = 'M';
	let path = '';
	for (const point of points) {
		if (facesEye(point, pose, camera, stage)) {
			path += pen + project(point, pose, camera, stage, 1).join(' ');
			pen = 'L';
		} else pen = 'M';
	}
	return path;
}

export type SideView = {
	/** from the eye to the middle of the ball, in R */
	distance: number;
	centre: ScreenPoint;
	eye?: number;
	touch: ScreenPoint;
	end: number;
	spread: number;
	/** each cone of vision that reaches the drawing, as a line from above over the eye to below */
	cones: { angle: number; dash: readonly number[]; line: ScreenPoint[] }[];
};

const LEFT = 6;
const EYE_ROOM = 14;
const BAR_ROOM = 20;

export function sideView(
	fov: number,
	stage: StageSize,
	{ width, height, unit }: StageSize & { unit: number }
): SideView {
	const distance = fov === 0 ? Infinity : eyeDistance(fov, stage) / R;
	const centre = [unit + LEFT, (height - BAR_ROOM) / 2] as const;
	const eye = centre[0] + distance * unit;
	const inside = eye <= width - EYE_ROOM;
	const across = unit / distance;
	const up = Math.sqrt(unit ** 2 - across ** 2);
	const touch = [centre[0] + across, centre[1] - up] as const;
	const end = inside ? eye : width;
	const spread = fov === 0 ? up : (up * (eye - end)) / (eye - touch[0]);
	const cones = (fov === 0 ? [] : CONES).flatMap(({ angle, dash }) => {
		const slope = Math.tan(rad(angle / 2));
		const back = Math.min(eye, centre[1] / slope);
		if (eye - back >= width) return [];
		const line: ScreenPoint[] = [
			[eye - back, centre[1] - back * slope],
			[eye, centre[1]],
			[eye - back, centre[1] + back * slope]
		];
		return { angle, dash, line };
	});
	return { distance, centre, eye: inside ? eye : undefined, touch, end, spread, cones };
}
