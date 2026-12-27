import { expect, describe, it } from 'vitest';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { plainText, type Vec3 } from '#lib/guides/lesson.ts';
import {
	fieldOf,
	lesson,
	line,
	point,
	step,
	mix,
	ends,
	close,
	both
} from '#lib/guides/head/spec-helpers.ts';

describe('mouth', () => {
	const width = step('mouth-width');
	const mouth = step('mouth');
	const form = fieldOf('mouth');
	const level = -0.8819;

	it('joins the corners with a chord of the left-right family that the middle plane halves', () => {
		const chord = line('mouth-chord');
		expect(chord).toMatchObject({ kind: 'straight', family: 'left-right', parts: 2 });
		const dot = lesson.points.find((p) => p.id === 'mouth-corner')!;
		expect(close(chord.points![1]!, dot.wrap!, 0.006)).toBe(true);
		expect(close(chord.points![1]!, point('mouth-end'))).toBe(true);
		expect(close(chord.points![0]!, point('far-mouth-end'))).toBe(true);
	});

	it('gives the half width of the mouth on two equal bars, measured on the head', () => {
		for (const [id, side] of both('mouth-bar')) {
			expect(line(id)).toMatchObject({ family: 'left-right' });
			expect(ends(line(id))[0]).toBeCloseTo(side * 0.2838, 3);
			expect(width.show[id]).toBe('bold');
		}
		expect(plainText(width.caption)).toContain('0.28 R');
		expect(line('far-mouth-bar').tag).toBe('0.28 R');
		expect(width.numbers.map((n) => n.ref)).toEqual(['far-mouth-bar']);
	});

	it('takes the lip heights from the gap between the nose base and the chin in six', () => {
		const heights = line('lip-heights');
		expect(heights).toMatchObject({ family: 'up-down', parts: 6, facing: true });
		const numbered = resolveHead(NEUTRAL)
			.records.lines.filter((l) => /^\d$/.test(l.tag ?? ''))
			.map((l) => l.id);
		expect(numbered).toEqual(['upper-lip-level', 'lower-lip-level']);
		for (const { slug, show } of lesson.steps)
			if (slug !== 'mouth') for (const id of numbered) expect(show[id]).toBeUndefined();
		const [top, bottom] = heights.points!;
		const mark = (n: number) => top![1] + (n / 6) * (bottom![1] - top![1]);
		expect(mark(2)).toBeCloseTo(level, 3);
		const ys = (id: string) => line(id).points!.map((p) => p[1]);
		expect(Math.max(...ys('upper-lip-edge'))).toBeCloseTo(mark(1), 3);
		expect(Math.min(...ys('lower-lip-edge'))).toBeCloseTo(mark(3), 3);
		const upper = line('upper-lip-edge').points!;
		expect(upper[(upper.length - 1) / 2]![1]).toBeLessThan(mark(1) - 0.01);
	});

	it('draws marks first, then lines on lips that stand out from the face', () => {
		const order = mouth.drawIn.flat();
		expect(order.indexOf('mouth-end')).toBeLessThan(order.indexOf('mouth-line'));
		expect(order.indexOf('lip-heights')).toBeLessThan(order.indexOf('upper-lip-edge'));
		for (const id of ['mouth-line', 'upper-lip-edge', 'lower-lip-edge']) {
			expect(line(id).kind).toBe('curve');
			for (const p of line(id).points!) expect(Math.abs(form(p))).toBeLessThan(0.02);
			for (const [end, corner] of [
				[0, 'far-mouth-end'],
				[-1, 'mouth-end']
			] as const)
				expect(close(line(id).points!.at(end)!, point(corner), 0.03)).toBe(true);
		}
		for (const y of [level + 0.05, level - 0.055]) expect(form([0, y, 1.095])).toBeLessThan(0);
		expect(form([0, level - 0.25, 1.01])).toBeGreaterThan(0);
	});
});

describe('lip heights with the head tipped', () => {
	const paper = (p: Vec3, yaw: number, up: number) => {
		const [y, u] = [(yaw * Math.PI) / 180, (up * Math.PI) / 180];
		const deep = p[2] * Math.cos(y) - p[0] * Math.sin(y);
		return [p[0] * Math.cos(y) + p[2] * Math.sin(y), p[1] * Math.cos(u) + deep * Math.sin(u)];
	};
	const apart = (a: readonly number[], b: readonly number[]) =>
		Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
	const [top, foot] = line('lip-heights').points!;

	it.each([
		[0, 0],
		[35, 30],
		[35, -30],
		[-60, 25]
	])('keeps the marks and curves at the lips at yaw %i, up %i', (yaw, up) => {
		for (const [level, lip, n] of [
			['upper-lip-level', 'upper-lip-edge', 1],
			['lower-lip-level', 'lower-lip-edge', 3]
		] as const) {
			const round = line(level).points!;
			const mark = paper(mix(top!, foot!, n / 6), yaw, up);
			expect(apart(paper(round[(round.length - 1) / 2]!, yaw, up), mark)).toBeLessThan(0.04);
			const gaps = line(lip).points!.map((p) =>
				Math.min(...round.map((q) => apart(paper(p, yaw, up), paper(q, yaw, up))))
			);
			expect(Math.min(...gaps)).toBeLessThan(0.005);
		}
	});

	it('carries the heights forward from the chin', () => {
		expect(line('lip-carry')).toMatchObject({ family: 'front-back' });
		expect(line('lip-carry').points).toEqual([point('chin-point'), foot]);
	});
});

describe('mouth depth', () => {
	const depth = step('mouth-depth');
	const mouthStep = step('mouth');
	const firstThird = (id: string) => mix(line(id).points![0]!, line(id).points![1]!, 1 / 3);

	it('takes the front of the mouth from the first third of the length of the nose', () => {
		expect(line('nose-out-thirds')).toMatchObject({ family: 'front-back', parts: 3 });
		expect(mouthStep.show['mouth-bend']).toBe('faint');
		expect(line('nose-out-thirds').points).toEqual([point('nose-base'), point('nose-tip')]);
		expect(line('mouth-drop')).toMatchObject({ family: 'up-down' });
		expect(close(line('mouth-drop').points![0]!, firstThird('nose-out-thirds'))).toBe(true);
		expect(close(line('mouth-drop').points![1]!, point('mouth-front'))).toBe(true);
	});

	it('bends from corner to corner through the front mark, on the form', () => {
		const bend = line('mouth-bend').points!;
		expect(close(bend[0]!, point('far-mouth-end'), 0.03)).toBe(true);
		expect(close(bend.at(-1)!, point('mouth-end'), 0.03)).toBe(true);
		expect(close(bend[(bend.length - 1) / 2]!, point('mouth-front'), 0.02)).toBe(true);
		for (const p of bend) expect(Math.abs(fieldOf(depth.form)(p))).toBeLessThan(0.02);
	});

	it('gives lips that stand out, the upper one in front of the lower one and behind the nose', () => {
		const front = (y: number) => surfaceDistance(fieldOf('mouth'), [0, y, 0], [0, 0, 1]);
		const [upper, lower, chin] = [front(-0.83), front(-0.935), front(-1.2)];
		expect(upper).toBeGreaterThan(lower + 0.005);
		expect(lower).toBeGreaterThan(chin + 0.1);
		expect(upper).toBeLessThan(point('nose-tip')[2] - 0.05);
	});
});
