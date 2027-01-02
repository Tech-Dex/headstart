import { describe, expect, it } from 'vitest';
import { SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { mixed, surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { formMesh, GRID } from '#lib/guides/head/form-mesh.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import {
	close,
	foldedNear,
	head,
	HIGH,
	LEARNER_SHAPES,
	LOW,
	mix,
	openEdges,
	sub
} from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

describe('the lids on the form', () => {
	it.each([-0.25, 0, 0.25])(
		'open the eyeball up to their two heights: eye opening %d',
		(change) => {
			const { EYE, LID, fieldOf } = head({ eyeOpening: change });
			const [x, y, z] = EYE.centre;
			// just off the eyeball, in the middle of the eye
			const covered = (height: number) => {
				const [up, out] = [height, Math.sqrt(EYE.radius ** 2 - height ** 2)].map(
					(n) => n * (1 + 0.006 / EYE.radius)
				) as [number, number];
				return fieldOf('lids')([x, y + up, z + out]) < 0;
			};
			for (const [edge, side] of [
				[LID.up, 1],
				[LID.down, -1]
			] as const) {
				expect(covered(side * (edge - 0.003))).toBe(false);
				expect(covered(side * (edge + 0.003))).toBe(true);
			}
		}
	);
});

describe('the eyes of every shape a learner can set', () => {
	it.each(LEARNER_SHAPES)('fill the way from corner to corner: %s', (_, values) => {
		const { records } = resolveHead({ ...NEUTRAL, ...values });
		const { EYE, fieldOf } = head(values);
		const at = (id: string) => records.points.find((point) => point.id === id)!.at;
		expect(EYE.radius).toBe(0.1875);
		for (const side of ['', 'far-']) {
			const [inner, outer] = [at(`${side}inner-corner`), at(`${side}outer-corner`)];
			expect(Math.hypot(...sub(outer, inner))).toBeCloseTo(2 * EYE.radius, 9);
			expect(close(mix(inner, outer, 0.5), at(`${side}middle-mark-back`), 1e-9)).toBe(true);
			for (const corner of [inner, outer])
				expect(Math.abs(fieldOf('lids')(corner))).toBeLessThan(0.005);
		}
	});

	it.each(LEARNER_SHAPES)('show neither lid nor hollow above the brow: %s', (_, values) => {
		const { fieldOf, browHeight, BROW } = head(values);
		const [skin, brows] = [fieldOf('cheekbone'), fieldOf('brows')];
		for (let x = BROW.start[0]; x <= BROW.tail[0]; x += 0.02)
			// clear of the round rim of the hollow
			for (let up = 0.05; up < 0.2; up += 0.01) {
				const y = browHeight(x) + up;
				const z = surfaceDistance(skin, [x, y, 0], [0, 0, 1]);
				// only the soft bone lies over the face, and it is at most this far out
				const bone = mixed(0.026, 0.012, (x - BROW.start[0]) / (BROW.tail[0] - BROW.start[0]));
				expect(brows([x, y, z]), `${x} ${up}`).toBeLessThan(0.004);
				expect(-brows([x, y, z]), `${x} ${up}`).toBeLessThan((up < 0.16 ? bone : 0) + 0.004);
			}
	});

	it.each(LEARNER_SHAPES)('keep the lids under the middle of the brow: %s', (_, values) => {
		const { records } = resolveHead({ ...NEUTRAL, ...values });
		const { browHeight, BROW } = head(values);
		const lid = records.lines.find(({ id }) => id === 'upper-lid-front')!.points!;
		for (const [x, y] of lid.filter(([x]) => x > BROW.start[0] && x < BROW.tail[0]))
			// 0.01 on the form; the line is lifted a little off it
			expect(y).toBeLessThan(browHeight(x) - 0.008);
	});

	it.each(LEARNER_SHAPES)('have hollows apart and inside the flat sides: %s', (_, values) => {
		const { hollowEdge, fieldOf } = head(values);
		const across = Array.from({ length: 73 }, (_, i) => hollowEdge((i / 36) * Math.PI)[0]);
		expect(Math.min(...across)).toBeGreaterThan(0.015);
		expect(Math.max(...across)).toBeLessThan(SLICE_OUT - 0.015);
		// the skin between them stays
		for (const y of [-0.1, -0.2, -0.3]) expect(fieldOf('eyes')([0, y, 0.97])).toBeLessThan(0);
	});
});

describe('the hollow before the brow is drawn', () => {
	it('is the same under every brow, so that its top stays at its mark', () => {
		const places = Array.from({ length: 40 }, (_, i): Vec3 => [0.2 + 0.01 * i, -0.06, 0.9]);
		const before = places.map(head({}).fieldOf('eyes'));
		for (const browHeight of [-0.5, 0.5])
			for (const browArch of [-1, 1])
				expect(places.map(head({ browHeight, browArch }).fieldOf('eyes'))).toEqual(before);
	});
});

describe('the edges of the eyes', () => {
	const eyeSettings = ['eyeOpening', 'hollowSize', 'eyeSpacing'] as const;
	it.each([
		...eyeSettings.flatMap((name) =>
			[LOW, HIGH].map((all) => [`${name} ${all[name]}`, { [name]: all[name] }] as const)
		),
		['all high', HIGH] as const,
		['all low', LOW] as const,
		['open under a low, flat brow', { eyeOpening: 0.25, browHeight: -0.5, browArch: -1 }] as const,
		...LEARNER_SHAPES
	])('are closed and have no teeth: %s', (_, change) => {
		const shaped = head(change);
		for (const form of ['eyes', 'lids', 'ears-inside']) {
			const made = formMesh(shaped, form, GRID.full);
			expect(openEdges(made), form).toBe(0);
			expect(foldedNear(made, shaped.EYE.centre, 2 * shaped.EYE.radius), form).toBeLessThan(0.015);
		}
	});
});
