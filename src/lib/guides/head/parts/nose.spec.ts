import { expect, describe, it } from 'vitest';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { plainText, type Vec3 } from '#lib/guides/lesson.ts';
import {
	fieldOf,
	BALLS,
	line,
	point,
	step,
	sub,
	ends,
	distanceToPolyline,
	close,
	both
} from '#lib/guides/head/spec-helpers.ts';

describe('nose', () => {
	const nose = step('nose');

	it('starts the nose where the eye rule crosses the line down from F', () => {
		const root = point('nose-root');
		expect(distanceToPolyline(root, line('face-drop').points!)).toBeLessThan(1e-6);
		expect(distanceToPolyline(root, line('eye-rule').wrap!)).toBeLessThan(0.006);
		for (const id of ['eye-rule', 'face-drop']) expect(nose.show).toHaveProperty(id);
	});

	it('sticks out a quarter of R from the nose base, marked on R and carried down to it', () => {
		const [quarter, depth, out] = [line('r-quarter'), line('nose-depth'), line('nose-out')];
		for (const l of [quarter, depth, out]) expect(l.family).toBe('front-back');
		for (const l of [quarter, out]) {
			expect(l.tag).toBe('¼ R');
			expect(Math.hypot(...ends(l))).toBeCloseTo(0.25, 6);
		}
		expect(depth.parts).toBe(4);
		expect(Math.hypot(...ends(depth))).toBeCloseTo(1, 6);
		expect(depth.points![1]).toEqual(point('nose-base'));
		expect(out.points).toEqual([point('nose-base'), point('nose-tip')]);
		expect(distanceToPolyline(point('nose-base'), line('face-drop').points!)).toBeLessThan(1e-6);
		expect(plainText(nose.caption)).toContain('0.25 R');
		expect(nose.numbers.map((n) => n.ref)).toEqual(['nose-out']);
	});

	it('rules the nose base from wing to wing, through the wing dots', () => {
		const base = line('wing-chord');
		expect(base).toMatchObject({ kind: 'straight', family: 'left-right' });
		const wing = point('wing');
		expect(close(base.points![1]!, wing)).toBe(true);
		expect(close(base.points![0]!, [-wing[0], wing[1], wing[2]])).toBe(true);
		expect(nose.show).toHaveProperty('wing');
	});

	it('joins root, tip and wings with straight edges that belong to no family', () => {
		const wing = line('wing-chord').points![1]!;
		for (const [id, from, to] of [
			['bridge', point('nose-root'), point('nose-tip')],
			['nose-side', point('nose-root'), wing],
			['nose-edge', point('nose-tip'), wing]
		] as const) {
			expect(line(id).kind).toBe('straight');
			expect(close(line(id).points![0]!, from, 0.02)).toBe(true);
			expect(close(line(id).points![1]!, to, 0.02)).toBe(true);
			expect(line(id)).not.toHaveProperty('family');
			expect(nose.show[id]).toBe('bold');
		}
		const order = nose.drawIn.flat();
		expect(order.indexOf('nose-tip')).toBeLessThan(order.indexOf('bridge'));
	});
});

describe('nose shape', () => {
	const shape = step('nose-shape');
	const form = fieldOf('nose-shape');

	it('fits the ball of the tip between the base and the tip, on the underside', () => {
		const { centre, radius } = BALLS['tip-ball']!;
		expect(centre[2] - radius).toBeCloseTo(point('nose-base')[2], 6);
		expect(centre[2] + radius).toBeCloseTo(point('nose-tip')[2], 6);
		expect(centre[1] - radius).toBeCloseTo(point('nose-tip')[1], 6);
	});

	it('shows the marks that the balls are fitted to', () => {
		for (const id of ['nose-base', 'nose-tip', 'wing', 'far-wing'])
			expect(shape.show[id]).toBe('normal');
	});

	it('gives each wing a ball half as big that reaches out to the wing mark', () => {
		for (const [id, side] of both('wing-ball')) {
			const { centre, radius } = BALLS[id]!;
			expect(radius).toBeCloseTo(BALLS['tip-ball']!.radius / 2, 6);
			expect(side * centre[0] + radius).toBeCloseTo(point('wing')[0], 6);
			expect(centre[1] - radius).toBeCloseTo(point('wing')[1], 6);
		}
	});

	it('draws the balls first and then soft curves on the rounded nose', () => {
		const order = shape.drawIn.flat();
		expect(order.indexOf('far-wing-ball')).toBeLessThan(order.indexOf('bridge-curve'));
		for (const id of ['tip-curve', 'bridge-top', 'bridge-curve', 'wing-curve'])
			for (const p of line(id).points!) expect(Math.abs(form(p))).toBeLessThan(0.02);
	});

	it('brings one soft line down the middle, from the root to the front of the tip, before the sides', () => {
		const points = line('bridge-top').points!;
		for (const p of points) expect(p[0]).toBe(0);
		expect(close(points[0]!, point('nose-root'), 0.05)).toBe(true);
		expect(
			close(points.at(-1)!, [0, BALLS['tip-ball']!.centre[1], point('nose-tip')[2]], 0.02)
		).toBe(true);
		const order = shape.drawIn.flat();
		expect(order.indexOf('far-wing-ball')).toBeLessThan(order.indexOf('bridge-top'));
		expect(order.indexOf('bridge-top')).toBeLessThan(order.indexOf('bridge-curve'));
	});

	it('keeps every curve of a wing at its ball and leaves the wedge out of the Free view', () => {
		const { centre, radius } = BALLS['wing-ball']!;
		for (const p of line('wing-curve').points!)
			expect(Math.hypot(...sub(p, centre))).toBeLessThan(2 * radius);
		for (const id of ['bridge', 'wing-chord', 'nose-side', 'far-nose-edge'])
			expect(resolveHead(NEUTRAL).free.show).not.toHaveProperty(id);
	});

	it('cuts a nostril inside each drawn oval', () => {
		const rim = line('nostril').points!;
		const middle = [0, 1, 2].map(
			(i) => rim.slice(1).reduce((all, p) => all + p[i]!, 0) / (rim.length - 1)
		) as unknown as Vec3;
		expect(form([middle[0], middle[1] + 0.015, middle[2]])).toBeGreaterThan(0);
	});

	it('says that this is one nose and not a rule', () => {
		expect(plainText(shape.caption)).toMatch(/one simple nose, not a rule/);
		expect(shape.proportionNote).toBe(true);
	});
});
