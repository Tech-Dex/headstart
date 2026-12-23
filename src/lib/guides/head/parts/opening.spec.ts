import { expect, describe, it } from 'vitest';
import { drawnPoints } from '#lib/guides/lesson.ts';
import {
	lesson,
	line,
	point,
	step,
	degrees,
	ends,
	distanceToPolyline
} from '#lib/guides/head/spec-helpers.ts';

describe('opening', () => {
	it('draws the ear-to-ear axis straight in both chord displays', () => {
		const axis = line('ear-to-ear-axis');
		if (axis.kind === 'paper') throw new Error('expected a line in head space');
		for (const chords of ['wrap', 'straight'] as const)
			expect(drawnPoints(axis, chords)).toEqual([
				[-1.15, 0, 0],
				[1.15, 0, 0]
			]);
	});

	it('keeps the circle and the centre cross as paper lines with no points in head space', () => {
		for (const id of ['circle', 'cross-upright', 'cross-level']) {
			expect(line(id).kind).toBe('paper');
			expect(line(id).points).toBeUndefined();
		}
	});

	it('puts the chord in the front-back family', () => {
		const chord = line('chord');
		expect(chord.kind === 'straight' && chord.family).toBe('front-back');
	});

	it('marks the chord as parallel to the radius to F', () => {
		const chord = line('chord');
		expect(chord.markParallel).toBe(true);
		const family = lesson.families.find((f) => f.id === chord.family);
		expect(family?.reference).toBe('radius-to-f');
		expect(step('ear-to-ear-axis').show).toHaveProperty('radius-to-f');
	});

	it('finds the ear-to-ear axis through M within 0.5°', () => {
		expect(degrees(point('chord-middle'), ends(line('ear-to-ear-axis')))).toBeLessThan(0.5);
	});

	it('puts E and E′ on the brow line', () => {
		for (const id of ['ear-point', 'far-ear-point'])
			expect(distanceToPolyline(point(id), line('brow-line').points!)).toBeLessThan(1e-6);
	});
});
