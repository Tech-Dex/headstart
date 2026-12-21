import { describe, expect, it } from 'vitest';
import { describeLens, sideView } from '#lib/guides/head/lens.ts';

const landscape = { width: 800, height: 600 };
const frame = { width: 214, height: 84, unit: 24 };

describe('side view of the lens', () => {
	it('puts the eye closer to the ball for a stronger lens', () => {
		expect(sideView(28, landscape, frame).distance).toBeCloseTo(5.58, 2);
		expect(sideView(50, landscape, frame).distance).toBeCloseTo(3.19, 2);
		expect(sideView(60, landscape, frame).distance).toBeCloseTo(2.7, 2);
	});

	it('uses the distance of the real Stage, farther on a tall one', () => {
		expect(sideView(28, { width: 400, height: 500 }, frame).distance).toBeCloseTo(6.9, 1);
	});

	it('draws the eye at its distance to scale', () => {
		const { centre, eye } = sideView(50, landscape, frame);
		expect((eye! - centre[0]) / frame.unit).toBeCloseTo(3.19, 2);
	});

	it('draws lines of sight that touch the ball at a right angle to its radius', () => {
		for (const fov of [10, 28, 50, 60]) {
			const { centre, touch, end, spread } = sideView(fov, landscape, frame);
			const radius = [touch[0] - centre[0], touch[1] - centre[1]] as const;
			const sight = [end - touch[0], centre[1] - spread - touch[1]] as const;
			expect(Math.hypot(...radius)).toBeCloseTo(frame.unit, 6);
			expect(radius[0] * sight[0] + radius[1] * sight[1]).toBeCloseTo(0, 6);
		}
	});

	it('has no eye and parallel lines of sight in the flat view', () => {
		const flat = sideView(0, landscape, frame);
		expect(flat.distance).toBe(Infinity);
		expect(flat.eye).toBeUndefined();
		expect(flat.touch).toEqual([flat.centre[0], flat.centre[1] - frame.unit]);
		expect(flat.spread).toBe(frame.unit);
		expect(flat.end).toBe(frame.width);
	});

	it('leaves the eye out when it is beyond the drawing', () => {
		const weak = sideView(10, landscape, frame);
		expect(weak.eye).toBeUndefined();
		expect(weak.end).toBe(frame.width);
	});
});

describe('words for the lens', () => {
	it('names the three lenses and gives the degrees of any other', () => {
		expect([0, 28, 50, 35].map((fov) => describeLens(fov).name)).toEqual([
			'Flat',
			'Mild',
			'Strong',
			'Lens 35°'
		]);
	});

	it('places any other lens between or beyond the named ones', () => {
		expect([1, 27, 29, 49, 51].map((fov) => describeLens(fov).words)).toEqual([
			'Between Flat and Mild.',
			'Between Flat and Mild.',
			'Between Mild and Strong.',
			'Between Mild and Strong.',
			'Closer than Strong: an extreme close-up.'
		]);
	});
});
