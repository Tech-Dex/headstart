import type { ResolvedLesson } from '#lib/guides/lesson.ts';

type Lesson = Pick<ResolvedLesson, 'id' | 'steps'>;

const addressesIn = ({ id, steps }: Lesson) => steps.map(({ slug }) => `${id}/${slug}`);

export const firstStep = (lesson: Lesson) => addressesIn(lesson)[0];

export const addressesOf = (lessons: readonly Lesson[]) => lessons.flatMap(addressesIn);

export function stepAt(lessons: readonly ResolvedLesson[], rest: string) {
	const address = rest.replace(/\/$/, '');
	for (const lesson of lessons) {
		const addresses = addressesIn(lesson);
		const index = addresses.indexOf(address);
		const step = lesson.steps[index];
		if (step)
			return {
				lesson,
				step,
				number: index + 1,
				back: addresses[index - 1],
				next: addresses[index + 1]
			};
	}
	return undefined;
}
