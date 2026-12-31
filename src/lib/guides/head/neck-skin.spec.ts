import { expect, it } from 'vitest';
import { framesOf, LINED_UP } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { GRID, neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { FINISHED_NECK, NECK_FORMS } from '#lib/guides/head/form/neck-forms.ts';
import { NEUTRAL, STARTING_POINTS } from '#lib/guides/head/shape.ts';
import { cornersOf, head, HIGH, LOW } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

// Inside the head the skin of the neck must not come out, also not in the hollow that the ear makes in the cheek.
it.each([
	...STARTING_POINTS.map(({ id, shape }) => [id, shape] as const),
	['low', LOW] as const,
	['high', HIGH] as const,
	['wide jaw', { ...NEUTRAL, jawWidth: 0.1 }] as const,
	['narrow jaw', { ...NEUTRAL, jawWidth: -0.1 }] as const,
	['wide neck', { ...NEUTRAL, neckWidth: 0.15 }] as const,
	['thin neck', { ...NEUTRAL, neckWidth: -0.15 }] as const
])('the end of the neck stays inside the head: %s', (_, shape) => {
	const made = neckOf(shape);
	const finished = head(shape).fieldOf(resolveHead(shape).free.form);
	for (const grid of [GRID.rough, GRID.full]) {
		const { positions } = neckMesh(made, grid);
		const out: Vec3[] = [];
		for (let i = 0; i < positions.length; i += 3) {
			const at: Vec3 = [positions[i]!, positions[i + 1]!, positions[i + 2]!];
			// a wide neck joins the nape a little higher, up to -0.48
			if (at[1] > -0.47 && finished(at) > 0) out.push(at);
		}
		expect(out).toEqual([]);
	}
});

it.each(
	STARTING_POINTS.flatMap(({ id, shape }) =>
		[
			LINED_UP,
			{ turn: 60, lean: 0, nod: 0 },
			{ turn: 60, lean: 30, nod: 0 },
			{ turn: 0, lean: 0, nod: -45 }
		].flatMap((bend) =>
			(['rough', 'full'] as const).map(
				(grid) => [id, bend, grid, { ...shape, cheeks: LOW.cheeks }] as const
			)
		)
	)
)(
	'the neck does not show through a hollow cheek: %s %o, %s',
	(_, bend, grid, shape) => {
		const [skin, bone] = [shape, { ...shape, cheeks: 0 }].map((each) =>
			headOf(each).fieldOf('cheekbone')
		);
		const { toHead } = framesOf(bend);
		const { positions } = neckMesh(neckOf(shape, bend), GRID[grid]);
		const out: Vec3[] = [];
		for (let i = 0; i < positions.length; i += 3) {
			const at = toHead([positions[i]!, positions[i + 1]!, positions[i + 2]!]);
			// nearer to the jaw line the neck joins the head
			if (bone!(at) < -0.04 && skin!(at) > 0) out.push(at);
		}
		expect(out).toEqual([]);
		// a full neck that is turned and leaned takes 2 s, and twice that beside the other checks
	},
	10_000
);

const MOVE_THE_NECK = ['chinLength', 'chinWidth', 'chinForward', 'jawWidth', 'neckWidth'] as const;

it.each([
	...NECK_FORMS.map((form) => [`Neutral, ${form}`, NEUTRAL, form] as const),
	// the forms on which a Step shows the bone and the second end before the later muscles cover them
	...(['collarbones', 'side-muscle-end'] as const).flatMap((form) => [
		[`low, ${form}`, LOW, form] as const,
		[`high, ${form}`, HIGH, form] as const,
		...(['chinLength', 'neckWidth'] as const).flatMap((name) =>
			[LOW, HIGH].map(
				(end) => [`${name} ${end[name]}, ${form}`, { ...NEUTRAL, [name]: end[name] }, form] as const
			)
		)
	]),
	...STARTING_POINTS.slice(1).map(({ id, shape }) => [id, shape, FINISHED_NECK] as const),
	...(['chinLength', 'neckWidth'] as const).flatMap((name) =>
		[LOW, HIGH].map(
			(end) =>
				[
					`Man, ${name} ${end[name]}`,
					{ ...STARTING_POINTS[1].shape, [name]: end[name] },
					FINISHED_NECK
				] as const
		)
	),
	['low', LOW, FINISHED_NECK] as const,
	['high', HIGH, FINISHED_NECK] as const,
	...MOVE_THE_NECK.flatMap((name) =>
		[LOW, HIGH].map(
			(end) => [`${name} ${end[name]}`, { ...NEUTRAL, [name]: end[name] }, FINISHED_NECK] as const
		)
	)
])(
	'shows no corner on the neck, the torso and where they meet each other and the head: %s',
	(_, shape, form) => {
		const made = neckOf(shape);
		const face = head(shape).fieldOf('cheekbone');
		const { neck, torso } = made.formsOf(form);
		const floor = made.bounds.torso[0][1];
		// an edge that lies under another mesh does not show
		const shown = (field: typeof neck, mesh: ReturnType<typeof torsoMesh>, over: typeof neck) =>
			cornersOf(field, mesh, 12)
				// the cut at the chest is an edge
				.filter(({ at }) => at[1] > floor + 0.1 && face(at) > 0 && over(at) > 0)
				.map(({ at, turn }) => `${turn.toFixed()}° at ${at.map((n) => n.toFixed(2)).join(', ')}`);
		expect(shown(neck, neckMesh(made, GRID.full, form), torso)).toEqual([]);
		expect(shown(torso, torsoMesh(made, form), neck)).toEqual([]);
	}
);
