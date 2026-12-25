import { expect, describe, it } from 'vitest';
import { highlightOf } from '#lib/guides/highlight.ts';
import {
	lesson,
	line,
	point,
	step,
	ends,
	distanceToPolyline
} from '#lib/guides/head/spec-helpers.ts';

describe('side slices', () => {
	const centre = step('slice-centre');
	const longAxis = step('slice-long-axis');
	const shortAxis = step('slice-short-axis');
	const slices = step('side-slices');

	it('puts S and S′ three quarters of the way to E and E′', () => {
		expect(point('slice-centre')).toEqual([0.75, 0, 0]);
		expect(point('far-slice-centre')).toEqual([-0.75, 0, 0]);
		expect(centre.caption).toContain('0.75 R');
		expect(line('ear-quarters')).toMatchObject({ parts: 4, facing: true });
	});

	it('gives the size of the slice with R and h each in three parts', () => {
		expect(longAxis.caption).toContain('0.66 R');
		for (const id of ['radius-thirds', 'h'])
			expect(line(id)).toMatchObject({ kind: 'paper', parts: 3 });
	});

	it('draws the axes of the ellipse before the ellipse', () => {
		const drawn = [centre, longAxis, shortAxis, slices].flatMap(({ drawIn }) => drawIn);
		const order = (id: string) => drawn.findIndex((item) => [item].flat().includes(id));
		expect(slices.drawIn).toContainEqual(['side-slice', 'far-side-slice']);
		const expected = [
			'ear-quarters',
			'radius-thirds',
			'carry-r',
			'slice-major',
			'h',
			'carry-h',
			'slice-minor',
			'side-slice'
		];
		expect(expected.map(order)).toEqual(expected.map(order).toSorted((a, b) => a - b));
		expect(order('ear-quarters')).toBe(0);
		for (const id of ['slice-major', 'slice-minor']) expect(slices.show).toHaveProperty(id);
		// the ball is cut only where the Step draws the edge of the cut
		expect([centre, longAxis, shortAxis].map(({ form }) => form)).toEqual(['ball', 'ball', 'ball']);
	});

	it('draws both slices on the ball, with their straight axes from edge to edge', () => {
		for (const id of ['side-slice', 'far-side-slice']) {
			const slice = line(id);
			expect(slice.kind).toBe('curve');
			for (const p of slice.points!) expect(Math.hypot(...p)).toBeCloseTo(1, 6);
		}
		for (const [id, on, family] of [
			['slice-up-down', 'side-slice', 'up-down'],
			['slice-front-back', 'side-slice', 'front-back'],
			['far-slice-up-down', 'far-side-slice', 'up-down'],
			['far-slice-front-back', 'far-side-slice', 'front-back']
		] as const) {
			expect(line(id).family).toBe(family);
			for (const end of line(id).points!)
				expect(distanceToPolyline(end, line(on).points!)).toBeLessThan(1e-3);
		}
	});
});

describe('levels', () => {
	const levels = step('levels');
	const tick = (id: string) => lesson.points.find((p) => p.id === id)!;
	const TICKS = ['tick-top', 'tick-hairline', 'tick-brow', 'tick-nose', 'tick-chin'];

	it('runs the proportion line from the top of the ball to the chin, parallel to the up-down axis', () => {
		const rule = line('proportion-line');
		expect(rule).toMatchObject({ kind: 'straight', family: 'up-down', beside: true });
		const heights = rule.points!.map(([, y]) => y).sort((a, b) => a - b);
		expect(heights[0]).toBeCloseTo(-1.323, 3);
		expect(heights[1]).toBe(1);
	});

	it('puts a tick on it at the height of each level', () => {
		for (const [id, ring] of [
			['tick-hairline', 'hairline'],
			['tick-brow', 'brow-line'],
			['tick-nose', 'nose-level'],
			['tick-chin', 'chin-level']
		] as const) {
			expect(line(ring).kind).toBe('curve');
			for (const [, y] of line(ring).points!) expect(y).toBeCloseTo(tick(id).at[1], 6);
		}
		for (const id of TICKS)
			expect(distanceToPolyline(tick(id).at, line('proportion-line').points!)).toBeLessThan(1e-6);
	});

	it('takes the hairline and the nose base through the ends of both slices', () => {
		for (const [ring, end] of [
			['hairline', 1],
			['nose-level', 0]
		] as const)
			for (const id of ['slice-up-down', 'far-slice-up-down'])
				expect(distanceToPolyline(line(id).points![end]!, line(ring).points!)).toBeLessThan(1e-3);
	});

	it('makes the three gaps of the face equal and says how long they are', () => {
		const length = (id: string) => Math.hypot(...ends(line(id)));
		for (const id of ['gap-brow', 'gap-nose', 'gap-chin']) expect(length(id)).toBeCloseTo(0.661, 3);
		expect(length('gap-hairline')).toBeCloseTo(0.339, 3);
		expect(line('gap-hairline').tag).toBe('0.34 R');
		expect(line('gap-nose').tag).toBe('0.66 R');
		expect(levels.caption).toContain('0.66 R');
	});

	it('carries the up-down axis on down to the middle of the chin ring', () => {
		const [from, to] = line('up-down-drop').points!;
		expect(from).toEqual(line('up-down-axis').points![0]);
		expect(to![1]).toBeCloseTo(tick('tick-chin').at[1], 6);
		expect(levels.show).toHaveProperty('up-down-drop');
	});

	it('lights the level of a tick and the gap above it', () => {
		const lit = (id: string) => [...highlightOf(levels, id)!.lit].sort();
		expect(lit('tick-top')).toEqual(['proportion-line', 'tick-top']);
		expect(lit('tick-hairline')).toEqual(['gap-hairline', 'hairline', 'tick-hairline']);
		expect(lit('tick-brow')).toEqual(['brow-line', 'gap-brow', 'tick-brow']);
		expect(lit('tick-nose')).toEqual(['gap-nose', 'nose-level', 'tick-nose']);
		expect(lit('tick-chin')).toEqual(['chin-level', 'gap-chin', 'tick-chin']);
	});

	it('draws the axes of each ring before the ring', () => {
		for (const [name, ring] of [
			['hairline', 'hairline'],
			['nose', 'nose-level'],
			['chin', 'chin-level']
		])
			expect(levels.drawIn.flat().join(' ')).toContain(`${name}-major ${name}-minor ${ring}`);
	});
});
