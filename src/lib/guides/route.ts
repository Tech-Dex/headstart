import type { ResolvedLesson } from '#lib/guides/lesson.ts';

type Lesson = Pick<ResolvedLesson, 'id' | 'steps'>;

const addressOf = ({ id, steps }: Lesson, index: number) =>
	steps[index] && `${id}/${steps[index].slug}`;

export const firstStep = (lesson: Lesson) => addressOf(lesson, 0);

export const addressesOf = (lessons: readonly Lesson[]) =>
	lessons.flatMap(({ id, steps }) => steps.map(({ slug }) => `${id}/${slug}`));

export function stepAt(lessons: readonly ResolvedLesson[], rest: string) {
	const address = rest.replace(/\/$/, '');
	for (const lesson of lessons) {
		const index = lesson.steps.findIndex((_, i) => addressOf(lesson, i) === address);
		const step = lesson.steps[index];
		if (step)
			return {
				lesson,
				step,
				number: index + 1,
				back: addressOf(lesson, index - 1),
				next: addressOf(lesson, index + 1)
			};
	}
	return undefined;
}
