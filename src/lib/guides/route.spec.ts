import { describe, expect, it } from 'vitest';
import { resolveLesson } from '#lib/guides/lesson.ts';
import { addressesOf, firstStep, stepAt } from '#lib/guides/route.ts';

const records = { values: {}, lines: [], points: [], families: [], numbers: [] };
const lesson = (id: string, slugs: string[]) =>
	resolveLesson(
		{
			id,
			title: id,
			start: { label: '', text: '' },
			steps: slugs.map((slug) => ({
				slug,
				title: slug,
				caption: '',
				onPaper: '',
				show: {},
				drawIn: [],
				form: 'none'
			}))
		},
		records
	);
const short = lesson('short', ['circle', 'outline']);
const long = lesson('long', ['circle', 'cross', 'outline']);
const lessons = [short, long];

describe('Step addresses', () => {
	it('lists every Step of every Lesson', () => {
		expect(addressesOf(lessons)).toEqual([
			'short/circle',
			'short/outline',
			'long/circle',
			'long/cross',
			'long/outline'
		]);
	});

	it('starts a Lesson at its first Step', () => {
		expect(firstStep(long)).toBe('long/circle');
	});

	it('finds a Step in its own Lesson, with its neighbours there', () => {
		expect(stepAt(lessons, 'long/cross')).toEqual({
			lesson: long,
			step: long.steps[1],
			number: 2,
			back: 'long/circle',
			next: 'long/outline'
		});
		expect(stepAt(lessons, 'short/circle')).toMatchObject({ number: 1, next: 'short/outline' });
	});

	it('has no neighbour past either end of a Lesson', () => {
		expect(stepAt(lessons, 'long/circle')?.back).toBeUndefined();
		expect(stepAt(lessons, 'short/outline')?.next).toBeUndefined();
	});

	it('takes the address with the slash that the route keeps at its end', () => {
		expect(stepAt(lessons, 'long/cross/')?.number).toBe(2);
	});

	it.each(['short/cross', 'other/circle', 'long', 'long/', 'long/cross/more', ''])(
		'finds nothing at "%s"',
		(rest) => {
			expect(stepAt(lessons, rest)).toBeUndefined();
		}
	);
});
