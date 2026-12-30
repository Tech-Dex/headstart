import { FINISHED_NECK } from '#lib/guides/head/form/neck-forms.ts';
import {
	BONE_CONTOUR_STEPS,
	BONE_CYLINDER,
	BONE_CYLINDER_STEPS,
	BONE_GAP_STEPS,
	COLLARBONE_STEPS,
	NEAR_EYE_ONLY
} from '#lib/guides/head/parts/collarbones.ts';
import { EAR_PARTS } from '#lib/guides/head/parts/ears.ts';
import { bothSides, shownAs } from '#lib/guides/head/parts/marks.ts';
import { LIPS } from '#lib/guides/head/parts/mouth.ts';
import { KNOB_STEPS, NECK_BASE_STEPS } from '#lib/guides/head/parts/neck-base.ts';
import { NECK_SIDE_STEPS } from '#lib/guides/head/parts/neck-sides.ts';
import { PIT_STEPS } from '#lib/guides/head/parts/pit.ts';
import {
	BONE_PARTS,
	MUSCLE_CONTOUR_STEPS,
	SIDE_MUSCLE_END_STEPS,
	SIDE_MUSCLE_STEPS
} from '#lib/guides/head/parts/side-muscle.ts';
import {
	SLOPE_START_STEPS,
	TRAPEZIUS_FRONT_STEPS,
	TRAPEZIUS_STEPS
} from '#lib/guides/head/parts/trapezius.ts';
import { SHOULDER_STEPS } from '#lib/guides/head/parts/shoulders.ts';
import { APPLE_IDS, THROAT_STEPS, VEIN_STEPS } from '#lib/guides/head/parts/throat.ts';
import type { NeckShape } from '#lib/guides/head/shape.ts';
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

const SIDE_MUSCLE_EDGES = ['side-muscle-front', 'side-muscle-back'].flatMap(bothSides);

// the muscles and the collarbones, inside the outline
const FIGURE_LINES = [
	...SIDE_MUSCLE_EDGES,
	...['side-muscle-end-back', 'side-muscle-end-front', 'collarbone', 'trapezius-front'].flatMap(
		bothSides
	)
];

const NECK: LessonData = {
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
				'Now the neck becomes a simple tube that stands on its tilted base.\n\nUse your jaw lines again: [down](jaw-drop) from the slice centre, then [in](jaw-in) to the jaw corner, where the [jaw line](jaw-curve) turns.\n\nFrom there rule a [short line](top-back) straight back, parallel to the radius to F: by eye nearly as long as one part of the line in. Rule each [side](neck-side-line) from beside its end to its side mark.\n\nFrom C rule [another](chin-back) back along the line that gave its height, also parallel to the radius to F. By eye, stop a little past halfway to the up-down axis. Draw the [front](neck-front-line) from there to the pit.\n\nThe tops go with the head, the feet with the body. When the head turns or leans on the body, curve the sides and the front.\n\nThe tube is thinner than a finished neck. Later Steps fill it out.',
			onPaper:
				'Rule a short line back from the [jaw corner](top-back), and a longer one from [C](chin-back). From their ends draw the [sides](neck-side-line) and the [front](neck-front-line). Head turned or leaned: curve sides and front.',
			show: {
				...finishedHead,
				...shownAs('normal', [
					'chin-point',
					'chin-forward',
					...bothSides('slice-centre'),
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
			slug: 'bone-gap',
			title: 'Gap between the collarbones',
			caption:
				'Now come the shoulders. The torso is given: do not draw it. It will have its own Guide, Torso. The [body plane](body-plane) cuts it into its left and right halves, through the pit.\n\nMeasure in the flat view, head straight above the body. The gap between the collarbones is about an eyeball, {bone-gap}. Take the [width of an eyeball](eye-wide), a little less than the lids, parallel to the ear-to-ear axis, and [carry it down](gap-carry-in).\n\nOn the shoulder line [mark half of it](bone-gap) each side of the pit. The collarbones start beside these marks.\n\nWhen the head turns or leans, the gap, the torso and the body plane stay with the body.',
			onPaper:
				'Flat view, head straight above the body: take the [width of an eyeball](eye-wide). On the shoulder line [mark half of it](bone-gap) on each side of the pit.',
			show: {
				...finishedHead,
				...shownAs('normal', ['pit', 'shoulder-line', ...bothSides('shoulder')]),
				...shownAs('bold', BONE_GAP_STEPS.flat())
			},
			drawIn: BONE_GAP_STEPS,
			nearOnly: NEAR_EYE_ONLY,
			proportionNote: true,
			form: 'ears-inside',
			body: 'collarbones'
		},
		{
			slug: 'collarbones',
			title: 'Collarbones',
			caption:
				'Find each collarbone with straight lines first.\n\nFrom the mark halfway to the shoulder point go [up](bone-up) at a right angle, by eye an eighth of a part, then [straight back](bone-back) a third of a part. Mark the bend.\n\nFrom the shoulder point go [straight back](bone-end-back) too, half a part, then a quarter of a part [in](bone-end-in), parallel to the shoulder line. Mark the end.\n\nBoth lines back are parallel to the line back to the pit, so they give the angle on a turned body. In the flat view, straight in front of the body, they are points: turn the view.\n\nNow draw three cuts: [half the gap again](bone-cut-in) along the shoulder line, [to the bend](bone-cut-middle), [to the end](bone-cut-out). Round the corners into a shallow [S](collarbone), and let it rise a little over the outer cut.\n\nThe bones stay with the body when the head turns or leans.',
			onPaper:
				'Rule the lines [back](bone-back) parallel to the line to the pit. Mark bend and end. Join them with three [straight cuts](bone-cut-middle), then round these into an [S](collarbone).',
			show: {
				...finishedHead,
				...shownAs('normal', [
					'pit',
					'pit-back',
					'bone-gap',
					'shoulder-line',
					...bothSides('shoulder')
				]),
				...shownAs('bold', COLLARBONE_STEPS.flat())
			},
			drawIn: COLLARBONE_STEPS,
			proportionNote: true,
			form: 'ears-inside',
			body: 'collarbones'
		},
		{
			slug: 'bone-cylinder',
			title: 'The collarbone as a cylinder',
			caption:
				'Under the skin the collarbone is like a bent cylinder. Build it from your S.\n\nThe S lies on top of the bone. Draw it again a little lower: the [middle line](bone-middle) of the cylinder.\n\nMark four places on it by eye: near the pit, two over the middle, near the shoulder. At each one draw an ellipse. In the flat view its [minor axis](bone-minor-2), the short one, lies along the middle line there.\n\nIts [major axis](bone-major-2), the long one, crosses that line at a right angle. It is as long as the bone is thick: near the pit about two fifths of the gap between the bones, then less.\n\nThe more the bone points towards or away from you, the rounder the [ellipse](bone-ring-2). On a bone seen square on it is only a line.\n\nJoin the major axes with two smooth edges and round off both ends: the [cylinder](bone-tube).',
			onPaper:
				'Draw the [middle line](bone-middle) under the S. Across it draw four [major axes](bone-major-2) at a right angle, then an [ellipse](bone-ring-2) on each. Join their ends with two edges.',
			show: {
				...finishedHead,
				...shownAs('normal', ['pit', 'bone-gap', ...bothSides('collarbone')]),
				...shownAs('bold', BONE_CYLINDER)
			},
			drawIn: BONE_CYLINDER_STEPS,
			form: 'ears-inside',
			body: 'collarbones'
		},
		{
			slug: 'bone-contours',
			title: 'The collarbone is round',
			caption:
				'Now lay the skin over the cylinder. Where the bone lifts it, the skin is round too.\n\nA cross contour is a short line straight across a form that follows its skin. Over the bone it runs along an ellipse, so it bows with it. Beside the bone the ellipse goes on round the back, but the cross contour lies on the skin.\n\nDraw one over each ellipse: [near the pit](bone-cross-1), two over [the](bone-cross-2) [middle](bone-cross-3) and [near the shoulder](bone-cross-4). Go from the skin above the bone, over its top, to the chest. The upper side faces more upwards, the lower side more to the front.\n\nOn a bone that you see square on, the lines look nearly straight. Turn the view until it points more towards you or away from you: then the bows show.\n\nBones and contours stay with the body when the head turns or leans.',
			onPaper:
				'Over each ellipse draw a cross contour: [along the skin above the bone, over its top, down to the chest](bone-cross-2). Then rub out the parts of the ellipses under the skin.',
			show: {
				...finishedHead,
				...shownAs('normal', ['pit', ...BONE_CYLINDER.filter((id) => /-(tube|ring)/.test(id))]),
				...shownAs('bold', BONE_CONTOUR_STEPS.flat())
			},
			drawIn: BONE_CONTOUR_STEPS,
			form: 'ears-inside',
			body: 'collarbones'
		},
		{
			slug: 'side-muscle',
			title: 'Side muscle',
			caption:
				'On each side a big muscle runs from behind the ear to the pit. It turns the head.\n\nIts top is broad and thin. On the ring of the nose base mark its front edge, by eye just behind the lobe. Mark its back edge behind the back line of the ear, by eye about as far as the front edge is before it.\n\nDraw the [front edge](side-muscle-front) down behind the jaw corner, then forward round the neck to the pit. Draw the [back edge](side-muscle-back) to the inner end of the collarbone. The two edges come closer on the way down.\n\nThe tops go with the head, the feet with the body. When the head turns, the muscle on the side away from the face works: it gets shorter, runs more upright and stands out. The other one sinks in.',
			onPaper:
				'On the ring of the nose base mark both edges behind the ear. Draw the [front edge](side-muscle-front) behind the jaw to the pit, and the [back edge](side-muscle-back) to the inner end of the collarbone.',
			show: {
				...finishedHead,
				...shownAs('normal', [
					...['nose-level', 'ear-back', 'pit'],
					...bothSides('jaw-corner'),
					...bothSides('collarbone')
				]),
				...shownAs('bold', SIDE_MUSCLE_STEPS.flat())
			},
			drawIn: SIDE_MUSCLE_STEPS,
			form: 'ears-inside',
			body: 'side-muscle'
		},
		{
			slug: 'side-muscle-end',
			title: 'Second end of the side muscle',
			caption:
				'The side muscle has two ends. You drew both edges of the first one, a round cord to the pit. The second one is flat and holds on to the collarbone.\n\nSplit each collarbone into three equal parts, measured along the bone: [inner](bone-part-1), [middle](bone-part-2) and [outer](bone-part-3). Mark the first third.\n\nFrom the back edge of the muscle, about halfway down, draw the [outer edge](side-muscle-end-back) of the second end to the bone. By eye, stop a little inside the mark. Draw its [inner edge](side-muscle-end-front) from lower on that back edge.\n\nBetween the two ends stays a small gap, a narrow triangle that stands on the collarbone.',
			onPaper:
				'Split the collarbone into three equal parts along the bone. Draw the [outer edge](side-muscle-end-back) and the [inner edge](side-muscle-end-front) of the second end to its inner third. Leave a small gap beside the cord.',
			show: {
				...finishedHead,
				...shownAs('normal', ['pit', ...SIDE_MUSCLE_EDGES]),
				...shownAs('bold', SIDE_MUSCLE_END_STEPS.flat())
			},
			drawIn: SIDE_MUSCLE_END_STEPS,
			form: 'ears-inside',
			body: 'side-muscle-end'
		},
		{
			slug: 'muscle-contours',
			title: 'Round end, flat end',
			caption:
				'Under the skin the first end is a round [cord](cord), the second a flat [band](band).\n\nDraw the cord like the collarbone. In a three-quarter view its [middle line](cord-middle) runs between the two edges, down to beside the pit. Near its foot draw two ellipses: the [minor axis](cord-minor-2) lies along it, the [major axis](cord-major-2) crosses it. The [rings](band-ring-2) of the band are nearly flat.\n\nBy eye draw two level cross contours round the side of the neck: [one](ends-cross-1) a little above the collarbone, [one](ends-cross-2) higher. They go from beside the throat to near the outer edge of the second end. Over the cord they bow round, over the band flatter.\n\nAt eye level, in the flat view, they are straight: look from above or below.\n\nThe difference is small. In the Pose tab set Move to Body and turn it: the cord on the side away from the face stands out.',
			onPaper:
				'Draw the first end as a round [cord](cord) and the second as a flat [band](band). Then two lines round the neck, [low](ends-cross-1) and [higher](ends-cross-2): a round bow, then a flatter one.',
			show: {
				...finishedHead,
				...shownAs('faint', [
					...SIDE_MUSCLE_EDGES,
					...['side-muscle-end-front', 'side-muscle-end-back', 'collarbone'].flatMap(bothSides)
				]),
				pit: 'normal',
				...shownAs('bold', MUSCLE_CONTOUR_STEPS.flat())
			},
			drawIn: MUSCLE_CONTOUR_STEPS,
			form: 'ears-inside',
			body: 'side-muscle-end'
		},
		{
			slug: 'slope-start',
			title: 'Where the shoulder slope starts',
			caption:
				'The next muscle fills the corner between the neck and the shoulders. First find where its slope starts: beside the knob, and as high.\n\nYou have the knob from the line back from C, the line down from the back of the ball, and a little down from near their corner.\n\nGo back to the lines that carried three fifths of R up to the sides of the neck. [Carry them on](trapezius-carry) as far again. They end level with the knob.\n\nCheck it: the bar [out from the knob](trapezius-out), parallel to the shoulder line, is {trapezius-out}, the same three fifths.\n\nFrom there go [forward](trapezius-forward), parallel to the line back to the pit, by eye a little more than one of those fifths. Mark the slope.\n\nAll these marks belong to the body: they stay when the head turns or leans.',
			onPaper:
				'[Carry](trapezius-carry) the three fifths on to the height of the knob. Check them with the bar [out from the knob](trapezius-out). Go a little more than one fifth [forward](trapezius-forward) and mark the slope.',
			show: {
				...finishedHead,
				...shownAs('normal', [
					...['pit', 'knob', 'shoulder-line', 'base-middle', 'chin-point', 'chin-arc'],
					...KNOB_STEPS.slice(0, 3),
					...['base-fifths', 'neck-carry'].flatMap(bothSides)
				]),
				...shownAs('faint', [
					...['pit-back', 'base-width'],
					...SIDE_MUSCLE_EDGES,
					...bothSides('collarbone')
				]),
				...shownAs('bold', SLOPE_START_STEPS.flat())
			},
			drawIn: SLOPE_START_STEPS,
			proportionNote: true,
			form: 'ears-inside',
			body: 'side-muscle-end'
		},
		{
			slug: 'trapezius',
			title: 'Trapezius: how big it is',
			caption:
				'The trapezius covers the back of the neck and fills the corner to the shoulders. The shaded skin is all that it adds.\n\nMark its top on the ring of the nose base, behind the side muscle, by a third of the gap between the two edges of that muscle.\n\nDraw two straight cuts: [down the back of the neck](trapezius-back) to the slope mark, then the [slope](trapezius-slope) to the end of the collarbone. The muscle stands about as high as this line. Round the cuts into the [top edge](trapezius-top-edge).\n\nTurn the view to the back. On the ring, mark halfway between this top and the middle plane. Draw [a line](trapezius-spine) down beside the middle, then in to the knob. Seen nearly from the side, it is about the outline of the back of the neck.\n\nThe tops go with the head. The slope and the knob stay with the body.',
			onPaper:
				'Mark the top behind the side muscle. Cut [down](trapezius-back) to the slope mark, then along the [slope](trapezius-slope). Round both into the [top edge](trapezius-top-edge). At the back, draw the [line](trapezius-spine) down to the knob.',
			show: {
				...finishedHead,
				...shownAs('normal', [
					...['nose-level', 'pit', 'knob'],
					...[
						...['muscle-top-front', 'muscle-top-back', 'bone-end', 'collarbone'],
						...['trapezius-out', 'trapezius-forward', 'trapezius-slope-mark']
					].flatMap(bothSides),
					...SIDE_MUSCLE_EDGES,
					...SIDE_MUSCLE_END_STEPS.flat()
				]),
				...shownAs('bold', TRAPEZIUS_STEPS.flat())
			},
			drawIn: TRAPEZIUS_STEPS,
			form: 'ears-inside',
			body: 'trapezius',
			shadedWith: 'trapezius-top-edge'
		},
		{
			slug: 'trapezius-edge',
			title: 'Front edge of the trapezius',
			caption:
				'The front edge shows where the trapezius ends on the side of the neck. It starts at the same top as the top edge.\n\nMark the corner: the side mark of the base of the neck. Mark the foot: the second mark on the collarbone.\n\nJoin the top, the corner and the foot with two straight cuts, [down the neck](trapezius-cut-neck) and [out over the shoulder](trapezius-cut-shoulder). Then draw the [front edge](trapezius-front) and round the corner widely, above the mark.\n\nThe inner third of the collarbone holds the side muscle and the outer third the trapezius. Over the middle third the skin sinks in: leave the hollow open.\n\nThe top goes with the head. The corner and the foot stay with the body.',
			onPaper:
				'Mark the corner and the foot. Join them to the top with [two](trapezius-cut-neck) [straight cuts](trapezius-cut-shoulder), then round the corner widely into the [front edge](trapezius-front). Leave the hollow open.',
			show: {
				...finishedHead,
				...shownAs('normal', [
					...['nose-level', 'pit'],
					...[
						'muscle-top-front',
						'muscle-top-back',
						'trapezius-top',
						'trapezius-top-edge',
						'trapezius-spine'
					].flatMap(bothSides),
					...SIDE_MUSCLE_EDGES,
					...SIDE_MUSCLE_END_STEPS.flat()
				]),
				...shownAs('faint', ['base-oval']),
				...shownAs('bold', TRAPEZIUS_FRONT_STEPS.flat())
			},
			drawIn: TRAPEZIUS_FRONT_STEPS,
			form: 'ears-inside',
			body: 'trapezius'
		},
		{
			slug: 'throat',
			title: 'Throat',
			caption:
				'Under the chin the jaw turns into the neck: the corner of the throat.\n\nStart in the side view, head straight above the body. The line back from C ends at the front of the neck. By eye mark the corner a little above and before it.\n\nDraw the [underside of the jaw](throat-under) from the chin to the corner, then the [front of the throat](throat-front) to the pit. The shaded skin is all this adds: a low ridge, about as wide as the gap between the collarbones.\n\nThe Adam’s apple is a small bump, like a ball under the skin. It stands out most about halfway from the corner to the pit. It is larger in many men; here it shows with Man.\n\nWhen the head turns or leans on the body, the corner goes only part of the way with it and leaves the line from C.',
			onPaper:
				'Side view, head straight above the body: the corner is just above and in front of where the line from C meets the neck. Draw the [jaw’s underside](throat-under), then the [throat](throat-front) to the pit.',
			show: {
				...finishedHead,
				...shownAs('normal', [
					...['chin-point', 'pit', 'bone-gap'],
					...SIDE_MUSCLE_EDGES,
					...bothSides('collarbone')
				]),
				// faint has no mark for parallel, which would lie under the name of the corner
				...shownAs('faint', ['chin-back']),
				...shownAs('bold', THROAT_STEPS)
			},
			drawIn: THROAT_STEPS,
			form: 'ears-inside',
			body: 'throat',
			shadedWith: 'throat-front'
		},
		{
			slug: 'vein',
			title: 'Vein',
			caption:
				'One vein is worth drawing on the side of the neck. It often shows under strain, as in a shout. On a calm neck leave it out. This path is only a common one.\n\nMark its start a little below the jaw corner. Mark its end just above the collarbone, a little outside the first third mark.\n\nDraw [one light line](vein) between them. Keep it softer than the edges of the muscles. The vein is a thin [cylinder](vein-tube): each [ellipse](vein-tube-ring-1) has its minor axis along it. Two tiny cross contours, [halfway down](vein-cross-1) and [near the end](vein-cross-2), hardly rise.\n\nWith the head straight above the body it starts just behind the front edge of the side muscle and ends behind the second end. When the head turns or leans, the start goes with it, but the end stays with the body. Then use the two marks.',
			onPaper:
				'Only for a neck under strain: draw [one light line](vein) from a little below the jaw corner, across the side muscle, to just above the collarbone, outside the first third mark.',
			show: {
				...finishedHead,
				...shownAs('normal', ['pit', ...bothSides('jaw-corner'), ...bothSides('bone-third')]),
				...shownAs('normal', BONE_PARTS.flatMap(bothSides)),
				...shownAs('faint', [...SIDE_MUSCLE_EDGES, ...bothSides('side-muscle-end-back')]),
				...shownAs('bold', VEIN_STEPS.flat())
			},
			drawIn: VEIN_STEPS,
			form: 'ears-inside',
			body: 'vein'
		},
		{
			slug: 'outline',
			title: 'Outline',
			caption:
				'Last, draw the [outline](outline): the edge where the figure turns away from you. Go round the head as you did before, then down each side of the neck and out over the shoulder.\n\nDraw no line where the neck starts under the head or where it runs into the shoulders. The skin goes on there without an edge. But where one part stands in front of another, as the jaw does in front of the neck, draw its edge.\n\nAt the bottom fade the lines out. The torso goes on there; this one is only cut off.\n\nThe outline is not a line on the skin. Turn the view, or turn the head on the body, and it moves, so draw it for the view you have. Press harder here than on the muscles and the collarbones. Then rub out the lines of the construction.',
			onPaper:
				'Draw one [firm line](outline) round head, neck and shoulders, with no line where one runs into the next. Keep the muscles and the collarbones softer. Rub out the construction lines.',
			show: {
				...finishedHead,
				...shownAs('faint', ['ear-to-ear-axis', 'radius-to-f', 'up-down-axis', 'throat-front']),
				...shownAs('normal', FIGURE_LINES),
				outline: 'bold'
			},
			drawIn: ['outline'],
			proportionNote: true,
			form: 'ears-inside',
			body: FINISHED_NECK
		},
		{
			slug: 'turn-body',
			title: 'Turn the body',
			caption:
				'Nothing new to draw. Press Left, Right and Straight in the note: the body turns, and the head stays.\n\nLook at the middle plane and the body plane, and at the two lines from side to side. With Straight both planes are one plane, and the shoulder line is parallel to the ear-to-ear axis. Once the body is turned or leaned, neither is true.\n\nThe pit, the knob, the collarbones and the shoulders go with the body. The tops of the muscles stay behind the ears. The neck between them turns only part of the way.\n\nThen compare the two side muscles. On a body that is turned and not leaned, the one on the side away from the face is shorter, runs more upright and stands out. The other one sinks in. With Straight both are equally long.\n\nThe outline changes with every turn.',
			onPaper:
				'Draw the same head three times: with the body to the left, straight and to the right. Start each neck from the pit and the shoulder line, and compare the two side muscles.',
			show: {
				...finishedHead,
				...shownAs('normal', [
					...['middle-plane', 'body-plane', 'shoulder-line', 'outline', 'pit', 'knob'],
					...FIGURE_LINES
				]),
				...shownAs('faint', ['radius-to-f', 'up-down-axis', 'throat-front'])
			},
			drawIn: [],
			turnNote: true,
			form: 'ears-inside',
			body: FINISHED_NECK
		}
	]
};

// Only a neck with an Adam’s apple has its line and its mark; the texts are the same.
const WITHOUT_APPLE: LessonData = {
	...NECK,
	steps: NECK.steps.map((step) => ({
		...step,
		show: Object.fromEntries(Object.entries(step.show).filter(([id]) => !APPLE_IDS.includes(id))),
		drawIn: step.drawIn.filter((item) => ![item].flat().some((id) => APPLE_IDS.includes(id)))
	}))
};
export const neckLessonOf = ({ adamsApple }: NeckShape) => (adamsApple > 0 ? NECK : WITHOUT_APPLE);
