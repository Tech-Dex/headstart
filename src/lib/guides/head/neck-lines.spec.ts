import { describe, expect, it } from 'vitest';
import { framesOf, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { neckPoseOf } from '#lib/guides/head/form/neck-bend.ts';
import {
	BONE_COVERED,
	keepSolved,
	skinLinesFor,
	solvedLines
} from '#lib/guides/head/form/skin-lines.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import { faceOnly, NEUTRAL, type Shape } from '#lib/guides/head/shape.ts';
import {
	BENT_NECKS,
	BONE_LINES,
	CREASE,
	LEARNER_SHAPES,
	FROM_HEAD,
	SKIN_LINES as LINES,
	skinLinesOf as linesOf
} from '#lib/guides/head/spec-helpers.ts';
import type { SpaceLine, Vec3 } from '#lib/guides/lesson.ts';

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
				const fromTheHead = FROM_HEAD.includes(id);
				const shown = points
					// the trapezius ends on the bone, under its own skin
					.slice(0, id.includes('trapezius') ? -1 : undefined)
					.map((p) => ({ off: skin(p), fromHead: fromTheHead ? face(toHead(p)) : 1 }))
					.filter(({ fromHead }) => fromHead > 0);
				expect(shown.length, id).toBeGreaterThan(points.length / 2);
				for (const { off, fromHead } of shown) {
					const loose = fromHead < CREASE ? 0.026 : 0;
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

describe('the lines that come from the worker', () => {
	const far = (a: Vec3, b: Vec3) => Math.hypot(...a.map((v, i) => v - b[i]!));

	it.each(CASES)('are those that the page works out itself: %s', (_, shape, bend) => {
		const [head, pose] = [headOf(shape), neckPoseOf(shape, bend)];
		const own = skinLinesFor(head, pose);
		keepSolved(head, pose, solvedLines(faceOnly(shape), bend, 'vein'));
		const sent = skinLinesFor(head, pose);
		expect(sent).not.toBe(own);
		for (const line of ['front', 'back', 'nape', 'ridge', 'spine', 'throat', 'vein'] as const) {
			const places = sent.on(line, 'vein', 1);
			own.on(line, 'vein', 1).forEach(({ at }, i) => {
				expect(far(at, places[i]!.at), `${line} ${i}`).toBeLessThan(1e-9);
			});
		}
	});

	it.each(['side-muscle-end', 'throat', 'vein'] as const)(
		'come laid out for a drag, so that the page works out no line of a new neck: %s',
		(form) => {
			const [built, now]: Bend[] = [
				{ turn: 20, lean: 5, nod: 0 },
				{ turn: 24, lean: 2, nod: 0 }
			];
			const shape: Shape = { ...NEUTRAL, adamsApple: 1 };
			const solved = solvedLines(shape, built!, form);
			const sent = new Set(solved.laid.keys());
			keepSolved(headOf(shape), neckPoseOf(shape, built!), solved);
			const lesson = HEAD_MODEL.resolve({ ...shape, ...now! }).lessons.at(-1)!;
			for (const { body, lines } of lesson.steps)
				if (body === form) for (const line of lines as SpaceLine[]) line.followed?.(built!);
			expect(sent.size).toBeGreaterThan(0);
			expect([...solved.laid.keys()].filter((key) => !sent.has(key))).toEqual([]);
		}
	);

	it.each(CASES)('leave the bone where it is on a straight neck: %s', (_, shape, bend) => {
		const boneAt = (at: Bend) => skinLinesFor(headOf(shape), neckPoseOf(shape, at)).bone(1);
		const straight = boneAt(LINED_UP);
		boneAt(bend).forEach(({ at }, i) => expect(far(at, straight[i]!.at)).toBeLessThan(0.001));
	});
});

describe('the lines in the middle of the throat', () => {
	const APPLES = CASES.map(
		([name, shape, bend]) => [name, { ...shape, adamsApple: 1 }, bend] as const
	);

	it.each(APPLES)(
		'lie on the throat and on the jaw, also over an Adam’s apple: %s',
		(_, shape, bend) => {
			const { toHead } = framesOf(bend);
			const face = headOf(shape).fieldOf('cheekbone');
			const skin = skinOf('throat', shape, bend);
			for (const [id, points] of linesOf(
				['throat-under', 'throat-front', 'adams-apple'],
				shape,
				bend,
				'throat'
			))
				for (const [i, p] of points.entries()) {
					const off = Math.min(skin(p), face(toHead(p)));
					expect(off, `${id} ${i}`).toBeGreaterThan(-0.003);
					expect(off, `${id} ${i}`).toBeLessThan(0.012);
				}
		}
	);
});

describe('the line down the back of the trapezius', () => {
	it.each(LEARNER_SHAPES)('is about the outline, seen nearly from the side: %s', (_, values) => {
		const shape = values as Shape;
		const skin = skinOf('trapezius', shape, LINED_UP);
		const [[, points]] = linesOf(['trapezius-spine'], shape, LINED_UP, 'trapezius') as [
			readonly [string, Vec3[]]
		];
		const side = Math.sign(points[0]![0]);
		for (const degrees of [70, 80]) {
			const yaw = (degrees * Math.PI) / 180;
			const [out, back] = [side * Math.cos(yaw), -Math.sin(yaw)];
			for (const [x, y, z] of points)
				for (let sight = -1.5; sight <= 1.5; sight += 0.02) {
					const beside: Vec3 = [x + 0.09 * out - sight * back, y, z + 0.09 * back + sight * out];
					expect(skin(beside), `${degrees} degrees, height ${y.toFixed(2)}`).toBeGreaterThan(0);
				}
		}
	});
});

describe('the collarbone under a muscle', () => {
	it.each(CASES)('stays where it was drawn, close enough to show through: %s', (_, shape, bend) => {
		for (const form of ['side-muscle', 'side-muscle-end', 'trapezius', 'throat', 'vein'] as const) {
			const skin = skinOf(form, shape, bend);
			for (const [id, points] of linesOf(BONE_LINES, shape, bend, form)) {
				expect(points, id).toEqual(linesOf([id], shape, bend, 'collarbones')[0]![1]);
				for (const p of points) expect(skin(p), `${form} ${id}`).toBeGreaterThan(-BONE_COVERED);
			}
		}
	});
});

describe('the marks on the skin of the neck', () => {
	const MARKS = [
		['side-muscle', ['muscle-top-front', 'muscle-top-back']],
		['collarbones', ['bone-third', 'bone-two-thirds']],
		['trapezius', ['trapezius-top', 'hollow']],
		['vein', ['vein-end']]
	] as const;

	it.each(CASES)('lie on it, or on the head where that covers it: %s', (_, shape, bend) => {
		const { points } = HEAD_MODEL.resolve({ ...shape, ...bend }).lessons.at(-1)!;
		const { toBody } = framesOf(bend);
		const face = headOf(shape).fieldOf('cheekbone');
		for (const [form, ids] of MARKS) {
			const skin = skinOf(form, shape, bend);
			for (const id of ids.flatMap((id) => [id, `far-${id}`])) {
				const { at } = points.find((point) => point.id === id)!;
				expect(Math.abs(Math.min(skin(toBody(at)), face(at))), id).toBeLessThan(0.012);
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
