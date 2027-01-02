import { describe, expect, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import { LIFT } from '#lib/guides/head/form/ball.ts';
import { onLid } from '#lib/guides/head/form/eyes.ts';
import { mixed, normal, surfaceDistance, type Field } from '#lib/guides/head/form/maths.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL, SHAPE_SETTINGS, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import { degrees } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const SHAPES: (readonly [string, Shape])[] = [
	...STARTING_POINTS.map(({ id, shape }) => [id, shape] as const),
	...SHAPE_SETTINGS.flatMap(({ id, min, max }) =>
		[min, max].map((value) => [`${id} ${value}`, { ...NEUTRAL, [id]: value }] as const)
	)
];

const inDegrees = (radians: number) => (radians * 180) / Math.PI;

// the most degrees the skin turns in half a degree round the up-down axis, from this angle to the ear
function fastestTurn(skin: Field, from: number, y: number) {
	let most = 0;
	let last: Vec3 | undefined;
	for (let turn = from; turn <= 80; turn += 0.5) {
		const way: Vec3 = [Math.sin((turn * Math.PI) / 180), 0, Math.cos((turn * Math.PI) / 180)];
		const far = surfaceDistance(skin, [0, y, 0], way);
		const out = normal(skin, [far * way[0], y, far * way[2]]);
		if (last) most = Math.max(most, degrees(out, last));
		last = out;
	}
	return most;
}
const HEIGHTS = Array.from({ length: 16 }, (_, i) => -0.1 + 0.02 * i);
// from the tail of the brow, and lower down from beside the hollow, whose round rim turns by itself
const MOST_TURN = { brow: 4, hollow: 5 };
const BESIDE_HOLLOW = 44;
function tooFast(shape: Shape, skin: Field) {
	const [x, tail] = headOf(shape).BROW.tail;
	const atTail = inDegrees(Math.atan2(x, surfaceDistance(skin, [x, tail, 0], [0, 0, 1])));
	return HEIGHTS.flatMap((y) => {
		const part = y > tail + 0.015 ? 'brow' : 'hollow';
		const turn = fastestTurn(skin, part === 'brow' ? atTail : BESIDE_HOLLOW, y);
		return turn < MOST_TURN[part] ? [] : [`${turn.toFixed(1)}° at height ${y.toFixed(2)}`];
	});
}

describe('the bone over the eye', () => {
	it.each(SHAPES)('runs out softly from the tail of the brow to the ear: %s', (_, shape) => {
		expect(tooFast(shape, headOf(shape).fieldOf('ears-inside'))).toEqual([]);
	});

	it('would show a line by the ear if it stopped with a hard step', () => {
		const skin = headOf(NEUTRAL).fieldOf('ears-inside');
		const stepped: Field = (p) => skin(p) - (p[2] > 0.45 ? 0.006 : 0);
		expect(tooFast(NEUTRAL, stepped)).toHaveLength(HEIGHTS.length);
	});

	it.each(STARTING_POINTS.map(({ id, shape }) => [id, shape] as const))(
		'is the same under a thin and a thick brow: %s',
		(_, shape) => {
			const { lessons } = resolveHead(shape);
			const forms = new Set(
				lessons.flatMap(({ steps }) => steps.map(({ form }) => form)).filter((f) => f !== 'none')
			);
			const [thin, thick] = [-0.5, 0.5].map((browThickness) => headOf({ ...shape, browThickness }));
			const { BROW, browHeight } = thin!;
			for (const form of forms)
				for (let x = 0; x < 0.8; x += 0.05)
					for (let up = -0.3; up < 0.25; up += 0.025) {
						const y = browHeight(mixed(BROW.start[0], BROW.tail[0], x / 0.8)) + up;
						const p: Vec3 = [x, y, 0.9 - 0.3 * x];
						expect(thick!.fieldOf(form)(p), form).toBe(thin!.fieldOf(form)(p));
					}
		}
	);

	it.each([
		['Brow height', { browHeight: 0.5 }, 0.04],
		['Brow arch', { browArch: 1 }, 0.04]
	] as const)('goes up with the peak of the brow: %s', (_, change, up) => {
		const pushed = (shape: Shape, y: number) => {
			const { fieldOf, BROW } = headOf(shape);
			const from: Vec3 = [BROW.peak[0], y, 0];
			const [bone, face] = ['brows', 'cheekbone'].map((form) =>
				surfaceDistance(fieldOf(form), from, [0, 0, 1])
			);
			return bone! - face!;
		};
		// above the brow, where no hollow cuts the bone
		for (const over of [0.08, 0.12])
			expect(pushed({ ...NEUTRAL, ...change }, over + up)).toBeCloseTo(pushed(NEUTRAL, over), 2);
		expect(pushed({ ...NEUTRAL, ...change }, 0.12)).toBeGreaterThan(pushed(NEUTRAL, 0.12) + 0.002);
	});

	it('goes out to the side with the eye', () => {
		const pushed = (shape: Shape, x: number) => {
			const field = headOf(shape).fieldOf;
			const z = surfaceDistance(field('cheekbone'), [x, 0.08, 0], [0, 0, 1]);
			return -field('brows')([x, 0.08, z]);
		};
		// 0.0375 R further out, towards the nose, where the bone runs out past the start
		const out = 0.0375;
		const wide = { ...NEUTRAL, eyeSpacing: 0.1 };
		for (const x of [0.14, 0.17]) {
			expect(pushed(wide, x + out)).toBeCloseTo(pushed(NEUTRAL, x), 3);
			expect(pushed(wide, x)).toBeLessThan(pushed(NEUTRAL, x) - 0.001);
		}
	});
});

describe('the line of the brow', () => {
	it.each(SHAPES)('bends one way only from above, just in front of the skin: %s', (_, shape) => {
		const points = resolveHead(shape).records.lines.find(({ id }) => id === 'brow')!.points!;
		const skin = headOf(shape).fieldOf('brows');
		const { BROW, browHeight } = headOf(shape);
		const [start, tail] = [BROW.start[0], BROW.tail[0]];
		points.forEach(([x, y, z], i) => {
			expect(y).toBeCloseTo(browHeight(x), 9);
			const inFront = z - surfaceDistance(skin, [x, y, 0], [0, 0, 1]);
			expect(inFront, `${x}`).toBeGreaterThan(0);
			const hair = mixed(0.02, 0.01, (x - start) / (tail - start));
			expect(inFront, `${x}`).toBeLessThan(hair);
			const [before, after] = [points[i - 1], points[i + 1]];
			if (!before || !after) return;
			const slopes = [(z - before[2]) / (x - before[0]), (after[2] - z) / (after[0] - x)];
			expect(slopes[1]! - slopes[0]!, `${x}`).toBeLessThan(1e-6);
		});
		expect(points[0]![0]).toBeCloseTo(start, 9);
		expect(points.at(-1)![0]).toBeCloseTo(tail, 9);
	});
});

describe('the edge of the upper lid', () => {
	it.each(STARTING_POINTS.map(({ id, shape }) => [id, shape] as const))(
		'is free where the lashes start, along the whole lid: %s',
		(_, shape) => {
			const { EYE, LID, fieldOf } = headOf(shape);
			const skin = fieldOf('ears-inside');
			// at the corners the lids join the face
			for (let across = -0.8; across < 0.95; across += 0.04)
				expect(skin(onLid(EYE, LID.up, LID.thick + LIFT, across)), `${across}`).toBeGreaterThan(0);
		}
	);
});
