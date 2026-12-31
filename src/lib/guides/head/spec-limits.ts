import { describe, expect, it } from 'vitest';
import { framesOf } from '#lib/guides/head/bend.ts';
import { formMesh, GRID, neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { FINISHED_NECK } from '#lib/guides/head/form/neck-forms.ts';
import type { Mesh } from '#lib/guides/head/mesher.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { BENT_NECKS, cornersOf, head } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const SLOW = 20_000;
const placesOf = ({ positions }: Mesh) =>
	Array.from({ length: positions.length / 3 }, (_, i): Vec3 => [
		positions[3 * i]!,
		positions[3 * i + 1]!,
		positions[3 * i + 2]!
	]);

export const describeLimits = (name: string) =>
	describe('a head moved to the limits', () => {
		const poses = BENT_NECKS.filter(([each]) => each.startsWith(`${name}, `));

		it.each(poses)(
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
					.filter((at) => at[1] > -0.47 && finished(at) > 0.001);
				expect(out).toEqual([]);
			},
			SLOW
		);

		it.each(poses)('keeps the jaw clear of the torso: %s', (_, shape, bend) => {
			const { torso } = neckOf(shape, bend).formsOf('torso');
			const { toBody } = framesOf(bend);
			const jaw = placesOf(formMesh(head(shape), 'cheekbone', GRID.rough));
			expect(Math.min(...jaw.map((at) => torso(toBody(at))))).toBeGreaterThan(0.035);
		});

		it.each(poses)('needs no other torso than a straight one: %s', (_, shape, bend) => {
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
