import { expect, describe, it } from 'vitest';
import { fieldOf } from '#lib/guides/head/field.ts';
import {
	line,
	point,
	step,
	distanceToPolyline,
	close,
	both
} from '#lib/guides/head/spec-helpers.ts';

describe('brows', () => {
	const brows = step('brows');
	const form = fieldOf('brows');
	const height = -0.0404;

	it('rules the height of the ends one part of the lid line under the brow line', () => {
		const rule = line('brow-rule');
		expect(rule).toMatchObject({ kind: 'straight', family: 'left-right' });
		const [top, bottom] = line('eye-heights').points!;
		expect(rule.points![0]![1]).toBeCloseTo(top![1] + (bottom![1] - top![1]) / 8, 6);
		expect(rule.points![0]![1]).toBeCloseTo(height, 3);
		expect(brows.show).toHaveProperty('eye-heights');
	});

	it('finds the start over the inner corner and the peak over the middle of pupil and outer corner', () => {
		const half = line('eye-half-out');
		expect(half).toMatchObject({ family: 'left-right', parts: 2 });
		expect(half.points!.map(([x]) => x)).toEqual([0.375, 0.5625]);
		for (const [id, x, y] of [
			['brow-start', 0.1875, height],
			['brow-peak', 0.46875, 0]
		] as const) {
			const [up, forward] = [line(`${id}-up`), line(`${id}-forward`)];
			expect(up.family).toBe('up-down');
			expect(forward.family).toBe('front-back');
			expect(distanceToPolyline(up.points![0]!, line('eye-chord').points!)).toBeLessThan(1e-6);
			expect(up.points![1]).toEqual(forward.points![0]);
			expect(close(forward.points![1]!, point(id))).toBe(true);
			expect(point(id)[0]).toBeCloseTo(x, 6);
			expect(point(id)[1]).toBeCloseTo(y, 3);
		}
	});

	it('ends the brow on the straight line from the wing of the nose past the outer corner of the eye', () => {
		const reach = line('brow-reach');
		expect(reach.kind === 'straight' && reach.family).toBeFalsy();
		expect(close(reach.points![0]!, point('wing'))).toBe(true);
		expect(close(reach.points![1]!, point('brow-tail'))).toBe(true);
		expect(distanceToPolyline(point('outer-mark'), reach.points!)).toBeLessThan(0.01);
		for (const id of ['wing', 'outer-mark']) expect(brows.show).toHaveProperty(id);
		expect(point('brow-tail')[1]).toBeCloseTo(point('brow-start')[1], 6);
	});

	it('joins start, peak and tail with one curve on the form, on both sides', () => {
		for (const [id, side] of both('brow')) {
			const points = line(id).points!;
			expect(line(id).kind).toBe('curve');
			for (const p of points) expect(Math.abs(form(p))).toBeLessThan(0.006);
			const prefix = side === 1 ? '' : 'far-';
			for (const mark of ['brow-start', 'brow-peak', 'brow-tail'])
				expect(distanceToPolyline(point(`${prefix}${mark}`), points)).toBeLessThan(0.006);
			expect(Math.max(...points.map((p) => p[1]))).toBeCloseTo(0, 3);
		}
		expect(brows.drawIn.at(-1)).toEqual(['brow', 'far-brow']);
	});
});
