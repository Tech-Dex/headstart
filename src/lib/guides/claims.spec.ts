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
import { GUIDE_MODELS } from '#lib/guides/models.ts';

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
	form: 'f'
};
const two: StepData = {
	...one,
	slug: 'two',
	caption: 'The member is {len}.',
	show: { axis: 'normal', plane: 'faint', centre: 'bold', member: 'bold' }
};

const lesson = (steps: StepData[] = [one, two]): LessonData => ({
	id: 'fixture',
	title: 'Fixture',
	middle: { plane: 'plane', centre: 'centre', base: ['axis'] },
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

	it('fails when a caption number has no drawn reference shown in its Step', () => {
		const hidden = { ...two, show: { axis: 'normal', plane: 'faint', centre: 'bold' } } as const;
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
			show: { axis: 'normal', plane: 'faint', member: 'normal' }
		} as const;
		expect(errors(lesson([one, two, three]))).toEqual(['fixture: Step "three" hides "centre"']);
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

describe('setting cases', () => {
	it('are the defaults, then each setting at its minimum and maximum', () => {
		const settings = [
			{ id: 'a', min: 0, max: 2, default: 1 },
			{ id: 'b', min: -1, max: 1, default: 0 }
		];
		expect(settingCases(settings)).toEqual([
			{ a: 1, b: 0 },
			{ a: 0, b: 0 },
			{ a: 2, b: 0 },
			{ a: 1, b: -1 },
			{ a: 1, b: 1 }
		]);
	});
});

describe('every Guide model', () => {
	it('exists for every ready Guide', () => {
		expect(readyGuides().filter((guide) => !(guide.id in GUIDE_MODELS))).toEqual([]);
	});

	for (const [id, model] of Object.entries(GUIDE_MODELS))
		for (const values of settingCases(model.settings))
			it(`${id} makes only true Claims at ${JSON.stringify(values)}`, () => {
				expect(model.resolve(values).lessons.flatMap(claimErrors)).toEqual([]);
			});
});
