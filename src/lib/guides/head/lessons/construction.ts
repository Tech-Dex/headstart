import { FACE_FORM } from '#lib/guides/head/field.ts';
import { BROW_PLACES, BROW_STEPS } from '#lib/guides/head/parts/brows.ts';
import { EAR_STEPS, EAR_PARTS, EAR_INSIDE_STEPS, EAR_PLACES } from '#lib/guides/head/parts/ears.ts';
import {
	EYE_HEIGHTS,
	CORNER_LINE_STEPS,
	EYEBALL_STEPS,
	HEIGHT_STEPS,
	HOLLOW_STEPS,
	HOLLOW_PLACES,
	EYELID_STEPS,
	LID_PLACES,
	THICKNESS_STEPS,
	LID_EDGES,
	LIDS
} from '#lib/guides/head/parts/eyes.ts';
import { RULE_STEPS, DOT_STEPS, EYE_DOTS } from '#lib/guides/head/parts/face-rules.ts';
import {
	CHIN_PLACES,
	CORNER_PLACES,
	JAW_SIDES,
	CHIN_STEPS,
	NEAR_JAW_STEPS,
	FAR_JAW_STEPS,
	JAW_BLOCK,
	JAW_SIDE_STEPS,
	JAW_TURN_STEPS,
	JAW_SHAPE_STEPS
} from '#lib/guides/head/parts/jaw.ts';
import { shownAs, drawnBold, bothSides } from '#lib/guides/head/parts/marks.ts';
import {
	MOUTH_WIDTH_STEPS,
	MOUTH_DEPTH_STEPS,
	LIP_PLACES,
	LIP_STEPS,
	LIPS
} from '#lib/guides/head/parts/mouth.ts';
import { NOSE_STEPS, WEDGE, NOSE_SHAPE_STEPS, NOSE_CURVES } from '#lib/guides/head/parts/nose.ts';
import {
	SLICE_CENTRES,
	SLICE_OUTLINES,
	CENTRE_STEPS,
	LONG_AXIS_STEPS,
	SHORT_AXIS_STEPS,
	LEVEL_STEPS
} from '#lib/guides/head/parts/slices.ts';
import {
	SOFT_MARKS,
	SOFT_STEPS,
	CHEEK_DOTS,
	CHEEK_STEPS,
	CHEEK_LINE_STEPS
} from '#lib/guides/head/parts/soft-side.ts';
import type { LessonData } from '#lib/guides/lesson.ts';
import { axesDrawn, OPENING_MIDDLE, OPENING } from './opening.ts';

const jawShown = {
	...axesDrawn,
	...shownAs('normal', [
		...SLICE_CENTRES,
		...SLICE_OUTLINES.flat(),
		'up-down-drop',
		'proportion-line',
		'tick-top',
		...['hairline', 'brow', 'nose', 'chin'].flatMap((name) => [`tick-${name}`, `gap-${name}`])
	]),
	...shownAs('faint', ['hairline', 'nose-level', 'chin-level'])
};

// from the cheekbone on, the old outline of the side slice would sink into the skin
const skinShown = {
	...Object.fromEntries(
		Object.entries(jawShown).filter(([id]) => !bothSides('side-slice').includes(id))
	),
	...shownAs('faint', bothSides('side-slice-on-skin'))
};

export const ruledShown = {
	...skinShown,
	...shownAs('normal', [
		'face-drop',
		'chin-point',
		...JAW_SIDES[0]!,
		...bothSides('jaw-curve'),
		'half-upper',
		'half-lower',
		'tick-eyes',
		'tick-mouth'
	]),
	...shownAs('faint', ['eye-rule', 'nose-rule', 'mouth-rule'])
};

export const FACE = [...LIDS, ...bothSides('brow'), ...NOSE_CURVES];

export const CONSTRUCTION: LessonData = {
	id: 'construction',
	title: 'Full construction',
	start: {
		label: 'Start lesson',
		text: 'The same head in full detail: how to find each mark, and small things like the cheekbones, the eye hollows and the thickness of the lids.'
	},
	shorter: {
		id: 'simple',
		shows: [
			'where the face turns to the side, and how to shade it',
			'how to round the chin and soften the sides',
			'where the cheekbones stand out',
			'the hollows round the eyes, and the thickness of the lids',
			'how the mouth comes forward over the teeth',
			'the small parts inside the ear'
		]
	},
	middle: OPENING_MIDDLE,
	// provisional: the user has not reviewed the whole order yet, so expect Steps to move
	steps: [
		...OPENING,
		{
			slug: 'slice-centre',
			title: 'Slice centre',
			caption:
				'The sides of the head are flatter than the ball, so you will cut a flat side off each side. First find where. Split the ear-to-ear axis, from the middle to the ear point nearer to you, into [four equal parts](ear-quarters).\n\nThe third mark, {slice-out} out, is the slice centre: S on the side of E, S′ on the side of E′. Mark the other one just as far out on the other side.\n\nOn paper do this in the flat view: with a lens the equal parts and the two sides look unequal. In a level side view the ear-to-ear axis is only a dot: turn the head a little first.',
			onPaper:
				'In the flat view, split the ear-to-ear axis from the middle to the nearer ear point into [four](ear-quarters). The third mark is the slice centre. Mark the other one as far out.',
			show: { ...axesDrawn, ...shownAs('bold', CENTRE_STEPS.flat()) },
			drawIn: CENTRE_STEPS,
			proportionNote: true,
			form: 'ball'
		},
		{
			slug: 'slice-long-axis',
			title: 'Long axis of the slice',
			caption:
				'The cut will leave a circle, seen as an ellipse. First find its [major axis](slice-major) (the long one). Work in the flat view: with a lens the long axis moves, and the Stage hides the [dashed line](carry-r) and the bars.\n\n[R](radius-thirds) is the upper half of the square line, the major axis that gave you the centre line and the middle plane. Split R into three equal parts. Through the nearer slice centre rule a line parallel to R, so at a right angle on the paper to the ear-to-ear axis.\n\nFrom the second mark from the middle on R go across, parallel to the ear-to-ear axis. Where you meet the new line, the major axis ends: {slice-radius} from the slice centre, about two parts of R. Make it as long the other way. The bars marked ⅔ R are the same length.',
			onPaper:
				'In the flat view, rule a [line](slice-major) through the nearer slice centre, parallel to the square line. Carry two thirds of [R](radius-thirds) across to it and mark that length both ways.',
			show: {
				...axesDrawn,
				...shownAs('normal', [...SLICE_CENTRES, 'square-line']),
				...shownAs('bold', LONG_AXIS_STEPS)
			},
			drawIn: LONG_AXIS_STEPS,
			form: 'ball'
		},
		{
			slug: 'slice-short-axis',
			title: 'Short axis of the slice',
			caption:
				'Now find the [minor axis](slice-minor) (the short one), again in the flat view. It lies on the ear-to-ear axis.\n\nRule [h](h): from the ear point nearer to you up to the circle, parallel to the major axis and to R. Split h into three equal parts. From the second mark from the ear point go across, parallel to the ear-to-ear axis, to the major axis.\n\nPut the compass point on the slice centre, open it to this meeting point and swing it onto the ear-to-ear axis both ways. The minor axis ends at these two points, as far back as forward: about two parts of h each way.\n\nIf a swing passes the end of the ear-to-ear axis, make the axis longer. This holds however far you turn the head: h changes with it. The [bars marked ⅔ h](carry-h) are the same length; with a lens the Stage hides them.',
			onPaper:
				'In the flat view, rule [h](h) from the ear point, parallel to the long axis. Carry two thirds of it across. Swing that height round the slice centre onto the ear-to-ear axis, both ways.',
			show: {
				...axesDrawn,
				...shownAs('normal', [...SLICE_CENTRES, 'square-line', 'radius-thirds', 'slice-major']),
				...shownAs('bold', SHORT_AXIS_STEPS)
			},
			drawIn: SHORT_AXIS_STEPS,
			form: 'ball'
		},
		{
			slug: 'side-slices',
			title: 'Side slices',
			caption:
				'Now cut the sides off. Draw the [ellipse](side-slice) round both axes: it is the edge of the flat side.\n\nIn the flat view its major axis is the line you ruled through the slice centre, at a right angle on the paper to the ear-to-ear axis, and its minor axis lies on the ear-to-ear axis. With a lens the major axis moves off the slice centre.\n\nIn the flat view the other slice is the same ellipse, drawn round the other slice centre. Last, draw [two straight lines](slice-up-down) through each slice centre, from edge to edge of the flat side: one parallel to the up-down axis and one parallel to the radius to F.',
			onPaper:
				'In the flat view, draw the [ellipse](side-slice) round both axes and copy it to the other slice centre. Through each centre rule [two lines](slice-up-down), parallel to the up-down axis and the radius to F.',
			show: {
				...axesDrawn,
				...shownAs('normal', [...SLICE_CENTRES, 'slice-major', 'slice-minor']),
				...shownAs('bold', SLICE_OUTLINES.flat())
			},
			drawIn: SLICE_OUTLINES,
			form: 'sliced'
		},
		{
			slug: 'levels',
			title: 'Proportion line and levels',
			caption:
				'Draw the [hairline](hairline): a ring round the ball through the tops of both side slices. Draw the [nose base level](nose-level) the same way, through their bottoms.\n\nThe standard place of the chin is as far below the nose base as the nose base is below the brow line. Copy the nose base ring straight down to your chin: the [chin level](chin-level).\n\nIn the flat view the major axis of each ring is {ring-radius} each way, at a right angle on the paper to the up-down axis; the minor axis lies on [that axis, carried on down](up-down-drop).\n\nBeside the ball draw the [proportion line](proportion-line), parallel to the up-down axis, from the top of the ball to the chin, and tick each level. On the head the gaps [hairline to brow](gap-brow) and [brow to nose base](gap-nose) are equal, {gap} each; the standard gap to the chin is as long.',
			onPaper:
				'Draw rings through the tops and bottoms of the side slices. The standard chin is one equal gap down: copy the [lower ring](nose-level) to your chin. Tick each level on a [line](proportion-line) beside the ball.',
			show: {
				...axesDrawn,
				...shownAs('normal', [...SLICE_CENTRES, ...SLICE_OUTLINES.flat()]),
				...shownAs('bold', LEVEL_STEPS.flat())
			},
			drawIn: LEVEL_STEPS,
			places: ['chin'],
			proportionNote: true,
			form: 'sliced'
		},
		{
			slug: 'chin-point',
			title: 'Chin point',
			caption:
				'You will pull the jaw and chin down from the ball. First find the middle of the chin, C. From F draw a [line down](face-drop), parallel to the up-down axis. From the middle of the chin ring draw [one](chin-forward) forward, parallel to the radius to F.\n\nThey meet at your chin height: the standard place of C. The standard chin ends a [quarter of R](chin-half), {chin-half}, from there on the side nearer to you.\n\nTake that length from the ear-to-ear axis: the [first of the four parts](quarter) from the middle to the ear point. Carry it forward beside the radius to F, then down beside the line from F. The bars marked ¼ R are the same length on the head.\n\nIf yours is further forward or back, move C and its ends as far that way. Measure in the flat view: with a lens equal parts look unequal.',
			onPaper:
				'In the flat view, lines [down from F](face-drop) and [forward from the chin ring’s middle](chin-forward) meet at the standard C. Mark the near end of the standard chin beside it, [¼ R](chin-half) out.',
			show: { ...jawShown, 'ear-quarters': 'normal', ...drawnBold(CHIN_STEPS, ['chin-end']) },
			drawIn: CHIN_STEPS,
			places: CHIN_PLACES,
			proportionNote: true,
			form: 'sliced'
		},
		{
			slug: 'jaw-near-side',
			title: 'Jaw and chin, near side',
			caption:
				'Now find the jaw corner on the side nearer to you: J on the side of S, J′ on the side of S′.\n\nFrom the nearer slice centre go straight down, parallel to the up-down axis, {jaw-down}: split the way to the bottom of the slice into two equal parts and add one more. That height is halfway between the nose base and the standard place of the chin.\n\nFrom the end rule a [line](jaw-in) in to the up-down axis, parallel to the ear-to-ear axis, and split it into four equal parts. The first mark in is the standard jaw corner.\n\nDraw the [jaw line](jaw-line): from the bottom of the slice to your jaw corner, then to your end of the chin. Measure in the flat view: with a lens equal parts look unequal.',
			onPaper:
				'In the flat view, go down from the slice centre to the edge and half again. Rule across to the up-down axis: a quarter in is the standard corner. Join edge, your corner, your chin.',
			show: {
				...jawShown,
				...shownAs('normal', ['face-drop', 'chin-point']),
				...shownAs('faint', bothSides('chin-end')),
				...shownAs('bold', NEAR_JAW_STEPS.flat())
			},
			drawIn: NEAR_JAW_STEPS,
			nearOnly: [...JAW_SIDES.flat(), ...bothSides('chin-end')],
			places: CORNER_PLACES,
			proportionNote: true,
			form: 'jaw'
		},
		{
			slug: 'jaw-far-side',
			title: 'Jaw and chin, far side',
			caption:
				'Copy the jaw across. From the jaw corner you have, draw a [straight line](jaw-corners) through the up-down axis, parallel to the ear-to-ear axis. Carry it on past the axis, as far as the jaw corner is from it; the double marks show the two halves are equal.\n\nThere is the other jaw corner, so the line runs from J to J′. Draw the [front edge of the chin](chin-edge) the same way: through C, parallel to the ear-to-ear axis, with two equal halves.\n\nThen draw the [other jaw line](far-jaw-line), from the bottom of its slice to its jaw corner and on to the end of the chin. Most of it is behind the form when the head is turned, so draw it lightly.\n\nOn paper measure in the flat view: with a lens the farther half of each line can look shorter.',
			onPaper:
				'In the flat view, rule from the jaw corner across the up-down axis, parallel to the ear-to-ear axis, in two equal halves. Do the same through C. Draw the [far jaw line](far-jaw-line) lightly.',
			show: {
				...jawShown,
				...shownAs('normal', ['face-drop', 'chin-point']),
				...shownAs('bold', FAR_JAW_STEPS.flat())
			},
			drawIn: FAR_JAW_STEPS,
			proportionNote: true,
			form: 'jaw'
		},
		{
			slug: 'jaw-side',
			title: 'Side of the jaw',
			caption:
				'The front of the face looks forward, the side of the jaw looks sideways. Show where one becomes the other. Find the front end of the front-back line through S or S′, the one nearer to you: it is on the edge of the side slice, level with the brow line.\n\nFrom there draw [one line](jaw-side-line) down to the end of the chin: straight on a standard chin, a little bent near a chin further forward or back. Below it lies the side of the jaw, down to the jaw line. Shade all of it with one [light tone](jaw-side-tone) and leave the front white.\n\nWith light from the front, a part that looks sideways gets less light, so it is darker. Do the same on the other side where you can see it. The face is round here, so your line is only a guide, not a sharp edge.',
			onPaper:
				'Draw a [light line](jaw-side-line) from the front end of the front-back line through S, or S′, to the end of the chin. Shade everything between it and the jaw line with one [light tone](jaw-side-tone).',
			show: {
				...jawShown,
				...shownAs('normal', ['face-drop', ...JAW_BLOCK]),
				...shownAs('faint', ['chin-point', ...JAW_SIDES[0]!]),
				...shownAs('bold', JAW_SIDE_STEPS.flat())
			},
			drawIn: JAW_SIDE_STEPS,
			proportionNote: true,
			form: 'jaw'
		},
		{
			slug: 'jaw-turn',
			title: 'Where the face turns',
			caption:
				'The face turns slowly, so give its side a second, [darker tone](jaw-turn-tone). If the head looks straight at you, turn it a little first.\n\nRule a [line](jaw-turn-chord) from the front end of the front-back line to the bottom of the slice; the double marks show its equal halves. From S or S′ go through its middle, just past the edge, and draw a [second line](jaw-turn-line) to the end of the chin. Here the face is still turning.\n\nOn this head the darkest part starts lower: halve the rest of the edge by eye and move your second line down to there. Below it the jaw looks almost straight to the side, so shade it once more. Then blend the tones until no edge shows.\n\nThis is only an example: that place differs a lot from face to face, so look at your model. Do the same on the other side.',
			onPaper:
				'In the flat view, draw the [second line](jaw-turn-line) from halfway down the edge. Halve the rest and move the line down. Shade below it again and blend. Every face differs: look at your model.',
			show: {
				...jawShown,
				...shownAs('normal', ['face-drop', ...JAW_BLOCK, ...JAW_SIDE_STEPS.flat()]),
				...shownAs('faint', ['chin-point', ...JAW_SIDES[0]!]),
				...shownAs('bold', JAW_TURN_STEPS.flat())
			},
			drawIn: JAW_TURN_STEPS,
			proportionNote: true,
			form: 'jaw'
		},
		{
			slug: 'chin-shape',
			title: 'Round the chin',
			caption:
				'The chin has hard corners, like a box. Cut each corner off, then soften the cut. Start at the end of the chin nearer to you. Mark the middle of the way from C to that end.\n\nThen go from the same end along the jaw line: split the way to the jaw corner into [four equal parts](chin-side-parts) and take the first mark. Join your two marks with a short [straight line](chin-cut). The corner is cut off. Do the same at the other end of the chin.\n\nNow draw one [smooth curve](jaw-curve) on each side: from the bottom of the side slice through the jaw corner, along the jaw line, just inside the cut and under the middle of the chin. It runs a little behind C, because the front edge is round too.\n\nRub out the corners. Cut more for a narrow chin, less for a square one.',
			onPaper:
				'In the flat view, at each end of the chin mark halfway to C and a quarter of the way to the jaw corner. Join them. Draw a [smooth curve](jaw-curve) just inside. Rub out corners.',
			show: {
				...jawShown,
				...shownAs('normal', ['face-drop', 'chin-point', ...JAW_SIDES[0]!]),
				...shownAs('faint', JAW_BLOCK),
				...shownAs('bold', JAW_SHAPE_STEPS.flat())
			},
			drawIn: JAW_SHAPE_STEPS,
			nearOnly: bothSides('chin-side-parts'),
			proportionNote: true,
			form: 'jaw-shape'
		},
		{
			slug: 'chin-under',
			title: 'Under the chin',
			caption:
				'The jaw has an underside. It lies between the two jaw lines you drew and runs from the chin back to the ball. The jaw line is the edge where the side of the face turns under. At the chin this edge is not a fold: the front rolls round into the underside.\n\nShow the roll with [one curve](chin-roll) down the middle: down the front of the face, round the chin, then back under it towards the ball.\n\nTip the head to see how it works. With the head tipped well up you see the underside, so draw the jaw line and the underside below it. With the head level or tipped down the underside is hidden.',
			onPaper:
				'With the head tipped well up, draw [one curve](chin-roll) down the middle of the face, round the chin and back under it. Draw no edge across the chin.',
			show: {
				...jawShown,
				...shownAs('normal', [
					'face-drop',
					'chin-point',
					...JAW_SIDES[0]!,
					...bothSides('jaw-curve')
				]),
				'chin-roll': 'bold'
			},
			drawIn: ['chin-roll'],
			proportionNote: true,
			form: 'jaw-shape'
		},
		{
			slug: 'soft-side',
			title: 'Soften the sides',
			caption:
				'The side slice left a hard edge. Cut it off, then soften it. Work in the flat view, at the top of the nearer slice. Split the line from the slice centre up to the edge into [quarters](soft-quarters). The [first quarter from the edge](soft-length) gives the first mark.\n\nSwing the [same length](soft-ball-length) over the edge onto the ball: the second mark. The lengths marked ¼ are equal on the head, not always on paper. Join the marks with a [straight cut](soft-cut) and bend it out.\n\nRound the slice centre draw a [circle](soft-flat-ring) through the lower mark: an ellipse three quarters as big as the slice. Its [major axis](soft-major) lies on that of the slice, its [minor axis](soft-minor) on the ear-to-ear axis.\n\nFollow the old edge through the upper mark to front and back, then close the [line](soft-ball-ring) below, just above the jaw corner. Between the lines the edge is soft.',
			onPaper:
				'In the flat view, draw a [second oval](soft-flat-ring) inside the slice, three quarters as big. Put a mark outside the top edge by eye. Join the marks, bend the line outwards, follow the edge.',
			show: {
				...jawShown,
				...shownAs('normal', [
					'face-drop',
					'chin-point',
					...JAW_SIDES[0]!,
					...bothSides('jaw-curve')
				]),
				'slice-major': 'faint',
				...shownAs('bold', SOFT_STEPS.flat())
			},
			drawIn: SOFT_STEPS,
			nearOnly: SOFT_MARKS.flat(),
			proportionNote: true,
			form: 'soft-side'
		},
		{
			slug: 'cheekbone',
			title: 'Cheekbone',
			caption:
				'Three marks place the cheekbone. Work on the side nearer to you. In the flat view, halve the line from the slice centre down to the bottom of the slice. Its middle is the back mark, halfway in height between the brow line and the nose base.\n\nFrom there go forward round the face at that same height, until you meet the outer line of the soft side. That is K, the cheek point.\n\nFrom K follow the face down to the height of the nose base, no further out to the side: the lower mark. Join it to the back mark with a [soft curve](cheek-under).\n\nThe bone lies between these lines. It is one smooth hill, not a ball stuck on the face: highest at K, a low ridge towards the back mark, and flat again at the lower mark. Some heads show no hill. Copy it across.',
			onPaper:
				'In the flat view, halve the line from the slice centre to the bottom of the slice. Go round to the soft edge: K. Follow the face down to the nose base, then curve back.',
			show: {
				...skinShown,
				...shownAs('normal', [
					'face-drop',
					'chin-point',
					...JAW_SIDES[0]!,
					...bothSides('jaw-curve'),
					...bothSides('cheek-edge')
				]),
				...shownAs('bold', CHEEK_STEPS.flat())
			},
			drawIn: CHEEK_STEPS,
			nearOnly: CHEEK_DOTS.flat(),
			proportionNote: true,
			form: 'cheekbone'
		},
		{
			slug: 'cheek-line',
			title: 'Cheek line',
			caption:
				'The [cheek line](cheek-line) refines the first line you ruled on the side of the jaw. It shows where the front of the face turns to the side. It is one curve through three marks.\n\nThe first is on the brow line, where the outer line of the soft side crosses it. The second is K. The third is on the straight jaw line, a quarter of the way from the end of the chin to the jaw corner.\n\nThe chin is round now, so go in from that mark to the round jaw line and end there. Draw from the brow line down to K, then let the curve swing in towards the chin. Draw it lightly: the face rolls over it.\n\nIt helps you shade later: with the light in front, the front of the face is light and the side behind this line gets darker. Copy it across.',
			onPaper:
				'Mark where the soft edge crosses the brow line, K, and a quarter of the jaw line from the chin. Join the three with one [light curve](cheek-line). End it on the round jaw line.',
			show: {
				...skinShown,
				...shownAs('normal', [
					'face-drop',
					'chin-point',
					...JAW_SIDES[0]!,
					...bothSides('jaw-curve'),
					...bothSides('cheek-edge')
				]),
				...shownAs('bold', CHEEK_LINE_STEPS.flat())
			},
			drawIn: CHEEK_LINE_STEPS,
			nearOnly: [
				'cheek-start',
				'cheek-point',
				'chin-side-parts',
				'cheek-jaw-mark',
				'cheek-jaw-in'
			].flatMap(bothSides),
			proportionNote: true,
			form: 'cheekbone'
		},
		{
			slug: 'face-rules',
			title: 'Face rules',
			caption:
				'The standard place of the eyes is halfway from the top of the ball to the chin: split the up-down axis into the two [equal halves marked ½](head-upper) and take the place where they meet. The [bars beside the head](half-upper) show the same two halves.\n\nThe nose base has its tick. The mouth sits a third of the way from there to the chin, at the first mark. At the height of your eyes, the nose base and the mouth draw a rule from one side of the head to the other.\n\nThe [eye rule](eye-rule) ends on the up-down lines through S and S′, the [nose base rule](nose-rule) at the bottoms of the side slices, the [mouth rule](mouth-rule) on the jaw lines.\n\nSet Face chords to Straight in the Layers tab to see each as a straight line through the head, all parallel to the ear-to-ear axis.',
			onPaper:
				'In the flat view, mark the standard eyes halfway from top to chin, the mouth a third down from nose base to chin. Draw curves round the face at your eyes, nose base and mouth.',
			show: {
				...skinShown,
				...shownAs('normal', [
					'face-drop',
					'chin-point',
					...JAW_SIDES[0]!,
					...bothSides('jaw-curve')
				]),
				...shownAs('faint', ['jaw-corners']),
				...shownAs('bold', RULE_STEPS.flat())
			},
			drawIn: RULE_STEPS,
			places: ['eyes'],
			proportionNote: true,
			form: FACE_FORM
		},
		{
			slug: 'face-dots',
			title: 'Dots on the face rules',
			caption:
				'Mark dots out from the middle of each rule. Each number gives the standard place of a dot: how far it is from the middle of the rule towards its end, measured on the straight rule through the head, not round the curve.\n\nThe Stage draws the straight half on the side nearer to you. Eye rule: pupil {eye-pupil}, inner corner {eye-inner}, outer corner {eye-outer}. Nose base rule: wing of the nose {nose-wing}. Mouth rule: corner of the mouth {mouth-corner}.\n\nFrom each mark go forward, parallel to the radius to F, to the curve: there is the dot. Seen straight from the front, mark and dot are one place. The other side is the same. Measure in the flat view: with a lens equal parts look unequal.',
			onPaper:
				'In the flat view, rule straight, middle to end. Standard marks in quarters: eyes 1, 2, 3; nose 1; mouth just under 2. Go forward, parallel to the radius to F, to the curve.',
			show: {
				...ruledShown,
				...shownAs('normal', ['eye-rule', 'nose-rule', 'mouth-rule']),
				...shownAs('bold', DOT_STEPS.flat())
			},
			drawIn: DOT_STEPS,
			places: ['eye-pupil', 'nose-wing', 'mouth-corner'],
			proportionNote: true,
			form: FACE_FORM
		},
		{
			slug: 'corner-line',
			title: 'Corner line',
			caption:
				'The eyes sit deeper than the front of the face. Split the radius to F into [four equal parts](eye-quarters). From the third mark, counted from the middle of the head, go straight down, parallel to the up-down axis, to the height of the eyes.\n\nThrough that end rule the [corner line](eye-chord), parallel to the ear-to-ear axis. Now carry the marks of the eye rule onto it. The thin lines run forward from the straight half of the eye rule, parallel to the radius to F.\n\nWhere they cross the corner line, mark the same three places: inner corner, middle of the eye, outer corner. On a standard head they are at {eye-inner}, {eye-pupil} and {eye-outer}, so an eye, the gap and the other eye are equally wide.',
			onPaper:
				'In the flat view, go three quarters of the way from the middle of the head to F, then down to the eyes. Rule the [corner line](eye-chord) there and carry the three marks onto it.',
			show: {
				...ruledShown,
				...shownAs('normal', [
					'eye-rule',
					'eye-half',
					'nose-rule',
					'nose-half',
					...bothSides('nose-wing'),
					...EYE_DOTS.map((id) => `${id}-forward`)
				]),
				...shownAs('faint', EYE_DOTS.flatMap(bothSides)),
				...shownAs('bold', CORNER_LINE_STEPS.flat())
			},
			drawIn: CORNER_LINE_STEPS,
			proportionNote: true,
			form: FACE_FORM
		},
		{
			slug: 'eyeballs',
			title: 'Eyeballs',
			caption:
				'Each eye is a [ball](eyeball). It sits on the corner line, with its middle at the middle mark. When the head turns, the marks move closer together on paper, but the ball stays the same size.\n\nSo take its size from the circle. Draw a radius of the circle, [R](ball-rule), and split it into four equal parts. Beside it draw three of those parts as [one length](ball-parts) and split that into four again.\n\nOne small part is the radius of the ball, {eyeball-radius}. The two [green bars](carry-ball) are the same length. Put the compass on the middle mark, open it to that length and draw the ball.\n\nThen go forward from the middle mark, parallel to the radius to F, to the front of the ball: the pupil. This is exact in the flat view; with a lens the Stage hides the two rulers.',
			onPaper:
				'In the flat view, split [R](ball-rule) into four. Split three of those parts into four again. One small part is the radius of the [ball](eyeball), from every side.',
			show: {
				...ruledShown,
				...shownAs('normal', ['eye-chord', 'eye-pupil-forward', ...bothSides('middle-mark-back')]),
				...shownAs('bold', EYEBALL_STEPS.flat())
			},
			drawIn: EYEBALL_STEPS,
			proportionNote: true,
			form: FACE_FORM
		},
		{
			slug: 'eye-heights',
			title: 'Eye heights line',
			caption:
				'This [line](eye-heights) gives the standard heights of the hollow, the lids and the brows. It touches the front of the ball, parallel to the up-down axis.\n\nFind its top first. From the third mark on the radius to F go across, parallel to the ear-to-ear axis, until you are straight above the middle of the ball. Then go forward, parallel to the radius to F, until you are straight above the pupil.\n\nRule the line down through the pupil and as far again below it. Now halve it three times. First the long mark, at the pupil. Then the middle of each half: two medium marks. Then the middle of each quarter: four short marks. That makes eight equal parts. Zoom in to see them.',
			onPaper:
				'In the flat view, rule the [line](eye-heights) from the height of the brow line down through the pupil, and as far again. Halve it, halve the halves, then halve the quarters.',
			show: {
				...ruledShown,
				...shownAs('normal', ['eye-quarters', 'eye-drop', 'eyeball']),
				...shownAs('faint', bothSides('pupil')),
				...shownAs('bold', HEIGHT_STEPS.flat())
			},
			drawIn: HEIGHT_STEPS,
			proportionNote: true,
			form: FACE_FORM
		},
		{
			slug: 'eye-hollows',
			title: 'Eye hollows',
			caption:
				'Cut a hollow round each ball. Its edge is an [oval](hollow-rim) through four marks. The top is the first short mark on the eye heights line, the standard bottom is the end of that line.\n\nFor the sides use the straight half of the eye rule. The standard inner side is halfway between the up-down axis and the dot of your inner corner. The standard outer side is halfway between the dot of your outer corner and the end.\n\nCarry your two marks forward, parallel to the radius to F, to the face. Join the four marks with an oval. Then cut straight back, parallel to the radius to F, as far as the corner line.\n\nThe [green line](hollow-depth) that runs back from the inner side shows how deep; turn the head to see it. Towards the outer side the face bends back, so the cut gets shallow there.',
			onPaper:
				'In the flat view, mark the top, the bottom and the two sides, then join them with an [oval](hollow-rim). At the inner side go straight back to the corner line.',
			show: {
				...ruledShown,
				...shownAs('normal', [
					'eye-half',
					'eye-chord',
					...EYE_HEIGHTS,
					...bothSides('eye-inner'),
					...bothSides('eye-outer')
				]),
				...shownAs('faint', ['eyeball', ...bothSides('pupil')]),
				...drawnBold(HOLLOW_STEPS, HOLLOW_PLACES)
			},
			drawIn: HOLLOW_STEPS,
			places: HOLLOW_PLACES,
			proportionNote: true,
			form: 'eyes'
		},
		{
			slug: 'eyelids',
			title: 'Eyelids',
			caption:
				'First draw where the lids touch the ball. The corners are the two ends of the ball on the corner line.\n\nOn a standard head the heights are marks of the eye heights line: the [upper lid](upper-lid) is highest at the upper medium mark and the [lower lid](lower-lid) lowest at the short mark just under the pupil.\n\nJoin corner, your height and corner with one curve above the pupil and one below. Bend both round the ball. The curves lie on the ball, so in a turned view they pass a little behind the marks.',
			onPaper:
				'In the flat view, join the two corners with [one curve](upper-lid) over the pupil and [one](lower-lid) under it. Bend both round the ball.',
			show: {
				...ruledShown,
				...shownAs('normal', ['eye-chord', ...EYE_HEIGHTS]),
				...shownAs('faint', ['eyeball', ...bothSides('hollow-rim'), ...bothSides('pupil')]),
				...drawnBold(EYELID_STEPS, LID_PLACES)
			},
			drawIn: EYELID_STEPS,
			places: LID_PLACES,
			proportionNote: true,
			form: 'eyes'
		},
		{
			slug: 'lid-thickness',
			title: 'Thickness of the lids',
			caption:
				'The lids have a thickness. Take it from the ball itself. Split the radius of the ball into four equal parts, and carry the [line](lid-rule) on by one part more. That last part is the thickness of the lids.\n\nPut the compass on the middle of the ball, open it to the end of the line and draw a [bigger ball](lid-ball).\n\nThen draw both [lid curves](upper-lid-front) again on the bigger ball: every point moves one part straight out from the middle. Shade the strip between the two curves. This is exact in the flat view; with a lens the Stage hides the ruler.',
			onPaper:
				'In the flat view, split the radius of the ball into four and go one part further. Draw a [bigger ball](lid-ball) there, draw both [curves](upper-lid-front) again on it, and shade the strip between.',
			show: {
				...ruledShown,
				...shownAs('normal', LID_EDGES),
				...shownAs('faint', [
					'eye-chord',
					'eyeball',
					...bothSides('hollow-rim'),
					...bothSides('pupil')
				]),
				...shownAs('bold', THICKNESS_STEPS.flat())
			},
			drawIn: THICKNESS_STEPS,
			proportionNote: true,
			form: 'lids'
		},
		{
			slug: 'brows',
			title: 'Brows',
			caption:
				'Rule the [brow rule](brow-rule) at the first mark on the eye heights line. As a straight line it is parallel to the ear-to-ear axis; the Stage bends it round the face, unless you set Face chords to Straight in the Layers tab.\n\nThe standard start: from the inner corner go straight up to the height of the brow rule, then forward.\n\nThe standard peak: halve the way from behind the pupil to the outer corner, go up to the height of the brow line, then forward. The [lines up](brow-start-up) are parallel to the up-down axis, the [lines forward](brow-start-forward) to the radius to F.\n\nThe standard tail: rule a [line](brow-reach) from the wing of the nose past the outer corner mark of the eye rule, until it is as high as the brow rule. This line is parallel to nothing. Join your marks with one [soft line](brow).',
			onPaper:
				'In the flat view, mark the standard start over the inner corner, the standard peak at the brow line, the standard tail on the [line from the wing](brow-reach). Join your marks with one [soft line](brow).',
			show: {
				...ruledShown,
				...shownAs('normal', [
					...LIDS,
					'eye-rule',
					'eye-chord',
					...EYE_HEIGHTS,
					'nose-rule',
					...bothSides('outer-mark'),
					...bothSides('wing')
				]),
				...shownAs('faint', bothSides('pupil')),
				...shownAs('bold', BROW_STEPS.flat())
			},
			drawIn: BROW_STEPS,
			places: BROW_PLACES,
			proportionNote: true,
			form: 'brows'
		},
		{
			slug: 'nose',
			title: 'Nose',
			caption:
				'Build the nose as a wedge. The root is on the line down from F, level with the eyes. The base is on the same line, level with the nose base rule. The wings are your marks on that rule.\n\nThe standard tip is straight in front of the base, a [quarter of R](nose-out), {nose-out}. To find it, rule a [line](nose-depth) from the up-down axis to the base, parallel to the radius to F and as long. Split it into four and carry it on by one part: there is the standard tip.\n\nJoin [wing to wing](wing-chord), parallel to the ear-to-ear axis. Then join [root to your tip](bridge), [root to each wing](nose-side) and [your tip to each wing](nose-edge). These lines are parallel to nothing. The underside is flat. A real nose is rounder; soften the wedge later.',
			onPaper:
				'In the flat view, mark the root, the base, the wings and the standard tip, then your tip. Join your marks with [straight lines](bridge).',
			show: {
				...ruledShown,
				...shownAs('normal', [
					...LIDS,
					...bothSides('brow'),
					'eye-rule',
					'nose-rule',
					...bothSides('wing')
				]),
				...shownAs('bold', NOSE_STEPS.flat())
			},
			drawIn: NOSE_STEPS,
			places: ['nose-tip'],
			proportionNote: true,
			form: 'nose'
		},
		{
			slug: 'nose-shape',
			title: 'Shape the nose',
			caption:
				'Turn the wedge into a nose. Draw a [ball](tip-ball) for the tip: it fits between the base and the tip, and sits on the underside. Draw a [ball half as big](wing-ball) in each wing; it reaches out to the wing mark.\n\nDraw soft curves over them. First one [line down the middle](bridge-top), from the root to the front of the tip: it gives the nose its shape from the side. From the front keep it very light; there is no edge.\n\nNext [one on each side of the bridge](bridge-curve): there the front turns into the side, so shade beyond it.\n\nGo round under the tip and round the outer side of each wing. Put a [nostril](nostril) in the underside between the tip and each wing. Rub out the wedge and the balls. This is one simple nose, not a rule: real noses differ, so look at the person you draw.',
			onPaper:
				'Draw a [ball](tip-ball) for the tip and [smaller ones](wing-ball) for the wings. Draw the [top line](bridge-top), the [two sides](bridge-curve), the [tip](tip-curve) and the [wings](wing-curve). Add the [nostrils](nostril), then rub out the wedge and the balls.',
			show: {
				...ruledShown,
				...shownAs('normal', [
					...LIDS,
					...bothSides('brow'),
					'nose-base',
					'nose-tip',
					...bothSides('wing')
				]),
				...shownAs('faint', [...WEDGE, ...bothSides('pupil')]),
				...shownAs('bold', NOSE_SHAPE_STEPS.flat())
			},
			drawIn: NOSE_SHAPE_STEPS,
			proportionNote: true,
			form: 'nose-shape'
		},
		{
			slug: 'mouth-width',
			title: 'Width of the mouth',
			caption:
				'The mouth sits a third of the way from the nose base to the chin, at the first mark of the three equal parts on the proportion line. Now find its corners: the marks on the mouth rule that you carried forward to the face.\n\nJoin the two corners with a [straight line](mouth-chord) through the head. It is parallel to the ear-to-ear axis, and the middle plane cuts it into two equal halves. Mark the middle: on each side of it lies a [bar](mouth-bar) of {mouth-half}, measured on this head.\n\nTurn the head: in the flat view the two halves of this straight line stay equal on paper. The mouth itself will bend round the front of the face, so there the far half looks shorter.',
			onPaper:
				'In the flat view, mark both corners and join them with a light [straight line](mouth-chord). Mark its middle.',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, 'mouth-rule', 'mouth-thirds']),
				...shownAs('faint', bothSides('pupil')),
				...shownAs('bold', MOUTH_WIDTH_STEPS.flat())
			},
			drawIn: MOUTH_WIDTH_STEPS,
			proportionNote: true,
			form: 'nose-shape'
		},
		{
			slug: 'mouth-depth',
			title: 'The mouth comes forward',
			caption:
				'The mouth is not flat. The teeth stand in a curve, like the front of a barrel, and the lips lie over them. So the middle of the mouth is further forward than the corners: the standard front of the mouth comes forward a third as far as the nose.\n\nFrom the nose base, rule a [line](nose-out-thirds) straight forward, parallel to the radius to F, as far as your tip. Split it in three. From the first mark rule a [line](mouth-drop) down, parallel to the up-down axis, to the height of the mouth: there is the standard front.\n\nNow draw the [bend](mouth-bend): one curve from corner to corner through your front mark. The corners stay back on the face.\n\nTurn the head to the side: the mouth stands out under the nose, then the face goes back in above the chin. On real people it stands out more or less.',
			onPaper:
				'From the nose base go forward as far as the tip. Rule down from the first third to mouth height: the standard front. Draw a [curve](mouth-bend) from corner to corner through your front.',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, 'mouth-chord']),
				...shownAs('faint', ['nose-base', 'nose-tip', ...bothSides('pupil')]),
				...shownAs('bold', MOUTH_DEPTH_STEPS.flat())
			},
			drawIn: MOUTH_DEPTH_STEPS,
			places: ['mouth-front'],
			proportionNote: true,
			form: 'mouth-bend'
		},
		{
			slug: 'mouth',
			title: 'Mouth',
			caption:
				'Now the heights. The gap from the nose base to the chin has three equal parts; halve each, which makes six. Carry the gap forward, parallel to the radius to F, to the [line down](lip-heights) through the front of the mouth, so the marks lie at the lips.\n\nCount from the top. The mouth is at the second mark. The first is the standard height of the upper lip, the third that of the lower lip.\n\nDraw a [light curve](upper-lip-level) round the mouth at each of your two lip heights. Each keeps its height all the way round, so when you tip the head they bend on paper, and the lips still touch them.\n\nDraw the [line of the mouth](mouth-line) along its bend. The [upper lip](upper-lip-edge) rises to the upper curve in two peaks with a dip between. The [lower lip](lower-lip-edge) is one full curve down to the lower curve.',
			onPaper:
				'Rule the [six parts](lip-heights) down through the front of the mouth. Draw [light curves](upper-lip-level) round it at your two lip heights. Draw the [line of the mouth](mouth-line), then both [lips](upper-lip-edge) between the curves.',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, 'nose-out-thirds']),
				...shownAs('faint', ['mouth-bend', ...bothSides('pupil')]),
				...drawnBold(LIP_STEPS, LIP_PLACES)
			},
			drawIn: LIP_STEPS,
			places: LIP_PLACES,
			proportionNote: true,
			form: 'mouth'
		},
		{
			slug: 'ears',
			title: 'Ears',
			caption:
				'The top of each [ear](ear) is at the brow line; the standard place of the lobe is at the nose base. Its front edge is on the up-down line of the side slice, its back edge stands out from the head.\n\nWork on the side nearer to you. Halve two ways from the slice centre: to the ear point, S to E or S′ to E′, and to the back of the slice.\n\nFrom the first mark go back, parallel to the radius to F. From the second go out, parallel to the ear-to-ear axis. They meet at the standard place of the back corner.\n\nRule a [line](ear-back) down from your back corner, parallel to the up-down axis, to the height of the nose base. Draw the ear between the two edges: round at the top, narrow at the lobe, open at the front. Add the [rim](ear-rim). Copy it across.',
			onPaper:
				'In a level side view, tip the head a little first. Find the standard back corner from the two halves. Rule the [back line](ear-back) down from your corner. Draw the [ear](ear), then the [rim](ear-rim).',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, ...LIPS]),
				...shownAs('faint', bothSides('pupil')),
				...drawnBold(EAR_STEPS, ['ear-lobe'])
			},
			drawIn: EAR_STEPS,
			nearOnly: bothSides('ear-corner'),
			places: EAR_PLACES,
			proportionNote: true,
			form: 'ears'
		},
		{
			slug: 'ear-inside',
			title: 'Inside the ear',
			caption:
				'Zoom in and fill the ear. Split its height on the front edge into [three equal parts](ear-heights) and halve each, which makes six. Count the marks from the top.\n\nInside the rim runs a [ridge](ear-ridge) shaped like a Y. Start it at the fourth mark and go up beside the back edge. At the second mark it splits: a wide arm goes on up under the rim, a [thin arm](ear-ridge-arm) goes forward.\n\nIn front of the ridge is the bowl, the deepest place. The rim starts inside the bowl, near the third mark, so draw a [short line](ear-root) there.\n\nFrom the third mark down a small [flap](ear-flap) stands at the front edge, over the bowl. Below the fourth mark is the lobe, soft and plain. Shade the bowl darkest. Copy it across. No two ears are alike, so look at the one you draw.',
			onPaper:
				'Mark [six equal parts](ear-heights) down the front edge. Draw the Y [ridge](ear-ridge), the [start of the rim](ear-root) and the [flap](ear-flap), then shade the bowl.',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, ...LIPS, ...['ear', 'ear-rim'].flatMap(bothSides)]),
				...shownAs('faint', bothSides('pupil')),
				...shownAs('bold', EAR_INSIDE_STEPS.flat())
			},
			drawIn: EAR_INSIDE_STEPS,
			proportionNote: true,
			form: 'ears-inside'
		},
		{
			slug: 'outline',
			title: 'Outline',
			caption:
				'Last, draw the [outline](outline): the edge where the head turns away from you. Go round the skull, down past the ear, along the jaw to the chin and up the other side of the face.\n\nWhen the head is turned a little less than halfway to the side and not tipped much, that far side goes in from the cheekbone to the chin. On most heads the cheekbone stands out a little there. Where the nose, a lip or an ear stands in front of something, draw its edge too.\n\nThe outline is not a line on the head. Turn the head and it moves, so draw it for the view you have. Press harder here than on the lines of the construction, then rub those out. What is left is a head.',
			onPaper:
				'Draw one [firm line](outline) round the head, then the edges of the nose, lips and ears that stand in front. Rub out the construction lines.',
			show: {
				...shownAs('faint', Object.keys(ruledShown)),
				...shownAs('normal', [
					...FACE,
					...LIPS,
					...['ear', 'ear-rim', ...EAR_PARTS].flatMap(bothSides)
				]),
				...shownAs('faint', ['mouth-chord', ...bothSides('pupil')]),
				'centre-line': 'normal',
				outline: 'bold'
			},
			drawIn: ['outline'],
			proportionNote: true,
			form: 'ears-inside'
		}
	]
};
