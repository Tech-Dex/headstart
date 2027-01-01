import { describe, expect, it } from 'vitest';
import { locksOf } from '#lib/guides/head/hair.ts';
import { hairlineAt, HAIRSTYLES, NO_HAIR } from '#lib/guides/head/look.ts';
import { hairOnly, NEUTRAL, STARTING_POINTS } from '#lib/guides/head/shape.ts';

const STYLES = HAIRSTYLES.map(({ id }) => id).filter((id) => id !== NO_HAIR);

describe('hair', () => {
	it('is none without a style', () => {
		expect(locksOf('none', NEUTRAL)).toEqual([]);
	});

	it.each(STYLES)('is the same each time, and only for what it follows: %s', (style) => {
		const made = locksOf(style, NEUTRAL);
		expect(made.length).toBeGreaterThan(500);
		expect(locksOf(style, NEUTRAL)).toEqual(made);
		const woman = STARTING_POINTS.find(({ id }) => id === 'woman')!.shape;
		expect(locksOf(style, hairOnly(woman))).not.toEqual(made);
	});

	it.each(STYLES)('starts above the hairline: %s', (style) => {
		for (const { points } of locksOf(style, NEUTRAL))
			expect(points[0]![1]).toBeGreaterThan(hairlineAt(points[0]!) - 0.03);
	});

	it.each(STYLES)('is pushed out by ears that stand out: %s', (style) => {
		const [near, far] = [-0.5, 0.5].map((earsOut) => locksOf(style, { ...NEUTRAL, earsOut }));
		const moved = far!.flatMap(({ points }, lock) =>
			points.map(([x], i) => Math.abs(x) - Math.abs(near![lock]!.points[i]![0]))
		);
		expect(Math.max(...moved)).toBeGreaterThan(0.01);
	});
});
