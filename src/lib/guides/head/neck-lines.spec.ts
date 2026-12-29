import { describe, expect, it } from 'vitest';
import { LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { NEUTRAL, type Shape } from '#lib/guides/head/shape.ts';
import {
	BENT_NECKS,
	LEARNER_SHAPES,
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
		for (const [form, ids] of LINES) {
			const skin = skinOf(form, shape, bend);
			for (const [id, points] of linesOf(ids, shape, bend)) {
				const off = points.map((p) => skin(p));
				expect(Math.min(...off), id).toBeGreaterThan(-0.003);
				expect(Math.max(...off), id).toBeLessThan(0.012);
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
