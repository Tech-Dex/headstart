import { describe, expect, it } from 'vitest';
import { fieldOf, surfaceDistance } from '#lib/guides/head/field.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const jaw = fieldOf('jaw');
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
	a[0] + t * (b[0] - a[0]),
	a[1] + t * (b[1] - a[1]),
	a[2] + t * (b[2] - a[2])
];
const CORNER: Vec3 = [0.5625, -0.9922, 0];
const CHIN_END: Vec3 = [0.25, -1.3229, 1];

describe('jaw form', () => {
	it('keeps the ball above the brow line and the flat sides', () => {
		for (const p of [
			[0, 1, 0],
			[0, 0, 1],
			[0, 0, -1],
			[0.75, 0, 0],
			[-0.75, 0.4, 0.3],
			[0.6, 0.64, 0.48]
		] as const)
			expect(jaw(p)).toBeCloseTo(0, 6);
	});

	it.each([
		['the face, from F to the chin', [0, 0, 1], [0, -1.3229, 1]],
		['the bottom edge, from the jaw corner to the chin', CORNER, CHIN_END],
		['the front edge of the chin', [-0.25, -1.3229, 1], CHIN_END]
	] as const)('has %s on its surface', (_, from, to) => {
		for (const t of [0, 0.25, 0.5, 0.75, 1]) expect(jaw(mix(from, to, t))).toBeCloseTo(0, 3);
	});

	it('is the same on both sides and has no holes from the middle out', () => {
		for (const d of [
			[0.5, -1, 0.7],
			[0.2, -1.2, 0.9],
			[0.7, -0.5, 0.2]
		] as const) {
			const reach = surfaceDistance(jaw, [0, 0, 0], d);
			expect(surfaceDistance(jaw, [0, 0, 0], [-d[0], d[1], d[2]])).toBeCloseTo(reach, 9);
			for (const t of [0.2, 0.5, 0.9]) {
				const k = (t * reach) / Math.hypot(...d);
				expect(jaw([d[0] * k, d[1] * k, d[2] * k])).toBeLessThan(0);
			}
		}
	});
});

describe('soft side form', () => {
	const [hard, soft] = [fieldOf('jaw-shape'), fieldOf('soft-side')];
	const NOSE_BASE = -0.6614;
	// from the up-down axis at this height, out through the edge between the flat side and the face
	const edgeAt = (y: number) => {
		const front = surfaceDistance(hard, [0.7499, y, 0], [0, 0, 1]);
		return [0.75, y, front] as const;
	};

	it('takes the hard edge off, full down to a quarter of R above the nose base', () => {
		for (const y of [0.4, 0, -0.2, NOSE_BASE + 0.25]) {
			const edge = edgeAt(y);
			expect(hard(edge)).toBeCloseTo(0, 3);
			// a quarter of 0.112 R
			expect(soft(edge)).toBeCloseTo(0.028, 3);
		}
		expect(soft(edgeAt(NOSE_BASE + 0.125))).toBeCloseTo(0.014, 3);
	});

	it('changes nothing from the nose base down', () => {
		for (let y = NOSE_BASE - 0.0001; y > -1.4; y -= 0.05)
			for (let x = 0; x <= 0.8; x += 0.05)
				for (let z = -0.8; z <= 1.1; z += 0.1) expect(soft([x, y, z])).toBe(hard([x, y, z]));
	});

	it('leaves the middle of the flat side and the front of the face as they were', () => {
		for (const p of [
			[0.75, 0, 0],
			[0.75, 0, 0.45],
			[0.6, 0, 0.8],
			[0, 0, 1],
			[0.3, -0.5, 1]
		] as const)
			expect(soft(p)).toBe(hard(p));
	});
});

describe('eyes form', () => {
	const eyes = fieldOf('eyes');
	const EYE = -0.1614;

	it('sets a ball half an eye wide each way in a hollow behind the face', () => {
		for (const side of [1, -1]) {
			expect(eyes([side * 0.375, EYE, 0.9375])).toBeCloseTo(0, 3);
			expect(eyes([side * 0.1875, EYE, 0.75])).toBeCloseTo(0, 3);
			expect(eyes([side * 0.5625, EYE, 0.75])).toBeCloseTo(0, 3);
			expect(eyes([side * 0.2, EYE, 0.9])).toBeGreaterThan(0.01);
		}
	});

	it('cuts the hollow straight back from an oval on the face to the line through the corners', () => {
		for (const [x, y] of [
			[0.12, EYE],
			[0.16, EYE],
			[0.6, EYE]
		] as const) {
			expect(eyes([x, y, 0.77])).toBeGreaterThan(0);
			expect(eyes([x, y, 0.73])).toBeLessThan(0);
		}
		expect(eyes([0.07, EYE, 0.9])).toBeLessThan(0);
		expect(eyes([0.375, -0.02, 0.9])).toBeLessThan(0);
		expect(eyes([0.375, -0.34, 0.9])).toBeLessThan(0);
	});

	it('keeps the brow line, the middle of the face and the front of the chin of the jaw form', () => {
		for (const p of [
			[0, 0, 1],
			[0.375, 0, Math.sqrt(1 - 0.375 ** 2)],
			[0, EYE, 1],
			[0, -0.6614, 1],
			[0, -1.15, 1]
		] as const)
			expect(eyes(p)).toBeCloseTo(0, 3);
	});
});

describe('lids form', () => {
	const lids = fieldOf('lids');
	const EYE = -0.1616;

	it('covers the ball with a thicker ball, open between the two lid lines', () => {
		for (const side of [1, -1]) {
			expect(lids([side * 0.375, EYE, 0.9375])).toBeCloseTo(0, 3);
			expect(lids([side * 0.375, EYE + 0.06, 0.96])).toBeGreaterThan(0);
			expect(lids([side * 0.375, EYE + 0.1, 0.94])).toBeLessThan(-0.003);
			expect(lids([side * 0.375, EYE - 0.02, 0.96])).toBeGreaterThan(0);
			expect(lids([side * 0.375, EYE - 0.06, 0.95])).toBeLessThan(-0.005);
			for (const corner of [0.1875, 0.5625])
				expect(lids([side * corner, EYE, 0.75])).toBeCloseTo(0, 3);
		}
		expect(lids([0, 0, 1])).toBeCloseTo(0, 3);
	});
});

describe('brows form', () => {
	const brows = fieldOf('brows');

	it('adds a ridge over each eye and leaves the eye and the forehead as they were', () => {
		for (const side of [1, -1]) expect(brows([side * 0.46875, 0, 0.8833])).toBeLessThan(-0.02);
		for (const p of [
			[0.375, -0.1614, 0.9375],
			[0, 0, 1],
			[0.4, 0.2, Math.sqrt(1 - 0.2)]
		] as const)
			expect(brows(p)).toBeCloseTo(0, 3);
	});
});

describe('nose form', () => {
	const nose = fieldOf('nose');
	const ROOT: Vec3 = [0, -0.1614, 1];
	const TIP: Vec3 = [0, -0.6614, 1.25];
	const WING: Vec3 = [0.1875, -0.6614, 0.9962];

	it.each([
		['the bridge', ROOT, TIP],
		['the side', ROOT, WING],
		['the lower edge', TIP, WING]
	] as const)('has %s of the wedge on its surface', (_, from, to) => {
		for (const t of [0.1, 0.5, 0.9]) expect(nose(mix(from, to, t))).toBeCloseTo(0, 2);
	});

	it('is flat underneath and leaves the eyes as they were', () => {
		expect(nose([0, -0.65, 1.1])).toBeLessThan(0);
		expect(nose([0, -0.67, 1.1])).toBeGreaterThan(0);
		for (const x of [0.1875, 0.375, 0.5625])
			expect(nose([x, -0.1614, x === 0.375 ? 0.9375 : 0.75])).toBeCloseTo(0, 3);
	});
});
