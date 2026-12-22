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
