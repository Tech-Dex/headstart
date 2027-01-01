import { describe, expect, it } from 'vitest';
import { hairOf } from '#lib/guides/head/hair.ts';
import { hairlineAt, HAIRSTYLES, NO_HAIR } from '#lib/guides/head/look.ts';
import { hairOnly, NEUTRAL, STARTING_POINTS } from '#lib/guides/head/shape.ts';

const STYLES = HAIRSTYLES.map(({ id }) => id).filter((id) => id !== NO_HAIR);

describe('hair', () => {
	it('is none without a style', () => {
		expect(hairOf('none', NEUTRAL)).toEqual([]);
	});

	it.each(STYLES)('is the same each time, and only for what it follows: %s', (style) => {
		const made = hairOf(style, NEUTRAL);
		expect(made.length).toBeGreaterThan(500);
		expect(hairOf(style, NEUTRAL)).toEqual(made);
		const woman = STARTING_POINTS.find(({ id }) => id === 'woman')!.shape;
		expect(hairOf(style, hairOnly(woman))).not.toEqual(made);
	});

	it.each(STYLES)('starts above the hairline: %s', (style) => {
		for (const { points } of hairOf(style, NEUTRAL))
			expect(points[0]![1]).toBeGreaterThan(hairlineAt(points[0]!) - 0.03);
	});

	// tied hair goes over the top of the ears
	it.each(STYLES.filter((id) => id !== 'tied-back'))(
		'is pushed out by ears that stand out: %s',
		(style) => {
			const [near, far] = [-0.5, 0.5].map((earsOut) => hairOf(style, { ...NEUTRAL, earsOut }));
			const moved = far!.flatMap(({ points }, n) =>
				points
					.slice(0, near![n]!.points.length)
					.map(([x], i) => Math.abs(x) - Math.abs(near![n]!.points[i]![0]))
			);
			expect(Math.max(...moved)).toBeGreaterThan(0.01);
		}
	);
});
