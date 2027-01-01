import { describe, expect, it } from 'vitest';
import { describeLens, seenPath, sideView } from '#lib/guides/head/lens.ts';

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

	it('draws each cone from the eye, open by its whole angle, inside the drawing and clear of the bar', () => {
		for (const fov of [28, 50, 60])
			for (const stage of [landscape, { width: 600, height: 600 }]) {
				const { centre, distance, cones } = sideView(fov, stage, frame);
				expect(cones.map(({ angle }) => angle)).toEqual([60, 90]);
				for (const { angle, line } of cones) {
					const [above, tip, below] = [line[0]!, line[1]!, line[2]!];
					expect(tip).toEqual([centre[0] + distance * frame.unit, centre[1]]);
					const [a, b] = [above, below].map(
						([x, y]) => (Math.atan2(y - tip[1], tip[0] - x) * 180) / Math.PI
					);
					expect(b! - a!).toBeCloseTo(angle, 6);
					expect(a).toBeCloseTo(-b!, 6);
					for (const [x, y] of [above, below]) {
						expect(x).toBeGreaterThanOrEqual(0);
						expect(y).toBeGreaterThanOrEqual(-1e-9);
						expect(y).toBeLessThanOrEqual(64 + 1e-9);
					}
				}
			}
	});

	it('leaves out a cone that lies beyond the drawing, the narrow one last', () => {
		const angles = (fov: number, stage = landscape) =>
			sideView(fov, stage, frame).cones.map(({ angle }) => angle);
		expect([10, 15, 16, 17, 18].map((fov) => angles(fov))).toEqual([[], [], [60], [60], [60, 90]]);
		expect(angles(28, { width: 400, height: 700 })).toEqual([60]);
	});

	it('has no cone in the flat view', () => {
		expect(sideView(0, landscape, frame).cones).toEqual([]);
	});
});

describe('curve on the ball as the eye sees it', () => {
	const front = { yaw: 0, up: 0, roll: 0 };
	const numbers = (path: string) => path.match(/-?[\d.]+/g)!.map((n) => Math.round(Number(n)));

	it('leaves out the points behind the ball and starts again after them', () => {
		const path = seenPath(
			[
				[0, 0, 1],
				[1, 0, 0],
				[0, 0, -1],
				[0, 1, 0]
			],
			front,
			0,
			landscape
		);
		expect(path.replace(/[^ML]/g, '')).toBe('MLM');
		expect(numbers(path)).toEqual([400, 300, 578, 300, 400, 122]);
	});

	it('hides the rim of the ball with a lens', () => {
		expect(seenPath([[1, 0, 0]], front, 50, landscape)).toBe('');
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
