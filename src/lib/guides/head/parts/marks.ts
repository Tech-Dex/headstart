import type { Head } from '#lib/guides/head/field.ts';
import { BALL_RADIUS } from '#lib/guides/head/form/ball.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import {
	formatNumber,
	kept,
	type DrawIn,
	type Line,
	type Point,
	type Show,
	type ShowMap,
	type SpaceLine,
	type StandardMark,
	type Vec3
} from '#lib/guides/lesson.ts';

export type Sign = 1 | -1;

export const R = BALL_RADIUS;

export const CENTRE: Vec3 = [0, 0, 0];

export const inR = (value: number) => formatNumber({ value, unit: 'R' });

// keeps a rule clear of the meshed form under it
export const LIFT = 0.004;

// shortcut: the mesher rounds the crease where the nose meets the face and the lids meet the eyeball and would bury a line in it, so the line is lifted; drop the lift when the mesher keeps sharp edges.
export const CREASE_LIFT = 0.015;

export const FORWARD: Vec3 = [0, 0, 1];

export const sweep = (from: number, to: number, pieces: number, at: (turn: number) => Vec3) =>
	Array.from({ length: pieces + 1 }, (_, i) => at(from + ((to - from) * i) / pieces));

export const between = (a: Vec3, b: Vec3, t: number): Vec3 => [
	a[0] + t * (b[0] - a[0]),
	a[1] + t * (b[1] - a[1]),
	a[2] + t * (b[2] - a[2])
];

// from inside the form out to its surface
export const onForm = ({ fieldOf }: Head, form: string, from: Vec3, towards: Vec3): Vec3 => {
	const size = Math.hypot(...towards);
	const way: Vec3 = [towards[0] / size, towards[1] / size, towards[2] / size];
	const reach = surfaceDistance(fieldOf(form), from, way) + LIFT;
	return [from[0] + reach * way[0], from[1] + reach * way[1], from[2] + reach * way[2]];
};

// the same line or point on both sides of the middle plane
export const mirrored = ([x, y, z]: Vec3, side: Sign): Vec3 => [side * x, y, z];

const farPlaces = (points: readonly Vec3[]) => points.map((p) => mirrored(p, -1));

// `line` may have getters for its places, which are then worked out only when the line is drawn
export function onBothSides(line: Line & { points: readonly Vec3[] }): Line[] {
	const far = Object.defineProperties({}, Object.getOwnPropertyDescriptors(line)) as typeof line;
	return [
		kept(line),
		kept(
			Object.defineProperties(far, {
				id: { value: `far-${line.id}` },
				label: { value: `${line.label}, on the side of E′` },
				points: { get: () => farPlaces(line.points) },
				...('band' in line && { band: { get: () => farPlaces(line.band!) } }),
				...('slide' in line && {
					slide: {
						get: () =>
							line.slide!.map(({ points, band }) => ({
								points: farPlaces(points),
								...(band && { band: farPlaces(band) })
							}))
					}
				})
			})
		)
	];
}

// straight ahead from inside the form to its surface
export const ahead = ({ fieldOf }: Head, form: string, [x, y, z]: Vec3): Vec3 => [
	x,
	y,
	z + surfaceDistance(fieldOf(form), [x, y, z], [0, 0, 1]) + LIFT
];

type FeaturePoint = Pick<
	Point,
	'id' | 'label' | 'name' | 'at' | 'why' | 'labelAt' | 'labelClear' | 'unwritten'
> & {
	lines: readonly string[];
	// each side has its own copy of these lines
	sideLines?: readonly string[];
};

export const featurePoints = (points: readonly FeaturePoint[]): Point[] =>
	points.flatMap(({ sideLines = [], ...point }) =>
		([1, -1] as const).map((side): Point => {
			const far = side === 1 ? '' : 'far-';
			return {
				...point,
				id: `${far}${point.id}`,
				name: `${point.name}, on the side of ${side === 1 ? 'E' : 'E′'}`,
				at: mirrored(point.at, side),
				faces: FORWARD,
				labelNear: true,
				lines: [...point.lines, ...sideLines.map((line) => `${far}${line}`)]
			};
		})
	);

export const shownAs = (show: Show, ids: readonly string[]): ShowMap =>
	Object.fromEntries(ids.map((id) => [id, show]));

// all that a Step draws in, but not the marks that show only when the learner's shape moves them
export const drawnBold = (steps: DrawIn, onlyMoved: readonly string[]) =>
	shownAs(
		'bold',
		steps.flat().filter((id) => !onlyMoved.flatMap(bothSides).includes(id))
	);

export const bothSides = (id: string) => [id, `far-${id}`];
// how a round form is drawn: its middle, at each place both axes and then the ring, and last the form over them
export const roundSteps = (name: string, form: string, rings: number) => [
	bothSides(`${name}-middle`),
	...Array.from({ length: rings }, (_, i) => [
		[...bothSides(`${name}-major-${i + 1}`), ...bothSides(`${name}-minor-${i + 1}`)],
		bothSides(`${name}-ring-${i + 1}`)
	]).flat(),
	bothSides(form)
];
export const idOn = (id: string, side: Sign) => bothSides(id)[side === 1 ? 0 : 1]!;
export const earOn = (side: Sign) => (side === 1 ? 'E' : 'E′');

// a mark on both sides of the face, with level ticks
export const standardMark = (id: string, name: string, at: Vec3): StandardMark => ({
	id,
	name,
	points: bothSides(id),
	at,
	level: [1, 0, 0]
});

// the same for a mark in the middle plane
export const middleMark = (id: string, name: string, at: Vec3): StandardMark => ({
	...standardMark(id, name, at),
	points: [id]
});

// both axes of the ellipse that this ring is on the paper
export const ringAxes = (
	name: string,
	number: number,
	side: Sign,
	of: string,
	ring: Line,
	front: Vec3,
	tagged = false
): Line[] => {
	const { coveredBy, followed } = ring as SpaceLine;
	return (['major', 'minor'] as const).map((ringAxis) =>
		kept({
			id: idOn(`${name}-${ringAxis}-${number}`, side),
			label: `${of}: ${ringAxis} axis of a ring, on the side of ${earOn(side)}`,
			colour: '--line-neck',
			kind: 'curve',
			light: true,
			ringAxis,
			outward: front,
			get points() {
				return ring.points!;
			},
			...(coveredBy && { coveredBy }),
			...(followed && { followed }),
			...(tagged && { tag: ringAxis === 'major' ? 'major (long)' : 'minor (short)' }),
			why:
				ringAxis === 'major'
					? 'The long axis of the ellipse. On the paper it crosses the middle line at a right angle, and it is as long as the form is thick there.'
					: 'The short axis of the ellipse. It lies along the middle line.'
		} as const)
	);
};
