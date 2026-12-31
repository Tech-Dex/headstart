import { describe, expect, it } from 'vitest';
import { GRID, neckMesh } from '#lib/guides/head/form-mesh.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { BENT_NECKS, openEdges } from '#lib/guides/head/spec-helpers.ts';

const SLOW = 20_000;

export const describeClosed = (name: string) =>
	describe('meshes of the neck and the torso', () => {
		it.each(BENT_NECKS.filter(([each]) => each.startsWith(`${name}, `)))(
			'are closed when the head moves: %s',
			(_, shape, bend) => {
				const made = neckOf(shape, bend);
				expect(openEdges(neckMesh(made, GRID.rough)), 'rough').toBe(0);
				expect(openEdges(neckMesh(made, GRID.full)), 'full').toBe(0);
			},
			SLOW
		);
	});
