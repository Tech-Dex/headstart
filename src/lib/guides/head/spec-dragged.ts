import { expect } from 'vitest';
import { framesOf, LINED_UP } from './bend.ts';
import { headOf } from './field.ts';
import { GRID, neckMesh } from './form-mesh.ts';
import { rebent, straightenedNeck } from '#lib/guides/head/form/neck-bend.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import type { Shape } from './shape.ts';
import { CREASE, FROM_HEAD, FURTHEST, SKIN_LINES, skinLinesOf } from './spec-helpers.ts';

// a jump over the whole range shows for a moment, until the rough neck of that pose comes; the last number is for a nod,
// which folds the neck
const MOVES = [
	[0.25, 0.015, 0.0165],
	[1, 0.05, 0.07]
] as const;
const LOOSE = 0.025;

// The lines of a moment of a drag, against the neck that the Stage bends to that moment.
export function expectOnBentNeck(
	shape: Shape,
	forms: readonly NeckForm[],
	more: readonly string[] = []
) {
	const made = neckOf(shape);
	const face = headOf(shape).fieldOf('cheekbone');
	for (const [form, ids] of SKIN_LINES.filter(([form]) => forms.includes(form))) {
		const { positions, normals } = neckMesh(made, GRID.rough, form);
		const straight = straightenedNeck(
			{ positions, normals },
			made.places.PIT[1],
			LINED_UP,
			made.awayFromHead,
			made.restsOf(form)
		);
		const into = { positions: positions.slice(), normals: normals.slice() };
		for (const [way, { turn, lean, nod }] of FURTHEST)
			for (const [part, plain, nodded] of MOVES) {
				const to = { turn: part * turn, lean: part * lean, nod: part * nod };
				const { toHead } = framesOf(to);
				rebent(straight, to, into);
				const places = skinLinesOf([...ids, ...more], shape, to, form, LINED_UP).flatMap(
					([id, points]) =>
						points
							.slice(0, -1)
							.filter(made.ownSkin.neck)
							.map((at) => ({ id, at, fromHead: FROM_HEAD.includes(id) ? face(toHead(at)) : 1 }))
							.filter(({ fromHead }) => fromHead > 0)
				);
				expect(places.length).toBeGreaterThan(0);
				for (const { id, at, fromHead } of places) {
					// how far the place lies over the nearest corner of the mesh
					const [x, y, z] = at;
					let [least, over] = [Infinity, 0];
					for (let i = 0; i < into.positions.length; i += 3) {
						const dx = x - into.positions[i]!;
						const dy = y - into.positions[i + 1]!;
						const dz = z - into.positions[i + 2]!;
						const far = dx * dx + dy * dy + dz * dz;
						if (far >= least) continue;
						least = far;
						over = dx * into.normals[i]! + dy * into.normals[i + 1]! + dz * into.normals[i + 2]!;
					}
					if (Math.abs(over) < (nod === 0 ? plain : nodded) + (fromHead < CREASE ? LOOSE : 0))
						continue;
					expect(
						`${over} over the skin`,
						`${form} ${id}, ${way}, ${part}, ${fromHead} from the head`
					).toBe('on it');
				}
			}
	}
}
