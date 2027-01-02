import { describe, expect, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import { normal, surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { fieldOf, degrees } from '#lib/guides/head/spec-helpers.ts';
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

	it.each([
		{},
		{ chinLength: 0.1, chinWidth: 0.2, jawWidth: 0.1 },
		{ chinLength: -0.1, chinWidth: -0.2, jawWidth: -0.1 }
	])('leaves the ball without a step: %o', (change) => {
		const field = headOf({ ...NEUTRAL, ...change }).fieldOf('jaw');
		const STEP = 0.002;
		for (const far of [0.9, 1, 1.5])
			for (let side = 0; side <= Math.PI; side += Math.PI / 12) {
				const at = (up: number) =>
					field([
						far * Math.cos(up) * Math.sin(side),
						far * Math.sin(up),
						far * Math.cos(up) * Math.cos(side)
					]);
				for (let up = -1.5; up < 0.5; up += STEP)
					expect(Math.abs(at(up + STEP) - at(up))).toBeLessThan(1.01 * far * STEP);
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

	it('takes the hard edge off, down to the bottom of the flat side', () => {
		for (const y of [0.4, 0, -0.2, NOSE_BASE + 0.25, NOSE_BASE + 0.125, NOSE_BASE]) {
			const edge = edgeAt(y);
			expect(hard(edge)).toBeCloseTo(0, 3);
			// a quarter of 0.112 R
			expect(soft(edge)).toBeCloseTo(0.028, 3);
		}
	});

	it('leaves no crease under the ear', () => {
		const sharpest = (form: string, z: number) => {
			const field = fieldOf(form);
			const turned = Array.from({ length: 50 }, (_, i) => {
				const y = -0.4 - i / 100;
				return normal(field, [surfaceDistance(field, [0, y, z], [1, 0, 0]), y, z], 0.001);
			});
			return Math.max(...turned.slice(1).map((n, i) => degrees(n, turned[i]!)));
		};
		for (const z of [-0.2, -0.1, 0, 0.1, 0.2, 0.3]) {
			expect(sharpest('jaw-shape', z), `hard, ${z}`).toBeGreaterThan(15);
			for (const form of ['soft-side', 'cheekbone'])
				expect(sharpest(form, z), `${form}, ${z}`).toBeLessThan(5);
		}
	});

	it('keeps the jaw corner, the chin and the skin away from the edge', () => {
		for (const p of [CORNER, CHIN_END, [0, -1.3229, 1]] as const)
			expect(soft(p)).toBeCloseTo(hard(p), 6);
		for (let y = NOSE_BASE; y > -1.4; y -= 0.05)
			for (let x = 0; x <= 0.8; x += 0.05)
				for (let z = -0.8; z <= 1.1; z += 0.1) {
					const moved = soft([x, y, z]) - hard([x, y, z]);
					expect(moved).toBeGreaterThan(-1e-9);
					expect(moved).toBeLessThan(0.0281);
				}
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

	it('adds a soft bone over each eye, most near the nose, and leaves the eye and the middle of the face', () => {
		// a place on the face 0.05 above the brow, where no hollow cuts the bone
		const out = (x: number, y: number) =>
			surfaceDistance(brows, [x, y, 0], [0, 0, 1]) -
			surfaceDistance(fieldOf('cheekbone'), [x, y, 0], [0, 0, 1]);
		for (const side of [1, -1]) {
			const [start, tail] = [out(side * 0.1875, 0.01), out(side * 0.6533, 0.01)];
			expect(start).toBeGreaterThan(0.018);
			expect(start).toBeLessThan(0.026);
			expect(tail).toBeGreaterThan(0.008);
			expect(tail).toBeLessThan(start - 0.004);
		}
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

describe('cheekbone form', () => {
	const [flat, bone] = [fieldOf('soft-side'), fieldOf('cheekbone')];
	const K_LEVEL = -0.3307;
	// how far the form grew at the old skin, on the way from the up-down axis at this height
	const grown = (y: number, degrees: number) => {
		const turn = (degrees * Math.PI) / 180;
		const reach = surfaceDistance(flat, [0, y, 0], [Math.sin(turn), 0, Math.cos(turn)]);
		const at = [reach * Math.sin(turn), y, reach * Math.cos(turn)] as const;
		return flat(at) - bone(at);
	};
	const K_SIDE = 0.6311;
	const k = [K_SIDE, K_LEVEL, surfaceDistance(flat, [K_SIDE, K_LEVEL, 0], [0, 0, 1])] as const;
	const kTurn = (Math.atan2(k[0], k[2]) * 180) / Math.PI;

	it('stands out 0.05 R at K, and nowhere more', () => {
		expect(flat(k) - bone(k)).toBeCloseTo(0.05, 4);
		for (let y = -1.4; y < 1; y += 0.05)
			for (let turn = 0; turn <= 180; turn += 5) {
				const [s, c] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)];
				for (const r of [0.6, 0.8, 1]) {
					const out = flat([r * s, y, r * c]) - bone([r * s, y, r * c]);
					expect(out).toBeGreaterThanOrEqual(0);
					expect(out).toBeLessThanOrEqual(0.05 + 1e-9);
				}
			}
	});

	it('leaves a low ridge back to the ear and nothing at the nose, the lower mark and the brow line', () => {
		expect(grown(K_LEVEL, 90)).toBeGreaterThan(0.01);
		expect(grown(K_LEVEL, 90)).toBeLessThan(0.03);
		for (let turn = kTurn + 5; turn <= 90; turn += 5)
			expect(grown(K_LEVEL, turn)).toBeLessThan(grown(K_LEVEL, turn - 5));
		expect(grown(K_LEVEL, 0)).toBeCloseTo(0, 6);
		expect(grown(-0.6614, kTurn)).toBeCloseTo(0, 3);
		for (let turn = 0; turn <= 180; turn += 10) expect(grown(0, turn)).toBeCloseTo(0, 9);
	});
});
