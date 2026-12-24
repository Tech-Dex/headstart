import { describe, expect, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import { NEUTRAL, type Shape } from '#lib/guides/head/shape.ts';

const head = (change: Partial<Shape>) => headOf({ ...NEUTRAL, ...change });
const HIGH: Shape = {
	chinLength: 0.1,
	chinWidth: 0.2,
	jawWidth: 0.1,
	cheekbones: 1,
	eyeOpening: 0.25,
	hollowSize: 0.1,
	eyeSpacing: 0.1,
	browHeight: 0.5,
	browArch: 1,
	browThickness: 0.5,
	noseWidth: 0.15,
	noseOut: 0.15,
	noseTip: 15,
	noseBridge: 0.04,
	mouthWidth: 0.15,
	upperLip: 0.25,
	lowerLip: 0.25,
	mouthForward: 0.25,
	earLength: 0.15,
	earsOut: 0.5
};
const LOW = Object.fromEntries(Object.entries(HIGH).map(([name, most]) => [name, -most])) as Shape;

const numbers = (value: unknown): number[] =>
	typeof value === 'number' ? [value] : Object.values(value as object).flatMap(numbers);
const expectPlaces = (real: object, expected: object, digits = 5) => {
	const [a, b] = [numbers(real), numbers(expected)];
	expect(a).toHaveLength(b.length);
	a.forEach((n, i) => expect(n).toBeCloseTo(b[i]!, digits));
};

describe('Neutral', () => {
	const neutral = headOf(NEUTRAL);

	it.each([
		['LEVELS', { hairline: 0.661438, nose: -0.661438, chin: -1.322876 }],
		['JAW', { corner: [0.5625, -0.992157, 0], chinEnd: [0.25, -1.322876, 1] }],
		['JAW_ROUND', { chin: [0.09, -1.157516, 0.834641], corner: [0.463284, -0.859869, 0] }],
		['CHEEK_K', [0.630892, -0.330719, 0.74629]],
		['EYE', { centre: [0.375, -0.161438, 0.75], radius: 0.1875 }],
		['HOLLOW', { inner: 0.09375, outer: 0.65625, top: -0.040359, bottom: -0.322876, back: 0.75 }],
		['LID', { up: 0.080719, down: 0.040359, thick: 0.046875 }],
		['BROW', { start: [0.1875, -0.040359], peak: [0.46875, 0], tail: [0.653309, -0.040359] }],
		[
			'NOSE',
			{
				root: [0, -0.161438, 1],
				base: [0, -0.661438, 1],
				tip: [0, -0.661438, 1.25],
				wing: [0.1875, -0.661438, 0.997194]
			}
		],
		[
			'NOSE_BALLS',
			{
				tip: { centre: [0, -0.536438, 1.125], radius: 0.125 },
				wing: { centre: [0.125, -0.598938, 1.059694], radius: 0.0625 }
			}
		],
		[
			'NOSTRIL',
			{ back: [0.1, -0.661438, 1.087194], front: [0.05, -0.661438, 1.167194], radius: 0.028 }
		],
		['MOUTH_LEVEL', -0.881917],
		[
			'MOUTH',
			{
				percent: 45,
				half: 0.283772,
				corner: [0.283772, -0.881917, 0.97881],
				front: [0, -0.881917, 1.125],
				lip: 0.11024
			}
		],
		['EAR', { corner: [0.875, 0, -0.330719], rim: 0.05 }],
		[
			'EAR_INSIDE',
			{
				stem: { from: [0.14, 0.440959], to: [0.225, 0.220479], thick: 0.027 },
				upper: { from: [0.225, 0.220479], to: [0.17, 0.095], thick: 0.027 },
				lower: { from: [0.225, 0.220479], to: [0.08, 0.17], thick: 0.02 },
				root: { from: [0.03, 0.264575], to: [0.12, 0.319695], thick: 0.02 },
				flap: { from: [0.02, 0.365719], to: [0.035, 0.396863], thick: 0.035 },
				knob: { from: [0.14, 0.440959], to: [0.125, 0.451983], thick: 0.033 }
			}
		]
	] as const)('keeps %s where it is', (name, places) => {
		expectPlaces({ at: neutral[name] }, { at: places });
	});

	it('keeps the edges of the brow, the hollow and the lips where they are', () => {
		const { browHeight, hollowEdge, lipEdges } = neutral;
		expectPlaces([0.1875, 0.46875, 0.653309].map(browHeight), [-0.040359, 0, -0.040359]);
		expectPlaces(hollowEdge(Math.PI / 2), [0.375, -0.040359]);
		expectPlaces(hollowEdge(-Math.PI / 2), [0.375, -0.322876]);
		expectPlaces(lipEdges(0), { upper: 0.088192, lower: 0.11024 });
		expectPlaces(lipEdges(0.283772), { upper: 0, lower: 0 });
	});

	it('keeps the furthest places of the finished head', () => {
		const reach = ([0, 1, 2] as const).flatMap((axis) =>
			([1, -1] as const).map((side) => neutral.reachOf('ears-inside', axis, side))
		);
		// the box of 2026-12-24, before the form followed a shape
		[0.87038, 0.87038, 1, 1.32288, 1.25559, 1].forEach((n, i) =>
			expect(Math.abs(reach[i]! - n)).toBeLessThan(0.0005)
		);
	});
});

describe('a changed shape', () => {
	it.each([
		['chinLength', 0.1, 'LEVELS', { hairline: 0.6614, nose: -0.6614, chin: -1.389 }],
		['chinWidth', 0.2, 'JAW', { corner: [0.5625, -0.9922, 0], chinEnd: [0.3, -1.3229, 1] }],
		['jawWidth', 0.1, 'JAW', { corner: [0.6188, -0.9922, 0], chinEnd: [0.25, -1.3229, 1] }],
		['eyeOpening', 0.25, 'LID', { up: 0.1009, down: 0.0504, thick: 0.0469 }],
		['eyeSpacing', 0.1, 'EYE', { centre: [0.4125, -0.1614, 0.75], radius: 0.1875 }]
	] as const)('moves with %s', (name, value, place, expected) => {
		expectPlaces(head({ [name]: value })[place], expected, 3);
	});

	it('leaves the mouth its width under a wider jaw and a longer chin', () => {
		expect(head({ jawWidth: 0.1, chinLength: 0.1 }).MOUTH.half).toBeCloseTo(0.283772, 5);
	});

	it('keeps the top of a longer ear at the brow line and moves the lobe', () => {
		for (const [earLength, lobe] of [
			[0, 0.6614],
			[0.15, 0.7607]
		] as const) {
			const { earEdge } = head({ earLength });
			expect(earEdge([0.1768, 0, 0])).toBeCloseTo(0, 3);
			expect(earEdge([0.0884, lobe, 0])).toBeCloseTo(0, 3);
		}
	});

	it.each([
		['Neutral', NEUTRAL],
		['all high', HIGH],
		['all low', LOW]
	])('has forms that reach exactly as far as they say: %s', (_, shape) => {
		const { fieldOf, reachOf } = headOf(shape);
		for (const form of ['jaw', 'cheekbone', 'brows', 'nose-shape', 'ears-inside'])
			for (const [axis, side] of [
				[0, 1],
				[1, -1],
				[2, 1]
			] as const) {
				const field = fieldOf(form);
				const reach = reachOf(form, axis, side);
				const [across, up] = ([0, 1, 2] as const).filter((other) => other !== axis);
				let [touches, beyond] = [false, false];
				for (let u = -1.5; u < 1.5; u += 0.025)
					for (let v = -1.5; v < 1.5; v += 0.025) {
						const p: [number, number, number] = [0, 0, 0];
						[p[across!], p[up!]] = [u, v];
						p[axis] = side * (reach + 0.001);
						beyond ||= field(p) < 0;
						p[axis] = side * (reach - 0.02);
						touches ||= field(p) < 0;
					}
				expect(beyond, `${form} past ${axis}`).toBe(false);
				expect(touches, `${form} up to ${axis}`).toBe(true);
			}
	});
});
