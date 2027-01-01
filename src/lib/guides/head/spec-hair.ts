import { expect, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import { BUN, hairOf } from '#lib/guides/head/hair.ts';
import type { Hairstyle } from '#lib/guides/head/look.ts';
import { NEUTRAL, SHAPE_SETTINGS, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import { LEARNER_SHAPES, mix } from '#lib/guides/head/spec-helpers.ts';

// Neutral, the ends of each slider, all low, all high and the mixed ones
const notMoving = SHAPE_SETTINGS.filter(({ part }) => part !== 'face' && part !== 'ears');
const shapes: readonly (readonly [string, Shape])[] = [
	...STARTING_POINTS.map(({ id, shape }) => [id, shape] as const),
	...LEARNER_SHAPES.map(
		([, values], i) => [`case ${i}`, { ...NEUTRAL, ...values }] as const
	).filter(
		([, shape]) =>
			!notMoving.some(
				({ id }) => JSON.stringify(shape) === JSON.stringify({ ...NEUTRAL, [id]: shape[id] })
			)
	)
];

// how much of the hair, along the middle of each lock of hair, lies under the skin, and the furthest root from it
function faults(style: Hairstyle, shape: Shape) {
	const skin = headOf(shape).fieldOf('ears-inside');
	let [places, under, deepest, gap] = [0, 0, 0, 0];
	const hairs = hairOf(style, shape);
	// the bun starts on no scalp
	const rooted = hairs.length - (style === 'tied-back' ? BUN.count : 0);
	for (const [n, { points }] of hairs.entries()) {
		if (n < rooted) gap = Math.max(gap, Math.abs(skin(points[0]!)));
		for (const [i, p] of points.entries())
			for (const at of points[i + 1] ? [p, mix(p, points[i + 1]!, 0.5)] : [p]) {
				places++;
				const depth = -skin(at);
				if (depth <= 0.004) continue;
				under++;
				deepest = Math.max(deepest, depth);
			}
	}
	const ends = hairs.map(({ points }) => points.at(-1)![1] - headOf(shape).LEVELS.chin);
	return { share: under / places, deepest, gap, ends };
}

export const expectOutOfHead = (style: Hairstyle) =>
	it.each(shapes)(`${style} stays out of the head: %s`, (_, shape) => {
		const { share, deepest, gap, ends } = faults(style, shape);
		expect(share).toBeLessThanOrEqual(style === 'curls' ? 0.03 : 0.003);
		if (style === 'curls') expect(deepest).toBeLessThanOrEqual(0.018);
		expect(gap).toBeLessThanOrEqual(0.03);
		if (style !== 'chin-length' && style !== 'long') return;
		// cut level
		expect(Math.max(...ends)).toBeLessThanOrEqual(0.03);
		expect(Math.max(...ends) - Math.min(...ends)).toBeLessThanOrEqual(0.05);
	});
