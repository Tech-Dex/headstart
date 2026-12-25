import { expect, describe, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import {
	fieldOf,
	line,
	point,
	step,
	mix,
	close,
	both,
	neutral
} from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

describe('inside of the ear', () => {
	const inside = step('ear-inside');
	const [top, foot] = line('ear-heights').points!;
	const mark = (n: number) => top![1] + (n / 6) * (foot![1] - top![1]);
	const ends6 = (id: string) => [line(id).points![0]!, line(id).points!.at(-1)!] as const;

	it('puts the parts at the marks that the caption names', () => {
		expect(line('ear-heights')).toMatchObject({ family: 'up-down', parts: 6 });
		expect(top).toEqual(point('slice-centre'));
		expect(foot![1]).toBeCloseTo(-0.6614, 3);
		expect(ends6('ear-ridge')[0][1]).toBeCloseTo(mark(4), 2);
		expect(ends6('ear-ridge-arm')[0][1]).toBeCloseTo(mark(2), 2);
		expect(Math.abs(ends6('ear-root')[1][1] - mark(3))).toBeLessThan(0.02);
		const flap = line('ear-flap').points!;
		expect(Math.max(...flap.map((p) => p[1]))).toBeCloseTo(mark(3), 2);
		expect(Math.min(...flap.map((p) => p[1]))).toBeGreaterThan(mark(4));
	});

	it('draws each part on the form', () => {
		for (const name of ['ear-ridge', 'ear-ridge-arm', 'ear-root', 'ear-flap'])
			for (const [id] of both(name))
				for (const p of line(id).points!)
					expect(Math.abs(fieldOf(inside.form)(p)), id).toBeLessThan(0.02);
	});

	it('makes the bowl deeper than the ridge beside it', () => {
		const form = fieldOf(inside.form);
		const ridge = line('ear-ridge').points![6]!;
		expect(form(mix(ridge, [ridge[0] - 0.03, ridge[1], ridge[2]], 1))).toBeLessThan(0);
		expect(form([ridge[0] - 0.045, -0.36, ridge[2] + 0.075])).toBeGreaterThan(0);
	});
});

describe('ears', () => {
	const ears = step('ears');
	const form = fieldOf('ears');

	it('finds the back corner of the ear from E and the front-back line through S', () => {
		const [out, wide] = [line('ear-out'), line('ear-wide')];
		expect(out).toMatchObject({ family: 'left-right', parts: 2 });
		expect(wide).toMatchObject({ family: 'front-back', parts: 2 });
		expect(out.points).toEqual([point('slice-centre'), point('ear-point')]);
		expect(wide.points![0]).toEqual(point('slice-centre'));
		expect(close(wide.points![1]!, line('slice-front-back').points![0]!)).toBe(true);
		const middle = (id: string) => mix(line(id).points![0]!, line(id).points![1]!, 0.5);
		for (const [carry, from, family] of [
			['ear-carry-back', 'ear-out', 'front-back'],
			['ear-carry-out', 'ear-wide', 'left-right']
		] as const) {
			expect(line(carry)).toMatchObject({ family });
			expect(close(line(carry).points![0]!, middle(from))).toBe(true);
			expect(close(line(carry).points![1]!, point('ear-corner'))).toBe(true);
		}
		for (const id of ['ear-point', 'far-ear-point', 'slice-centre', 'far-slice-centre'])
			expect(ears.show[id]).toBe('normal');
	});

	it('draws each ear from the brow line to the nose base, on the form', () => {
		for (const [id, side] of both('ear')) {
			const points = line(id).points!;
			const range = (axis: 0 | 1 | 2) => {
				const all = points.map((p) => (axis ? p[axis] : side * p[0]));
				return [Math.min(...all), Math.max(...all)] as const;
			};
			expect(Math.abs(range(1)[1])).toBeLessThan(0.01);
			expect(Math.abs(range(1)[0] + 0.6614)).toBeLessThan(0.01);
			expect(Math.abs(range(2)[0] + 0.3307)).toBeLessThan(0.01);
			expect(Math.abs(range(2)[1])).toBeLessThan(0.01);
			expect(Math.abs(range(0)[1] - 0.875)).toBeLessThan(0.01);
			for (const p of points) expect(Math.abs(form(p))).toBeLessThan(0.02);
		}
		const [top, foot] = line('ear-back').points!;
		expect(line('ear-back')).toMatchObject({ family: 'up-down' });
		expect(top).toEqual(point('ear-corner'));
		expect(foot![1]).toBeCloseTo(-0.6614, 3);
	});

	it('marks the back corner on the side of the lines that find it', () => {
		expect([...ears.nearOnly].sort()).toEqual(['ear-corner', 'far-ear-corner']);
	});

	it('stands free of the head behind the rim, a broad strip inside it and the lobe', () => {
		for (const name of ['ears', 'ears-inside']) {
			const ear = fieldOf(name);
			for (const [back, down, inEar, inGap] of [
				[0.31, 0.2, -0.02, -0.085],
				[0.26, 0.3, -0.045, -0.08],
				[0.15, 0.56, -0.015, -0.045],
				[0.1, 0.64, -0.015, -0.045]
			] as const) {
				expect(ear(neutral.onEar(back, down, inEar)), `${name} ${back}`).toBeLessThan(0);
				expect(ear(neutral.onEar(back, down, inGap)), `${name} ${back}`).toBeGreaterThan(0);
			}
			// under the floor of the bowl
			expect(ear(neutral.onEar(0.13, 0.3, -0.085)), name).toBeLessThan(0);
		}
	});

	it.each([-0.5, 0, 0.5])('leaves the head behind the ear as it is: ears out %d', (earsOut) => {
		const head = headOf({ ...NEUTRAL, earsOut });
		for (const name of ['ears', 'ears-inside'])
			for (const y of [-0.1, -0.3, -0.5])
				for (const z of [-0.3, -0.36, -0.42]) {
					const p: Vec3 = [0.72, y, z];
					expect(head.fieldOf(name)(p), name).toBeCloseTo(head.fieldOf('mouth')(p), 3);
				}
	});

	it.each([-0.5, 0, 0.5])(
		'adds the inside and leaves the back as it is: ears out %d',
		(earsOut) => {
			const { fieldOf, onEar, EAR_TALL } = headOf({ ...NEUTRAL, earsOut });
			const [plain, inside] = [fieldOf('ears'), fieldOf('ears-inside')];
			for (let back = 0; back < 0.36; back += 0.02)
				for (let down = 0; down < EAR_TALL; down += 0.02)
					for (let deep = 0.1; deep < 0.3; deep += 0.01) {
						const p = onEar(back, down, -deep);
						if (Math.abs(plain(p)) > 0.004)
							expect(inside(p) < 0, `${back} ${down} ${deep}`).toBe(plain(p) < 0);
					}
		}
	);

	it('leaves a gap behind the ear and joins it to the head in front', () => {
		for (const side of [1, -1]) {
			expect(form([side * 0.835, -0.18, -0.28])).toBeLessThan(0);
			expect(form([side * 0.765, -0.18, -0.32])).toBeGreaterThan(0);
			expect(form([side * 0.75, -0.18, -0.05])).toBeLessThan(0);
		}
	});
});
