import { error } from '@sveltejs/kit';
import { readyGuides, type ReadyGuide } from '#lib/guides/index.ts';
import { defaultValues, type ResolvedLesson } from '#lib/guides/lesson.ts';
import type { EntryGenerator, PageLoad } from './$types';

const stepRest = (lesson: ResolvedLesson | undefined, index: number) => {
	const step = lesson?.steps[index];
	return lesson && step && `${lesson.id}/${step.slug}`;
};

async function lessonsOf(guide: ReadyGuide) {
	const model = await guide.model();
	// shortcut: resolves at default settings; resolve with the learner's settings once the Rail sets them.
	return model.resolve(defaultValues(model.settings));
}

export const entries: EntryGenerator = async () =>
	(
		await Promise.all(
			readyGuides().map(async (guide) => [
				{ guide: guide.id, rest: '' },
				...(await lessonsOf(guide)).lessons.flatMap((lesson) =>
					lesson.steps.map((_, index) => ({ guide: guide.id, rest: stepRest(lesson, index)! }))
				)
			])
		)
	).flat();

export const load: PageLoad = async ({ params }) => {
	const guide = readyGuides().find((ready) => ready.id === params.guide);
	if (!guide) error(404);
	const { lessons, free, records } = await lessonsOf(guide);

	const rest = params.rest.replace(/\/$/, '');
	if (rest === '') return { guide, records, free, start: stepRest(lessons[0], 0) };

	const [lessonId, slug, ...extra] = rest.split('/');
	const lesson = lessons.find((each) => each.id === lessonId);
	const index = lesson?.steps.findIndex((each) => each.slug === slug) ?? -1;
	const step = lesson?.steps[index];
	if (!lesson || !step || extra.length > 0) error(404);

	return {
		guide,
		records,
		lesson: lesson.title,
		step,
		number: index + 1,
		count: lesson.steps.length,
		back: stepRest(lesson, index - 1),
		next: stepRest(lesson, index + 1)
	};
};
