import { describe, expect, it } from 'vitest';
import { GRID, neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { faceOnly, NEUTRAL, shapeKey } from '#lib/guides/head/shape.ts';
import { LEARNER_SHAPES, openEdges } from '#lib/guides/head/spec-helpers.ts';

const byFace = new Map(
	LEARNER_SHAPES.map(([, values]) => {
		const shape = faceOnly({ ...NEUTRAL, ...values });
		return [shapeKey(shape), shape] as const;
	})
);

describe('meshes of the neck and the torso', () => {
	it('cover every shape case that moves the neck', () => {
		expect(byFace.size).toBeGreaterThan(30);
	});

	it.each([...byFace])('are closed: %s', (_, shape) => {
		const made = neckOf(shape);
		expect(openEdges(neckMesh(made, GRID.rough)), 'rough').toBe(0);
		expect(openEdges(neckMesh(made, GRID.full)), 'full').toBe(0);
		expect(openEdges(torsoMesh(made)), 'torso').toBe(0);
		expect(openEdges(torsoMesh(made, undefined, GRID.roughTorso)), 'rough torso').toBe(0);
	});
});
