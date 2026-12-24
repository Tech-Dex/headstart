import { expect, describe, it } from 'vitest';
import type { Vec3 } from '#lib/guides/lesson.ts';
import {
	fieldOf,
	BALLS,
	lesson,
	line,
	point,
	step,
	distanceToPolyline,
	close,
	both
} from '#lib/guides/head/spec-helpers.ts';

describe('eyeballs', () => {
	const corners = step('corner-line');
	const eyeballs = step('eyeballs');

	it('finds the depth of the eyes from R and rules one straight line through all four corners', () => {
		expect(line('eye-quarters')).toMatchObject({ family: 'front-back', parts: 4 });
		expect(line('eye-quarters').points).toEqual(line('radius-to-f').points);
		expect(line('eye-drop')).toMatchObject({ family: 'up-down' });
		expect(line('eye-drop').points![0]).toEqual([0, 0, 0.75]);
		const chord = line('eye-chord');
		expect(chord).toMatchObject({ kind: 'straight', family: 'left-right' });
		// the simple Lesson finds the same corners as three equal parts
		expect(line('eye-thirds')).toMatchObject({ family: 'left-right', parts: 3 });
		expect(line('eye-thirds').points).toEqual(chord.points);
		expect(distanceToPolyline(line('eye-drop').points![1]!, chord.points!)).toBeLessThan(1e-6);
	});

	it('carries the 25, 50 and 75% of the eye rule onto the corner line, along lines that are drawn', () => {
		for (const [mark, dot, label, x] of [
			['inner-mark-back', 'eye-inner', '25%', 0.1875],
			['middle-mark-back', 'eye-pupil', '50%', 0.375],
			['outer-mark-back', 'eye-outer', '75%', 0.5625]
		] as const)
			for (const [id, side] of both(mark)) {
				const record = lesson.points.find((p) => p.id === id)!;
				expect(record.label).toBe(label);
				expect(record.at[0]).toBeCloseTo(side * x, 6);
				expect(distanceToPolyline(record.at, line('eye-chord').points!)).toBeLessThan(1e-6);
				if (side === 1)
					expect(distanceToPolyline(record.at, line(`${dot}-forward`).points!)).toBeLessThan(1e-6);
				expect(corners.show[id]).toBe('bold');
				for (const shown of [dot, `far-${dot}`]) expect(corners.show[shown]).toBe('faint');
				for (const shown of [`${dot}-forward`, 'eye-half', 'eye-rule'])
					expect(corners.show[shown]).toBe('normal');
			}
		for (const id of ['nose-rule', 'nose-half', 'nose-wing', 'far-nose-wing'])
			expect(corners.show[id]).toBe('normal');
	});

	it('takes the size of the ball from R before it draws the ball', () => {
		const order = eyeballs.drawIn.flat();
		const steps = ['ball-rule', 'ball-parts', 'carry-ball', 'eyeball'];
		expect(order.filter((id) => steps.includes(id))).toEqual(steps);
		for (const id of ['ball-rule', 'ball-parts']) expect(line(id).parts).toBe(4);
		expect(eyeballs.numbers.map(({ id }) => id)).toContain('eyeball-radius');
	});
});

describe('eye hollows', () => {
	const form = fieldOf('eyes');

	it('finds the top of the eye heights line across and forward from the third mark on the radius to F', () => {
		const [across, forward] = [line('heights-across'), line('heights-forward')];
		expect(across).toMatchObject({ family: 'left-right' });
		expect(forward).toMatchObject({ family: 'front-back' });
		expect(across.points![0]).toEqual(line('eye-drop').points![0]);
		expect(across.points![1]![0]).toBe(point('middle-mark-back')[0]);
		expect(forward.points![0]).toEqual(across.points![1]);
		expect(forward.points![1]).toEqual(line('eye-heights').points![0]);
		for (const id of ['eye-quarters', 'eye-drop', 'eyeball', 'pupil'])
			expect(step('eye-heights').show).toHaveProperty(id);
	});

	it('has the front of the ball where the 50% line reaches the face, almost exactly', () => {
		expect(close(line('eye-pupil-forward').points![1]!, point('pupil'), 0.01)).toBe(true);
	});

	it('draws the edge of the hollow through four marks taken from lines on the Stage', () => {
		const rim = line('hollow-rim').points!;
		const flat = (p: Vec3): Vec3 => [p[0], p[1], 0];
		const outline = rim.map(flat);
		const [top, bottom] = line('eye-heights').points!;
		const order = step('eye-heights').drawIn.flat();
		const halving = ['eye-heights', 'heights-halves', 'heights-quarters', 'heights-eighths'];
		expect(order.filter((id) => halving.includes(id))).toEqual(halving);
		expect(halving.slice(1).map((id) => line(id).parts)).toEqual([2, 4, 8]);
		for (const id of halving) {
			// one line with more marks, so only the first is listed as a parallel
			expect(line(id).family).toBe(id === 'eye-heights' ? 'up-down' : undefined);
			expect(line(id).points).toEqual(line('eye-heights').points);
		}
		expect(top![1]).toBe(0);
		expect((top![1] + bottom![1]) / 2).toBeCloseTo(point('pupil')[1], 6);
		expect(distanceToPolyline([0.375, bottom![1] / 8, 0], outline)).toBeLessThan(0.002);
		expect(distanceToPolyline([0.375, bottom![1], 0], outline)).toBeLessThan(0.002);
		for (const [id, x] of [
			['hollow-in', 0.09375],
			['hollow-out', 0.65625]
		] as const) {
			const [a, b] = line(id).points!;
			expect(line(id)).toMatchObject({ family: 'left-right', parts: 2 });
			expect((a![0] + b![0]) / 2).toBeCloseTo(x, 6);
			for (const end of [a!, b!])
				expect(distanceToPolyline(end, line('eye-half').points!)).toBeLessThan(1e-6);
			const forward = line(`${id}-forward`);
			expect(forward).toMatchObject({ family: 'front-back' });
			expect(forward.points![0]![0]).toBeCloseTo(x, 6);
			expect(distanceToPolyline(forward.points![1]!, rim)).toBeLessThan(0.006);
		}
	});

	it('cuts straight back from the edge to the corner line', () => {
		const [front, back] = line('hollow-depth').points!;
		expect(line('hollow-depth')).toMatchObject({ family: 'front-back' });
		expect(distanceToPolyline(front!, line('hollow-rim').points!)).toBeLessThan(0.006);
		expect(distanceToPolyline(back!, line('eye-chord').points!)).toBeLessThan(1e-6);
		expect(form([0.14, back![1], back![2] + 0.02])).toBeGreaterThan(0);
		expect(form([0.14, back![1], back![2] - 0.02])).toBeLessThan(0);
	});
});

describe('eyelids', () => {
	const eyes = step('eyelids');
	const form = fieldOf('eyes');

	it('puts the corners at the marks on the corner line, on the surface', () => {
		for (const name of ['inner', 'outer'])
			for (const [id] of both(`${name}-corner`)) {
				expect(point(id)).toEqual(point(id.replace('corner', 'mark-back')));
				expect(Math.abs(fieldOf('lids')(point(id)))).toBeLessThan(0.005);
			}
	});

	it('puts the pupil at the front of the ball, almost at the pupil dot of the eye rule', () => {
		const dot = lesson.points.find((p) => p.id === 'eye-pupil')!.wrap!;
		expect(close(dot, point('pupil'), 0.01)).toBe(true);
		expect(Math.abs(form(point('pupil')))).toBeLessThan(0.005);
	});

	it('takes the lid heights from the gap between the brow line and the eye rule', () => {
		const heights = line('eye-heights');
		expect(heights).toMatchObject({ family: 'up-down' });
		const [top, bottom] = heights.points!;
		expect(top![1]).toBe(0);
		const mark = (n: number) => top![1] + (n / 8) * (bottom![1] - top![1]);
		expect(mark(4)).toBeCloseTo(point('pupil')[1], 6);
		for (const [lid, n] of [
			['upper-lid', 2],
			['lower-lid', 5]
		] as const)
			for (const [id, side] of both(lid)) {
				const points = line(id).points!;
				const peak = points[(points.length - 1) / 2]!;
				expect(peak[0]).toBeCloseTo(side * 0.375, 6);
				expect(Math.abs(peak[1] - mark(n))).toBeLessThan(0.008);
			}
	});

	it('draws the inner edge on the eyeball and the outer edge one part further from its middle', () => {
		const middle = point('middle-mark-back');
		const part = BALLS.eyeball!.radius / 4;
		const out = (p: Vec3, side: number) =>
			Math.hypot(p[0] - side * middle[0], p[1] - middle[1], p[2] - middle[2]);
		for (const lid of ['upper-lid', 'lower-lid'])
			for (const [id, side] of both(lid)) {
				const inner = line(id).points!;
				const outer = line(`${id}-front`).points!;
				const prefix = side === 1 ? '' : 'far-';
				expect(close(inner[0]!, point(`${prefix}inner-corner`), 0.016)).toBe(true);
				expect(close(inner.at(-1)!, point(`${prefix}outer-corner`), 0.016)).toBe(true);
				inner.forEach((p, i) => {
					expect(Math.abs(form(p))).toBeLessThan(0.016);
					expect(Math.abs(fieldOf('lids')(outer[i]!))).toBeLessThan(0.006);
					expect(Math.abs(out(outer[i]!, side) - out(p, side) - part)).toBeLessThan(0.016);
				});
				expect(line(`${id}-front`).band).toEqual(inner);
			}
		const order = eyes.drawIn.flat();
		expect(eyes.show['eye-heights']).toBe('normal');
		expect(order.indexOf('outer-corner')).toBeLessThan(order.indexOf('upper-lid'));
		expect(step('lid-thickness').show['upper-lid']).toBe('normal');
		expect(step('lid-thickness').drawIn.flat()).toContain('upper-lid-front');
	});

	it('measures the thickness on the radius of the ball before it draws the bigger ball', () => {
		const { drawIn, show } = step('lid-thickness');
		expect(drawIn.slice(0, 2)).toEqual(['lid-rule', 'lid-ball']);
		expect(line('lid-rule').parts).toBe(5);
		expect(show).toHaveProperty('eyeball');
	});
});
