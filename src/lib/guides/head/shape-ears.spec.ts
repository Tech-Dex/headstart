import { describe, expect, it } from 'vitest';
import { formMesh, GRID } from '#lib/guides/head/form-mesh.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { foldedNear, head, LEARNER_SHAPES } from '#lib/guides/head/spec-helpers.ts';

describe('the bowl of the ears', () => {
	it.each(LEARNER_SHAPES)('is the deepest place of the ear: %s', (_, change) => {
		const { fieldOf, onEar, earEdge, EAR_TALL } = head(change);
		const skin = fieldOf('ears-inside');
		const mark = EAR_TALL / 6;
		const deepest = { bowl: 0, rest: 0 };
		for (let back = 0.01; back < 0.36; back += 0.01)
			for (let down = 0.01; down < EAR_TALL; down += 0.01) {
				if (earEdge([back, down, 0]) > -0.02) continue;
				let deep = -0.01;
				while (deep < 0.2 && skin(onEar(back, down, -deep)) > 0) deep += 0.001;
				// in front of the Y ridge, between the marks where it splits and where it starts
				const part = back < 0.17 && down > 2 * mark && down < 4 * mark ? 'bowl' : 'rest';
				deepest[part] = Math.max(deepest[part], deep);
			}
		expect(deepest.bowl).toBeGreaterThan(0.06);
		// the rest holds the low end of the bowl too, just under the fourth mark
		expect(deepest.bowl - deepest.rest).toBeGreaterThan(0.005);
	});

	it.each([-0.5, 0, 0.5])('has no air under the start of the rim: ears out %d', (earsOut) => {
		const { fieldOf, onEar, EAR_INSIDE } = head({ earsOut });
		const { from, to, thick } = EAR_INSIDE.root;
		for (const t of [0.25, 0.5, 0.75])
			for (let deep = thick; deep < 0.08; deep += 0.005) {
				const [back, down] = [from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])];
				expect(fieldOf('ears-inside')(onEar(back, down, -deep)), `${t} ${deep}`).toBeLessThan(0);
			}
	});
});

describe('the edges of the ears', () => {
	it.each(LEARNER_SHAPES)('have no teeth: %s', (_, change) => {
		const shaped = head(change);
		const middle = shaped.onEar(0.18, shaped.EAR_TALL / 2, 0);
		for (const form of ['ears', 'ears-inside'])
			expect(foldedNear(formMesh(shaped, form, GRID.full), middle, 0.4), form).toBeLessThan(0.015);
	});
});

describe('the lines of a longer or shorter ear', () => {
	it.each([
		[0.15, -0.7607],
		[-0.15, -0.5622]
	])('run from the brow line to its own lobe: %d', (earLength, lobe) => {
		const { records } = resolveHead({ ...NEUTRAL, earLength });
		const heights = (id: string) =>
			records.lines.find((line) => line.id === id)!.points!.map(([, y]) => y);
		for (const id of ['ear', 'far-ear']) {
			expect(Math.abs(Math.max(...heights(id)))).toBeLessThan(0.01);
			expect(Math.abs(Math.min(...heights(id)) - lobe)).toBeLessThan(0.01);
		}
		expect(heights('ear-heights')[1]).toBeCloseTo(lobe, 3);
		// the rule of the standard place stays
		expect(heights('ear-back')[1]).toBeCloseTo(-0.6614, 3);
	});
});
