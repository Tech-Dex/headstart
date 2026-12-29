import { expect, it } from 'vitest';
import { LINED_UP } from '#lib/guides/head/bend.ts';
import { GRID, neckMesh } from '#lib/guides/head/form-mesh.ts';
import { rebent, straightenedNeck } from '#lib/guides/head/form/neck-bend.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import {
	FURTHEST,
	LEARNER_SHAPES,
	SKIN_LINES,
	skinLinesOf
} from '#lib/guides/head/spec-helpers.ts';

// a jump over the whole range shows for a moment, until the rough neck of that pose comes
const MOVES = [
	[0.25, 0.015],
	[1, 0.05]
] as const;

it.each(LEARNER_SHAPES)(
	'the lines stay on the neck that the Stage bends while a part is dragged: %s',
	(_, values) => {
		const shape = values as Shape;
		const made = neckOf(shape);
		for (const [form, ids] of SKIN_LINES) {
			const { positions, normals } = neckMesh(made, GRID.rough, form);
			const straight = straightenedNeck(
				{ positions, normals },
				made.places.PIT[1],
				LINED_UP,
				made.awayFromHead,
				made.restsOf(form)
			);
			const into = { positions: positions.slice(), normals: normals.slice() };
			for (const [way, { turn, lean }] of FURTHEST)
				for (const [part, most] of MOVES) {
					const to = { turn: part * turn, lean: part * lean };
					rebent(straight, to, into);
					const places = skinLinesOf(ids, shape, to)
						.flatMap(([, points]) => points.slice(0, -1))
						.filter(made.ownSkin.neck);
					expect(places.length).toBeGreaterThan(0);
					// how far each place lies over the nearest corner of the mesh
					const furthest = Math.max(
						...places.map(([x, y, z]) => {
							let [least, over] = [Infinity, 0];
							for (let i = 0; i < into.positions.length; i += 3) {
								const dx = x - into.positions[i]!;
								const dy = y - into.positions[i + 1]!;
								const dz = z - into.positions[i + 2]!;
								const far = dx * dx + dy * dy + dz * dz;
								if (far >= least) continue;
								least = far;
								over =
									dx * into.normals[i]! + dy * into.normals[i + 1]! + dz * into.normals[i + 2]!;
							}
							return Math.abs(over);
						})
					);
					expect(furthest, `${form}, ${way}, ${part}`).toBeLessThan(most);
				}
		}
	}
);
