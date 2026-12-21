import { describe, expect, it } from 'vitest';
import { readout } from '#lib/guides/head/projection.ts';

const canvas = { width: 800, height: 600 };
const front = { yaw: 0, up: 0, roll: 0 };

describe('projection readout', () => {
	it('says parallel on screen for every family under an orthographic camera', () => {
		expect(readout([0, 0, 1], front, { kind: 'orthographic' }, canvas)).toEqual({
			kind: 'parallel'
		});
	});

	it('gives an on-screen vanishing point for a family toward the viewer under a strong lens', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		const turned = readout([0, 0, 1], { yaw: 30, up: 0, roll: 0 }, wide, canvas);
		if (turned.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(turned.at[0]).toBeCloseTo(226.795, 2);
		expect(turned.at[1]).toBeCloseTo(300, 6);

		const tipped = readout([0, 0, 1], { yaw: 0, up: 30, roll: 0 }, wide, canvas);
		if (tipped.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(tipped.at[0]).toBeCloseTo(400, 6);
		expect(tipped.at[1]).toBeCloseTo(473.205, 2);
	});

	it('says parallel on screen for a family square to the view axis', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		expect(readout([1, 0, 0], front, wide, canvas)).toEqual({ kind: 'parallel' });
		expect(readout([0, 1, 0], front, wide, canvas)).toEqual({ kind: 'parallel' });
		expect(readout([1, 0, 0], { yaw: 1, up: 0, roll: 0 }, wide, canvas)).toEqual({
			kind: 'parallel'
		});
	});

	it('draws the line at 2.5 canvas widths from the canvas centre', () => {
		const wide = { kind: 'perspective', fov: 90 } as const;
		const inside = readout([1990 / 300, 0, -1], front, wide, canvas);
		if (inside.kind !== 'vanishing') throw new Error('expected a vanishing point');
		expect(inside.at[0]).toBeCloseTo(2390, 6);
		expect(inside.at[1]).toBeCloseTo(300, 6);
		expect(readout([2010 / 300, 0, -1], front, wide, canvas)).toEqual({ kind: 'parallel' });
	});
});
