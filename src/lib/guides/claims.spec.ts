import { describe, expect, it } from 'vitest';
import { claimErrors } from '#lib/guides/claims.ts';
import { readyGuides } from '#lib/guides/index.ts';
import {
	defaultValues,
	resolveLesson,
	settingCases,
	shapeNotes,
	type Line,
	type LessonData,
	type MovedMark,
	type NumberRecord,
	type Point,
	type Records,
	type StandardMark,
	type StepData
} from '#lib/guides/lesson.ts';

const plane: Line = {
	id: 'plane',
	label: 'Middle plane',
	colour: '--line-centre',
	kind: 'plane',
	points: [],
	why: ''
};
const centre: Line = { ...plane, id: 'centre', label: 'Centre line', kind: 'curve' };
const axis: Line = {
	id: 'axis',
	label: 'Axis',
	colour: '--line-axes',
	kind: 'straight',
	family: 'up',
	points: [
		[0, -1, 0],
		[0, 1, 0]
	],
	why: ''
};
const member: Line = {
	...axis,
	id: 'member',
	points: [
		[0.5, 0, 1],
		[0.5, 2, 1]
	]
};
const length: NumberRecord = { id: 'len', value: 2, unit: 'R', ref: 'member', source: 'loomis' };

const records = (changes: Partial<Records> = {}): Records => ({
	values: {},
	lines: [plane, centre, axis, member],
	points: [],
	families: [{ id: 'up', label: 'Up', why: '', reference: 'axis' }],
	numbers: [length],
	...changes
});

const one: StepData = {
	slug: 'one',
	title: '',
	caption: '',
	onPaper: '',
	show: { axis: 'bold' },
	drawIn: ['axis'],
	form: 'f'
};
const two: StepData = {
	...one,
	slug: 'two',
	caption: 'The member is {len}.',
	show: { axis: 'normal', plane: 'faint', centre: 'bold', member: 'bold' },
	drawIn: ['centre', 'member']
};

const lesson = (steps: StepData[] = [one, two]): LessonData => ({
	id: 'fixture',
	title: 'Fixture',
	start: { label: '', text: '' },
	middle: { plane: 'plane', centre: 'centre', allowedBefore: ['axis'] },
	steps
});

const errors = (data = lesson(), all = records()) => claimErrors(resolveLesson(data, all));

describe('Claim test', () => {
	it('passes a lesson whose Claims are true', () => {
		expect(errors()).toEqual([]);
	});

	it('fails when two Steps share a slug', () => {
		expect(errors(lesson([one, { ...two, slug: 'one' }]))).toEqual([
			'fixture: Step slug "one" is not unique'
		]);
	});

	it('passes a name marked once in each text, for a line the Step newly draws', () => {
		const marked = { ...two, caption: 'The [member](member).', onPaper: 'A [member](member).' };
		expect(errors(lesson([one, marked]))).toEqual([]);
	});

	it.each([
		['of an earlier Step, drawn in again', { ...two, drawIn: ['axis', 'member'] }],
		['the Step only shows', { ...two, drawIn: ['member'] }]
	])('fails when a marked name belongs to a line %s', (_, step) => {
		const show = { ...two.show, axis: 'bold' } as const;
		expect(errors(lesson([one, { ...step, show, caption: 'The [axis](axis).' }]))).toEqual([
			'fixture: Step "two" marks "axis" in its caption, but does not newly draw it'
		]);
	});

	it('passes a name marked for the far line of a pair that an earlier Step drew on one side only', () => {
		const near = { ...one, nearOnly: ['axis'] };
		const across = {
			...two,
			show: { ...two.show, axis: 'bold' },
			drawIn: ['axis', 'member'],
			caption: 'The [axis](axis).'
		} as const;
		expect(errors(lesson([near, across]))).toEqual([]);
		expect(errors(lesson([near, { ...across, nearOnly: ['axis'] }]))).toHaveLength(1);
	});

	it('fails when a line is marked twice in one text', () => {
		const twice = { ...two, onPaper: 'A [member](member), the [member](member).' };
		expect(errors(lesson([one, twice]))).toEqual([
			'fixture: Step "two" marks "member" twice in its On paper text'
		]);
	});

	it('fails when a family member is more than 0.5° from its Reference line', () => {
		const bent = (degrees: number) => {
			const t = Math.tan((degrees * Math.PI) / 180);
			const tilted: Line = {
				...member,
				points: [
					[0.5, 0, 1],
					[0.5 + 2 * t, 2, 1]
				]
			};
			return errors(lesson(), records({ lines: [plane, centre, axis, tilted] }));
		};
		expect(bent(0.4)).toEqual([]);
		expect(bent(0.6)).toEqual(['fixture: "member" is 0.6° from its Reference line "axis"']);
	});

	it('fails when a curve has a family', () => {
		const curved = { ...centre, family: 'up' } as unknown as Line;
		expect(errors(lesson(), records({ lines: [plane, curved, axis, member] }))).toEqual([
			'fixture: "centre" is not straight but has family "up"'
		]);
	});

	it('fails when a paper line is square to something that is no straight line', () => {
		const ruled = {
			id: 'ruled',
			label: 'Ruled',
			colour: '--line-ink',
			kind: 'paper',
			why: '',
			squareTo: 'gone'
		} as const;
		expect(errors(lesson(), records({ lines: [plane, centre, axis, member, ruled] }))).toEqual([
			'fixture: "ruled" is square to "gone", which is no straight line'
		]);
	});

	it('fails when a plane or paper line has a family', () => {
		const flat = { ...plane, family: 'up' } as unknown as Line;
		const paper = {
			id: 'cross',
			label: 'Cross',
			colour: '--line-ink',
			kind: 'paper',
			family: 'up',
			why: ''
		} as unknown as Line;
		expect(errors(lesson(), records({ lines: [flat, centre, axis, member, paper] }))).toEqual([
			'fixture: "plane" is not straight but has family "up"',
			'fixture: "cross" is not straight but has family "up"'
		]);
	});

	it('fails when a draw-in order names a line that is not bold in its Step', () => {
		const late = { ...two, drawIn: ['axis', 'member'] };
		expect(errors(lesson([one, late]))).toEqual([
			'fixture: Step "two" draws in "axis", which is not bold there'
		]);
	});

	it('checks every line of a draw-in group', () => {
		expect(errors(lesson([one, { ...two, drawIn: [['centre', 'member']] }]))).toEqual([]);
		expect(errors(lesson([one, { ...two, drawIn: [['centre', 'axis']] }]))).toEqual([
			'fixture: Step "two" draws in "axis", which is not bold there'
		]);
	});

	it('fails when a caption number has no drawn reference shown in its Step', () => {
		const hidden = {
			...two,
			show: { axis: 'normal', plane: 'faint', centre: 'bold' },
			drawIn: ['centre']
		} as const;
		expect(errors(lesson([one, hidden]))).toEqual([
			'fixture: Step "two" uses number "len" but does not show its reference "member"'
		]);
	});

	it('fails when a form-building Lesson shows a line before the middle plane and centre line', () => {
		const early = { ...one, show: { axis: 'bold', member: 'bold' } } as const;
		expect(errors(lesson([early, two]))).toEqual([
			'fixture: Step "one" shows "member" before the middle plane and centre line'
		]);
	});

	it('fails when a form-building Lesson hides the middle plane or centre line later', () => {
		const three = {
			...two,
			slug: 'three',
			show: { axis: 'normal', plane: 'faint', member: 'normal' },
			drawIn: []
		} as const;
		expect(errors(lesson([one, two, three]))).toEqual(['fixture: Step "three" hides "centre"']);
	});

	it('fails when a Step shows an id that is no line or point', () => {
		expect(errors(lesson([{ ...one, show: { axis: 'bold', typo: 'bold' } }, two]))).toContain(
			'fixture: Step "one" shows "typo", which is no line or point'
		);
	});

	describe('on a moved mark', () => {
		const point = (id: string, at: Point['at']): Point => ({
			id,
			label: 'Mark',
			name: 'Mark',
			why: '',
			at,
			lines: []
		});
		const standard = (id: string): StandardMark => ({
			id,
			name: 'Mark',
			points: [id, `far-${id}`],
			at: [0.5, 1, 0],
			level: [1, 0, 0]
		});
		const moving = (ids: string[]) =>
			resolveLesson(
				lesson([one, { ...two, places: ids }]),
				records({
					points: ids.flatMap((id) => [
						point(id, [0.6, 0.8, 0.004]),
						point(`far-${id}`, [-0.6, 0.8, 0.004])
					]),
					standards: ids.map(standard)
				})
			);
		const withMove = (change: Partial<MovedMark>) => {
			const all = moving(['m']);
			const [first, second] = all.steps;
			return claimErrors({
				...all,
				steps: [first!, Object.assign(second!, { moved: [{ ...second!.moved[0]!, ...change }] })]
			});
		};

		it('passes a note that says what its bars show', () => {
			const all = moving(['m']);
			expect(shapeNotes(all.steps[1]!.moved)).toEqual([
				'Mark: 0.1 R further out and 0.2 R lower than the standard place.'
			]);
			expect(claimErrors(all)).toEqual([]);
		});

		it('fails when the note gives another length or direction than its bars', () => {
			for (const said of ['0.1 R further out and 0.3 R lower', '0.1 R further in and 0.2 R lower'])
				expect(withMove({ said })).toEqual([
					expect.stringContaining(`"two" moves "m", but its note says "${said}"`)
				]);
		});

		it('fails when the label on the Stage says something else than its bars', () => {
			expect(withMove({ tag: 'Mark: 0.1 R in, 0.2 R lower' })).toEqual([
				expect.stringContaining('"two" moves "m", but its label says "Mark: 0.1 R in, 0.2 R lower"')
			]);
		});

		it('fails when a bar does not run from the standard place to the real one', () => {
			expect(
				withMove({
					bars: [
						[
							[0.5, 1, 0],
							[0.6, 1, 0]
						],
						[
							[0.65, 1, 0],
							[0.65, 0.8, 0]
						]
					]
				})
			).toContain(
				'fixture: Step "two" moves "m", but its bars do not run from the standard place to the real one'
			);
		});

		it('fails when a Step has more than three', () => {
			const ids = ['a', 'b', 'c', 'd'];
			expect(claimErrors(moving(ids.slice(1)))).toEqual([]);
			expect(claimErrors(moving(ids))).toEqual([
				'fixture: Step "two" has 4 moved marks, more than 3'
			]);
		});
	});

	it('fails when a measured number differs from a fresh measurement beyond the tolerance', () => {
		const measured = (fresh: number) =>
			errors(
				lesson(),
				records({ numbers: [{ ...length, source: 'measured', measure: () => fresh }] })
			);
		expect(measured(2.004)).toEqual([]);
		expect(measured(2.02)).toEqual([
			'fixture: number "len" is 2 but measures 2.02 (tolerance 0.005)'
		]);
	});
});

const models = await Promise.all(
	readyGuides().map(async (guide) => [guide.id, await guide.model()] as const)
);

describe('every Guide model', () => {
	it.each(models)('%s has no moved mark at its defaults', (_, model) => {
		const { lessons } = model.resolve(defaultValues(model.settings));
		expect(lessons.flatMap(({ steps }) => steps.flatMap(({ moved }) => moved))).toEqual([]);
	});

	for (const [id, model] of models)
		for (const values of settingCases(model.settings))
			it(`${id} makes only true Claims at ${JSON.stringify(values)}`, () => {
				expect(model.resolve(values).lessons.flatMap(claimErrors)).toEqual([]);
			});
});
