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
