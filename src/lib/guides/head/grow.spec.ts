import { describe, expect, it } from 'vitest';
import { grow, slid } from './grow.ts';

const twoSegments = [0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 3, 0];

describe('grow', () => {
	it('keeps nothing at the start and every segment at the end', () => {
		expect(grow(twoSegments, 0)).toEqual([]);
		expect(grow(twoSegments, 1)).toEqual(twoSegments);
	});

	it('grows along the length, cutting the segment it reaches', () => {
		expect(grow(twoSegments, 0.5)).toEqual([0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0]);
		expect(grow(twoSegments, 0.125)).toEqual([0, 0, 0, 0.5, 0, 0]);
	});
});

describe('slid', () => {
	it('starts at the first place, passes every place and ends at the last', () => {
		const places = [
			[0, 0, 0],
			[2, 0, 0],
			[2, 4, 0]
		];
		expect(slid(places, 0)).toEqual([0, 0, 0]);
		expect(slid(places, 0.25)).toEqual([1, 0, 0]);
		expect(slid(places, 0.5)).toEqual([2, 0, 0]);
		expect(slid(places, 1)).toEqual([2, 4, 0]);
	});
});
