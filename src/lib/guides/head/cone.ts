import {
	focal,
	slideOf,
	type Camera,
	type ScreenPoint,
	type Shift,
	type StageSize
} from './projection.ts';

export type Cone = {
	// where the eye looks
	middle: ScreenPoint;
	circles: {
		angle: number;
		radius: number;
		dash: readonly number[];
		// the middle of its name, or none when no place for it is free
		name?: ScreenPoint;
	}[];
};

export const CONE_STROKE = 2;
export const CONE_NAME_EDGE = 6;

const CIRCLES = [
	{ angle: 60, dash: [] },
	{ angle: 90, dash: [10, 8] }
] as const;

// where on its circle a name may stand, the first choice first: upper left, clear of the proportion line
const NAME_TURNS = [-135, -150, 180, 150, 135, -120, -90, 90, -60, -45, 45, 0];
// the room a name keeps to each edge of the Stage; the toolbar and the reading lie along the bottom
const NAME_ROOM = { side: 24, top: 16, bottom: 60 };

const rad = (degrees: number) => (degrees * Math.PI) / 180;

// The circles in which the cones of vision meet the picture. Zoom and shift are those of the picture as it is on
// the Stage, from framed(). The flat view has no cone.
export function coneOf(
	camera: Camera,
	size: StageSize,
	zoom: number,
	shift: Shift
): Cone | undefined {
	if (camera.kind === 'orthographic') return undefined;
	const [right, down] = slideOf(shift, camera, size, zoom);
	const [x, y] = [size.width / 2 + right, size.height / 2 + down];
	return {
		middle: [x, y],
		circles: CIRCLES.map(({ angle, dash }) => {
			const radius = focal(camera.fov, size, zoom) * Math.tan(rad(angle / 2));
			const name = NAME_TURNS.map((turn): ScreenPoint => [
				x + radius * Math.cos(rad(turn)),
				y + radius * Math.sin(rad(turn))
			]).find(
				([a, b]) =>
					a > NAME_ROOM.side &&
					a < size.width - NAME_ROOM.side &&
					b > NAME_ROOM.top &&
					b < size.height - NAME_ROOM.bottom
			);
			return { angle, radius, dash, name };
		})
	};
}
