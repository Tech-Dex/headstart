import { describe, expect, it } from 'vitest';
import { coneOf } from './cone.ts';
import {
	eyeDistance,
	project,
	slideOf,
	type Camera,
	type ScreenPoint,
	type Shift,
	type StageSize
} from './projection.ts';

const flat: Camera = { kind: 'orthographic' };
const STAGES: StageSize[] = [
	{ width: 930, height: 500 },
	{ width: 356, height: 356 },
	{ width: 400, height: 700 }
];
const SHIFTS: Shift[] = [
	{ right: 0, up: 0 },
	{ right: -0.9, up: 0.6 }
];
const views = [5, 28, 50, 60].flatMap((fov) =>
	STAGES.flatMap((size) =>
		[0.4, 1, 3].flatMap((zoom) =>
			SHIFTS.map((shift) => ({ camera: { kind: 'perspective', fov } as const, size, zoom, shift }))
		)
	)
);

// where the page draws a point that the eye sees this far off the middle of its view, in degrees
function seenAt(off: number, round: number, depth: number, view: (typeof views)[number]) {
	const { camera, size, zoom, shift } = view;
	const out = depth * Math.tan((off * Math.PI) / 180);
	const [x, y] = project(
		[out * Math.cos(round), out * Math.sin(round), eyeDistance(camera.fov, size) - depth],
		{ yaw: 0, up: 0, roll: 0 },
		camera,
		size,
		zoom
	);
	const [right, down] = slideOf(shift, camera, size, zoom);
	return [x + right, y + down] as const;
}

const apart = (a: ScreenPoint, b: ScreenPoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('cone of vision', () => {
	it.each([
		[60, 30],
		[90, 45]
	])('the %i° circle runs through the points %i° off the middle of the view', (angle, off) => {
		for (const view of views) {
			const { middle, circles } = coneOf(view.camera, view.size, view.zoom, view.shift)!;
			const { radius } = circles.find((circle) => circle.angle === angle)!;
			for (const round of [0, 1, 2.5, 4])
				for (const depth of [0.7, 3])
					expect(apart(middle, seenAt(off, round, depth, view)) / radius).toBeCloseTo(1, 9);
		}
	});

	it('is not there in the flat view', () => {
		expect(coneOf(flat, STAGES[0]!, 1, SHIFTS[0]!)).toBeUndefined();
	});

	it('has each name on its circle and inside the Stage, or leaves it out', () => {
		const names = views.flatMap((view) => {
			const { middle, circles } = coneOf(view.camera, view.size, view.zoom, view.shift)!;
			return circles.map(({ radius, name }) => {
				if (!name) return false;
				expect(apart(middle, name) / radius).toBeCloseTo(1, 9);
				expect(name[0]).toBeGreaterThan(20);
				expect(name[0]).toBeLessThan(view.size.width - 20);
				expect(name[1]).toBeGreaterThan(12);
				expect(name[1]).toBeLessThan(view.size.height - 60);
				return true;
			});
		});
		expect(new Set(names)).toEqual(new Set([true, false]));
	});

	it('has its names at the upper right while the proportion line is on the left, on the same circles', () => {
		const view = [{ kind: 'perspective', fov: 60 }, STAGES[0]!, 0.6, SHIFTS[0]!] as const;
		const right = coneOf(...view)!;
		const left = coneOf(...view, -1)!;
		expect(left.middle).toEqual(right.middle);
		left.circles.forEach(({ radius, name }, i) => {
			expect(radius).toBe(right.circles[i]!.radius);
			expect(name![0]).toBeGreaterThan(left.middle[0]);
			expect(name![1]).toBeLessThan(left.middle[1]);
		});
	});

	it('has a name further down the left where the upper left is off the Stage', () => {
		const { middle, circles } = coneOf(
			{ kind: 'perspective', fov: 28 },
			{ width: 1200, height: 500 },
			0.6,
			SHIFTS[0]!
		)!;
		const { name } = circles[1]!;
		expect(name![0]).toBeLessThan(middle[0]);
		expect(name![1]).toBeCloseTo(middle[1], 9);
	});

	it('has its names at the upper left where that is on the Stage', () => {
		const { middle, circles } = coneOf(
			{ kind: 'perspective', fov: 60 },
			STAGES[0]!,
			0.6,
			SHIFTS[0]!
		)!;
		for (const { name } of circles) {
			expect(name![0]).toBeLessThan(middle[0]);
			expect(name![1]).toBeLessThan(middle[1]);
		}
	});

	describe('sentence', () => {
		const INSIDE =
			'The whole picture lies inside the 60° cone. Zoom out or use a stronger lens to see its edge.';
		const NO_DASHED = 'The 90° circle lies outside the picture.';
		const strong: Camera = { kind: 'perspective', fov: 50 };
		const wide = { width: 800, height: 600 };
		const tall = { width: 400, height: 700 };
		const middle = { right: 0, up: 0 };

		it.each([
			['a wide Stage', wide, middle, [0.96, 0.98, 1.67, 1.7]],
			['a tall Stage', tall, middle, [0.66, 0.68, 1.15, 1.18]],
			['a picture moved to the right', wide, { right: 0.5, up: 0 }, [1.1, 1.13, 2.16, 2.21]],
			['a picture moved to the left', wide, { right: -0.5, up: 0 }, [1.1, 1.13, 2.16, 2.21]],
			['a picture moved up', wide, { right: 0, up: 0.5 }, [1.07, 1.09, 2.05, 2.09]],
			['a picture moved down', wide, { right: 0, up: -0.5 }, [1.07, 1.09, 2.05, 2.09]]
		] as const)('changes where a circle leaves the picture, on %s', (_, size, shift, zooms) => {
			expect(zooms.map((zoom) => coneOf(strong, size, zoom, shift)!.sentence)).toEqual([
				undefined,
				NO_DASHED,
				NO_DASHED,
				INSIDE
			]);
		});
	});
});
