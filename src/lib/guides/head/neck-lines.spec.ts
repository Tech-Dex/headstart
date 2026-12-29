import { describe, expect, it } from 'vitest';
import { framesOf, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { GRID, neckMesh } from '#lib/guides/head/form-mesh.ts';
import { dot, size } from '#lib/guides/head/form/maths.ts';
import { rebent, straightenedNeck } from '#lib/guides/head/form/neck-bend.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import { NEUTRAL, type Shape } from '#lib/guides/head/shape.ts';
import { BENT_NECKS, FURTHEST, LEARNER_SHAPES, sub } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const SIDES = ['neck-side-line', 'far-neck-side-line', 'neck-front-line'];
const BONES = ['collarbone', 'far-collarbone'];
const LINES = [
	['tube', SIDES],
	['collarbones', BONES]
] as const;

// in the frame of the body
function linesOf(ids: readonly string[], shape: Shape, bend: Bend) {
	const { lines } = HEAD_MODEL.resolve({ ...shape, ...bend }).lessons.at(-1)!;
	const { toBody } = framesOf(bend);
	return ids.map(
		(id) => [id, lines.find((line) => line.id === id)!.points!.map((p) => toBody(p))] as const
	);
}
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

	// how far these places lie over the nearest corner of the mesh that the Stage bends from one pose to another
	function overBent(form: NeckForm, ids: readonly string[], from: Bend, to: Bend) {
		const made = neckOf(NEUTRAL, from);
		const { positions, normals } = neckMesh(made, GRID.rough, form);
		const into = { positions: positions.slice(), normals: normals.slice() };
		const { PIT } = made.places;
		const rests = made.restsOf(form);
		rebent(
			straightenedNeck({ positions, normals }, PIT[1], from, made.awayFromHead, rests),
			to,
			into
		);
		const at = (list: Float32Array, i: number): Vec3 => [list[i]!, list[i + 1]!, list[i + 2]!];
		return linesOf(ids, NEUTRAL, to)
			.flatMap(([, points]) => points.slice(0, -1))
			.filter(made.ownSkin.neck)
			.map((p) => {
				let [least, over] = [Infinity, 0];
				for (let i = 0; i < into.positions.length; i += 3) {
					const off = sub(p, at(into.positions, i));
					const far = size(...off);
					if (far < least) [least, over] = [far, dot(off, at(into.normals, i))];
				}
				return over;
			});
	}

	it.each(FURTHEST)(
		'stay on the neck that the Stage bends while a part is dragged: %s',
		(_, to) => {
			const part = { turn: to.turn / 4, lean: to.lean / 4 };
			for (const [form, ids] of LINES) {
				for (const over of overBent(form, ids, LINED_UP, part))
					expect(Math.abs(over), form).toBeLessThan(0.015);
				// a jump over the whole range, until the rough neck of that pose comes
				for (const over of overBent(form, ids, LINED_UP, to))
					expect(Math.abs(over), form).toBeLessThan(0.04);
			}
		}
	);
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
