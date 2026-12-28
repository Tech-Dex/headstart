import { expect, it } from 'vitest';
import { GRID, neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { FINISHED_NECK, NECK_FORMS, neckOn, PLAIN_NECK } from '#lib/guides/head/form/neck.ts';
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

const CHIN_AND_JAW = ['chinLength', 'chinWidth', 'chinForward', 'jawWidth'] as const;

it.each([
	...NECK_FORMS.slice(1).map((form) => [`Neutral, ${form}`, NEUTRAL, form] as const),
	['low', LOW, FINISHED_NECK] as const,
	['high', HIGH, FINISHED_NECK] as const,
	...CHIN_AND_JAW.flatMap((name) =>
		[LOW, HIGH].map(
			(end) => [`${name} ${end[name]}`, { ...NEUTRAL, [name]: end[name] }, FINISHED_NECK] as const
		)
	)
])(
	'shows no corner on the neck, the torso and where they meet each other and the head: %s',
	(_, shape, form) => {
		const made = neckOn(head(shape), PLAIN_NECK);
		const face = head(shape).fieldOf('cheekbone');
		const { neck, torso } = made.formsOf(form);
		// an edge that lies under another mesh does not show
		const shown = (field: typeof neck, mesh: ReturnType<typeof torsoMesh>, over: typeof neck) =>
			cornersOf(field, mesh, 12)
				.filter(({ at }) => face(at) > 0 && over(at) > 0)
				.map(({ at, turn }) => `${turn.toFixed()}° at ${at.map((n) => n.toFixed(2)).join(', ')}`);
		const floor = made.bounds.torso[0][1];
		expect(shown(neck, neckMesh(made, GRID.full, form), torso)).toEqual([]);
		// the cut at the chest is an edge
		const above = (place: string) => Number(place.split(', ')[1]) > floor + 0.1;
		expect(shown(torso, torsoMesh(made, form), neck).filter(above)).toEqual([]);
	}
);
