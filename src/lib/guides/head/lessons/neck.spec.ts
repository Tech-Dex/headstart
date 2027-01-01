import { describe, expect, it } from 'vitest';
import { angleBetween, claimErrors, direction } from '#lib/guides/claims.ts';
import { framesOf, LINED_UP, PIVOT, type Bend } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { FINISHED_NECK } from '#lib/guides/head/form/neck-forms.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import { BONE_CYLINDER } from '#lib/guides/head/parts/collarbones.ts';
import { MUSCLE_ROUND_STEPS } from '#lib/guides/head/parts/side-muscle.ts';
import { APPLE_ROUND, VEIN_ROUND_STEPS } from '#lib/guides/head/parts/throat.ts';
import { onNearSide, ringAxis, rotated } from '#lib/guides/head/projection.ts';
import { NEUTRAL, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import {
	bothOf,
	BONE_CONTOURS,
	BONE_LINES,
	close,
	distanceToPolyline,
	END_CONTOURS,
	FURTHEST,
	LEARNER_SHAPES,
	mix,
	MUSCLE_LINES,
	VEIN_CONTOURS
} from '#lib/guides/head/spec-helpers.ts';
import { highlightOf } from '#lib/guides/highlight.ts';
import {
	boxReady,
	learnerView,
	plainText,
	settingCases,
	shapeNotes,
	type Vec3
} from '#lib/guides/lesson.ts';

const guideAt = (bend: Bend = LINED_UP, shape: Partial<Shape> = {}) =>
	HEAD_MODEL.resolve({ ...NEUTRAL, ...shape, ...bend });
const neckAt = (bend?: Bend, shape?: Partial<Shape>) =>
	guideAt(bend, shape).lessons.find(({ id }) => id === 'neck')!;
type Lesson = ReturnType<typeof neckAt>;

const lineOf = (lesson: Lesson, id: string) => lesson.lines.find((line) => line.id === id)!;
const ends = (lesson: Lesson, id: string) => lineOf(lesson, id).points as readonly [Vec3, Vec3];
const pointOf = (lesson: Lesson, id: string) => lesson.points.find((each) => each.id === id)!.at;
const onForm = (lesson: Lesson, id: string, form: string) => {
	const line = lineOf(lesson, id);
	return ((line.kind === 'curve' && line.onBody?.(form)) || line).points!;
};
const lengthOf = (lesson: Lesson, id: string) => {
	const [a, b] = ends(lesson, id);
	return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};

const POSES = [['lined up', LINED_UP], ...FURTHEST] as const;
const BARS = ['head-top', 'head-height', 'pit-drop', 'pit-back'];
const PARTS = ['part-1', 'part-2', 'part-3', 'part-4'];
const SHOULDER_LINES = ['shoulder-line', 'shoulder-carry', 'far-shoulder-carry', 'body-plane'];
const BASE_LINES = [
	...['knob-back', 'ball-back', 'knob-drop', 'base-middle', 'base-width', 'base-oval'],
	...['base-fifths', 'far-base-fifths', 'neck-carry', 'far-neck-carry']
];
const SKIN_LINES = [
	...bothOf(['vein']),
	...[...BONE_CONTOURS, ...END_CONTOURS, ...VEIN_CONTOURS, ...BONE_CYLINDER],
	...[...MUSCLE_ROUND_STEPS, ...VEIN_ROUND_STEPS].flat(),
	...['neck-side-line', 'far-neck-side-line', 'neck-front-line'],
	...BONE_LINES,
	...MUSCLE_LINES
];
const GAP_LINES = [
	...['bone-gap', 'eye-wide', 'far-eye-wide'],
	...['gap-carry-in', 'far-gap-carry-in', 'gap-carry-out', 'far-gap-carry-out']
];
const BONE_BARS = bothOf([
	...['bone-up', 'bone-back', 'bone-end-back', 'bone-end-in'],
	...['bone-cut-in', 'bone-cut-middle', 'bone-cut-out']
]);
const ARCS = ['chin-arc', 'ear-arc', 'far-ear-arc'];
const plusOut = ([x, y, z]: Vec3, out: number): Vec3 => [x + out, y, z];

describe('the Neck Lesson', () => {
	const lesson = neckAt();

	it('comes third, after the Simplified and the Full Lesson', () => {
		expect(guideAt().lessons.map(({ id }) => id)).toEqual(['simple', 'construction', 'neck']);
	});

	it('starts from the finished head, with nothing allowed before the Middle plane', () => {
		expect(lesson.middle).toEqual({
			plane: 'middle-plane',
			centre: 'centre-line',
			allowedBefore: []
		});
		for (const { slug, show, form } of lesson.steps) {
			expect(form, slug).toBe(guideAt().free.form);
			for (const id of ['middle-plane', 'centre-line', 'ear-to-ear-axis'])
				expect(show, slug).toHaveProperty(id);
			for (const id of ['brow-line', 'side-slice', 'eye-rule'])
				expect(show, slug).not.toHaveProperty(id);
			for (const id of ['upper-lid', 'pupil', 'brow', 'bridge-curve', 'mouth-line', 'far-ear'])
				expect(show[id], `${slug} ${id}`).toBe('faint');
		}
	});

	it('is tried on 77 cases by the Claim test, the poses among them', () => {
		const cases = settingCases(HEAD_MODEL);
		expect(cases).toHaveLength(77);
		for (const [name, ends] of [
			['turn', [-60, 60]],
			['lean', [-30, 30]],
			['nod', [-45, 45]]
		] as const)
			expect(new Set(cases.map((values) => values[name]))).toEqual(
				expect.toSatisfy((tried: Set<number>) => ends.every((end) => tried.has(end)))
			);
	});
});

describe('the pit of the neck', () => {
	it.each([
		['Neutral', {}, -2.097],
		['a long chin', { chinLength: 0.1 }, -2.185]
	])('is a third of the height of the head below the chin: %s', (_, shape, height) => {
		const pit = pointOf(neckAt(LINED_UP, shape), 'pit');
		expect(pit[0]).toBe(0);
		expect(pit[1]).toBeCloseTo(height, 3);
	});

	it('is further back than the chin, and in front of the ear-to-ear axis', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve(values).lessons.at(-1)!;
			const [chin, pit] = [pointOf(lesson, 'chin-point'), pointOf(lesson, 'pit')];
			expect(pit[2], name).toBeLessThan(chin[2] - 0.5);
			expect(pit[2], name).toBeGreaterThan(0);
		}
	});

	it('is where its bars lead: down past C and straight back, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...LINED_UP }).lessons.at(-1)!;
			const [top, height, drop, back] = BARS.map((id) => ends(lesson, id)) as [
				...[readonly [Vec3, Vec3], readonly [Vec3, Vec3]],
				...[readonly [Vec3, Vec3], readonly [Vec3, Vec3]]
			];
			expect(top[0], name).toEqual([0, 1, 0]);
			expect(close(top[1], height[0]), name).toBe(true);
			expect(close(height[1], pointOf(lesson, 'chin-point')), name).toBe(true);
			expect(close(height[1], drop[0]), name).toBe(true);
			expect(close(drop[1], back[0]), name).toBe(true);
			expect(close(back[1], pointOf(lesson, 'pit')), name).toBe(true);
			expect(lengthOf(lesson, 'pit-drop') * 3, name).toBeCloseTo(
				lengthOf(lesson, 'head-height'),
				9
			);
		}
	});

	it.each(POSES)('does not move with the head, and its bars keep their length: %s', (_, bend) => {
		const [still, moved] = [neckAt(), neckAt(bend)];
		const { toBody } = framesOf(bend);
		expect(close(toBody(pointOf(moved, 'pit')), pointOf(still, 'pit'))).toBe(true);
		for (const id of BARS) {
			expect(lengthOf(moved, id), id).toBeCloseTo(lengthOf(still, id), 9);
			expect(close(toBody(ends(moved, id)[1]), ends(still, id)[1]), id).toBe(true);
		}
		expect(claimErrors(moved)).toEqual([]);
	});

	it.each([
		[{ turn: 0, lean: 0, nod: 0 }, ['front-back', 'up-down', 'up-down', 'front-back']],
		// a turn goes round the up-down axis, a lean round the front-back axis
		[{ turn: 20, lean: 0, nod: 0 }, ['body-front-back', 'up-down', 'up-down', 'body-front-back']],
		[{ turn: 0, lean: 20, nod: 0 }, ['front-back', 'body-up-down', 'body-up-down', 'front-back']],
		[
			{ turn: 20, lean: 20, nod: 0 },
			['body-front-back', 'body-up-down', 'body-up-down', 'body-front-back']
		],
		[{ turn: 0.4, lean: 0, nod: 0 }, ['front-back', 'up-down', 'up-down', 'front-back']],
		[{ turn: 0.6, lean: 0, nod: 0 }, ['body-front-back', 'up-down', 'up-down', 'body-front-back']]
	])(
		'has bars in a family of the head while they are parallel to it, else in one of the body: %o',
		(bend, families) => {
			const lesson = neckAt(bend);
			expect(BARS.map((id) => lineOf(lesson, id).family)).toEqual(families);
		}
	);

	it('is at the end of four equal bars, three of them along the height of the head', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, turn: 30, lean: 10 }).lessons.at(-1)!;
			for (const id of PARTS)
				expect(lengthOf(lesson, id), `${name} ${id}`).toBeCloseTo(lengthOf(lesson, 'pit-drop'), 9);
		}
	});

	it.each(POSES)('is reached by a bar that names the bar at the top as parallel: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const { parallelTo } = highlightOf(lesson.steps[0]!, 'pit-back')!;
		expect(parallelTo).toContain(lineOf(lesson, 'head-top').label);
	});
});

describe('the shoulder line', () => {
	const step = (lesson: Lesson) => lesson.steps.find(({ slug }) => slug === 'shoulder-line')!;
	const SHOULDERS = ['shoulder', 'far-shoulder'];

	it('is Step 2, with the Proportion note', () => {
		const lesson = neckAt();
		expect(lesson.steps.map(({ slug }) => slug)).toEqual([
			'pit',
			'shoulder-line',
			'knob',
			'neck-base',
			'neck-sides',
			'bone-gap',
			'collarbones',
			'bone-cylinder',
			'bone-contours',
			'side-muscle',
			'side-muscle-end',
			'muscle-contours',
			'slope-start',
			'trapezius',
			'trapezius-edge',
			'throat',
			'vein',
			'outline',
			'turn-body'
		]);
		expect(step(lesson).proportionNote).toBe(true);
	});

	it.each([
		[{ turn: 0, lean: 0, nod: 0 }, 'left-right'],
		[{ turn: 0.4, lean: 0, nod: 0 }, 'left-right'],
		[{ turn: -0.4, lean: 0, nod: 0 }, 'left-right'],
		[{ turn: 0, lean: 0.4, nod: 0 }, 'left-right'],
		[{ turn: 0.6, lean: 0, nod: 0 }, undefined],
		[{ turn: -0.6, lean: 0, nod: 0 }, undefined],
		[{ turn: 0, lean: 0.6, nod: 0 }, undefined],
		// each within the 0.5 degrees, but not both together
		[{ turn: 0.4, lean: 0.4, nod: 0 }, undefined],
		[{ turn: 60, lean: 30, nod: 0 }, undefined]
	])('is in the ear-to-ear family only while it is parallel: %o', (bend, family) => {
		const lesson = neckAt(bend);
		expect(lineOf(lesson, 'shoulder-line')).toMatchObject({ kind: 'straight', markParallel: true });
		expect(lineOf(lesson, 'shoulder-line').family).toBe(family);
		expect(claimErrors(lesson)).toEqual([]);
		const { parallelTo, angleTo } = highlightOf(step(lesson), 'shoulder-line')!;
		if (family) {
			expect(parallelTo).toContain('Ear-to-ear axis');
			expect(angleTo).toBeUndefined();
		} else expect(parallelTo).toBeUndefined();
	});

	it.each([
		[{ turn: 40, lean: 0, nod: 0 }, 40],
		[{ turn: 0, lean: -25, nod: 0 }, 25],
		// cos 60 times cos 30 is 0.433
		[{ turn: 60, lean: 30, nod: 0 }, 64.34]
	])('says its angle to the ear-to-ear axis on the card: %o', (bend, angle) => {
		const { angleTo, lit } = highlightOf(step(neckAt(bend)), 'shoulder-line')!;
		expect(angleTo!.label).toBe('Ear-to-ear axis');
		expect(angleTo!.angle).toBeCloseTo(angle, 1);
		expect(lit).toEqual(['shoulder-line', 'ear-to-ear-axis']);
	});

	it('says that angle also when the learner has hidden the axis', () => {
		const lesson = neckAt({ turn: 40, lean: 0, nod: 0 });
		const layers = { 'ear-to-ear-axis': false };
		const view = learnerView(step(lesson), lesson, { layers, chords: 'wrap', box: false });
		expect(view.lines.map(({ id }) => id)).not.toContain('ear-to-ear-axis');
		expect(highlightOf(view, 'shoulder-line')!.angleTo!.angle).toBeCloseTo(40, 6);
	});

	it('runs through the pit and ends 2 R from it at both shoulder points, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, turn: 30, lean: 10 }).lessons.at(-1)!;
			const [far, near] = ends(lesson, 'shoulder-line');
			const pit = pointOf(lesson, 'pit');
			expect(close(pointOf(lesson, 'shoulder'), near), name).toBe(true);
			expect(close(pointOf(lesson, 'far-shoulder'), far), name).toBe(true);
			expect(close(mix(far, near, 0.5), pit), name).toBe(true);
			expect(lengthOf(lesson, 'shoulder-line'), name).toBeCloseTo(4, 9);
		}
	});

	it('marks R on the ear-to-ear axis, as long as each part of the shoulder line, and leaves it on the head', () => {
		for (const [, bend] of POSES) {
			const lesson = neckAt(bend);
			for (const [id, ear] of [
				['ear-r', 'ear-point'],
				['far-ear-r', 'far-ear-point']
			] as const) {
				expect(ends(lesson, id)).toEqual([[0, 0, 0], pointOf(lesson, ear)]);
				const { parts } = lineOf(lesson, 'shoulder-line');
				expect(lengthOf(lesson, id)).toBeCloseTo(lengthOf(lesson, 'shoulder-line') / parts!, 9);
			}
		}
	});

	it('takes R from the ear-to-ear axis, down to its first mark on each side', () => {
		const lesson = neckAt();
		for (const [id, ear, side] of [
			['shoulder-carry', 'ear-point', 1],
			['far-shoulder-carry', 'far-ear-point', -1]
		] as const) {
			const [from, to] = ends(lesson, id);
			expect(from).toEqual(pointOf(lesson, ear));
			expect(close(to, plusOut(pointOf(lesson, 'pit'), side))).toBe(true);
		}
	});

	it.each(POSES)('stays on the body with its points and the Body plane: %s', (_, bend) => {
		const [still, moved] = [neckAt(), neckAt(bend)];
		const { toBody } = framesOf(bend);
		for (const id of ['shoulder-line', 'body-plane'])
			for (const [i, place] of lineOf(moved, id).points!.entries())
				expect(close(toBody(place), lineOf(still, id).points![i]!), id).toBe(true);
		for (const id of SHOULDERS)
			expect(close(toBody(pointOf(moved, id)), pointOf(still, id)), id).toBe(true);
	});

	it('has a Body plane that holds the pit and lies on the Middle plane while lined up', () => {
		const plane = lineOf(neckAt(), 'body-plane');
		expect(plane.kind).toBe('plane');
		for (const [x] of plane.points!) expect(x).toBeCloseTo(0, 9);
		expect(distanceToPolyline(pointOf(neckAt(), 'pit'), plane.points!)).toBeLessThan(0.01);
	});

	it.each([
		// the head looks ahead, and the body shows its right or its left side
		[{ turn: 40, lean: 0, nod: 0 }, 0],
		[{ turn: -40, lean: 0, nod: 0 }, 0],
		// the head shows one side and the body the other
		[{ turn: 60, lean: 0, nod: 0 }, 30],
		[{ turn: -60, lean: 30, nod: 0 }, -30],
		[{ turn: 0, lean: 0, nod: 0 }, 20]
	])('is named on the side of the body that faces the learner: %o, yaw %i', (bend, yaw) => {
		const pose = { yaw, up: 0, roll: 0 };
		const lesson = neckAt(bend);
		const depth = (id: string) => rotated(pointOf(lesson, id), pose)[2];
		const isNear = (id: string) => {
			const point = lesson.points.find((each) => each.id === id)!;
			expect(point.labelNear).toBe(true);
			return onNearSide(point.at, pose, point.outward);
		};
		const [near, far] =
			depth('shoulder') > depth('far-shoulder') ? SHOULDERS : SHOULDERS.toReversed();
		expect(isNear(near!)).toBe(true);
		expect(isNear(far!)).toBe(false);
	});

	it('is named on one side also when the body faces the learner squarely', () => {
		for (const turn of [0, 25]) {
			const lesson = neckAt({ turn, lean: 0, nod: 0 });
			const pose = { yaw: turn, up: 0, roll: 0 };
			const near = SHOULDERS.filter((id) => {
				const { at, outward } = lesson.points.find((each) => each.id === id)!;
				return onNearSide(at, pose, outward);
			});
			expect(near).toEqual(['shoulder']);
		}
	});
});

describe('the knob and the base of the neck', () => {
	const stepOf = (lesson: Lesson, slug: string) => lesson.steps.find((each) => each.slug === slug)!;
	const base = (lesson: Lesson) => stepOf(lesson, 'neck-base');
	const MARKS = ['pit', 'knob', 'neck-side', 'far-neck-side'];
	const WIDTHS = [-0.15, 0, 0.15];

	it('come before the torso and its plane, so that nobody takes them for a part to draw', () => {
		const { steps } = neckAt();
		const first = steps.findIndex(({ slug }) => slug === 'bone-gap');
		expect(steps.map(({ body }) => body)).toEqual([
			...Array.from({ length: 4 }),
			'tube',
			'collarbones',
			'collarbones',
			'collarbones',
			'collarbones',
			'side-muscle',
			'side-muscle-end',
			'side-muscle-end',
			'side-muscle-end',
			'trapezius',
			'trapezius',
			'throat',
			...Array.from({ length: 3 }, () => 'vein')
		]);
		for (const { slug, show } of steps.slice(0, first))
			expect(show, slug).not.toHaveProperty('body-plane');
		expect(steps[first]!.show['body-plane']).toBe('bold');
		expect(plainText(steps[first]!.caption)).toMatch(/torso is given: do not draw it/);
	});

	it('show the Proportion note where they set a proportion', () => {
		const noted = neckAt().steps.filter(({ proportionNote }) => proportionNote);
		expect(noted.map(({ slug }) => slug)).toEqual([
			'pit',
			'shoulder-line',
			'knob',
			'neck-base',
			'bone-gap',
			'collarbones',
			'slope-start',
			'outline'
		]);
	});

	it('have their marks where the form of the neck has them, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...LINED_UP }).lessons.at(-1)!;
			const { KNOB, NECK_SIDE } = neckOf(values as Shape).places;
			expect(close(pointOf(lesson, 'knob'), KNOB), name).toBe(true);
			expect(close(pointOf(lesson, 'neck-side'), NECK_SIDE.base), name).toBe(true);
		}
	});

	it('put the knob a little below the chin and in front of the back of the ball', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...LINED_UP }).lessons.at(-1)!;
			const [chin, knob] = [pointOf(lesson, 'chin-point'), pointOf(lesson, 'knob')];
			const [from, corner] = ends(lesson, 'knob-back');
			expect(close(from, chin), name).toBe(true);
			expect(close(ends(lesson, 'ball-back')[0], [0, 0, -1]), name).toBe(true);
			expect(close(ends(lesson, 'ball-back')[1], corner), name).toBe(true);
			expect(close(ends(lesson, 'knob-drop')[1], knob), name).toBe(true);
			expect(knob[2] - corner[2], name).toBeCloseTo(0.2, 9);
			expect(chin[1] - knob[1], name).toBeCloseTo(0.1, 9);
			expect(knob[1], name).toBeGreaterThan(pointOf(lesson, 'pit')[1]);
		}
	});

	it.each(POSES)('stay on the body, and every Claim holds: %s', (_, bend) => {
		for (const neckWidth of WIDTHS) {
			const [still, moved] = [neckAt(LINED_UP, { neckWidth }), neckAt(bend, { neckWidth })];
			const { toBody } = framesOf(bend);
			for (const id of MARKS)
				expect(close(toBody(pointOf(moved, id)), pointOf(still, id)), id).toBe(true);
			for (const id of BASE_LINES)
				for (const [i, place] of lineOf(moved, id).points!.entries())
					expect(close(toBody(place), lineOf(still, id).points![i]!), id).toBe(true);
			expect(claimErrors(moved)).toEqual([]);
		}
	});

	it('draw the oval through all four marks, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, turn: 30, lean: 10 }).lessons.at(-1)!;
			const oval = lineOf(lesson, 'base-oval');
			expect(oval.kind).toBe('curve');
			for (const id of MARKS)
				expect(
					oval.points!.some((place) => close(place, pointOf(lesson, id))),
					`${name} ${id}`
				).toBe(true);
		}
	});

	it('take the standard width from three fifths of a part of the shoulder line', () => {
		for (const neckWidth of WIDTHS) {
			const lesson = neckAt({ turn: 30, lean: 10, nod: 0 }, { neckWidth });
			const middle = mix(pointOf(lesson, 'pit'), pointOf(lesson, 'knob'), 0.5);
			const [far, near] = ends(lesson, 'base-width');
			expect(close(mix(far, near, 0.5), middle)).toBe(true);
			for (const [side, end] of [
				['', near],
				['far-', far]
			] as const) {
				const [pit, mark] = ends(lesson, `${side}base-fifths`);
				expect(lineOf(lesson, `${side}base-fifths`).parts).toBe(5);
				expect(lengthOf(lesson, `${side}base-fifths`)).toBeCloseTo(1, 9);
				const [from, to] = ends(lesson, `${side}neck-carry`);
				expect(close(from, mix(pit, mark, 3 / 5))).toBe(true);
				expect(close(to, end)).toBe(true);
			}
		}
	});

	it.each([
		[0.15, '0.09 R further out'],
		[-0.15, '0.09 R further in'],
		[0.01, '0.01 R further out']
	])(
		'show how far a neck width of %d is from the standard place, in every pose',
		(neckWidth, far) => {
			for (const [name, bend] of POSES) {
				const { steps } = neckAt(bend, { neckWidth });
				expect(shapeNotes(base({ ...neckAt(), steps })), name).toEqual([
					`Side of the neck: ${far} than the standard place.`
				]);
				for (const { slug, moved } of steps) if (slug !== 'neck-base') expect(moved).toEqual([]);
			}
		}
	);

	it('makes only the lines of the base again for another neck width', () => {
		const [before, after] = [neckAt(), neckAt(LINED_UP, { neckWidth: 0.15 })];
		expect(after.values).toBe(before.values);
		for (const id of ['centre-line', 'upper-lid', 'ear'])
			expect(lineOf(after, id)).toBe(lineOf(before, id));
	});

	it.each(POSES)('show no note on Neutral, but both side marks: %s', (_, bend) => {
		for (const { moved } of neckAt(bend).steps) expect(moved).toEqual([]);
		expect(base(neckAt(bend)).show).toMatchObject({ 'neck-side': 'bold', 'far-neck-side': 'bold' });
	});

	it('never call the oval an ellipse', () => {
		const { caption, onPaper } = base(neckAt());
		expect(plainText([...caption, onPaper])).not.toMatch(/ellipse/i);
	});

	it.each([
		[LINED_UP, 'Ear-to-ear axis'],
		[{ turn: 40, lean: 10, nod: 0 }, 'shoulder line']
	])('name what the line across is parallel to: %o', (bend, name) => {
		const { parallelTo } = highlightOf(base(neckAt(bend)), 'base-width')!;
		expect(parallelTo!.join()).toContain(name);
	});

	it.each(POSES)('carry the three parts parallel to the line to the knob: %s', (_, bend) => {
		const { parallelTo } = highlightOf(base(neckAt(bend)), 'neck-carry')!;
		expect(parallelTo).toContain('Line from the pit to the knob');
	});

	it('leave the Box to the axes of the head', () => {
		const lesson = neckAt({ turn: 40, lean: 10, nod: 0 });
		for (const step of lesson.steps) expect(boxReady(step, lesson), step.slug).toBe(true);
	});
});

describe('the sides of the neck and the collarbones', () => {
	it.each(POSES)('start behind the jaw at marks that go with the head: %s', (_, bend) => {
		const [still, moved] = [neckAt(), neckAt(bend)];
		const [corner, top] = [pointOf(still, 'jaw-corner'), pointOf(still, 'neck-top')];
		expect(top[1]).toBeCloseTo(corner[1], 1);
		expect(top[2]).toBeLessThan(corner[2] - 0.1);
		for (const id of ['neck-top', 'far-neck-top']) {
			expect(pointOf(moved, id)).toEqual(pointOf(still, id));
			// the mark is on the head and the line on the skin beside it
			const [from] = ends(moved, `${id.replace('top', 'side-line')}`);
			expect(close(from, pointOf(moved, id), 0.06), id).toBe(true);
		}
	});

	it.each(LEARNER_SHAPES)(
		'find their tops from the jaw and chin lines of the head: %s',
		(_, values) => {
			const lesson = HEAD_MODEL.resolve({ ...values, turn: 30, lean: 10 }).lessons.at(-1)!;
			const { show } = lesson.steps.find(({ slug }) => slug === 'neck-sides')!;
			for (const id of ['jaw-drop', 'jaw-in', 'jaw-curve', 'far-jaw-curve'])
				expect(show[id], id).toBe('bold');
			expect(show['chin-forward']).toBe('normal');

			const [corner, behind] = ends(lesson, 'top-back');
			expect(close(corner, pointOf(lesson, 'jaw-corner'))).toBe(true);
			const part = lengthOf(lesson, 'jaw-in') / 4;
			expect(lengthOf(lesson, 'top-back')).toBeLessThan(part);
			expect(lengthOf(lesson, 'top-back')).toBeGreaterThan(0.8 * part);
			// the neck can be wider or slimmer than the jaw, so its side starts beside the end
			const top = pointOf(lesson, 'neck-top');
			expect(Math.hypot(top[1] - behind[1], top[2] - behind[2])).toBeLessThan(0.01);

			const [chin, neck] = ends(lesson, 'chin-back');
			expect(close(chin, pointOf(lesson, 'chin-point'))).toBe(true);
			const [middle] = ends(lesson, 'chin-forward');
			expect(middle.slice(0, 2)).toEqual([0, expect.closeTo(neck[1], 6)]);
			const share = (chin[2] - neck[2]) / chin[2];
			expect(share).toBeGreaterThan(0.5);
			expect(share).toBeLessThan(0.75);
			expect(close(ends(lesson, 'neck-front-line')[0], neck, 0.06)).toBe(true);
			expect(claimErrors(lesson)).toEqual([]);
		}
	);

	it.each(POSES)('end at the marks of the body: %s', (_, bend) => {
		const lesson = neckAt(bend);
		for (const [id, mark] of [
			['neck-side-line', 'neck-side'],
			['far-neck-side-line', 'far-neck-side'],
			['neck-front-line', 'pit']
		] as const)
			expect(close(lineOf(lesson, id).points!.at(-1)!, pointOf(lesson, mark), 0.03), id).toBe(true);
	});

	it('keeps the front of the neck behind C when the jaw comes down over it', () => {
		for (const nod of [-15, -30, -45]) {
			const lesson = neckAt({ turn: 0, lean: 0, nod });
			const { toBody } = framesOf({ turn: 0, lean: 0, nod });
			const [, , chin] = toBody(pointOf(lesson, 'chin-point'));
			for (const place of lineOf(lesson, 'neck-front-line').points!)
				expect(toBody(place)[2]).toBeLessThan(chin - 0.1);
		}
	});

	it('are never claimed as parallel', () => {
		for (const id of SKIN_LINES) {
			const line = lineOf(neckAt(), id);
			expect(line.kind, id).toBe(
				/(^|-)(bone-tube|cord|band|vein-tube)$/.test(id) ? 'tube' : 'curve'
			);
			expect(line.family, id).toBeUndefined();
		}
	});

	it('leave a gap as wide as an eye, in the middle of the shoulder line, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, turn: 30, lean: 10 }).lessons.at(-1)!;
			const [far, near] = ends(lesson, 'bone-gap');
			expect(close(mix(far, near, 0.5), pointOf(lesson, 'pit')), name).toBe(true);
			expect(distanceToPolyline(near, lineOf(lesson, 'shoulder-line').points!), name).toBeLessThan(
				1e-6
			);
			for (const id of ['bone-gap', 'eye-wide', 'far-eye-wide'])
				expect(lengthOf(lesson, id), `${name} ${id}`).toBeCloseTo(0.375, 9);
			for (const [side, end] of [
				['', near],
				['far-', far]
			] as const)
				expect(
					close(lineOf(lesson, `${side}collarbone`).points![0]!, end, 0.1),
					`${name} ${side}`
				).toBe(true);
		}
	});

	it.each(POSES)('carry the width of each eye down to both ends of the gap: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const gap = ends(lesson, 'bone-gap');
		for (const side of ['', 'far-']) {
			const eye = ends(lesson, `${side}eye-wide`);
			const carried = ['in', 'out'].map((end) => ends(lesson, `${side}gap-carry-${end}`));
			for (const [i, [from]] of carried.entries()) expect(close(from, eye[i]!)).toBe(true);
			const feet = carried.map(([, to]) => to);
			expect(gap.every((end) => feet.some((foot) => close(foot, end)))).toBe(true);
		}
	});

	it('put the collarbones on the shoulders, further back than the shoulder points', () => {
		const lesson = neckAt();
		const [x, y, z] = lineOf(lesson, 'collarbone').points!.at(-1)!;
		const shoulder = pointOf(lesson, 'shoulder');
		expect(x).toBeLessThan(shoulder[0] - 0.1);
		expect(z).toBeLessThan(shoulder[2] - 0.5);
		expect(Math.abs(y - shoulder[1])).toBeLessThan(0.1);
	});

	it.each(POSES)('make only true Claims: %s', (_, bend) => {
		for (const neckWidth of [-0.15, 0, 0.15])
			expect(claimErrors(neckAt(bend, { neckWidth }))).toEqual([]);
	});
});

describe('the collarbone as a cylinder', () => {
	it.each(LEARNER_SHAPES)('carries the cross contours on its rings: %s', (_, shape) => {
		const lesson = neckAt(LINED_UP, shape);
		for (const number of [1, 2, 3, 4])
			for (const side of ['', 'far-']) {
				const ring = lineOf(lesson, `${side}bone-ring-${number}`).points!;
				const contour = lineOf(lesson, `${side}bone-cross-${number}`).points!;
				const off = contour.map((at) => distanceToPolyline(at, ring));
				expect(Math.min(...off)).toBeLessThan(0.02);
				// at both ends it is on the skin beside the bone
				expect(Math.min(off[0]!, off.at(-1)!)).toBeGreaterThan(0.1);
			}
	});
});

describe('the round forms under the skin', () => {
	const flat = { kind: 'orthographic' } as const;
	const middleOf = (lesson: Lesson, id: string) => {
		const { points } = lineOf(lesson, id);
		return Array.from({ length: points!.length / 33 }, (_, i) =>
			mix(points![i * 33]!, points![i * 33 + 16]!, 0.5)
		).slice(5, -5);
	};
	const MAN = STARTING_POINTS.find(({ id }) => id === 'man')!.shape;
	const size = { width: 900, height: 700 };

	it.each(POSES)('have the minor axis of each ellipse on their middle line: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const pose = { yaw: -30, up: 15, roll: 0 };
		const paper = (at: Vec3): Vec3 => [...rotated(at, pose).slice(0, 2), 0] as unknown as Vec3;
		for (const [name, count] of [
			['bone', 4],
			['cord', 2],
			['vein-tube', 2]
		] as const)
			for (const side of ['', 'far-'])
				for (let i = 1; i <= count; i++) {
					const ring = lineOf(lesson, `${side}${name}-ring-${i}`).points!;
					// the vein has no middle line of its own: its rings and round ends have the middle
					const middle =
						name === 'vein-tube'
							? middleOf(lesson, `${side}vein-tube`)
							: lineOf(lesson, `${side}${name}-middle`).points!;
					const [major, minor] = (['major', 'minor'] as const).map((which) => {
						const axis = lineOf(lesson, `${side}${name}-${which}-${i}`);
						return ringAxis(axis.points!, which, pose, flat, size).map(paper) as [Vec3, Vec3];
					}) as [[Vec3, Vec3], [Vec3, Vec3]];
					expect(distanceToPolyline(mix(ring[0]!, ring[16]!, 0.5), middle)).toBeLessThan(0.003);
					const centre = mix(ring[0]!, ring[16]!, 0.5);
					const reach = 0.75 * Math.hypot(...direction([ring[0]!, ring[16]!]));
					const near = middle.findIndex((at) => close(at, centre, reach));
					const last = middle.findLastIndex((at) => close(at, centre, reach));
					const along = direction([paper(middle[near]!), paper(middle[last]!)]);
					// a middle that points at the learner has no direction on the paper
					if (Math.hypot(...along) > reach / 2) {
						const angle = angleBetween(direction(minor), along);
						expect(Math.min(angle, 180 - angle), `${side}${name} ${i}`).toBeLessThan(8);
					}
					expect(angleBetween(direction(major), direction(minor))).toBeCloseTo(90, 6);
				}
	});

	it('are drawn from what the captions say: the gap for the bone, the two edges for the cord', () => {
		const lesson = neckAt();
		const ring = lineOf(lesson, 'bone-ring-1').points!;
		const thick = Math.hypot(...direction([ring[0]!, ring[16]!]));
		expect(thick / lengthOf(lesson, 'bone-gap')).toBeCloseTo(0.4, 1);
		const across = (id: string, y: number) => {
			const seen = lineOf(lesson, id).points!.map((at) =>
				rotated(at, { yaw: -45, up: 0, roll: 0 })
			);
			return seen.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a))[0];
		};
		for (const y of [-1.4, -1.6, -1.8, -1.95]) {
			expect(across('cord-middle', y)).toBeGreaterThan(across('side-muscle-front', y));
			expect(across('cord-middle', y)).toBeLessThan(across('side-muscle-back', y));
		}
	});

	it('stay round forms on the body of a later Step, where Layers can switch them on', () => {
		const cord = lineOf(neckAt(), 'cord');
		const later = 'onBody' in cord ? cord.onBody?.('vein') : undefined;
		expect(later).toMatchObject({ kind: 'tube', ring: 33, coveredBy: 0.2 });
	});

	it('carry the cross contours of the vein and of the Adam’s apple', () => {
		const lesson = neckAt(LINED_UP, MAN);
		for (const [contour, ring] of [
			['vein-cross-1', 'vein-tube-ring-1'],
			['vein-cross-2', 'vein-tube-ring-2'],
			['apple-cross-1', 'apple-ball-ring-1']
		] as const) {
			const round = lineOf(lesson, ring).points!;
			const off = lineOf(lesson, contour).points!.map((at) => distanceToPolyline(at, round));
			expect(Math.min(...off), contour).toBeLessThan(0.05);
		}
	});

	it('draw the ball of the Adam’s apple only where the apple shows', () => {
		const ids = (shape: Partial<Shape>) => neckAt(LINED_UP, shape).lines.map(({ id }) => id);
		expect(ids(MAN)).toEqual(expect.arrayContaining([...APPLE_ROUND]));
		for (const id of APPLE_ROUND) expect(ids(NEUTRAL)).not.toContain(id);
	});
});

describe('the construction of the collarbone', () => {
	const SIDES = ['', 'far-'];

	it('finds the bend and the end of the bone where the bone is, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, turn: 30, lean: 10 }).lessons.at(-1)!;
			for (const side of SIDES) {
				const bone = lineOf(lesson, `${side}collarbone`).points!;
				const off = (id: string) => distanceToPolyline(pointOf(lesson, `${side}${id}`), bone);
				expect(off('bone-bend'), name).toBeLessThan(0.05);
				expect(off('bone-end'), name).toBeLessThan(0.05);
				expect(close(bone.at(-1)!, pointOf(lesson, `${side}bone-end`), 0.05), name).toBe(true);
			}
		}
	});

	it.each(POSES)('gets there from marks that are already drawn: %s', (_, bend) => {
		const lesson = neckAt(bend);
		for (const side of SIDES) {
			const bar = (id: string) => ends(lesson, `${side}${id}`);
			const mark = (id: string) => pointOf(lesson, `${side}${id}`);
			const [pit, shoulder] = [pointOf(lesson, 'pit'), mark('shoulder')];
			expect(close(bar('bone-up')[0], mix(pit, shoulder, 0.5))).toBe(true);
			expect(close(bar('bone-up')[1], bar('bone-back')[0])).toBe(true);
			expect(close(bar('bone-back')[1], mark('bone-bend'))).toBe(true);
			expect(close(bar('bone-end-back')[0], shoulder)).toBe(true);
			expect(close(bar('bone-end-back')[1], bar('bone-end-in')[0])).toBe(true);
			expect(close(bar('bone-end-in')[1], mark('bone-end'))).toBe(true);
		}
	});

	it.each(POSES)('is parallel to the lines that give the angle: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const way = (id: string) => direction(ends(lesson, id));
		for (const side of SIDES) {
			for (const id of ['bone-back', 'bone-end-back'])
				expect(angleBetween(way(`${side}${id}`), way('pit-back')), id).toBeLessThan(0.01);
			expect(angleBetween(way(`${side}bone-end-in`), way('shoulder-line'))).toBeLessThan(0.01);
		}
		expect(claimErrors(lesson)).toEqual([]);
	});

	it('has the lengths that the caption gives by eye, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, turn: 30, lean: 10 }).lessons.at(-1)!;
			const part = lengthOf(lesson, 'shoulder-line') / 4;
			for (const [id, share] of [
				['bone-back', 1 / 3],
				['bone-end-back', 1 / 2],
				['bone-end-in', 1 / 4]
			] as const)
				expect(lengthOf(lesson, id) / part, `${name} ${id}`).toBeCloseTo(share, 9);
			expect(lengthOf(lesson, 'bone-cut-in') * 2, name).toBeCloseTo(
				lengthOf(lesson, 'bone-gap'),
				9
			);
		}
	});
});

describe('the side muscle and the trapezius', () => {
	const onBodyOf = (bend: Bend, form: string) => {
		const lesson = neckAt(bend);
		return (id: string) => onForm(lesson, id, form);
	};

	it.each(POSES)('start on the ring of the nose base, behind the ear: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const nose = pointOf(lesson, 'nose-base')[1];
		const [back] = ends(lesson, 'ear-back');
		const [front, rear] = ['muscle-top-front', 'muscle-top-back'].map((id) => pointOf(lesson, id));
		for (const top of [front!, rear!]) expect(top[1]).toBeCloseTo(nose, 1);
		expect(back[2] - rear![2]).toBeCloseTo(front![2] - back[2], 1);
		for (const [line, top] of [
			['side-muscle-front', front!],
			['side-muscle-back', rear!]
		] as const)
			expect(close(lineOf(lesson, line).points![0]!, top, 0.02), line).toBe(true);
		const nape = lineOf(lesson, 'trapezius-front').points![0]!;
		expect(nape[1]).toBeCloseTo(nose, 1);
		expect(nape[2]).toBeLessThan(rear![2]);
	});

	it.each(POSES)('leave their feet on the body: %s', (_, bend) => {
		const { toBody } = framesOf(bend);
		const [still, moved] = [onBodyOf(LINED_UP, 'trapezius'), onBodyOf(bend, 'trapezius')];
		for (const id of MUSCLE_LINES)
			expect(
				Math.hypot(...direction([toBody(moved(id).at(-1)!), still(id).at(-1)!])),
				id
			).toBeLessThan(0.09);
	});

	it('end where the captions say, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...LINED_UP }).lessons.at(-1)!;
			const foot = (id: string) => lineOf(lesson, id).points!.at(-1)!;
			expect(
				Math.hypot(...direction([foot('side-muscle-front'), pointOf(lesson, 'pit')])),
				name
			).toBeLessThan(0.15);
			const bone = lineOf(lesson, 'bone-part-1').points!;
			expect(Math.hypot(...direction([foot('side-muscle-back'), bone[0]!])), name).toBeLessThan(
				0.15
			);
			for (const id of ['side-muscle-end-front', 'side-muscle-end-back'])
				expect(distanceToPolyline(foot(id), bone), `${name} ${id}`).toBeLessThan(0.05);
			for (const id of ['side-muscle-end-front', 'side-muscle-end-back']) {
				const back = lineOf(lesson, 'side-muscle-back').points!;
				expect(distanceToPolyline(lineOf(lesson, id).points![0]!, back), id).toBeLessThan(0.03);
			}
			expect(foot('side-muscle-end-back')[0], name).toBeLessThan(pointOf(lesson, 'bone-third')[0]);
			expect(close(foot('trapezius-front'), pointOf(lesson, 'bone-two-thirds'), 0.05), name).toBe(
				true
			);
		}
	});

	it.each(POSES)('build the trapezius from marks that are already drawn: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const on = onBodyOf(bend, 'trapezius');
		for (const side of ['', 'far-']) {
			const mark = (id: string) => pointOf(lesson, `${side}${id}`);
			const [top, corner, foot] = ['trapezius-top', 'trapezius-corner', 'bone-two-thirds'].map(
				mark
			);
			const [front, back] = ['muscle-top-front', 'muscle-top-back'].map(mark);
			expect(back![2] - top![2]).toBeCloseTo((front![2] - back![2]) / 3, 1);
			expect(close(corner!, mark('neck-side'))).toBe(true);
			const [neck, shoulder] = [`${side}trapezius-cut-neck`, `${side}trapezius-cut-shoulder`];
			expect(ends(lesson, neck)).toEqual([top, corner]);
			expect(ends(lesson, shoulder)).toEqual([corner, foot]);
			const edge = on(`${side}trapezius-front`);
			expect(close(edge[0]!, top!, 0.02)).toBe(true);
			expect(close(edge.at(-1)!, foot!, 0.02)).toBe(true);
			expect(distanceToPolyline(corner!, edge)).toBeLessThan(0.25);
		}
	});

	it.each(POSES)('find how high the trapezius stands from the knob: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const part = lengthOf(lesson, 'shoulder-line') / 4;
		for (const side of ['', 'far-']) {
			const bar = (id: string) => ends(lesson, `${side}${id}`);
			const mark = pointOf(lesson, `${side}trapezius-slope-mark`);
			expect(close(bar('trapezius-out')[0], pointOf(lesson, 'knob'))).toBe(true);
			expect(lengthOf(lesson, `${side}trapezius-out`)).toBeCloseTo(0.6 * part, 9);
			expect(close(bar('trapezius-out')[1], bar('trapezius-forward')[0])).toBe(true);
			// the three fifths of the base of the neck, carried on as far again
			expect(close(bar('trapezius-carry')[0], bar('neck-carry')[1])).toBe(true);
			expect(close(bar('trapezius-carry')[1], bar('trapezius-out')[1])).toBe(true);
			expect(lengthOf(lesson, `${side}trapezius-carry`)).toBeCloseTo(
				lengthOf(lesson, `${side}neck-carry`),
				9
			);
			expect(lengthOf(lesson, `${side}trapezius-forward`)).toBeCloseTo(part / 4, 9);
			expect(close(bar('trapezius-forward')[1], mark)).toBe(true);
			expect(bar('trapezius-back')).toEqual([pointOf(lesson, `${side}trapezius-top`), mark]);
			expect(close(bar('trapezius-slope')[0], mark)).toBe(true);
			expect(close(bar('trapezius-slope')[1], pointOf(lesson, `${side}bone-end`), 0.05)).toBe(true);
		}
	});

	it('draw the slope as high as the form gets there, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...LINED_UP }).lessons.at(-1)!;
			const { neck, torso } = neckOf(values as Shape).formsOf('trapezius');
			const [from, to] = ends(lesson, 'trapezius-slope');
			for (const t of [0.2, 0.4, 0.6, 0.8]) {
				const [x, y] = mix(from, to, t);
				// down on the form from above, at every depth
				let top = -Infinity;
				for (let z = -0.7; z < 0; z += 0.1)
					for (let up = y + 0.3; up > Math.max(top, y - 0.3); up -= 0.01)
						if (Math.min(neck([x, up, z]), torso([x, up, z])) < 0) top = up;
				// the steps down read up to 0.01 too low
				expect(Math.abs(top - y), `${name} ${t}`).toBeLessThan(0.081);
			}
			const edge = lineOf(lesson, 'trapezius-top-edge').points!;
			for (const t of [0.3, 0.6, 1])
				expect(distanceToPolyline(mix(from, to, t), edge), `${name} ${t}`).toBeLessThan(0.15);
		}
	});

	it('run down the back from halfway between the top and the middle of the back to the knob', () => {
		const lesson = neckAt();
		const line = lineOf(lesson, 'trapezius-spine').points!;
		expect(close(line[0]!, pointOf(lesson, 'trapezius-spine-top'), 0.02)).toBe(true);
		expect(line[0]![0]).toBeCloseTo(pointOf(lesson, 'trapezius-top')[0] / 2, 1);
		expect(close(line.at(-1)!, pointOf(lesson, 'knob'), 0.05)).toBe(true);
	});

	it('come closer to each other on the way down', () => {
		const lesson = neckAt();
		const [front, back] = ['side-muscle-front', 'side-muscle-back'].map(
			(id) => lineOf(lesson, id).points!
		);
		const apart = (i: number) => Math.hypot(...direction([front!.at(i)!, back!.at(i)!]));
		expect(apart(-1)).toBeLessThan(0.7 * apart(0));
	});

	it('cut the collarbone into three equal parts, on every shape', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, turn: 30, lean: 10 }).lessons.at(-1)!;
			const long = [1, 2, 3].map((n) => {
				const places = lineOf(lesson, `bone-part-${n}`).points!;
				return places
					.slice(1)
					.reduce((sum, at, i) => sum + Math.hypot(...direction([places[i]!, at])), 0);
			});
			for (const part of long) expect(part / long[0]!, name).toBeCloseTo(1, 1);
		}
	});

	it.each(POSES)('leave the hollow sunken between them: %s', (_, bend) => {
		const { toBody } = framesOf(bend);
		const on = onBodyOf(bend, 'trapezius');
		const hollow = toBody(pointOf(neckAt(bend), 'hollow'));
		const nearest = (id: string) =>
			on(id)
				.map((at) => toBody(at))
				.reduce((a, b) => (Math.abs(b[1] - hollow[1]) < Math.abs(a[1] - hollow[1]) ? b : a));
		expect(nearest('side-muscle-end-back')[0]).toBeLessThan(hollow[0]);
		expect(nearest('trapezius-front')[0]).toBeGreaterThan(hollow[0]);
		const { torso, neck } = neckOf(NEUTRAL, bend).formsOf('trapezius');
		const middle = mix(nearest('side-muscle-end-back'), nearest('trapezius-front'), 0.5);
		expect(Math.min(torso(middle), neck(middle))).toBeGreaterThan(0);
	});

	it('are never called stretched or parallel', () => {
		const steps = neckAt().steps.slice(-10);
		expect(steps.map(({ slug }) => slug)).toEqual([
			...['side-muscle', 'side-muscle-end', 'muscle-contours', 'slope-start'],
			...['trapezius', 'trapezius-edge'],
			...['throat', 'vein', 'outline', 'turn-body']
		]);
		const texts = steps.flatMap(({ caption, onPaper }) => plainText([...caption, onPaper]));
		const whys = [...neckAt().lines, ...neckAt().points].map(({ why }) => why);
		expect([...texts, ...whys].join(' ')).not.toMatch(/stretch/i);
		expect(
			texts
				.join(' ')
				.replace(/parallel to the (shoulder line|line back to the pit)/g, '')
				.replace('the shoulder line is parallel to the ear-to-ear axis', '')
		).not.toMatch(/parallel/i);
	});
});

describe('the throat', () => {
	const MAN = STARTING_POINTS.find(({ id }) => id === 'man')!.shape;
	const APPLE = ['adams-apple', 'adams-apple-mark'];
	const throat = (lesson: Lesson) => lesson.steps.find(({ slug }) => slug === 'throat')!;
	const onThroat = (lesson: Lesson, id: string) => onForm(lesson, id, 'throat');

	it.each(POSES)('runs from C to the corner and down to the pit: %s', (_, bend) => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...bend }).lessons.at(-1)!;
			const corner = pointOf(lesson, 'throat-corner');
			const [under, front] = ['throat-under', 'throat-front'].map((id) => onThroat(lesson, id));
			expect(close(under![0]!, pointOf(lesson, 'chin-point'), 0.12), name).toBe(true);
			expect(close(under!.at(-1)!, corner, 0.02), name).toBe(true);
			expect(close(front![0]!, corner, 0.02), name).toBe(true);
			expect(close(front!.at(-1)!, pointOf(lesson, 'pit'), 0.075), name).toBe(true);
		}
	});

	it('has its corner a little above and in front of the end of the line back from C', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...LINED_UP }).lessons.at(-1)!;
			const [x, y, z] = pointOf(lesson, 'throat-corner');
			const end = ends(lesson, 'chin-back')[1];
			expect(x, name).toBeCloseTo(0, 9);
			for (const by of [y - end[1], z - end[2]]) {
				expect(by, name).toBeGreaterThan(0);
				expect(by, name).toBeLessThan(0.15);
			}
		}
	});

	it('is a ridge about as wide as the gap between the collarbones', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...LINED_UP }).lessons.at(-1)!;
			const { neck: before } = neckOf(values as Shape).formsOf('trapezius');
			const { neck: after } = neckOf(values as Shape).formsOf('throat');
			const y = mix(pointOf(lesson, 'throat-corner'), pointOf(lesson, 'pit'), 0.4)[1];
			const out = [...Array(60).keys()].filter((i) => {
				const from: Vec3 = [i / 100, y, -0.15];
				const forward: Vec3 = [0, 0, 1];
				return (
					surfaceDistance(after, from, forward, 1) - surfaceDistance(before, from, forward, 1) >
					0.008
				);
			});
			const wide = (2 * out.length) / 100;
			expect(wide / lengthOf(lesson, 'bone-gap'), name).toBeGreaterThan(0.7);
			expect(wide / lengthOf(lesson, 'bone-gap'), name).toBeLessThan(1.3);
		}
	});

	it('draws the Adam’s apple on Man only, also when sliders have moved', () => {
		for (const { shape } of STARTING_POINTS)
			for (const changed of [shape, { ...shape, neckWidth: 0.1, chinLength: -0.05 }]) {
				const lesson = neckAt(LINED_UP, changed);
				const { show, drawIn, lines, points } = throat(lesson);
				const drawn = [...lines, ...points].map(({ id }) => id);
				for (const id of APPLE) {
					expect(id in show, id).toBe(shape === MAN);
					expect(drawIn.flat().includes(id), id).toBe(shape === MAN);
					expect(drawn.includes(id), id).toBe(shape === MAN);
				}
			}
	});

	it('has one text for every Starting point', () => {
		const texts = STARTING_POINTS.map(({ shape }) => {
			const { caption, onPaper } = throat(neckAt(LINED_UP, shape));
			return plainText([...caption, onPaper]);
		});
		expect(new Set(texts).size).toBe(1);
		expect(texts[0]).toMatch(/Adam’s apple/);
		expect(texts[0]).toMatch(/larger in many men/);
	});

	it('puts the Adam’s apple below the corner, and its mark where it stands out most', () => {
		for (const change of [{}, { chinLength: 0.1 }, { neckWidth: 0.15 }, { neckWidth: -0.15 }]) {
			const lesson = neckAt(LINED_UP, { ...MAN, ...change });
			const [corner, mark, pit] = ['throat-corner', 'adams-apple-mark', 'pit'].map((id) =>
				pointOf(lesson, id)
			);
			const down = (corner![1] - mark![1]) / (corner![1] - pit![1]);
			expect(down).toBeGreaterThan(0.4);
			expect(down).toBeLessThan(0.6);
			const line = onThroat(lesson, 'adams-apple');
			const [top, foot] = [line[0]!, line.at(-1)!];
			const over = (at: Vec3) => at[2] - mix(top, foot, (top[1] - at[1]) / (top[1] - foot[1]))[2];
			// the line lies 0.01 over the skin and the mark on it
			expect(over(mark!)).toBeGreaterThan(0.01);
			for (const at of line) expect(over(at)).toBeLessThan(over(mark!) + 0.011);
		}
	});
	it.each(POSES)('keeps the Adam’s apple about halfway down the throat: %s', (_, bend) => {
		const { toBody } = framesOf(bend);
		const lesson = neckAt(bend, MAN);
		const [corner, mark, pit] = ['throat-corner', 'adams-apple-mark', 'pit'].map((id) =>
			toBody(pointOf(lesson, id))
		);
		const down = (corner![1] - mark![1]) / (corner![1] - pit![1]);
		// a nod folds the throat or pulls it long, and the Adam's apple goes only part of the way
		const off = bend.nod === 0 ? 0.1 : 0.15;
		expect(down).toBeGreaterThan(0.5 - off);
		expect(down).toBeLessThan(0.5 + off);
	});

	it.each(FURTHEST)(
		'leaves the underside of the jaw on the head while the neck is bent: %s',
		(_, bend) => {
			const under = lineOf(neckAt(bend), 'throat-under');
			const still = lineOf(neckAt(), 'throat-under').points!;
			if (under.kind !== 'curve') throw new Error('throat-under');
			const face = headOf(NEUTRAL).fieldOf('cheekbone');
			const onJaw = still.flatMap((at, i) => (face(at) < 0.01 ? [i] : []));
			expect(onJaw.length).toBeGreaterThan(still.length / 2);
			const places = under.followed!(LINED_UP);
			for (const i of onJaw) expect(face(places[i]!)).toBeLessThan(0.012);
		}
	);

	it.each(FURTHEST)('keeps its marks on its lines while the neck is bent: %s', (_, bend) => {
		const lesson = neckAt(bend, MAN);
		for (const [id, line, i] of [
			['throat-corner', 'throat-under', -1],
			['throat-corner', 'throat-front', 0],
			['vein-start', 'vein', 0],
			['vein-end', 'vein', -1]
		] as const) {
			const { followed } = lesson.points.find((each) => each.id === id)!;
			const own = lineOf(lesson, line);
			if (own.kind !== 'curve') throw new Error(id);
			expect(close(followed!(LINED_UP), own.followed!(LINED_UP).at(i)!, 0.01), id).toBe(true);
		}
	});
});

describe('the vein', () => {
	const vein = (lesson: Lesson) => lesson.steps.find(({ slug }) => slug === 'vein')!;

	it('is one light curve on each side, and its caption says when it shows', () => {
		const lesson = neckAt();
		const { drawIn, caption } = vein(lesson);
		expect(drawIn[2]).toEqual(['vein', 'far-vein']);
		for (const id of ['vein', 'far-vein'])
			expect(lineOf(lesson, id)).toMatchObject({ kind: 'curve', light: true });
		expect(plainText(caption)).toMatch(/often shows under strain/);
		expect(plainText(caption)).toMatch(/On a calm neck leave it out/);
	});

	it.each(POSES)('runs from under the jaw corner into the hollow: %s', (_, bend) => {
		const { toBody } = framesOf(bend);
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...bend }).lessons.at(-1)!;
			const points = lineOf(lesson, 'vein').points!;
			const [start, corner] = [points[0]!, pointOf(lesson, 'jaw-corner')];
			expect(Math.hypot(...direction([start, corner])), name).toBeLessThan(0.45);
			const [end, third, outer] = [
				points.at(-1)!,
				pointOf(lesson, 'bone-third'),
				pointOf(lesson, 'bone-two-thirds')
			].map(toBody);
			expect(end![0], name).toBeGreaterThan(third![0]);
			expect(end![0], name).toBeLessThan(mix(third!, outer!, 0.5)[0]);
			expect(end![1] - third![1], name).toBeGreaterThan(0);
			expect(end![1] - third![1], name).toBeLessThan(0.2);
		}
	});

	it('crosses the side muscle from its front edge to behind its second end', () => {
		for (const [name, values] of LEARNER_SHAPES) {
			const lesson = HEAD_MODEL.resolve({ ...values, ...LINED_UP }).lessons.at(-1)!;
			const on = (id: string) => onForm(lesson, id, 'vein');
			// how far round the neck a line is, at the height of a place
			const round = (id: string, height: number) => {
				const [x, , z] = on(id).reduce((a, b) =>
					Math.abs(b[1] - height) < Math.abs(a[1] - height) ? b : a
				);
				return Math.atan2(x, z + 0.3);
			};
			const start = on('vein')[1]![1];
			const foot = on('vein').at(-3)![1];
			expect(round('vein', start), name).toBeGreaterThan(round('side-muscle-front', start));
			expect(round('vein', start), name).toBeLessThan(round('side-muscle-back', start));
			expect(round('vein', foot), name).toBeGreaterThan(round('side-muscle-back', foot));
			expect(round('vein', foot), name).toBeGreaterThan(round('side-muscle-end-back', foot));
		}
	});
});

describe('the end of the Lesson', () => {
	const last = (lesson = neckAt()) =>
		lesson.steps.slice(-2) as [Lesson['steps'][0], Lesson['steps'][0]];

	it('draws one outline on the finished figure', () => {
		const [outline] = last();
		expect(outline.drawIn).toEqual(['outline']);
		expect(Object.entries(outline.show).filter(([, show]) => show === 'bold')).toEqual([
			['outline', 'bold']
		]);
		expect(outline).toMatchObject({ form: 'ears-inside', body: FINISHED_NECK });
	});

	it('then adds nothing: the learner turns the body with the note', () => {
		const [outline, turn] = last();
		expect(turn.drawIn).toEqual([]);
		expect(turn).toMatchObject({ turnNote: true, form: outline.form, body: outline.body });
		expect(turn).not.toHaveProperty('proportionNote');
		const drawnBefore = new Set(
			neckAt()
				.steps.slice(0, -1)
				.flatMap(({ show }) => Object.keys(show))
		);
		for (const id of Object.keys(turn.show)) expect(drawnBefore, id).toContain(id);
	});

	it.each(POSES)('shows both lines and both planes that the turn is read from: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const { show } = last(lesson)[1];
		for (const id of ['shoulder-line', 'ear-to-ear-axis', 'body-plane', 'middle-plane'])
			expect(show, id).toHaveProperty(id);
		expect(claimErrors(lesson)).toEqual([]);
	});
});

describe('the arcs', () => {
	it.each(POSES)('join each mark of the head to the line that has left it: %s', (_, bend) => {
		const lesson = neckAt(bend);
		const { toBody } = framesOf(bend);
		const far = (at: Vec3) => Math.hypot(...direction([PIVOT, at]));
		for (const [id, line, mark] of [
			['chin-arc', 'knob-back', 'chin-point'],
			['chin-arc', 'pit-drop', 'chin-point'],
			['ear-arc', 'shoulder-carry', 'ear-point'],
			['far-ear-arc', 'far-shoulder-carry', 'far-ear-point']
		] as const) {
			const arc = lineOf(lesson, id).points!;
			const [start] = ends(lesson, line);
			expect(close(arc[0]!, start), line).toBe(true);
			expect(close(arc.at(-1)!, pointOf(lesson, mark)), mark).toBe(true);
			// a nod has another middle than a turn and a lean
			if (bend.nod !== 0) continue;
			for (const at of arc) expect(far(toBody(at)), id).toBeCloseTo(far(start), 9);
		}
	});
});

describe('the texts of the Neck Lesson', () => {
	it.each(neckAt().steps.map((each) => [each.slug, each] as const))(
		'keep their limits: %s',
		(_, { caption, onPaper }) => {
			expect(plainText(caption).split(' ').length).toBeLessThanOrEqual(150);
			expect(plainText([onPaper]).split(' ').length).toBeLessThanOrEqual(35);
		}
	);
});

describe('a turn or a lean', () => {
	it('makes no line, mark or Step of the head again', () => {
		const [before, after] = [guideAt(), guideAt({ turn: 30, lean: 10, nod: 0 })];
		expect(after.free).toBe(before.free);
		expect(after.lessons.slice(0, 2)).toEqual(before.lessons.slice(0, 2));
		for (const i of [0, 1]) expect(after.lessons[i]).toBe(before.lessons[i]);
		const [still, moved] = [before, after].map(({ lessons }) => lessons[2]!) as [Lesson, Lesson];
		const again = moved.lines.filter((line, i) => line !== still.lines[i]).map(({ id }) => id);
		expect(new Set(again)).toEqual(
			new Set([
				...BARS,
				...PARTS,
				...SHOULDER_LINES,
				...BASE_LINES,
				...ARCS,
				...SKIN_LINES,
				...GAP_LINES,
				...BONE_BARS,
				...bothOf([
					...['trapezius-carry', 'trapezius-out', 'trapezius-forward'],
					...['trapezius-back', 'trapezius-slope'],
					...['trapezius-cut-neck', 'trapezius-cut-shoulder']
				]),
				...['top-back', 'chin-back'],
				...['throat-under', 'throat-front'],
				...moved.lines.flatMap(({ id, bodyBox }) => (bodyBox ? [id] : []))
			])
		);
		expect(moved.points.filter((each, i) => each !== still.points[i]).map(({ id }) => id)).toEqual([
			'pit',
			'shoulder',
			'far-shoulder',
			'knob',
			'neck-side',
			'far-neck-side',
			'neck-top',
			'far-neck-top',
			...['bone-bend', 'bone-end', 'far-bone-bend', 'far-bone-end'],
			...['muscle-top-front', 'muscle-top-back', 'bone-third'],
			...['far-muscle-top-front', 'far-muscle-top-back', 'far-bone-third'],
			...[
				'trapezius-top',
				'trapezius-spine-top',
				'trapezius-slope-mark',
				'trapezius-corner',
				'bone-two-thirds',
				'hollow'
			],
			...[
				'far-trapezius-top',
				'far-trapezius-spine-top',
				'far-trapezius-slope-mark',
				'far-trapezius-corner'
			],
			...['far-bone-two-thirds', 'far-hollow'],
			...['throat-corner', 'vein-start', 'vein-end', 'far-vein-start', 'far-vein-end']
		]);
	});

	it('leaves the marks of the head where they are, also those that the Step uses', () => {
		expect(pointOf(neckAt({ turn: 60, lean: 30, nod: 0 }), 'chin-point')).toEqual(
			pointOf(neckAt(), 'chin-point')
		);
	});

	it('turns the ticks of a bar with the body', () => {
		const across = lineOf(neckAt({ turn: 60, lean: 0, nod: 0 }), 'head-height').across!;
		expect(across).toHaveLength(2);
		expect(
			angleBetween(
				across[0]!,
				direction([
					[0, 0, 0],
					[1, 0, 0]
				])
			)
		).toBeCloseTo(60, 6);
	});
});
