import { describe, expect, it } from 'vitest';
import { resolveLesson, settingCases } from '#lib/guides/lesson.ts';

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

describe('resolveLesson', () => {
	it('fades the form in only on the Step where it first appears from none', () => {
		const step = (form: string) => ({
			slug: form,
			title: '',
			caption: '',
			onPaper: '',
			show: {},
			drawIn: [],
			form
		});
		const records = { lines: [], points: [], families: [], numbers: [] };
		const steps = ['none', 'ball', 'ball', 'sliced'].map((form, i) => ({
			...step(form),
			slug: `s${i}`
		}));
		const lesson = resolveLesson({ id: 'l', title: '', steps }, records);
		expect(lesson.steps.map((s) => s.fadeIn)).toEqual([false, true, false, false]);
		const opensWithForm = resolveLesson({ id: 'l', title: '', steps: [step('ball')] }, records);
		expect(opensWithForm.steps[0]!.fadeIn).toBe(true);
	});

	it('refuses a caption with a bare number', () => {
		const step = {
			slug: 's',
			title: '',
			caption: 'Split R in 3.',
			onPaper: '',
			show: {},
			drawIn: [],
			form: 'f'
		};
		const records = { lines: [], points: [], families: [], numbers: [] };
		expect(() => resolveLesson({ id: 'l', title: '', steps: [step] }, records)).toThrow(
			'Step s: caption has a bare number; refer to a number by id'
		);
	});
});
