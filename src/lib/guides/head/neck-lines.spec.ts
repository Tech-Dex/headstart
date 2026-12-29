import { describe, expect, it } from 'vitest';
import { framesOf, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { NEUTRAL, type Shape } from '#lib/guides/head/shape.ts';
import {
	BENT_NECKS,
	CREASE,
	LEARNER_SHAPES,
	MUSCLE_LINES,
	SKIN_LINES as LINES,
	skinLinesOf as linesOf
} from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const skinOf = (form: NeckForm, shape: Shape, bend: Bend) => {
	const { neck, torso } = neckOf(shape, bend).formsOf(form);
	return (p: Vec3) => Math.min(neck(p), torso(p));
};

const CASES = [
	...LEARNER_SHAPES.map(([name, values]) => [name, values as Shape, LINED_UP] as const),
	...BENT_NECKS
];

describe('the lines on the skin of the neck', () => {
	it.each(CASES)('lie on the form of their Step: %s', (_, shape, bend) => {
		const { toHead } = framesOf(bend);
		const face = headOf(shape).fieldOf('cheekbone');
		for (const [form, ids] of LINES) {
			const skin = skinOf(form, shape, bend);
			for (const [id, points] of linesOf(ids, shape, bend, form)) {
				const isMuscle = MUSCLE_LINES.includes(id);
				const shown = points
					.map((p) => ({ off: skin(p), fromHead: isMuscle ? face(toHead(p)) : 1 }))
					.filter(({ fromHead }) => fromHead > 0);
				expect(shown.length, id).toBeGreaterThan(points.length / 2);
				for (const { off, fromHead } of shown) {
					const loose = fromHead < CREASE ? 0.022 : 0;
					expect(off, `${form} ${id}, ${fromHead.toFixed(3)} from the head`).toBeGreaterThan(
						-0.003 - loose
					);
					expect(off, `${form} ${id}, ${fromHead.toFixed(3)} from the head`).toBeLessThan(
						0.012 + loose
					);
				}
			}
		}
	});
});

describe('the tube that stands alone', () => {
	const WIDTHS = [-0.15, 0, 0.15];

	it('stands on the oval of the base, for every neck width', () => {
		for (const neckWidth of WIDTHS) {
			const shape = { ...NEUTRAL, neckWidth };
			const skin = skinOf('tube', shape, LINED_UP);
			const [[, oval]] = linesOf(['base-oval'], shape, LINED_UP) as [readonly [string, Vec3[]]];
			for (const place of oval) expect(Math.abs(skin(place))).toBeLessThan(0.03);
		}
	});

	it('has no shoulders, which come with the torso', () => {
		const { SHOULDER } = neckOf(NEUTRAL).places;
		const inShoulder: Vec3 = [0.8 * SHOULDER[0], SHOULDER[1] - 0.6, -0.4];
		expect(skinOf('tube', NEUTRAL, LINED_UP)(inShoulder)).toBeGreaterThan(0.1);
		expect(skinOf('collarbones', NEUTRAL, LINED_UP)(inShoulder)).toBeLessThan(-0.1);
	});
});
