import { COLLARBONE_STEPS, NEAR_EYE_ONLY } from '#lib/guides/head/parts/collarbones.ts';
import { EAR_PARTS } from '#lib/guides/head/parts/ears.ts';
import { bothSides, shownAs } from '#lib/guides/head/parts/marks.ts';
import { LIPS } from '#lib/guides/head/parts/mouth.ts';
import { KNOB_STEPS, NECK_BASE_STEPS } from '#lib/guides/head/parts/neck-base.ts';
import { NECK_SIDE_STEPS } from '#lib/guides/head/parts/neck-sides.ts';
import { PIT_STEPS } from '#lib/guides/head/parts/pit.ts';
import { SHOULDER_STEPS } from '#lib/guides/head/parts/shoulders.ts';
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
				'Find the pit: the small hollow between the inner ends of the collarbones.\n\nMeasure with the head straight above the body: in the Pose tab set Move to Body and press Straight. The bars belong to the body: if the head turns or leans, an [arc](chin-arc) shows how C has left them. Use the flat view: a lens can make equal parts look unequal.\n\nFrom the top of the ball rule a [line](head-top) forward, parallel to the radius to F. From C rule [another](head-height) up, parallel to the up-down axis. On the head they meet at a right angle. Split this height into three equal parts.\n\nCarry the line on below C by [one more part](pit-drop), to the height of the pit. The four bars are equal, {pit-drop} each.\n\nThen go [back](pit-back), parallel to the radius to F. By eye, stop almost below the middle of the ball.',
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
		},
		{
			slug: 'shoulder-line',
			title: 'Shoulder line',
			caption:
				'Measure again in the flat view, with the head straight above the body.\n\nThrough the pit rule the [shoulder line](shoulder-line). It is parallel to the ear-to-ear axis only while head and body are lined up.\n\nTake [R](ear-r) on the ear-to-ear axis, from the middle of the ball to E. [Carry it down](shoulder-carry) on both sides, then go as far again. The two shoulder points are {shoulder-out} from the pit, so the line has four equal parts.\n\nWhen the head turns or leans, the shoulder line and the lines that carry R stay with the body. An [arc](ear-arc) on each side then shows how E and E′ have moved.',
			onPaper:
				'Flat view, head straight above the body: rule the [shoulder line](shoulder-line) through the pit, parallel to the ear-to-ear axis. Mark R, from the middle of the ball to E, twice to each side.',
			show: {
				...finishedHead,
				pit: 'normal',
				...shownAs('normal', ['ear-point', 'far-ear-point']),
				...shownAs('bold', SHOULDER_STEPS.flat())
			},
			drawIn: SHOULDER_STEPS,
			proportionNote: true,
			form: 'ears-inside'
		},
		{
			slug: 'knob',
			title: 'Knob at the back',
			caption:
				'At the back of the neck is the knob: a small bump where the neck meets the back. With the head straight above the body it is about as high as the chin, or a little lower. So the neck is higher at the back than at the pit.\n\nTurn the view to the side, and keep the head straight above the body: only then do the next two lines start on the head and run along its axes.\n\nFrom C rule a [line](knob-back) straight back, parallel to the radius to F. From the back of the ball rule [another](ball-back) down to it, parallel to the up-down axis.\n\nBy eye, stop a little in front of their corner, go [a little down](knob-drop), and mark the knob.\n\nWhen the head turns or leans, the knob and its lines stay with the body. An arc then shows how C has moved.',
			onPaper:
				'Side view, head straight above the body: rule a line [back](knob-back) from C and one [down](ball-back) from the back of the ball. Mark the knob a little before their corner, and [a little lower](knob-drop).',
			show: {
				...finishedHead,
				'chin-point': 'normal',
				pit: 'normal',
				'shoulder-line': 'normal',
				...shownAs('bold', ['chin-arc', ...KNOB_STEPS])
			},
			drawIn: KNOB_STEPS,
			proportionNote: true,
			form: 'ears-inside'
		},
		{
			slug: 'neck-base',
			title: 'Base of the neck',
			caption:
				'The neck stands on a tilted base: high at the knob, low at the pit.\n\nMeasure in the flat view, not from the side, with the head straight above the body. Rule a [line](base-middle) from the pit to the knob and mark its middle.\n\nTake [the part of the shoulder line](base-fifths) beside the pit and split it into five equal parts. Three of them are half the standard width of the neck.\n\nThrough the middle mark rule a [line](base-width) parallel to the shoulder line. [Carry the three parts](neck-carry) up to it on both sides, parallel to the line to the knob. The standard place of each side is {neck-out} from the middle mark.\n\nDraw the [oval](base-oval) through the pit, the knob and your two side marks. It stays with the body when the head turns or leans. Muscles cover most of it later.',
			onPaper:
				'Flat view, head straight above the body: halve the line from [pit to knob](base-middle). Go three fifths of R to each side, [parallel](base-width) to the shoulder line. Draw the [oval](base-oval) through your marks.',
			show: {
				...finishedHead,
				...shownAs('normal', ['pit', 'knob', 'shoulder-line']),
				...shownAs('bold', NECK_BASE_STEPS.flat())
			},
			drawIn: NECK_BASE_STEPS,
			proportionNote: true,
			places: ['neck-side'],
			form: 'ears-inside'
		},
		{
			slug: 'neck-sides',
			title: 'Sides of the neck',
			caption:
				'Now the neck becomes a simple tube that stands on its tilted base.\n\nOn both sides rule a [line](neck-side-line) from behind the jaw corner down to the side mark on the base. By eye, start level with the jaw corner and a little behind it, below the ear.\n\nThen draw the [front](neck-front-line) of the neck, from under the chin down to the pit. By eye, start well behind C, where the underside of the chin turns into the neck.\n\nThe top of each line goes with the head, and its foot stays with the body. So when the head turns or leans on the body, the neck bends: draw all three as curves then.\n\nThe tube is a little thinner than a finished neck. The muscles of the later Steps fill it out.',
			onPaper:
				'Rule both [sides](neck-side-line) from behind the jaw corner to the side marks. Draw the [front](neck-front-line) from under the chin to the pit. Head turned or leaned on the body: draw all three as curves.',
			show: {
				...finishedHead,
				...shownAs('normal', [
					'chin-point',
					...bothSides('jaw-corner'),
					'pit',
					...bothSides('neck-side'),
					'base-oval'
				]),
				...shownAs('bold', NECK_SIDE_STEPS.flat())
			},
			drawIn: NECK_SIDE_STEPS,
			form: 'ears-inside',
			body: 'tube'
		},
		{
			slug: 'collarbones',
			title: 'Collarbones',
			caption:
				'Now come the shoulders. The torso is given: do not draw it. It will have its own Guide, Torso. The [body plane](body-plane) cuts it into its left and right halves, through the pit.\n\nMeasure in the flat view, head straight above the body. The gap between the collarbones is about an eyeball, {bone-gap}. Take the [width of an eyeball](eye-wide), a little less than the lids, parallel to the ear-to-ear axis, and [carry it down](gap-carry-in). On the shoulder line [mark half of it](bone-gap) on each side of the pit.\n\nFrom beside each mark draw a [collarbone](collarbone): a shallow S to the top of the shoulder. Seen from above it slants out and back, then runs nearly straight out. By eye, end it a little inside the shoulder point, and further back.\n\nWhen the head turns or leans, the collarbones, the torso and the body plane stay with the body.',
			onPaper:
				'On the shoulder line [mark](bone-gap) half an [eyeball](eye-wide) on each side of the pit. From there draw both [collarbones](collarbone) as a shallow S to the top of the shoulder.',
			show: {
				...finishedHead,
				...shownAs('normal', ['pit', 'shoulder-line', ...bothSides('shoulder')]),
				...shownAs('bold', COLLARBONE_STEPS.flat())
			},
			drawIn: COLLARBONE_STEPS,
			nearOnly: NEAR_EYE_ONLY,
			proportionNote: true,
			form: 'ears-inside',
			body: 'collarbones'
		}
	]
};
