import { expect, it } from 'vitest';
import { drawnBox } from './drawn-box.ts';

const pixelsOf = (...rows: string[]) =>
	Uint32Array.from(rows.join(''), (sign) => (sign === '.' ? 0 : 0xff000000));

it('is the smallest box round all that is drawn', () => {
	expect(drawnBox(pixelsOf('......', '...#..', '.#....', '......'), 6)).toEqual({
		left: 1,
		top: 1,
		width: 3,
		height: 2
	});
	expect(drawnBox(pixelsOf('#..', '...', '..#'), 3)).toEqual({
		left: 0,
		top: 0,
		width: 3,
		height: 3
	});
});

it('is missing where nothing is drawn', () => {
	expect(drawnBox(pixelsOf('...', '...'), 3)).toBeUndefined();
});
