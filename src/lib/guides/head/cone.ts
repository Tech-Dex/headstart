import {
	focal,
	rad,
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
	// which circle lies outside the picture, if one does
	sentence?: string;
};

export const CONE_STROKE = 2;

export const CONES = [
	{ angle: 60, dash: [] },
	{ angle: 90, dash: [10, 8] }
] as const;

const SENTENCES = [
	{
		angle: 60,
		words:
			'The whole picture lies inside the 60° cone. Zoom out or use a stronger lens to see its edge.'
	},
	{ angle: 90, words: 'The 90° circle lies outside the picture.' }
] as const;

// where on its circle a name may stand, the first choice first: upper left, clear of the proportion line;
// mirrored while that line is on the left
const NAME_TURNS = [-135, -150, 180, 150, 135, -120, -90, 90, -60, -45, 45, 0];
// the room a name keeps to each edge of the Stage; the toolbar and the reading lie along the bottom
const NAME_ROOM = { side: 24, top: 16, bottom: 60 };

// zoom and shift are those of the picture as it is on the Stage, from framed()
export function coneOf(
	camera: Camera,
	size: StageSize,
	zoom: number,
	shift: Shift,
	// the side of the proportion line, from besideSide()
	lineSide: 1 | -1 = 1
): Cone | undefined {
	if (camera.kind === 'orthographic') return undefined;
	const [right, down] = slideOf(shift, camera, size, zoom);
	const [x, y] = [size.width / 2 + right, size.height / 2 + down];
	const radiusOf = (angle: number) => focal(camera.fov, size, zoom) * Math.tan(rad(angle / 2));
	const corner = Math.hypot(Math.max(x, size.width - x), Math.max(y, size.height - y));
	return {
		middle: [x, y],
		sentence: SENTENCES.find(({ angle }) => corner <= radiusOf(angle))?.words,
		circles: CONES.map(({ angle, dash }) => {
			const radius = radiusOf(angle);
			const name = NAME_TURNS.map((turn): ScreenPoint => [
				x + lineSide * radius * Math.cos(rad(turn)),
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
