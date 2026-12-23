import { error } from '@sveltejs/kit';
import { readyGuides, type ReadyGuide } from '#lib/guides/index.ts';
import { defaultValues } from '#lib/guides/lesson.ts';
import { addressesOf, firstStep, stepAt } from '#lib/guides/route.ts';
import type { EntryGenerator, PageLoad } from './$types';

async function lessonsOf(guide: ReadyGuide) {
	const model = await guide.model();
	// shortcut: resolves at default settings; resolve with the learner's settings once the Rail sets them.
	return model.resolve(defaultValues(model.settings));
}

export const entries: EntryGenerator = async () =>
	(
		await Promise.all(
			readyGuides().map(async (guide) =>
				['', ...addressesOf((await lessonsOf(guide)).lessons)].map((rest) => ({
					guide: guide.id,
					rest
				}))
			)
		)
	).flat();

export const load: PageLoad = async ({ params }) => {
	const guide = readyGuides().find((ready) => ready.id === params.guide);
	if (!guide) error(404);
	const { lessons, free, records } = await lessonsOf(guide);

	if (params.rest === '') return { guide, records, free, lessons };

	const at = stepAt(lessons, params.rest);
	if (!at) error(404);
	const { lesson, step, number, back, next } = at;
	const shorter = lessons.find(({ id }) => id === lesson.shorter?.id);

	return {
		guide,
		records,
		lesson: lesson.title,
		step,
		number,
		count: lesson.steps.length,
		back,
		next,
		longNote:
			number === 1 && lesson.shorter && shorter
				? { shows: lesson.shorter.shows, start: firstStep(shorter)! }
				: undefined
	};
};
