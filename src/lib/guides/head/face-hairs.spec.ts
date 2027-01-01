import { describe, expect, it } from 'vitest';
import { browHairsOf, lashesOf } from '#lib/guides/head/face-hairs.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import {
	browsAndEyesOnly,
	NEUTRAL,
	SHAPE_SETTINGS,
	STARTING_POINTS,
	type Shape
} from '#lib/guides/head/shape.ts';
import { distanceToPolyline, HIGH, LOW, sub } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const withEndsOf = (ids: readonly string[]): (readonly [string, Shape])[] => [
	...STARTING_POINTS.map(({ id, shape }) => [id, shape] as const),
	['all low', LOW],
	['all high', HIGH],
	...SHAPE_SETTINGS.filter(({ id }) => ids.includes(id)).flatMap(({ id, min, max }) =>
		[min, max].map((value) => [`${id} ${value}`, { ...NEUTRAL, [id]: value }] as const)
	)
];
const lineOf = (shape: Shape, id: string): readonly Vec3[] =>
	resolveHead(shape).records.lines.find((line) => line.id === id)!.points!;

describe('the brow hairs', () => {
	it('are 70 on each brow, the same each time', () => {
		const made = browHairsOf(NEUTRAL);
		expect(made.filter(({ points }) => points[0]![0] > 0)).toHaveLength(70);
		expect(made).toHaveLength(140);
		expect(browHairsOf(NEUTRAL)).toEqual(made);
	});

	it.each(withEndsOf(['browHeight', 'browArch', 'browThickness', 'eyeSpacing']))(
		'lie on the skin, inside the brow: %s',
		(_, shape) => {
			const skin = headOf(shape).fieldOf('ears-inside');
			// seen from the front, where the brow is drawn
			const flat = ([x, y]: Vec3): Vec3 => [Math.abs(x), y, 0];
			const middle = lineOf(shape, 'brow').map(flat);
			const [start, tail] = [middle[0]![0], middle.at(-1)![0]];
			// half as thick at the tail as at the start, as the Lesson draws it
			const thick = (x: number) =>
				(0.04 - (0.02 * (x - start)) / (tail - start)) * (1 + shape.browThickness);
			for (const { points } of browHairsOf(shape))
				for (const p of points) {
					expect(skin(p)).toBeGreaterThan(0);
					expect(skin(p)).toBeLessThan(0.015);
					const near = middle.map((m) => Math.hypot(...sub(flat(p), m)) - thick(m[0]));
					expect(Math.min(...near)).toBeLessThan(0.002);
				}
		}
	);
});

describe('the lashes', () => {
	it('are on both lids of both eyes, longer above and towards the outer corner', () => {
		const made = lashesOf(NEUTRAL);
		expect(lashesOf(NEUTRAL)).toEqual(made);
		const { EYE } = headOf(NEUTRAL);
		const right = made.filter(({ points }) => points[0]![0] > 0);
		expect(made).toHaveLength(2 * right.length);
		const upper = right.filter(({ points }) => points[0]![1] > EYE.centre[1]);
		expect(upper.length).toBeGreaterThan(right.length - upper.length);
		const longOf = ({ points }: (typeof made)[number]) =>
			points
				.slice(1)
				.reduce((sum, p, i) => sum + Math.hypot(...p.map((v, k) => v - points[i]![k]!)), 0);
		const mean = (list: typeof made) =>
			list.reduce((sum, each) => sum + longOf(each), 0) / list.length;
		const outer = ({ points }: (typeof made)[number]) => points[0]![0] > EYE.centre[0];
		expect(mean(upper)).toBeGreaterThan(mean(right.filter((each) => !upper.includes(each))));
		expect(mean(upper.filter(outer))).toBeGreaterThan(mean(upper.filter((each) => !outer(each))));
	});

	it.each(
		withEndsOf([
			'eyeOpening',
			'hollowSize',
			'eyeSpacing',
			'browHeight',
			'browArch',
			'browThickness'
		])
	)(
		'have their roots on the edges of the lids, and stay out of the eyeball and the skin: %s',
		(_, shape) => {
			const head = headOf(shape);
			const skin = head.fieldOf('ears-inside');
			const [x, y, z] = head.EYE.centre;
			const edges = ['upper-lid-front', 'lower-lid-front'].map((id) => lineOf(shape, id));
			for (const { points } of lashesOf(shape)) {
				const [rootX, ...rest] = points[0]!;
				const root: Vec3 = [Math.abs(rootX), ...rest];
				const off = Math.min(...edges.map((edge) => distanceToPolyline(root, edge)));
				// where the fold under a low brow covers the edge, the root stands at the end of the fold
				const nearest = edges
					.flat()
					.toSorted((a, b) => Math.hypot(...sub(a, root)) - Math.hypot(...sub(b, root)))
					.slice(0, 3);
				expect(off).toBeLessThan(nearest.some((p) => skin(p) < 0) ? 0.032 : 0.001);
				expect(skin(points[0]!)).toBeLessThan(0.02);
				for (const p of points) {
					const out = Math.hypot(Math.abs(p[0]) - x, p[1] - y, p[2] - z);
					expect(out).toBeGreaterThan(head.EYE.radius);
					expect(skin(p)).toBeGreaterThan(-0.001);
				}
			}
		}
	);
});

it('brow hairs and lashes follow the brows, the eyes and the skin under them, and nothing else', () => {
	for (const { shape } of STARTING_POINTS) {
		expect(browHairsOf(browsAndEyesOnly(shape))).toEqual(browHairsOf(shape));
		expect(lashesOf(browsAndEyesOnly(shape))).toEqual(lashesOf(shape));
	}
});
