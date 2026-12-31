import { describe, expect, it } from 'vitest';
import { framesOf } from '#lib/guides/head/bend.ts';
import { neutral, fieldOf, BALLS, ELLIPSE_AXES } from '#lib/guides/head/spec-helpers.ts';
import { MAX_SHIFT } from '#lib/guides/head/framing.ts';
import { mesh } from '#lib/guides/head/mesher.ts';
import {
	contour,
	ellipseAxes,
	ringAxis,
	endDots,
	ballOutline,
	facesEye,
	facingSide,
	paperLines,
	carryBars,
	paperPath,
	placed,
	project,
	extension,
	pixelsPerR,
	readout,
	shiftTo,
	slideOf,
	type Camera,
	type Pose
} from '#lib/guides/head/projection.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const size = { width: 800, height: 600 };
const front = { yaw: 0, up: 0, roll: 0 };

describe('projection readout', () => {
	it('says parallel on screen under an orthographic camera', () => {
		const turned = { yaw: 35, up: -12, roll: 0 };
		for (const direction of [
			[1, 0, 0],
			[0, 1, 0],
			[0, 0, 1]
		] as const)
			expect(readout(direction, turned, { kind: 'orthographic' }, size, 1)).toEqual({
				kind: 'parallel-on-screen'
			});
	});

	it('says end-on when an orthographic camera shows the lines as dots', () => {
		const flat = { kind: 'orthographic' } as const;
		expect(readout([0, 0, 1], front, flat, size, 1)).toEqual({ kind: 'end-on' });
		expect(readout([0, 1, 0], { yaw: 35, up: 90, roll: 0 }, flat, size, 1)).toEqual({
			kind: 'end-on'
		});
		expect(readout([0, 0, 1], { yaw: 5, up: 0, roll: 0 }, flat, size, 1)).toEqual({
			kind: 'parallel-on-screen'
		});
	});

	it('gives an on-screen vanishing point for a family toward the viewer under a strong lens', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		const turned = readout([0, 0, 1], { yaw: 30, up: 0, roll: 0 }, wide, size, 1);
		if (turned.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(turned.at[0]).toBeCloseTo(261.436, 2);
		expect(turned.at[1]).toBeCloseTo(300, 6);

		const tipped = readout([0, 0, 1], { yaw: 0, up: 30, roll: 0 }, wide, size, 1);
		if (tipped.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(tipped.at[0]).toBeCloseTo(400, 6);
		expect(tipped.at[1]).toBeCloseTo(438.564, 2);
	});

	it('says almost parallel for a family square to the view axis', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		expect(readout([1, 0, 0], front, wide, size, 1)).toEqual({ kind: 'almost-parallel-on-screen' });
		expect(readout([0, 1, 0], front, wide, size, 1)).toEqual({ kind: 'almost-parallel-on-screen' });
		expect(readout([1, 0, 0], { yaw: 1, up: 0, roll: 0 }, wide, size, 1)).toEqual({
			kind: 'almost-parallel-on-screen'
		});
	});

	it('draws the line at 2.5 Stage widths from the Stage centre', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		const inside = readout([1990 / 240, 0, -1], front, wide, size, 1);
		if (inside.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(inside.at[0]).toBeCloseTo(2390, 6);
		expect(inside.at[1]).toBeCloseTo(300, 6);
		expect(readout([2010 / 240, 0, -1], front, wide, size, 1)).toEqual({
			kind: 'almost-parallel-on-screen'
		});
	});
});

const flat = { kind: 'orthographic' } as const;
const mild = { kind: 'perspective', fov: 28 } as const;
const tall = { width: 390, height: 640 };

describe('paper lines', () => {
	it.each([
		['flat', flat, size, 1],
		['mild', mild, size, 1],
		['strong, zoomed', { kind: 'perspective', fov: 60 } as const, size, 1.6],
		['mild, tall canvas', mild, tall, 1]
	])('draw the circle on the ball outline: %s', (_, camera, stage, zoom) => {
		const pose = { yaw: 35, up: -12, roll: 0 };
		const { circle } = paperLines(pose, camera, stage, zoom);
		expect(circle.centre).toEqual([stage.width / 2, stage.height / 2]);
		let widest = 0;
		for (let i = 0; i <= 180; i++) {
			for (let j = 0; j < 360; j++) {
				const [a, b] = [(i * Math.PI) / 180, (j * Math.PI) / 180];
				const on = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)] as const;
				const [x, y] = project(on, pose, camera, stage, zoom);
				widest = Math.max(widest, Math.hypot(x - circle.centre[0], y - circle.centre[1]));
			}
		}
		expect(Math.abs(widest - circle.radius)).toBeLessThan(0.01 * circle.radius);
	});

	const angle = ([a, b]: readonly [readonly [number, number], readonly [number, number]]) =>
		(Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;

	it('draw the cross upright and level, across the circle, at roll 0', () => {
		const { circle, upright, level } = paperLines({ yaw: 35, up: -12, roll: 0 }, mild, size, 1);
		const [cx, cy] = circle.centre;
		const r = circle.radius;
		expect(upright[0][0]).toBeCloseTo(cx, 9);
		expect(upright[1][0]).toBeCloseTo(cx, 9);
		expect(Math.abs(upright[1][1] - upright[0][1])).toBeCloseTo(2 * r, 9);
		expect(level[0][1]).toBeCloseTo(cy, 9);
		expect(level[1][1]).toBeCloseTo(cy, 9);
		expect(Math.abs(level[1][0] - level[0][0])).toBeCloseTo(2 * r, 9);
	});

	it('turn the cross with the head when it rolls', () => {
		for (const roll of [-40, 15, 60]) {
			const pose = { yaw: 0, up: 0, roll };
			const { level, upright } = paperLines(pose, flat, size, 1);
			const ears = [
				project([-1, 0, 0], pose, flat, size, 1),
				project([1, 0, 0], pose, flat, size, 1)
			] as const;
			expect(angle(level)).toBeCloseTo(angle(ears), 9);
			expect(angle(level)).toBeCloseTo(roll, 9);
			expect(angle(upright)).toBeCloseTo(roll + 90, 9);
		}
	});
});

describe('brow-line end dots', () => {
	it('sit on the ends of the level line in the flat view', () => {
		for (const pose of [
			{ yaw: 35, up: -12, roll: 0 },
			{ yaw: -70, up: 40, roll: 25 },
			{ yaw: 0, up: -60, roll: -15 }
		]) {
			const { level } = paperLines(pose, flat, size, 1);
			const ends = endDots([0, 1, 0], pose, flat, size, 1);
			if (!ends) throw new Error('expected two dots');
			ends.forEach(([x, y], i) => {
				expect(x).toBeCloseTo(level[i]![0], 9);
				expect(y).toBeCloseTo(level[i]![1], 9);
			});
		}
	});

	const DROP_TOLERANCE = 0.001;

	it('drop 0.039 R on a landscape canvas when looking down on the head and rise when looking up, with the lens', () => {
		for (const [up, sign] of [
			[-12, 1],
			[12, -1]
		] as const) {
			const pose = { yaw: 35, up, roll: 0 };
			const { circle } = paperLines(pose, mild, size, 1);
			const ends = endDots([0, 1, 0], pose, mild, size, 1);
			if (!ends) throw new Error('expected two dots');
			for (const [x, y] of ends) {
				expect(Math.hypot(x - circle.centre[0], y - circle.centre[1])).toBeCloseTo(
					circle.radius,
					9
				);
				expect(Math.abs((sign * (y - circle.centre[1])) / circle.radius - 0.0387)).toBeLessThan(
					DROP_TOLERANCE
				);
			}
		}
	});

	it('are absent when the lens shows the whole brow line inside the outline', () => {
		expect(endDots([0, 1, 0], { yaw: 0, up: -85, roll: 0 }, mild, size, 1)).toBeUndefined();
		expect(endDots([0, 1, 0], { yaw: 0, up: -85, roll: 0 }, flat, size, 1)).toBeDefined();
	});
});

describe('centre-line end dots', () => {
	const strong = { kind: 'perspective', fov: 60 } as const;
	const dots = (pose: Pose, camera: Camera) => {
		const { circle, squareLine: square } = paperLines(pose, camera, size, 1);
		const ends = endDots([1, 0, 0], pose, camera, size, 1);
		if (!ends || !square) throw new Error('expected two dots and a square line');
		return { circle, square, ends };
	};
	const poses = [
		{ yaw: 35, up: -12, roll: 0 },
		{ yaw: -50, up: 30, roll: 25 },
		{ yaw: 120, up: -40, roll: -15 }
	];

	it('sit on the ends of the square line in the flat view', () => {
		for (const pose of poses) {
			const { square, ends } = dots(pose, flat);
			ends.forEach(([x, y], i) => {
				expect(x).toBeCloseTo(square[i]![0], 9);
				expect(y).toBeCloseTo(square[i]![1], 9);
			});
		}
	});

	it('are joined by a line at a right angle to the drawn ear-to-ear axis at any lens', () => {
		for (const camera of [flat, mild, strong])
			for (const pose of poses) {
				const { circle, square, ends } = dots(pose, camera);
				const [e, f] = [
					project([-1, 0, 0], pose, camera, size, 1),
					project([1, 0, 0], pose, camera, size, 1)
				];
				for (const [a, b] of [ends, square]) {
					const turn =
						((b[0] - a[0]) * (f[0] - e[0]) + (b[1] - a[1]) * (f[1] - e[1])) /
						(Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(f[0] - e[0], f[1] - e[1]));
					expect(turn).toBeCloseTo(0, 9);
				}
				for (const [x, y] of ends)
					expect(Math.hypot(x - circle.centre[0], y - circle.centre[1])).toBeCloseTo(
						circle.radius,
						9
					);
			}
	});

	it.each([
		['mild', mild, 0.12],
		['strong', strong, 0.27]
	] as const)(
		'slide off the square line, away from the nearer ear, with a lens: %s',
		(_, camera, slide) => {
			for (const [yaw, away] of [
				[35, 1],
				[-35, -1]
			] as const) {
				const { circle, ends } = dots({ yaw, up: -12, roll: 0 }, camera);
				const middle = [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2] as const;
				const off = [middle[0] - circle.centre[0], middle[1] - circle.centre[1]] as const;
				expect(Math.hypot(...off) / circle.radius).toBeCloseTo(slide, 2);
				expect(Math.sign(off[0])).toBe(away);
			}
		}
	);

	it.each([
		['mild', mild, 75, 80],
		['strong', strong, 65, 70]
	] as const)('are absent close to a side view with a lens: %s', (_, camera, seen, gone) => {
		const at = (yaw: number) => endDots([1, 0, 0], { yaw, up: 0, roll: 0 }, camera, size, 1);
		expect(at(seen)).toBeDefined();
		expect(at(gone)).toBeUndefined();
	});

	it('are absent, with the square line, when the ear-to-ear axis points straight at the learner', () => {
		const side = { yaw: 90, up: 0, roll: 0 };
		for (const camera of [flat, mild]) {
			expect(endDots([1, 0, 0], side, camera, size, 1)).toBeUndefined();
			expect(paperLines(side, camera, size, 1).squareLine).toBeUndefined();
		}
	});
});

describe('drawn ellipse axes', () => {
	const strong = { kind: 'perspective', fov: 60 } as const;
	const curves = [
		['brow line', [0, 1, 0], (c: number, s: number): Vec3 => [c, 0, s]],
		['centre line', [1, 0, 0], (c: number, s: number): Vec3 => [0, c, s]]
	] as const;
	const length = ([a, b]: readonly [readonly [number, number], readonly [number, number]]) =>
		Math.hypot(b[0] - a[0], b[1] - a[1]);

	it.each(curves)('are the longest and shortest widths of the %s at any lens', (_, axis, at) => {
		for (const camera of [flat, mild, strong])
			for (const pose of [
				{ yaw: 35, up: -12, roll: 0 },
				{ yaw: -50, up: 30, roll: 25 }
			]) {
				const drawn = Array.from({ length: 720 }, (_, i) => {
					const t = (i * Math.PI) / 360;
					return project(at(Math.cos(t), Math.sin(t)), pose, camera, size, 1);
				});
				const widths = Array.from({ length: 720 }, (_, i) => {
					const t = (i * Math.PI) / 720;
					const along = drawn.map(([x, y]) => x * Math.cos(t) + y * Math.sin(t));
					return Math.max(...along) - Math.min(...along);
				});
				const axes = ellipseAxes(axis, pose, camera, size, 1);
				if (!axes) throw new Error('expected two axes');
				expect(length(axes.major) / Math.max(...widths)).toBeCloseTo(1, 3);
				expect(length(axes.minor) / Math.min(...widths)).toBeCloseTo(1, 3);
				for (const end of [...axes.major, ...axes.minor])
					expect(Math.min(...drawn.map((p) => length([p, end])))).toBeLessThan(1);
			}
	});

	it('are the longest and shortest widths of a small ring anywhere, at any lens', () => {
		// two ways of the same length, square to each other
		const [a, b]: Vec3[] = [
			[0.04, 0.05, 0],
			[-0.03, 0.024, Math.sqrt(0.0041 - 0.03 ** 2 - 0.024 ** 2)]
		];
		const at = (t: number) =>
			[0.6, -1.9, 0.4].map(
				(x, i) => x + Math.cos(t) * a![i]! + Math.sin(t) * b![i]!
			) as unknown as Vec3;
		const ring = Array.from({ length: 33 }, (_, i) => at((i * Math.PI) / 16));
		for (const camera of [flat, mild, strong])
			for (const pose of [
				{ yaw: 35, up: -12, roll: 0 },
				{ yaw: -50, up: 30, roll: 25 }
			]) {
				// a strong lens stretches a ring that is far from the middle of the picture
				const most = camera === flat ? 0.01 : 0.04;
				const on = (place: Vec3) => project(place, pose, camera, size, 1);
				const drawn = Array.from({ length: 720 }, (_, i) => on(at((i * Math.PI) / 360)));
				const widths = Array.from({ length: 720 }, (_, i) => {
					const t = (i * Math.PI) / 720;
					const along = drawn.map(([x, y]) => x * Math.cos(t) + y * Math.sin(t));
					return Math.max(...along) - Math.min(...along);
				});
				const [major, minor] = (['major', 'minor'] as const).map((which) => {
					const [from, to] = ringAxis(ring, which, pose, camera, size);
					return length([on(from), on(to)]);
				});
				expect(Math.abs(major! / Math.max(...widths) - 1)).toBeLessThan(most);
				expect(Math.abs(minor! / Math.min(...widths) - 1)).toBeLessThan(most);
			}
	});

	it('run the major axis from dot to dot in the flat view', () => {
		const pose = { yaw: 35, up: -12, roll: 20 };
		for (const [, axis] of curves) {
			const dots = endDots(axis, pose, flat, size, 1)!;
			ellipseAxes(axis, pose, flat, size, 1)!.major.forEach((end, i) =>
				expect(length([end, dots[i]!])).toBeCloseTo(0, 6)
			);
		}
	});

	it.each([
		['brow line', [0, 1, 0], (turn: number) => ({ yaw: 35, up: -turn, roll: 0 })],
		['centre line', [1, 0, 0], (turn: number) => ({ yaw: turn, up: -12, roll: 0 })]
	] as const)(
		'move the major axis of the %s the same way as the dots but less, with a gap that grows',
		(_, axis, poseAt) => {
			const { centre, radius } = paperLines(front, mild, size, 1).circle;
			let last = 0;
			for (const turn of [15, 30, 45, 60]) {
				const pose = poseAt(turn);
				const [dots, major] = [
					endDots(axis, pose, mild, size, 1)!,
					ellipseAxes(axis, pose, mild, size, 1)!.major
				].map(([a, b]) => [(a[0] + b[0]) / 2 - centre[0], (a[1] + b[1]) / 2 - centre[1]] as const);
				const along = (major![0] * dots![0] + major![1] * dots![1]) / Math.hypot(...dots!);
				expect(along).toBeCloseTo(Math.hypot(...major!), 6);
				expect(along).toBeGreaterThan(0);
				const gap = (Math.hypot(...dots!) - along) / radius;
				expect(gap).toBeGreaterThan(last);
				last = gap;
			}
			expect(last).toBeGreaterThan(0.1);
		}
	);

	it('are absent when the ellipse is seen as a full circle', () => {
		expect(ellipseAxes([1, 0, 0], { yaw: 90, up: 0, roll: 0 }, flat, size, 1)).toBeUndefined();
	});
});

describe('ellipse axes in the flat view', () => {
	const ring = (at: (c: number, s: number) => Vec3) =>
		Array.from({ length: 3600 }, (_, i) =>
			at(Math.cos((i * Math.PI) / 1800), Math.sin((i * Math.PI) / 1800))
		);
	const poses = [
		{ yaw: 35, up: -12, roll: 0 },
		{ yaw: -50, up: 30, roll: 25 }
	];
	const axes = (curve: Vec3[], pose: Pose) => {
		const from = curve.map((p) => {
			const [x, y] = project(p, pose, flat, size, 1);
			return [x - 400, y - 300] as const;
		});
		from.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
		return { minor: from[0]!, major: from.at(-1)! };
	};
	const offLine = (
		[x, y]: readonly [number, number],
		[a, b]: readonly [readonly [number, number], readonly [number, number]]
	) =>
		Math.abs(x * (b[1] - a[1]) - y * (b[0] - a[0])) /
		(Math.hypot(x, y) * Math.hypot(b[0] - a[0], b[1] - a[1]));

	it.each(poses)(
		'put the brow line on the level line (major) and upright line (minor): %o',
		(pose) => {
			const { major, minor } = axes(
				ring((c, s) => [c, 0, s]),
				pose
			);
			const { level, upright } = paperLines(pose, flat, size, 1);
			expect(offLine(major, level)).toBeLessThan(0.01);
			expect(offLine(minor, upright)).toBeLessThan(0.01);
		}
	);

	it.each(poses)(
		'put the centre line on the square line (major) and ear-to-ear axis (minor): %o',
		(pose) => {
			const { major, minor } = axes(
				ring((c, s) => [0, c, s]),
				pose
			);
			const ears = [
				project([-1, 0, 0], pose, flat, size, 1),
				project([1, 0, 0], pose, flat, size, 1)
			] as const;
			expect(offLine(major, paperLines(pose, flat, size, 1).squareLine!)).toBeLessThan(0.01);
			expect(offLine(minor, ears)).toBeLessThan(0.01);
		}
	);
});

describe('axes of a side slice and a level ring', () => {
	const strong = { kind: 'perspective', fov: 50 } as const;
	const poses = [
		{ yaw: 35, up: -12, roll: 0 },
		{ yaw: -50, up: 30, roll: 25 },
		{ yaw: 80, up: -40, roll: 10 }
	];
	const HEIGHT = Math.sqrt(7) / 4;
	const circleAt = {
		slice: (a: number, side: number): Vec3 => [
			side * 0.75,
			HEIGHT * Math.sin(a),
			HEIGHT * Math.cos(a)
		],
		soft: (a: number, side: number): Vec3 => [
			side * 0.75,
			0.75 * HEIGHT * Math.sin(a),
			0.75 * HEIGHT * Math.cos(a)
		],
		hairline: (a: number): Vec3 => [0.75 * Math.sin(a), HEIGHT, 0.75 * Math.cos(a)],
		nose: (a: number): Vec3 => [0.75 * Math.sin(a), -HEIGHT, 0.75 * Math.cos(a)],
		chin: (a: number): Vec3 => [0.75 * Math.sin(a), -2 * HEIGHT, 0.75 * Math.cos(a)]
	};
	const axesOf = (name: string, pose: Pose, camera: Camera) => {
		const { axis, cut } = ELLIPSE_AXES[`${name}-major`]!;
		return ellipseAxes(axis, pose, camera, size, 1, cut)!;
	};
	const between = (
		[a, b]: readonly [readonly [number, number], readonly [number, number]],
		[c, d]: readonly [readonly [number, number], readonly [number, number]]
	) => {
		const [u, v] = [
			[b[0] - a[0], b[1] - a[1]],
			[d[0] - c[0], d[1] - c[1]]
		] as const;
		return (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v);
	};

	for (const name of Object.keys(circleAt) as (keyof typeof circleAt)[])
		for (const camera of [flat, strong])
			it(`are the widest and narrowest part of the drawn ${name}, ${camera.kind}`, () => {
				for (const pose of poses) {
					const drawn = Array.from({ length: 3600 }, (_, i) =>
						project(circleAt[name]((i * Math.PI) / 1800, facingSide(pose)), pose, camera, size, 1)
					);
					const { major, minor } = axesOf(name, pose, camera);
					for (const [axis, pick] of [
						[major, Math.max],
						[minor, Math.min]
					] as const) {
						const [a, b] = axis;
						const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
						for (const end of axis)
							expect(
								Math.min(...drawn.map(([x, y]) => Math.hypot(x - end[0], y - end[1])))
							).toBeLessThan(0.5);
						const widths = Array.from({ length: 180 }, (_, d) => {
							const [c, s] = [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];
							const along = drawn.map(([x, y]) => x * c + y * s);
							return Math.max(...along) - Math.min(...along);
						});
						expect(Math.abs(pick(...widths) - length)).toBeLessThan(0.5);
					}
				}
			});

	it('of the circle inside the slice lie on those of the slice, three quarters as long, in the flat view', () => {
		for (const pose of poses) {
			const [slice, soft] = [axesOf('slice', pose, flat), axesOf('soft', pose, flat)];
			for (const which of ['major', 'minor'] as const) {
				const [a, b] = slice[which];
				const on = (t: number) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
				for (const [i, t] of [0.125, 0.875].entries())
					for (const k of [0, 1] as const)
						expect(soft[which][i as 0 | 1][k]).toBeCloseTo(on(t)[k]!, 6);
			}
		}
	});

	it('cross the ear-to-ear axis square at S, as long as the caption says, in the flat view', () => {
		for (const pose of poses) {
			const side = facingSide(pose);
			const { circle, h, thirds } = paperLines(pose, flat, size, 1);
			const { major, minor } = axesOf('slice', pose, flat);
			const middle = project([0, 0, 0], pose, flat, size, 1);
			const ear = project([side, 0, 0], pose, flat, size, 1);
			const s = project([0.75 * side, 0, 0], pose, flat, size, 1);
			expect(between(major, [middle, ear])).toBeCloseTo(0, 6);
			expect(Math.abs(between(minor, [middle, ear]))).toBeCloseTo(1, 6);
			for (const [a, b] of [major, minor]) {
				expect((a[0] + b[0]) / 2).toBeCloseTo(s[0], 6);
				expect((a[1] + b[1]) / 2).toBeCloseTo(s[1], 6);
			}
			const half = ([a, b]: typeof major) => Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
			expect(half(major) / circle.radius).toBeCloseTo(0.661, 3);
			expect(half(minor) / (2 * half(h!))).toBeCloseTo(0.661, 3);
			expect(2 * half(thirds!)).toBeCloseTo(circle.radius, 6);
			expect(between(thirds!, major) ** 2).toBeCloseTo(1, 6);
			expect(between(h!, major) ** 2).toBeCloseTo(1, 6);
		}
	});

	it.each([
		['hairline', 0.661],
		['nose', -0.661],
		['chin', -1.323]
	] as const)('put the %s on the up-down axis, three quarters of R each way', (name, height) => {
		for (const pose of poses) {
			const { circle, level, upright } = paperLines(pose, flat, size, 1);
			const { major, minor } = axesOf(name, pose, flat);
			expect(Math.abs(between(major, level))).toBeCloseTo(1, 6);
			expect(Math.abs(between(minor, upright))).toBeCloseTo(1, 6);
			expect(Math.hypot(major[1][0] - major[0][0], major[1][1] - major[0][1])).toBeCloseTo(
				1.5 * circle.radius,
				6
			);
			const on = project([0, height, 0], pose, flat, size, 1);
			expect(Math.hypot((major[0][0] + major[1][0]) / 2 - on[0])).toBeLessThan(0.2);
			expect(Math.hypot((major[0][1] + major[1][1]) / 2 - on[1])).toBeLessThan(0.2);
		}
	});
});

describe('lines ruled square to an axis on the paper', () => {
	const strong = { kind: 'perspective', fov: 50 } as const;
	const { records } = resolveHead(NEUTRAL);
	const ruled = records.lines.flatMap((line) =>
		line.kind === 'paper' && line.squareTo ? [{ id: line.id, squareTo: line.squareTo }] : []
	);

	it('include R, h and the major axis of the side slice', () => {
		expect(ruled.filter((l) => l.squareTo === 'ear-to-ear-axis').map((l) => l.id)).toEqual(
			expect.arrayContaining(['square-line', 'radius-thirds', 'h', 'slice-major'])
		);
	});

	it.each(ruled)('$id is square to $squareTo at any lens', ({ id, squareTo }) => {
		const axis = records.lines.find((line) => line.id === squareTo)!.points!;
		let seen = 0;
		for (const camera of [flat, mild, strong])
			for (const pose of [
				{ yaw: 35, up: -12, roll: 0 },
				{ yaw: -50, up: 30, roll: 25 }
			]) {
				const ellipse = ELLIPSE_AXES[id];
				const path = ellipse
					? ellipseAxes(ellipse.axis, pose, camera, size, 1, ellipse.cut)![ellipse.which]
					: paperPath(id, paperLines(pose, camera, size, 1));
				if (!path) continue;
				seen++;
				const [a, b] = [path[0]!, path.at(-1)!];
				const [e, f] = [axis[0]!, axis.at(-1)!].map((p) => project(p, pose, camera, size, 1));
				const [u, v] = [
					[b[0] - a[0], b[1] - a[1]],
					[f![0] - e![0], f![1] - e![1]]
				] as const;
				const turn = (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v);
				expect(turn).toBeCloseTo(0, 9);
			}
		expect(seen).toBeGreaterThanOrEqual(4);
	});
});

describe('lengths carried to the side slice', () => {
	const { cut } = ELLIPSE_AXES['slice-major']!;
	const poses = [
		{ yaw: 35, up: -12, roll: 0 },
		{ yaw: -50, up: 30, roll: 25 },
		{ yaw: 80, up: -40, roll: 10 }
	];
	const apart = (a: readonly number[], b: readonly number[]) =>
		Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);

	it('start on the second mark of R and h and end on the ends of the two axes', () => {
		for (const pose of poses) {
			const sheet = paperLines(pose, flat, size, 1);
			const { major, minor } = ellipseAxes([1, 0, 0], pose, flat, size, 1, cut)!;
			for (const [id, from, axis] of [
				['carry-r', sheet.thirds!, major],
				['carry-h', sheet.h!, minor]
			] as const) {
				const path = paperPath(id, sheet)!;
				expect(apart(path[0]!, from[0])).toBeCloseTo((2 / 3) * apart(...from), 6);
				expect(apart(path[0]!, from[1])).toBeCloseTo((1 / 3) * apart(...from), 6);
				const miss = Math.min(...axis.map((end) => apart(end, path.at(-1)!)));
				expect(miss / sheet.circle.radius).toBeLessThan(0.006);
			}
		}
	});

	it('mark the same length on every line they link', () => {
		for (const pose of poses) {
			const sheet = paperLines(pose, flat, size, 1);
			const s = project([0.75 * facingSide(pose), 0, 0], pose, flat, size, 1);
			for (const [id, from, count] of [
				['carry-r', sheet.thirds!, 2],
				['carry-h', sheet.h!, 4]
			] as const) {
				const [source, ...copies] = carryBars(id, sheet)!;
				expect(copies).toHaveLength(count - 1);
				expect(apart(source![0], from[0])).toBeCloseTo(0, 6);
				for (const copy of copies) {
					expect(apart(copy[0], s)).toBeCloseTo(0, 6);
					expect(apart(...copy)).toBeCloseTo((2 / 3) * apart(...from), 6);
				}
			}
		}
	});

	it.each([20, 41, 63, 80, -20, -63])(
		'reach both ends of the short axis, front and back, at yaw %i',
		(yaw) => {
			for (const up of [-12, 25]) {
				const pose = { yaw, up, roll: 10 };
				const sheet = paperLines(pose, flat, size, 1);
				const { minor } = ellipseAxes([1, 0, 0], pose, flat, size, 1, cut)!;
				const [front, back] = carryBars('carry-h', sheet)!
					.slice(2)
					.map(([, end]) => end);
				expect(apart(front!, back!)).toBeCloseTo((4 / 3) * apart(...sheet.h!), 6);
				for (const end of [front!, back!])
					expect(
						Math.min(...minor.map((exact) => apart(exact, end))) / sheet.circle.radius
					).toBeLessThan(0.006);
				expect(apart(sheet.carryBack!.at(-1)!, back!)).toBeCloseTo(0, 6);
			}
		}
	);

	it('run parallel to the ear-to-ear axis first', () => {
		for (const pose of poses) {
			const sheet = paperLines(pose, flat, size, 1);
			const [m, e] = [sheet.circle.centre, project([1, 0, 0], pose, flat, size, 1)];
			for (const id of ['carry-r', 'carry-h']) {
				const [a, b] = paperPath(id, sheet)!;
				const cross = (b![0] - a![0]) * (e[1] - m[1]) - (b![1] - a![1]) * (e[0] - m[0]);
				expect(cross / apart(a!, b!) / apart(m, e)).toBeCloseTo(0, 6);
			}
		}
	});

	it('are drawn in the flat view only, where they are true', () => {
		const sheet = paperLines(poses[0]!, mild, size, 1);
		for (const id of ['carry-r', 'carry-h']) expect(paperPath(id, sheet)).toBeUndefined();
	});
});

describe('room on the Stage', () => {
	it('keeps the whole chin ring in view at every tilt in the flat view', () => {
		for (let up = -90; up <= 90; up += 10)
			for (let a = 0; a < 360; a += 10) {
				const t = (a * Math.PI) / 180;
				const at: Vec3 = [0.75 * Math.sin(t), -1.323, 0.75 * Math.cos(t)];
				const [, y] = project(at, { yaw: 35, up, roll: 0 }, flat, size, 1);
				expect(y).toBeGreaterThan(0);
				expect(y).toBeLessThan(size.height);
			}
	});
});

describe('guides of the side slice', () => {
	it.each([
		['flat', flat],
		['mild', mild]
	])('run h from the nearer ear point to the circle, square to the axis: %s', (_, camera) => {
		for (const pose of [
			{ yaw: 35, up: -12, roll: 0 },
			{ yaw: -50, up: 30, roll: 25 }
		]) {
			const { circle, h } = paperLines(pose, camera, size, 1);
			expect(h![0]).toEqual(project([facingSide(pose), 0, 0], pose, camera, size, 1));
			expect(Math.hypot(h![1][0] - circle.centre[0], h![1][1] - circle.centre[1])).toBeCloseTo(
				circle.radius,
				6
			);
			expect(h![1][1]).toBeLessThan(h![0][1]);
		}
	});

	it('are absent when the axis points straight at the learner', () => {
		const seen = paperLines({ yaw: 90, up: 0, roll: 0 }, flat, size, 1);
		expect(seen.h).toBeUndefined();
		expect(seen.thirds).toBeUndefined();
	});
});

describe('placed', () => {
	const poses = [
		{ yaw: 35, up: -12, roll: 0 },
		{ yaw: -120, up: 40, roll: 30 }
	];

	it.each([
		[-180, 1.2],
		[-90, 1.2],
		[-51, 1.2],
		[50, 1.2],
		[51, -1.2],
		[90, -1.2],
		[180, -1.2]
	])('keeps a line beside the head on the side the face does not point to: yaw %i', (yaw, x) => {
		for (const pose of poses.map((each) => ({ ...each, yaw }))) {
			const turned = { ...pose, yaw: 0 };
			for (const y of [-1, 0.5]) {
				const [x1, y1] = project(placed([1.2, y, 0], { beside: true }, pose), pose, mild, size, 1);
				const [x2, y2] = project([x, y, 0], turned, mild, size, 1);
				expect(x1).toBeCloseTo(x2, 6);
				expect(y1).toBeCloseTo(y2, 6);
			}
		}
	});

	it('mirrors a facing line to the nearer side and leaves every other line', () => {
		const pose = poses[0]!;
		expect(placed([0.6, 0, 0.1], { facing: true }, pose)).toEqual([-0.6, 0, 0.1]);
		expect(placed([0.6, 0, 0.1], {}, pose)).toEqual([0.6, 0, 0.1]);
	});
});

describe('facing side', () => {
	it.each([
		[{ yaw: 35, up: -12, roll: 0 }, -1],
		[{ yaw: -35, up: -12, roll: 0 }, 1],
		[{ yaw: 35, up: -60, roll: 20 }, -1],
		[{ yaw: 150, up: 0, roll: 0 }, -1],
		[{ yaw: -150, up: 10, roll: -30 }, 1]
	])('is the left-right side of the ball turned toward the learner: %o', (pose, side) => {
		expect(facingSide(pose)).toBe(side);
	});
});

describe('faces the eye', () => {
	it('shows less than half of the ball with a lens, half of it in the flat view', () => {
		const strong = { kind: 'perspective', fov: 50 } as const;
		const at = (z: number): Vec3 => [Math.sqrt(1 - z * z), 0, z];
		expect(facesEye(at(0.2), front, flat, size)).toBe(true);
		expect(facesEye(at(-0.2), front, flat, size)).toBe(false);
		expect(facesEye(at(0.2), front, strong, size)).toBe(false);
		expect(facesEye(at(0.35), front, strong, size)).toBe(true);
	});

	it('follows the head when it turns', () => {
		expect(facesEye([0, 0, 1], { yaw: 180, up: 0, roll: 0 }, flat, size)).toBe(false);
	});
});

describe('zoom', () => {
	const pose = { yaw: 35, up: -12, roll: 20 };
	const strong = { kind: 'perspective', fov: 60 } as const;

	it.each([
		['flat', flat],
		['mild', mild],
		['strong', strong]
	])('only enlarges the drawing about the Stage centre: %s', (_, camera) => {
		for (const point of [
			[0, 0, 1],
			[1, 0, 0],
			[0.3, -0.8, 0.5]
		] as const) {
			const [x, y] = project(point, pose, camera, size, 1);
			const [zx, zy] = project(point, pose, camera, size, 3);
			expect(zx - 400).toBeCloseTo(3 * (x - 400), 6);
			expect(zy - 300).toBeCloseTo(3 * (y - 300), 6);
		}
	});

	it('never turns converging lines into parallel ones', () => {
		const turned = { yaw: 35, up: 0, roll: 0 };
		expect(readout([0, 0, 1], turned, mild, size, 1).kind).toBe('vanishing');
		expect(readout([0, 0, 1], turned, mild, size, 3).kind).toBe('vanishing');
	});

	it('moves a vanishing point out with the drawing', () => {
		const at = (zoom: number) => {
			const read = readout([0, 0, 1], { yaw: 30, up: 0, roll: 0 }, strong, size, zoom);
			if (read.kind !== 'vanishing') throw new Error('expected a vanishing point');
			return read.at[0] - 400;
		};
		expect(at(2)).toBeCloseTo(2 * at(1), 6);
	});
});

describe('extension to the vanishing point', () => {
	const strong = { kind: 'perspective', fov: 50 } as const;
	it.each([
		[35, -12],
		[-60, 20],
		[150, 5]
	])('runs on from the far end of every line of the family: yaw %i, up %i', (yaw, up) => {
		const pose = { yaw, up, roll: 10 };
		const read = readout([0, 0, 1], pose, strong, size, 1);
		if (read.kind !== 'vanishing') throw new Error('expected a vanishing point');
		for (const x of [-0.6, 0, 0.6]) {
			const ends = [
				[x, 0, -0.8],
				[x, 0, 0.8]
			] as const;
			const [near, far] = Math.cos((yaw * Math.PI) / 180) > 0 ? [ends[1], ends[0]] : ends;
			const [from, to] = extension(ends, read.at, pose, strong, size, 1);
			expect(to).toEqual(read.at);
			expect(from).toEqual(project(far, pose, strong, size, 1));
			const start = project(near, pose, strong, size, 1);
			const cross =
				(from[0] - start[0]) * (to[1] - start[1]) - (from[1] - start[1]) * (to[0] - start[0]);
			expect(cross / Math.hypot(to[0] - start[0], to[1] - start[1])).toBeCloseTo(0, 6);
		}
	});
});

describe('outline of an eyeball', () => {
	const size = { width: 1280, height: 800 };
	const centre = [0.375, -0.1614, 0.75] as const;

	it.each([{ kind: 'orthographic' }, { kind: 'perspective', fov: 50 }] as const)(
		'touches the ball and no part of it sticks out: $kind',
		(camera) => {
			for (const yaw of [-70, -35, 0, 35, 88]) {
				const pose = { yaw, up: -12, roll: 10 };
				const side = facingSide(pose);
				const {
					centre: at,
					radial,
					across,
					angle
				} = ballOutline(BALLS.eyeball!, pose, camera, size, 1);
				let most = 0;
				for (let i = 0; i < 60; i++)
					for (let j = 0; j < 120; j++) {
						const [a, b] = [((i + 0.5) / 60) * Math.PI, (j / 60) * Math.PI];
						const on = [
							side * centre[0] + 0.1875 * Math.sin(a) * Math.cos(b),
							centre[1] + 0.1875 * Math.cos(a),
							centre[2] + 0.1875 * Math.sin(a) * Math.sin(b)
						] as const;
						const [x, y] = project(on, pose, camera, size, 1);
						const [dx, dy] = [x - at[0], y - at[1]];
						const u = (dx * Math.cos(angle) + dy * Math.sin(angle)) / radial;
						const v = (-dx * Math.sin(angle) + dy * Math.cos(angle)) / across;
						most = Math.max(most, Math.hypot(u, v));
					}
				expect(most).toBeLessThan(1.001);
				expect(most).toBeGreaterThan(0.995);
			}
		}
	);
});

describe('size of the eyeball on the paper', () => {
	const size = { width: 1280, height: 800 };
	const flat = { kind: 'orthographic' } as const;

	it.each([0, 35, -35, 88])('is a quarter of three quarters of R at yaw %i', (yaw) => {
		const pose = { yaw, up: -12, roll: 0 };
		const sheet = paperLines(pose, flat, size, 1, neutral);
		const long = ([a, b]: readonly (readonly [number, number])[]) =>
			Math.hypot(b![0] - a![0], b![1] - a![1]);
		const { centre, radial } = ballOutline(BALLS.eyeball!, pose, flat, size, 1);
		expect(long(paperPath('ball-rule', sheet)!)).toBeCloseTo(sheet.circle.radius, 6);
		expect(long(paperPath('ball-parts', sheet)!)).toBeCloseTo(0.75 * sheet.circle.radius, 6);
		const [source, copy] = carryBars('carry-ball', sheet)!;
		expect(long(source!)).toBeCloseTo(long(paperPath('ball-parts', sheet)!) / 4, 6);
		expect(long(copy!)).toBeCloseTo(long(source!), 6);
		expect(long(copy!)).toBeCloseTo(radial, 6);
		expect(copy![0]).toEqual([expect.closeTo(centre[0], 6), expect.closeTo(centre[1], 6)]);
	});

	it.each([0, 35, 88])('gives the ball of the lids one part more than four, at yaw %i', (yaw) => {
		const pose = { yaw, up: -12, roll: 0 };
		const [from, to] = paperPath('lid-rule', paperLines(pose, flat, size, 1, neutral))!;
		const eyeball = ballOutline(BALLS.eyeball!, pose, flat, size, 1);
		const lids = ballOutline(BALLS['lid-ball']!, pose, flat, size, 1);
		const long = Math.hypot(to![0] - from![0], to![1] - from![1]);
		expect(long).toBeCloseTo(lids.radial, 6);
		expect((4 / 5) * long).toBeCloseTo(eyeball.radial, 6);
		expect(from![0]).toBeCloseTo(eyeball.centre[0], 6);
	});

	it('is not drawn with a lens, where the length on the paper would be wrong', () => {
		const sheet = paperLines(front, { kind: 'perspective', fov: 50 }, size, 1, neutral);
		for (const id of ['ball-rule', 'lid-rule']) expect(paperPath(id, sheet)).toBeUndefined();
		expect(carryBars('carry-ball', sheet)).toBeUndefined();
	});
});

describe('contour', () => {
	const ball = mesh(fieldOf('ball'), 0.05, [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2]);
	const pose = { yaw: 35, up: -12, roll: 10 };
	// the same ball, made in the frame of a body that the head turns and leans against
	const { toBody, toHead } = framesOf({ turn: 60, lean: 30, nod: 0 });
	const [cx, cy, cz] = toBody([0, 0, 0]);
	const onBody = mesh(
		([x, y, z]) => fieldOf('ball')([x - cx, y - cy, z - cz]),
		0.05,
		[cx - 1.2, cy - 1.2, cz - 1.2],
		[cx + 1.2, cy + 1.2, cz + 1.2],
		undefined,
		false
	);
	const eye50 = { kind: 'perspective', fov: 50 } as const;

	it.each([
		['flat', flat, false],
		['strong', eye50, false],
		['flat, in another frame', flat, true],
		['strong, in another frame', eye50, true]
	] as const)('runs all the way round the circle of the bare ball, %s', (_, camera, moved) => {
		const pairs = moved
			? contour(onBody, pose, camera, size, toBody)
			: contour(ball, pose, camera, size);
		const { centre, radius } = paperLines(pose, camera, size, 1).circle;
		const sectors = new Set<number>();
		expect(pairs.length % 6).toBe(0);
		for (let i = 0; i < pairs.length; i += 3) {
			const at: Vec3 = [pairs[i]!, pairs[i + 1]!, pairs[i + 2]!];
			const [x, y] = project(moved ? toHead(at) : at, pose, camera, size, 1);
			const [dx, dy] = [x - centre[0], y - centre[1]];
			expect(Math.abs(Math.hypot(dx, dy) - radius)).toBeLessThan(0.005 * radius);
			sectors.add(Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 35.99));
		}
		expect(sectors.size).toBe(36);
	});
});

describe('slide of the picture', () => {
	const pose = { yaw: 35, up: -12, roll: 20 };

	it('is so many pixels right and up, more when the drawing is larger', () => {
		// R is (600 / 2 / 1.35) * 0.8 = 177.78 pixels here
		const once = slideOf({ right: 0.5, up: 0.25 }, flat, size, 1);
		expect(once[0]).toBeCloseTo(88.889, 2);
		expect(once[1]).toBeCloseTo(-44.444, 2);
		expect(slideOf({ right: 0.5, up: 0.25 }, flat, size, 3)[0]).toBeCloseTo(266.667, 2);
	});

	it.each([
		['flat', flat],
		['mild', mild],
		['strong', { kind: 'perspective', fov: 60 } as const]
	])('keeps the same place of the head in the middle at every zoom: %s', (_, camera) => {
		const spot = [0.6, -0.4, 0] as const;
		const front = { yaw: 0, up: 0, roll: 0 };
		for (const zoom of [0.6, 1, 3]) {
			const [x, y] = project(spot, front, camera, size, zoom);
			const [right, down] = slideOf({ right: -0.6, up: 0.4 }, camera, size, zoom);
			expect([x + right, y + down].map(Math.round)).toEqual([400, 300]);
			expect(pixelsPerR(camera, size, zoom) * 0.6).toBeCloseTo(-right, 6);
		}
	});

	it('leaves a part of the head on the Stage however far it is moved', () => {
		const form = mesh(fieldOf('ears-inside'), 0.08, [-1.3, -2, -1.3], [1.3, 1.3, 1.6]);
		const corners = Array.from({ length: form.positions.length / 3 }, (_, i): Vec3 => {
			const [x, y, z] = form.positions.slice(3 * i, 3 * i + 3);
			return [x!, y!, z!];
		});
		const least: number[] = [];
		for (const camera of [flat, { kind: 'perspective', fov: 60 } as const])
			for (const seen of [front, { ...front, yaw: 90 }, { ...front, up: 90 }, pose])
				for (const stage of [size, { width: 360, height: 700 }])
					for (let turn = 0; turn < 16; turn++) {
						const angle = (turn * Math.PI) / 8;
						const shift = {
							right: MAX_SHIFT.head * Math.cos(angle),
							up: MAX_SHIFT.head * Math.sin(angle)
						};
						const [right, down] = slideOf(shift, camera, stage, 3);
						const xs = corners
							.map((corner) => project(corner, seen, camera, stage, 3))
							.map(([x, y]) => [x + right, y + down] as const)
							.filter(([x, y]) => x > 0 && x < stage.width && y > 0 && y < stage.height)
							.map(([x]) => x);
						least.push(Math.max(...xs) - Math.min(...xs));
					}
		expect(Math.min(...least)).toBeGreaterThan(40);
	});
});

describe('shift to a part of the head', () => {
	it.each([{ kind: 'orthographic' }, { kind: 'perspective', fov: 40 }] as const)(
		'brings the middle of its points to the middle of the Stage, $kind',
		(camera) => {
			const pose = { yaw: 35, up: -12, roll: 5 };
			const size = { width: 900, height: 700 };
			const points: Vec3[] = [
				[0.88, 0, -0.33],
				[0.78, -0.66, -0.08]
			];
			const [right, down] = slideOf(shiftTo(points, pose, camera), camera, size, 3);
			const [a, b] = points.map((point) => project(point, pose, camera, size, 3));
			expect((a![0] + b![0]) / 2 + right).toBeCloseTo(450, 6);
			expect((a![1] + b![1]) / 2 + down).toBeCloseTo(350, 6);
		}
	);
});
