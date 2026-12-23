import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { neckOf } from './neck.ts';
import { headOf } from '../field.ts';
import { STARTS } from './shapes.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

// PROTOTYPE: our side outline for the overlay, and the distance round the neck against the measured one
it('measures the side view and the distance round the neck', () => {
	const out: Record<string, [number, number, number][]> = {};
	for (const [name, width] of [
		['Neutral', 1.2],
		['Man', 1.27],
		['Woman', 1.12]
	] as const) {
		const neck = neckOf(STARTS[name], { width, vein: 0, throat: name === 'Man' ? 0.8 : 0 });
		const head = headOf(STARTS[name]).fieldOf('ears-inside');
		out[name] = [];
		for (let y = 0.98; y > -3.62; y -= 0.03) {
			let [front, back] = [-9, 9];
			for (let x = 0; x < 0.7; x += 0.06)
				for (let z = -2; z < 1.4; z += 0.01)
					if (head([x, y, z]) < 0 || (y < -0.3 && neck.body([x, y, z]) < 0)) {
						front = Math.max(front, z);
						back = Math.min(back, z);
					}
			out[name]!.push([y, back, front]);
		}
		// just below the Adam's apple, square to the middle line of the neck
		const middle: Vec3 = [0, headOf(STARTS[name]).LEVELS.chin - 0.15, -0.13];
		const [ay, az] = [Math.cos(0.26), Math.sin(0.26)];
		let round = 0;
		let last: Vec3 | undefined;
		for (let i = 0; i <= 180; i++) {
			const [c, s] = [Math.cos((i / 90) * Math.PI), Math.sin((i / 90) * Math.PI)];
			const way: Vec3 = [c, -s * az, s * ay];
			let t = 0;
			while (
				t < 1.6 &&
				neck.body([middle[0] + t * way[0], middle[1] + t * way[1], middle[2] + t * way[2]]) < 0
			)
				t += 0.005;
			const at: Vec3 = [t * way[0], t * way[1], t * way[2]];
			if (last) round += Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]);
			last = at;
		}
		console.log('ROUND', name, round.toFixed(2));
		expect(round).toBeGreaterThan(0);
	}
	if (process.env['PROFILE_OUT']) writeFileSync(process.env['PROFILE_OUT'], JSON.stringify(out));
}, 60000);
