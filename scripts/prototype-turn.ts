// PROTOTYPE: how fast the skin turns from the tail of the brow round to the ear, in steps of half a degree
import { headOf } from '#lib/guides/head/field.ts';
import { NEUTRAL, STARTING_POINTS } from '#lib/guides/head/shape.ts';
import { normal, surfaceDistance } from '#lib/guides/head/form/maths.ts';
// how fast the skin turns round the side at each height, tail of the brow to the ear
for (const { id, shape } of STARTING_POINTS)
	for (const browForm of [0, 1, 2]) {
		const f = headOf({ ...shape, browForm }).fieldOf('ears-inside');
		let worst = 0,
			where = '';
		for (let y = -0.1; y <= 0.2; y += 0.02) {
			let last: any;
			for (let a = 44; a <= 80; a += 0.5) {
				const d: any = [Math.sin((a * Math.PI) / 180), 0, Math.cos((a * Math.PI) / 180)];
				const t = surfaceDistance(f, [0, y, 0], d);
				const n = normal(f, [t * d[0], y, t * d[2]]);
				if (last) {
					const turn =
						(Math.acos(Math.min(1, n[0] * last[0] + n[1] * last[1] + n[2] * last[2])) * 180) /
						Math.PI;
					if (turn > worst) {
						worst = turn;
						where = `y ${y.toFixed(2)} turn ${a}`;
					}
				}
				last = n;
			}
		}
		console.log(id, ['today', 'A', 'B'][browForm], worst.toFixed(1) + '°', where);
	}
