import { expect, describe, it } from 'vitest';
import { lesson, line, step } from '#lib/guides/head/spec-helpers.ts';
import { plainText } from '#lib/guides/lesson.ts';

describe('opening Steps', () => {
	it('lets only the opening construction show before the middle plane', () => {
		expect([...lesson.middle!.allowedBefore].sort()).toEqual(
			[
				'circle',
				'cross-upright',
				'cross-level',
				'face-point',
				'radius-to-f',
				'brow-ends',
				'brow-major',
				'brow-minor',
				'brow-line',
				'brow-plane',
				'chord',
				'chord-middle',
				'ear-to-ear-axis',
				'ear-point',
				'far-ear-point'
			].sort()
		);
	});

	it('gives the radius to F as 1 R and names its drawn reference', () => {
		const radius = step('radius-to-f');
		expect(plainText(radius.caption)).toContain('1 R');
		expect(radius.numbers).toMatchObject([
			{ id: 'radius', source: 'measured', ref: 'radius-to-f' }
		]);
	});

	it('starts the brow line with its end dots and axes, then draws the ellipse', () => {
		expect(step('brow-line').drawIn).toEqual([
			'brow-ends',
			'brow-major',
			'brow-minor',
			'brow-line'
		]);
	});

	it('finds the centre line with a ruler: square line, dots, axes, ellipse, then the up-down lines', () => {
		expect(step('centre-line').drawIn).toEqual([
			'square-line',
			'centre-ends',
			'centre-major',
			'centre-minor',
			'centre-line',
			'up-down-tangent',
			'up-down-axis'
		]);
		for (const id of ['square-line', 'centre-ends']) expect(line(id).kind).toBe('paper');
	});

	it('says the square line is exact in the flat view and what a lens does', () => {
		expect(plainText(step('centre-line').caption)).toMatch(/exact in the flat view.*with a lens/);
	});

	it('says the chord method is exact in the flat view and close with a mild lens', () => {
		expect(plainText(step('ear-to-ear-axis').caption)).toMatch(
			/exact in the flat view.*close with a mild lens/
		);
	});
});
