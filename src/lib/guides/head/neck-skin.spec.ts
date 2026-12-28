import { expect, it } from 'vitest';
import { GRID, neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { neckOn, PLAIN_NECK } from '#lib/guides/head/form/neck.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { cornersOf, head, HIGH, LOW } from '#lib/guides/head/spec-helpers.ts';

it.each([
	['Neutral', NEUTRAL],
	['low', LOW],
	['high', HIGH]
])('show no corner where they meet each other and the head: %s', (_, shape) => {
	const made = neckOn(head(shape), PLAIN_NECK);
	const face = head(shape).fieldOf('cheekbone');
	const { neck, torso } = made.forms;
	// an edge that lies under another mesh does not show
	const shown = (field: typeof neck, mesh: ReturnType<typeof torsoMesh>, over: typeof neck) =>
		cornersOf(field, mesh, 12).filter(({ at }) => face(at) > 0 && over(at) > 0);
	const floor = made.bounds.torso[0][1];
	expect(shown(neck, neckMesh(made, GRID.full), torso)).toEqual([]);
	// the cut at the chest is an edge
	expect(shown(torso, torsoMesh(made), neck).filter(({ at }) => at[1] > floor + 0.1)).toEqual([]);
});
