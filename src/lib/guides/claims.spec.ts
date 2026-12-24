import { describe, expect, it } from 'vitest';
import { claimErrors } from '#lib/guides/claims.ts';
import { readyGuides } from '#lib/guides/index.ts';
import {
	resolveLesson,
	settingCases,
	type Line,
	type LessonData,
	type NumberRecord,
	type Records,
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
	for (const [id, model] of models)
		for (const values of settingCases(model.settings))
			it(`${id} makes only true Claims at ${JSON.stringify(values)}`, () => {
				expect(model.resolve(values).lessons.flatMap(claimErrors)).toEqual([]);
			});
});
