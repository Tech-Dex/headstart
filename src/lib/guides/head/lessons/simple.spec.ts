import { expect, describe, it } from 'vitest';
import { lessons, lessonOf, lesson, line, point } from '#lib/guides/head/spec-helpers.ts';
import { plainText } from '#lib/guides/lesson.ts';

describe('simple head', () => {
	const simple = lessonOf('simple');
	const own = simple.steps.slice(7);
	const simpleStep = (slug: string) => simple.steps.find((s) => s.slug === slug)!;

	it('builds the head in 19 Steps', () => {
		expect(simple.steps.map((s) => [s.title, s.form])).toEqual([
			['Circle', 'none'],
			['Centre cross', 'ball'],
			['Face point', 'ball'],
			['Radius to F', 'ball'],
			['Brow line', 'ball'],
			['Ear-to-ear axis', 'ball'],
			['Centre line and middle plane', 'ball'],
			['Flat sides', 'sliced'],
			['Heights of the face', 'sliced'],
			['Jaw and chin', 'jaw'],
			['Side of the jaw', 'jaw'],
			['Round the sides', 'cheekbone'],
			['Face rules', 'cheekbone'],
			['Eyes', 'lids'],
			['Brows', 'brows'],
			['Nose', 'nose-shape'],
			['Mouth', 'mouth'],
			['Ears', 'ears-inside'],
			['Outline', 'ears-inside']
		]);
	});

	it('opens with the same seven Steps as the Full Lesson, under the same middle plane rule', () => {
		expect(simple.steps.slice(0, 7)).toEqual(lesson.steps.slice(0, 7));
		expect(simple.middle).toEqual(lesson.middle);
	});

	it('comes first, so the Free view offers it before the Full Lesson and the Neck Lesson', () => {
		expect(lessons.map((l) => [l.title, l.start.label])).toEqual([
			['Simple head', 'Start simplified lesson'],
			['Full construction', 'Start lesson'],
			['Neck', 'Start neck lesson']
		]);
		expect(lesson.shorter?.id).toBe('simple');
	});

	it.each(own.map((s) => [s.slug, s] as const))(
		'keeps %s short, with the Proportion note open',
		(_, { caption, onPaper, proportionNote }) => {
			expect(plainText(caption).split(' ').length).toBeLessThanOrEqual(80);
			expect(plainText([onPaper]).split(' ').length).toBeLessThanOrEqual(35);
			expect(proportionNote).toBe(true);
		}
	);

	it('draws both axes of the side slice before the slice', () => {
		const drawn = simpleStep('flat-sides').drawIn.flat();
		const order = ['slice-major', 'slice-minor', 'side-slice'].map((id) => drawn.indexOf(id));
		expect(order).not.toContain(-1);
		expect(order).toEqual(order.toSorted((a, b) => a - b));
	});

	it('draws the line through each slice centre that the side of the jaw starts from', () => {
		expect(simpleStep('heights').drawIn).toContainEqual([
			'slice-front-back',
			'far-slice-front-back'
		]);
		const drawn = simpleStep('jaw-side').drawIn.flat();
		for (const id of ['jaw-side-line', 'jaw-side-tone', 'jaw-low-line', 'jaw-turn-tone'])
			expect(drawn).toEqual(expect.arrayContaining([id, `far-${id}`]));
		expect(simpleStep('jaw-side').show['slice-front-back']).toBe('normal');
	});

	it('shows no line that only carries a length from one place to another', () => {
		for (const { slug, show } of own)
			for (const id of Object.keys(show))
				expect(`${slug}: ${id}`).not.toMatch(/: .*(carry|-forward|-swing|quarter-)/);
	});

	it('places the features where its captions say', () => {
		const x = (id: string) => point(id)[0];
		expect(x('wing')).toBeCloseTo(x('inner-corner'), 6);
		expect(x('mouth-end')).toBeGreaterThan(x('inner-corner'));
		expect(x('mouth-end')).toBeLessThan(x('pupil'));
		expect(x('brow-start')).toBeCloseTo(x('inner-corner'), 6);
		expect(x('brow-peak')).toBeGreaterThan(x('pupil'));
		expect(x('brow-peak')).toBeLessThan(x('outer-corner'));
		expect(x('brow-tail')).toBeGreaterThan(x('outer-corner'));
		expect(x('outer-corner') / line('eye-rule').points![1]![0]).toBeCloseTo(3 / 4, 6);
	});
});
