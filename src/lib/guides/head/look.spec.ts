import { describe, expect, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import { aimed, STRAIGHT } from '#lib/guides/head/gaze.ts';
import { bareView, paintOf, showsLook } from '#lib/guides/head/look.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL, SHAPE_SETTINGS, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const { free, records, figure, lessons } = resolveHead(NEUTRAL);

describe('where the Finished look shows', () => {
	it('is the Free view and the Step Outline of every Lesson, and no other Step', () => {
		expect(showsLook(undefined)).toBe(true);
		const shown = lessons.flatMap(({ id, steps }) =>
			steps.filter((step) => showsLook(step)).map(({ slug }) => `${id}/${slug}`)
		);
		expect(shown).toEqual(['simple/outline', 'construction/outline', 'neck/outline']);
	});
});

describe('the view under the look', () => {
	const shownIn = [
		['the Free view', free, records],
		['the Free view with the neck', figure.free, figure.records],
		...lessons.map((lesson) => [`${lesson.id}/outline`, outlineOf(lesson), lesson] as const)
	] as const;
	function outlineOf({ steps }: (typeof lessons)[number]) {
		return steps.find(({ slug }) => slug === 'outline')!;
	}

	it.each(shownIn)('draws nothing but the same form on %s', (_, base, all) => {
		const bare = bareView(base, all);
		expect([bare.form, bare.body]).toEqual([base.form, base.body]);
		expect(bare.values).toBe(base.values);
		for (const drawn of [
			bare.lines,
			bare.points,
			bare.families,
			bare.hiddenReferences,
			bare.drawIn,
			bare.moved
		])
			expect(drawn).toEqual([]);
		expect(bare.fadeIn).toBe(false);
		expect(bare.shadedWith).toBeUndefined();
	});
});

const ofMouth = SHAPE_SETTINGS.filter(({ id }) =>
	['mouthWidth', 'upperLip', 'lowerLip'].includes(id)
);
const mouths: [string, Shape][] = [
	...STARTING_POINTS.map(({ id, shape }): [string, Shape] => [id, shape]),
	...ofMouth.flatMap(({ id, min, max }): [string, Shape][] => [
		[`${id} ${min}`, { ...NEUTRAL, [id]: min }],
		[`${id} ${max}`, { ...NEUTRAL, [id]: max }]
	]),
	['all low', { ...NEUTRAL, mouthWidth: -0.15, upperLip: -0.25, lowerLip: -0.25 }],
	['all high', { ...NEUTRAL, mouthWidth: 0.15, upperLip: 0.25, lowerLip: 0.25 }]
];

describe('the red of the lips', () => {
	// as the graphics card reads the table: straight from one place to the next
	function edgeAt(table: ReturnType<typeof paintOf>['lips'], half: number, x: number) {
		const at = (Math.abs(x) / half) * (table.length - 1);
		const i = Math.min(Math.floor(at), table.length - 2);
		const [a, b] = [table[i]!, table[i + 1]!];
		return [0, 1].map((lip) => a[lip]! + (at - i) * (b[lip]! - a[lip]!));
	}

	it.each(mouths)('ends at the drawn edges of the lips: %s', (_, shape) => {
		const head = headOf(shape);
		const { lines } = resolveHead(shape).records;
		const table = paintOf(head, STRAIGHT).lips;
		for (const [id, lip] of [
			['upper-lip-edge', 0],
			['lower-lip-edge', 1]
		] as const) {
			const points: readonly Vec3[] = lines.find((line) => line.id === id)!.points!;
			expect(points.length).toBeGreaterThan(8);
			for (const [x, y] of points) {
				expect(Math.abs(x)).toBeLessThan(head.MOUTH.half + 0.005);
				const red = edgeAt(table, head.MOUTH.half, Math.min(Math.abs(x), head.MOUTH.half))[lip]!;
				expect(Math.abs(Math.abs(y - head.MOUTH_LEVEL) - red)).toBeLessThan(0.004);
			}
		}
		expect(table.at(-1)!.every((height) => Math.abs(height) < 1e-9)).toBe(true);
	});
});

describe('the irises', () => {
	it.each([
		[0, 0],
		[30, 0],
		[-30, 0],
		[0, 30],
		[0, -30],
		[-14, 9]
	])('stand on the eyeballs where the pupils are drawn: right %d°, up %d°', (right, up) => {
		// open eyes, so that no lid hides a pupil from the pointer, and then eyes at both ends
		for (const change of [{}, { eyeSpacing: 0.1 }, { eyeSpacing: -0.1 }]) {
			const shape = { ...NEUTRAL, eyeOpening: 0.25, ...change };
			const head = headOf(shape);
			const { irises } = paintOf(head, { right, up });
			const { points } = aimed(resolveHead(shape).free, { right, up });
			for (const [i, id] of ['pupil', 'far-pupil'].entries()) {
				const drawn = points.find((point) => point.id === id)?.at;
				if (drawn) expect(irises[i]).toEqual(drawn);
				const [x, y, z] = head.EYE.centre;
				const out = [irises[i]![0] - (i ? -x : x), irises[i]![1] - y, irises[i]![2] - z];
				expect(Math.hypot(...out)).toBeCloseTo(head.EYE.radius, 9);
			}
			if (up >= 0) expect(points.filter(({ id }) => /pupil/.test(id))).toHaveLength(2);
		}
	});
});
