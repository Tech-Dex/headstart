import { describe, expect, it } from 'vitest';
import { angleBetween, claimErrors, direction } from '#lib/guides/claims.ts';
import { framesOf, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import { NEUTRAL, type Shape } from '#lib/guides/head/shape.ts';
import { close, FURTHEST, LEARNER_SHAPES } from '#lib/guides/head/spec-helpers.ts';
import { highlightOf } from '#lib/guides/highlight.ts';
import { settingCases, type Vec3 } from '#lib/guides/lesson.ts';

const guideAt = (bend: Bend = LINED_UP, shape: Partial<Shape> = {}) =>
	HEAD_MODEL.resolve({ ...NEUTRAL, ...shape, ...bend });
const neckAt = (bend?: Bend, shape?: Partial<Shape>) =>
	guideAt(bend, shape).lessons.find(({ id }) => id === 'neck')!;
type Lesson = ReturnType<typeof neckAt>;

const lineOf = (lesson: Lesson, id: string) => lesson.lines.find((line) => line.id === id)!;
const ends = (lesson: Lesson, id: string) => lineOf(lesson, id).points as readonly [Vec3, Vec3];
const pointOf = (lesson: Lesson, id: string) => lesson.points.find((each) => each.id === id)!.at;
const lengthOf = (lesson: Lesson, id: string) => {
	const [a, b] = ends(lesson, id);
	return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};

const POSES = [['lined up', LINED_UP], ...FURTHEST] as const;
const BARS = ['head-top', 'head-height', 'pit-drop', 'pit-back'];
const PARTS = ['part-1', 'part-2', 'part-3', 'part-4'];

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

	it('is tried on 73 cases by the Claim test, the poses among them', () => {
		const cases = settingCases(HEAD_MODEL);
		expect(cases).toHaveLength(73);
		for (const [name, ends] of [
			['turn', [-60, 60]],
			['lean', [-30, 30]]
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
		[{ turn: 0, lean: 0 }, ['front-back', 'up-down', 'up-down', 'front-back']],
		// a turn goes round the up-down axis, a lean round the front-back axis
		[{ turn: 20, lean: 0 }, ['body-front-back', 'up-down', 'up-down', 'body-front-back']],
		[{ turn: 0, lean: 20 }, ['front-back', 'body-up-down', 'body-up-down', 'front-back']],
		[
			{ turn: 20, lean: 20 },
			['body-front-back', 'body-up-down', 'body-up-down', 'body-front-back']
		],
		[{ turn: 0.4, lean: 0 }, ['front-back', 'up-down', 'up-down', 'front-back']],
		[{ turn: 0.6, lean: 0 }, ['body-front-back', 'up-down', 'up-down', 'body-front-back']]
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

describe('a turn or a lean', () => {
	it('makes no line, mark or Step of the head again', () => {
		const [before, after] = [guideAt(), guideAt({ turn: 30, lean: 10 })];
		expect(after.free).toBe(before.free);
		expect(after.lessons.slice(0, 2)).toEqual(before.lessons.slice(0, 2));
		for (const i of [0, 1]) expect(after.lessons[i]).toBe(before.lessons[i]);
		const [still, moved] = [before, after].map(({ lessons }) => lessons[2]!) as [Lesson, Lesson];
		const again = moved.lines.filter((line, i) => line !== still.lines[i]).map(({ id }) => id);
		expect(new Set(again)).toEqual(new Set([...BARS, ...PARTS]));
		expect(moved.points.filter((each, i) => each !== still.points[i]).map(({ id }) => id)).toEqual([
			'pit'
		]);
	});

	it('leaves the marks of the head where they are, also those that the Step uses', () => {
		expect(pointOf(neckAt({ turn: 60, lean: 30 }), 'chin-point')).toEqual(
			pointOf(neckAt(), 'chin-point')
		);
	});

	it('turns the ticks of a bar with the body', () => {
		const across = lineOf(neckAt({ turn: 60, lean: 0 }), 'head-height').across!;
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
