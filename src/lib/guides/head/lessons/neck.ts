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
	...shownAs('normal', ['centre-line', 'ear-to-ear-axis', 'radius-to-f', 'up-down-axis'])
};

export const NECK: LessonData = {
	id: 'neck',
	title: 'Neck',
	start: {
		label: 'Start neck lesson',
		text: 'The neck under your finished head.'
	},
	middle: { plane: 'middle-plane', centre: 'centre-line', allowedBefore: [] },
	withBody: true,
	steps: [
		{
			slug: 'pit',
			title: 'Pit of the neck',
			caption:
				'First find the pit: the small hollow between the inner ends of the collarbones.\n\nMeasure with the head straight above the body: in the Pose tab set Move to Body and press Straight. The bars belong to the body: if the head turns or leans, they leave it. Use the flat view: a lens can make equal parts look unequal.\n\nFrom the top of the ball rule a [line](head-top) forward, parallel to the radius to F. From C rule [another](head-height) up, parallel to the up-down axis. On the head they meet at a right angle. Split this height of the head into three equal parts.\n\nCarry the line on below C by [one more part](pit-drop), to the height of the pit. The four bars on it are equal, {pit-drop} each.\n\nThen go [back](pit-back), parallel to the radius to F. By eye, stop almost below the middle of the ball.',
			onPaper:
				'Flat view, head straight above the body: split the [height](head-height) from the top to C into three. Go [one part](pit-drop) down from C, then [back](pit-back), almost to below the middle of the ball.',
			show: {
				...finishedHead,
				'chin-point': 'normal',
				...shownAs('bold', PIT_STEPS.flat())
			},
			drawIn: PIT_STEPS,
			proportionNote: true,
			form: 'ears-inside'
		}
	]
};
