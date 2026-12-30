import { expect, it } from 'vitest';
import { torsoAt } from './torso.ts';
import { torsoNearAt } from './torso-near.ts';

it('is the same torso as the whole grid, wherever a line of the neck asks', () => {
	for (let x = 0; x <= 1.76; x += 0.04)
		for (let y = -0.58; y <= 0.75; y += 0.05)
			for (let z = -1.41; z <= 0.27; z += 0.04)
				expect(torsoNearAt([x, y, z])).toBeCloseTo(torsoAt([x, y, z]), 9);
});
