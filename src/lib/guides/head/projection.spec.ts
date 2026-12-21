import { describe, expect, it } from 'vitest';
import { browEnds, facingSide, paperLines, project, readout } from '#lib/guides/head/projection.ts';

const size = { width: 800, height: 600 };
const front = { yaw: 0, up: 0, roll: 0 };

describe('projection readout', () => {
	it('says parallel on screen for every family under an orthographic camera', () => {
		expect(readout([0, 0, 1], front, { kind: 'orthographic' }, size, 1)).toEqual({
			kind: 'parallel-on-screen'
		});
	});

	it('gives an on-screen vanishing point for a family toward the viewer under a strong lens', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		const turned = readout([0, 0, 1], { yaw: 30, up: 0, roll: 0 }, wide, size, 1);
		if (turned.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(turned.at[0]).toBeCloseTo(226.795, 2);
		expect(turned.at[1]).toBeCloseTo(300, 6);

		const tipped = readout([0, 0, 1], { yaw: 0, up: 30, roll: 0 }, wide, size, 1);
		if (tipped.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(tipped.at[0]).toBeCloseTo(400, 6);
		expect(tipped.at[1]).toBeCloseTo(473.205, 2);
	});

	it('says parallel on screen for a family square to the view axis', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		expect(readout([1, 0, 0], front, wide, size, 1)).toEqual({ kind: 'parallel-on-screen' });
		expect(readout([0, 1, 0], front, wide, size, 1)).toEqual({ kind: 'parallel-on-screen' });
		expect(readout([1, 0, 0], { yaw: 1, up: 0, roll: 0 }, wide, size, 1)).toEqual({
			kind: 'parallel-on-screen'
		});
	});

	it('draws the line at 2.5 Stage widths from the Stage centre', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		const inside = readout([1990 / 300, 0, -1], front, wide, size, 1);
		if (inside.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(inside.at[0]).toBeCloseTo(2390, 6);
		expect(inside.at[1]).toBeCloseTo(300, 6);
		expect(readout([2010 / 300, 0, -1], front, wide, size, 1)).toEqual({
			kind: 'parallel-on-screen'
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
			const ends = browEnds(pose, flat, size, 1);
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
			const ends = browEnds(pose, mild, size, 1);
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
		expect(browEnds({ yaw: 0, up: -85, roll: 0 }, mild, size, 1)).toBeUndefined();
		expect(browEnds({ yaw: 0, up: -85, roll: 0 }, flat, size, 1)).toBeDefined();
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
