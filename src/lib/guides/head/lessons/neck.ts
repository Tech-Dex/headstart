import { EAR_PARTS } from '#lib/guides/head/parts/ears.ts';
import { bothSides, shownAs } from '#lib/guides/head/parts/marks.ts';
import { LIPS } from '#lib/guides/head/parts/mouth.ts';
import { PIT_STEPS } from '#lib/guides/head/parts/pit.ts';
import type { LessonData } from '#lib/guides/lesson.ts';
import { FACE } from './construction.ts';

const finishedHead = {
	...shownAs('faint', [
		...FACE,
		...LIPS,
		...['ear', 'ear-rim', ...EAR_PARTS].flatMap(bothSides),
		'middle-plane'
	]),
	...shownAs('normal', ['centre-line', 'ear-to-ear-axis'])
};

export const NECK: LessonData = {
	id: 'neck',
	title: 'Neck',
	start: {
		label: 'Start neck lesson',
		text: 'Goes on from your own finished head, just as you set it up, and builds the neck under it.'
	},
	middle: { plane: 'middle-plane', centre: 'centre-line', allowedBefore: [] },
	withBody: true,
	steps: [
		{
			slug: 'pit',
			title: 'Pit of the neck',
			caption:
				'The neck starts from one mark: the pit, the small hollow between the inner ends of the collarbones.\n\nMeasure with the head straight above the body: in the Pose tab set Move to Body and press Straight. The bars belong to the body: in any other pose they leave the head. Use the flat view, because a lens can make equal parts look unequal.\n\nFrom the top of the ball rule a [line](head-top) straight forward. From C rule [another](head-height) straight up to meet it. That is the height of the head: split it into three equal parts.\n\nCarry the line on below C by [one more part](pit-drop), {pit-drop}, to the height of the pit. The bars marked ⅓ are the same length.\n\nThe pit lies further back than the chin. Go [straight back](pit-back), almost to below the middle of the ball. Judge that by eye.',
			onPaper:
				'Flat view, head straight above the body: split the [height](head-height) from the top to C into three. Go [one part](pit-drop) down from C, then [back](pit-back), almost to below the middle of the ball.',
			show: {
				...finishedHead,
				'chin-point': 'normal',
				...shownAs('bold', PIT_STEPS)
			},
			drawIn: PIT_STEPS,
			proportionNote: true,
			form: 'ears-inside'
		}
	]
};
