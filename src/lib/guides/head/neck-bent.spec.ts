import { describe, expect, it } from 'vitest';
import { framesOf, LINED_UP } from '#lib/guides/head/bend.ts';
import { formMesh, GRID, neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { figureFieldOf, FINISHED_NECK, neckOf } from '#lib/guides/head/form/neck.ts';
import type { Mesh } from '#lib/guides/head/mesher.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { BENT_NECKS, cornersOf, head } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const SLOW = 20_000;
const placesOf = ({ positions }: Mesh) =>
	Array.from({ length: positions.length / 3 }, (_, i): Vec3 => [
		positions[3 * i]!,
		positions[3 * i + 1]!,
		positions[3 * i + 2]!
	]);

describe('a head turned and leaned to the limits', () => {
	it.each(BENT_NECKS)(
		'leaves no corner on either half of the neck, and its end stays inside the head: %s',
		(_, shape, bend) => {
			const made = neckOf(shape, bend);
			const { neck, torso } = made.formsOf(FINISHED_NECK);
			const { toHead } = framesOf(bend);
			const face = head(shape).fieldOf('cheekbone');
			const mesh = neckMesh(made, GRID.full);
			const shown = cornersOf(neck, mesh, 12, false)
				.filter(({ at }) => face(toHead(at)) > 0 && torso(at) > 0)
				.map(({ at, turn }) => `${turn.toFixed()}° at ${at.map((n) => n.toFixed(2)).join(', ')}`);
			expect(shown).toEqual([]);
			const finished = head(shape).fieldOf(resolveHead(shape).free.form);
			const out = placesOf(mesh)
				.map(toHead)
				.filter((at) => at[1] > -0.47 && finished(at) > 0);
			expect(out).toEqual([]);
		},
		SLOW
	);

	it.each(BENT_NECKS)('keeps the jaw clear of the torso: %s', (_, shape, bend) => {
		const { torso } = neckOf(shape, bend).formsOf('torso');
		const { toBody } = framesOf(bend);
		const jaw = placesOf(formMesh(head(shape), 'cheekbone', GRID.rough));
		expect(Math.min(...jaw.map((at) => torso(toBody(at))))).toBeGreaterThan(0.04);
	});

	it.each(BENT_NECKS)('needs no other torso than a straight one: %s', (_, shape, bend) => {
		const made = neckOf(shape, bend);
		const { neck, torso } = made.formsOf(FINISHED_NECK);
		const places = placesOf(torsoMesh(neckOf(shape)));
		const shown = places.filter(made.ownSkin.torso);
		expect(Math.max(...shown.map((at) => Math.abs(torso(at))))).toBeLessThan(0.006);
		// where the neck lies over it, it must stay under the neck
		const covered = places.filter((at) => !made.ownSkin.torso(at));
		expect(Math.max(...covered.map(neck))).toBeLessThan(0.001);
	});
});

it('the figure is one form in the frame of the body: a turn moves the head and never the torso', () => {
	const form = resolveHead(NEUTRAL).free.form;
	const bend = { turn: 60, lean: 30 };
	const [straight, bent] = [LINED_UP, bend].map((each) => figureFieldOf(NEUTRAL, each, form)) as [
		(p: Vec3) => number,
		(p: Vec3) => number
	];
	const { toBody } = framesOf(bend);
	const { PIT, SHOULDER } = neckOf(NEUTRAL).places;
	for (const top of [
		[0, 0.9, 0.2],
		[0.5, 0.2, 0.7],
		[0, -0.35, 1]
	] as Vec3[])
		expect(bent(toBody(top))).toBeCloseTo(straight(top), 6);
	const chest: Vec3 = [0.4, PIT[1] - 1, 0.5];
	for (const place of [chest, SHOULDER]) expect(bent(place)).toBeCloseTo(straight(place), 3);
	// inside each of the three parts
	for (const inside of [
		toBody([0, 0, 0]),
		[0, PIT[1] + 0.4, -0.2],
		[0, PIT[1] - 1, -0.4]
	] as Vec3[])
		expect(bent(inside)).toBeLessThan(-0.1);
});
