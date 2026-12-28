import { expect, it } from 'vitest';
import { GRID, neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { neckOn, PLAIN_NECK } from '#lib/guides/head/form/neck.ts';
import { NEUTRAL, STARTING_POINTS } from '#lib/guides/head/shape.ts';
import { cornersOf, head, HIGH, LOW } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

// Inside the head the skin of the neck must not come out, also not in the hollow that the ear makes in the cheek.
it.each([
	...STARTING_POINTS.map(({ id, shape }) => [id, shape] as const),
	['low', LOW] as const,
	['high', HIGH] as const,
	['wide jaw', { ...NEUTRAL, jawWidth: 0.1 }] as const,
	['narrow jaw', { ...NEUTRAL, jawWidth: -0.1 }] as const
])('the end of the neck stays inside the head: %s', (_, shape) => {
	const made = neckOn(head(shape), PLAIN_NECK);
	const finished = head(shape).fieldOf(resolveHead(shape).free.form);
	for (const grid of [GRID.rough, GRID.full]) {
		const { positions } = neckMesh(made, grid);
		const out: Vec3[] = [];
		for (let i = 0; i < positions.length; i += 3) {
			const at: Vec3 = [positions[i]!, positions[i + 1]!, positions[i + 2]!];
			if (at[1] > -0.5 && finished(at) > 0) out.push(at);
		}
		expect(out).toEqual([]);
	}
});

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
