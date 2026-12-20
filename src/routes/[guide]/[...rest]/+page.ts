import { error } from '@sveltejs/kit';
import { readyGuides } from '#lib/guides/index.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () =>
	readyGuides().map((guide) => ({ guide: guide.id, rest: '' }));

export const load: PageLoad = ({ params }) => {
	const guide = readyGuides().find((ready) => ready.id === params.guide);
	if (!guide || params.rest !== '') error(404);
	return { guide };
};
