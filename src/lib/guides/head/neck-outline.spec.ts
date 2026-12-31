import { expect, it } from 'vitest';
import type { Field } from '#lib/guides/head/form/maths.ts';
import { LINED_UP } from './bend.ts';
import { GRID, neckMesh, outlinedFirst, torsoMesh } from './form-mesh.ts';
import { neckOf } from './form/neck.ts';
import { FINISHED_NECK } from '#lib/guides/head/form/neck-forms.ts';
import type { Mesh } from './mesher.ts';
import { contour, type Camera } from './projection.ts';
import { NEUTRAL } from './shape.ts';
import { FURTHEST, HIGH, LOW } from './spec-helpers.ts';

const size = { width: 800, height: 800 };
const POSES = [0, 35, 90, -45, 145, 180].flatMap((yaw) =>
	[-40, 0, 40].map((up) => ({ yaw, up, roll: 0 }))
);
const LENSES: Camera[] = [{ kind: 'orthographic' }, { kind: 'perspective', fov: 28 }];

// neighbouring triangles, and the outlined part of a mesh, ask for the same places again
function remembered(field: Field): Field {
	const known = new Map<string, number>();
	return (at) => {
		const place = at.join();
		const value = known.get(place) ?? field(at);
		known.set(place, value);
		return value;
	};
}

function deepestUnder(mesh: Mesh, other: Field) {
	let deepest = 0;
	for (const pose of POSES)
		for (const camera of LENSES) {
			const line = contour(mesh, pose, camera, size);
			for (let i = 0; i < line.length; i += 3)
				deepest = Math.min(deepest, other([line[i]!, line[i + 1]!, line[i + 2]!]));
		}
	return -deepest;
}

it.each([
	['Neutral', NEUTRAL, LINED_UP],
	['smallest face', LOW, LINED_UP],
	['largest face', HIGH, LINED_UP],
	...FURTHEST.map(([pose, bend]) => [pose, NEUTRAL, bend] as const)
] as const)('the outline has no line where the neck and the torso meet: %s', (_, shape, bend) => {
	const made = neckOf(shape, bend);
	const { neck, torso } = made.formsOf(FINISHED_NECK);
	const parts = [
		{ part: 'neck', mesh: neckMesh(made, GRID.rough), other: torso },
		{ part: 'torso', mesh: torsoMesh(made), other: neck }
	] as const;
	for (const { part, mesh, other: field } of parts) {
		const other = remembered(field);
		const { index, outlined } = outlinedFirst(mesh, made.ownSkin[part]);
		// the cut edge of a mesh lies 0.018 under the skin of the other one
		expect(deepestUnder(mesh, other), part).toBeGreaterThan(0.01);
		expect(deepestUnder({ ...mesh, index: index.subarray(0, outlined) }, other), part).toBeLessThan(
			0.006
		);
		expect([...index].sort((a, b) => a - b)).toEqual([...mesh.index].sort((a, b) => a - b));
	}
});
