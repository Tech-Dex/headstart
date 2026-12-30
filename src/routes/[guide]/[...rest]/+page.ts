import { error } from '@sveltejs/kit';
import { readyGuides, type ReadyGuide } from '#lib/guides/index.ts';
import { defaultValues } from '#lib/guides/lesson.ts';
import { addressesOf, firstStep, stepAt } from '#lib/guides/route.ts';
import type { EntryGenerator, PageLoad } from './$types';

async function modelOf(guide: ReadyGuide) {
	const model = await guide.model();
	return { model, lessons: model.resolve(defaultValues(model.settings)).lessons };
}

export const entries: EntryGenerator = async () =>
	(
		await Promise.all(
			readyGuides().map(async (guide) =>
				['', ...addressesOf((await modelOf(guide)).lessons)].map((rest) => ({
					guide: guide.id,
					rest
				}))
			)
		)
	).flat();

export const load: PageLoad = async ({ params }) => {
	const guide = readyGuides().find((ready) => ready.id === params.guide);
	if (!guide) error(404);
	const { model, lessons } = await modelOf(guide);
	const { rest } = params;

	if (rest === '') return { guide, model, rest };

	const at = stepAt(lessons, rest);
	if (!at) error(404);
	const { lesson, number, back, next } = at;
	const nextLesson = lessons.find(({ id }) => id === lesson.nextLesson);
	const shorter = lessons.find(({ id }) => id === lesson.shorter?.id);

	return {
		guide,
		model,
		rest,
		lesson: lesson.title,
		number,
		count: lesson.steps.length,
		back,
		next,
		nextLesson:
			!next && nextLesson ? { title: nextLesson.title, start: firstStep(nextLesson)! } : undefined,
		longNote:
			number === 1 && lesson.shorter && shorter
				? { shows: lesson.shorter.shows, start: firstStep(shorter)! }
				: undefined
	};
};
