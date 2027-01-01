import { expect, it } from 'vitest';
import { framesOf, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { figureFieldOf, neckOf } from '#lib/guides/head/form/neck.ts';
import { BUN, hairOf, type LockOfHair } from '#lib/guides/head/hair.ts';
import type { Hairstyle } from '#lib/guides/head/look.ts';
import { NEUTRAL, SHAPE_SETTINGS, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import { FURTHEST, LEARNER_SHAPES, mix, sub } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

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
// a parting is not in the middle, so a pose and its mirror image are two cases
const mirrored = FURTHEST.filter(([, { turn, lean }]) => turn || lean).map(
	([name, { turn, lean, nod }]) => [`${name}, mirrored`, { turn: -turn, lean: -lean, nod }] as const
);
const POSES: readonly (readonly [string, Bend])[] = [...FURTHEST, ...mirrored];
const SLOW = 20_000;

// how much of the hair, along the middle of each lock of hair, lies under the skin, and the furthest root from it
function faults(style: Hairstyle, shape: Shape, bend?: Bend) {
	const head = headOf(shape);
	const own = head.fieldOf('ears-inside');
	const figure = bend && figureFieldOf(shape, bend, 'ears-inside');
	const { toBody } = framesOf(bend ?? LINED_UP);
	const skin = figure ? (p: Vec3) => figure(toBody(p)) : own;
	let [places, under, deepest, gap] = [0, 0, 0, 0];
	const hairs = hairOf(style, shape, bend);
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
	const ends = hairs.map(({ points }) => points.at(-1)![1] - head.LEVELS.chin);
	return { hairs, share: under / places, deepest, gap, ends };
}

function expectOutside(style: Hairstyle, { share, deepest, gap }: ReturnType<typeof faults>) {
	expect(share).toBeLessThanOrEqual(style === 'curls' ? 0.03 : 0.003);
	if (style === 'curls') expect(deepest).toBeLessThanOrEqual(0.018);
	expect(gap).toBeLessThanOrEqual(0.03);
}
function expectCutLevel(style: Hairstyle, { ends }: ReturnType<typeof faults>) {
	if (style !== 'chin-length' && style !== 'long') return;
	expect(Math.max(...ends)).toBeLessThanOrEqual(0.03);
	expect(Math.max(...ends) - Math.min(...ends)).toBeLessThanOrEqual(0.05);
}

export const expectOutOfHead = (style: Hairstyle) =>
	it.each(shapes)(`${style} stays out of the head: %s`, (_, shape) => {
		const found = faults(style, shape);
		expectOutside(style, found);
		expectCutLevel(style, found);
	});

const widest = (hairs: readonly LockOfHair[]) =>
	Math.max(...hairs.flatMap(({ points }) => points.map(([x]) => Math.abs(x))));
const lengthsOf = (hairs: readonly LockOfHair[]) =>
	hairs.map(({ points }) =>
		points.slice(1).reduce((sum, at, i) => sum + Math.hypot(...sub(at, points[i]!)), 0)
	);

export const expectOnNeck = (style: Hairstyle) =>
	it.each(shapes)(
		`${style} stays out of the lined-up figure and above the shoulders: %s`,
		(_, shape) => {
			const found = faults(style, shape, LINED_UP);
			expectOutside(style, found);
			expectCutLevel(style, found);
			const shoulder = neckOf(shape).places.SHOULDER[1] - headOf(shape).LEVELS.chin;
			expect(Math.min(...found.ends)).toBeGreaterThan(shoulder);
			// no loose lock of hair beside the rest: it hangs no wider than on the head alone
			if (style === 'chin-length' || style === 'long')
				expect(widest(found.hairs)).toBeLessThanOrEqual(widest(hairOf(style, shape)) + 0.08);
		},
		SLOW
	);

export const expectOnBentNeck = (style: Hairstyle) =>
	it.each(POSES)(
		`${style} stays out of the figure and keeps its length when the head moves: %s`,
		(_, bend) => {
			const found = faults(style, NEUTRAL, bend);
			expectOutside(style, found);
			const straight = lengthsOf(hairOf(style, NEUTRAL, LINED_UP));
			const bent = lengthsOf(found.hairs);
			expect(bent.length).toBe(straight.length);
			const off = bent.map((long, n) => Math.abs(long - straight[n]!));
			expect(Math.max(...off)).toBeLessThan(0.001);
		},
		SLOW
	);
