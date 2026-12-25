import { FACE_FORM } from '#lib/guides/head/field.ts';
import { EAR_PARTS, EAR_PLACES } from '#lib/guides/head/parts/ears.ts';
import { LID_EDGES, LIDS } from '#lib/guides/head/parts/eyes.ts';
import { MOUTH_HEIGHT_STEPS } from '#lib/guides/head/parts/face-rules.ts';
import { JAW_PLACES, JAW_SIDES, JAW_BLOCK, JAW_SIDE_STEPS } from '#lib/guides/head/parts/jaw.ts';
import { shownAs, drawnBold, bothSides } from '#lib/guides/head/parts/marks.ts';
import { LIP_PLACES, LIPS } from '#lib/guides/head/parts/mouth.ts';
import { WEDGE, NOSE_SHAPE_STEPS, NOSE_CURVES } from '#lib/guides/head/parts/nose.ts';
import { SLICE_CENTRES, SLICE_OUTLINES } from '#lib/guides/head/parts/slices.ts';
import type { LessonData } from '#lib/guides/lesson.ts';
import { FACE } from './construction.ts';
import { paperShown, OPENING_MIDDLE, OPENING } from './opening.ts';

// a point an earlier Step placed stays as a small dot; only the marks a Step uses get their label
const simpleShown = {
	...paperShown,
	...shownAs('normal', [
		'radius-to-f',
		'brow-line',
		'ear-to-ear-axis',
		'centre-line',
		'up-down-axis'
	]),
	...shownAs('faint', ['middle-plane', 'face-point', 'ear-point', 'far-ear-point'])
};

const SLICE_CROSS = SLICE_OUTLINES.slice(1);

const SIMPLE_SLICE_STEPS = [
	'ear-quarters',
	SLICE_CENTRES,
	'radius-thirds',
	'slice-major',
	'slice-minor',
	SLICE_OUTLINES[0]!
];

const SIMPLE_HEIGHT_STEPS = [
	...SLICE_CROSS,
	'proportion-line',
	'tick-hairline',
	['tick-brow', 'gap-brow'],
	['tick-nose', 'gap-nose'],
	['tick-chin', 'gap-chin']
];

const SIMPLE_JAW_STEPS = [
	'face-drop',
	'chin-point',
	'quarter',
	'chin-half',
	bothSides('chin-end'),
	'chin-edge',
	'jaw-drop',
	'jaw-in',
	...JAW_SIDES
];

const SIMPLE_JAW_SIDE_STEPS = [
	...JAW_SIDE_STEPS,
	'jaw-turn-out',
	'jaw-low-out',
	['jaw-low-line', 'jaw-turn-tone'].flatMap(bothSides)
];

const SIMPLE_CHEEK_STEPS = [
	'soft-cut',
	bothSides('chin-cut'),
	bothSides('jaw-curve'),
	bothSides('cheek-edge'),
	'cheek-halves',
	bothSides('cheek-level'),
	bothSides('cheek-point')
];

const SIMPLE_RULE_STEPS = [
	'tick-top',
	['half-upper', 'half-lower'],
	'tick-eyes',
	'eye-rule',
	'nose-rule',
	...MOUTH_HEIGHT_STEPS,
	'mouth-rule'
];

const SIMPLE_EYE_STEPS = [
	'eye-half',
	'eye-thirds',
	bothSides('middle-mark-back'),
	'eyeball',
	bothSides('hollow-rim'),
	bothSides('upper-lid'),
	bothSides('lower-lid'),
	LID_EDGES.map((id) => `${id}-front`),
	bothSides('pupil')
];

const SIMPLE_BROW_STEPS = ['brow-start', 'brow-peak', 'brow-tail', 'brow'].map(bothSides);

const SIMPLE_NOSE_STEPS = [
	'nose-root',
	'r-quarter',
	'nose-out',
	'nose-tip',
	bothSides('wing'),
	WEDGE,
	...NOSE_SHAPE_STEPS
];

const SIMPLE_MOUTH_STEPS = [
	bothSides('mouth-end'),
	'nose-out-thirds',
	'mouth-front',
	'lip-heights',
	...LIP_PLACES,
	...LIPS
];

const SIMPLE_EAR_STEPS = [
	'ear-wide',
	...EAR_PLACES.map(bothSides),
	bothSides('ear'),
	bothSides('ear-rim'),
	EAR_PARTS.flatMap(bothSides)
];

const simpleSliced = {
	...simpleShown,
	...shownAs('normal', [...SLICE_OUTLINES.flat()]),
	...shownAs('faint', SLICE_CENTRES)
};

const simpleSkin = {
	...Object.fromEntries(
		Object.entries(simpleSliced).filter(([id]) => !SLICE_OUTLINES[0]!.includes(id))
	),
	...shownAs('normal', ['face-drop', ...bothSides('jaw-curve')]),
	...shownAs('faint', ['chin-point', ...JAW_SIDES[0]!, ...bothSides('side-slice-on-skin')])
};

const simpleRuled = {
	...simpleSkin,
	...shownAs('faint', ['eye-rule', 'nose-rule', 'mouth-rule'])
};

const simpleLids = {
	...simpleRuled,
	...shownAs('normal', LIDS),
	...shownAs('faint', bothSides('pupil'))
};

const simpleFace = {
	...simpleLids,
	...shownAs('normal', [...bothSides('brow'), ...NOSE_CURVES])
};

export const SIMPLE: LessonData = {
	id: 'simple',
	title: 'Simple head',
	start: {
		label: 'Start simplified lesson',
		text: 'The whole head with fewer details. You place most marks by eye. Good for a first try.'
	},
	middle: OPENING_MIDDLE,
	steps: [
		...OPENING,
		{
			slug: 'flat-sides',
			title: 'Flat sides',
			caption:
				'The sides of the head are flat. Three quarters of the way from the middle to the nearer ear point is the slice centre, S or S′.\n\nIn the flat view the [major axis](slice-major) (the long one) runs through it, parallel on the paper to the square line, about two thirds of [R](radius-thirds) each way.\n\nThe [minor axis](slice-minor) (the short one) lies on the ear-to-ear axis; the more that side faces you, the longer it is. Draw both [ellipses](side-slice).',
			onPaper:
				'In the flat view, mark the slice centre three quarters of the way to the ear point. Draw the [long axis](slice-major), two thirds of [R](radius-thirds) each way, and the [short axis](slice-minor). Draw both [ellipses](side-slice).',
			show: {
				...simpleShown,
				...shownAs('normal', ['ear-point', 'far-ear-point', 'square-line']),
				...shownAs('bold', SIMPLE_SLICE_STEPS.flat())
			},
			drawIn: SIMPLE_SLICE_STEPS,
			proportionNote: true,
			form: 'sliced'
		},
		{
			slug: 'heights',
			title: 'Heights of the face',
			caption:
				'Draw [two lines](slice-up-down) through each slice centre: one parallel to the up-down axis, one to the radius to F. The upright one ends at the hairline and the nose base, with the brow line halfway.\n\nThe standard place of the chin is one more equal gap down. Beside the head draw the [proportion line](proportion-line), parallel to the up-down axis, and tick each height. The bars to the nose base are equal; the standard gap to the chin is as long.',
			onPaper:
				'Draw the [two lines](slice-up-down) through S and S′. Beside the head draw the [proportion line](proportion-line), tick hairline, brow line, nose base and chin. The standard chin is one more equal gap down.',
			show: {
				...simpleSliced,
				...shownAs('normal', SLICE_CENTRES),
				...shownAs('bold', SIMPLE_HEIGHT_STEPS.flat())
			},
			drawIn: SIMPLE_HEIGHT_STEPS,
			places: ['chin'],
			proportionNote: true,
			form: 'sliced'
		},
		{
			slug: 'jaw',
			title: 'Jaw and chin',
			caption:
				'From F go down, parallel to the up-down axis, to chin height: the standard place of C, the chin point. The standard chin reaches a [quarter of R](chin-half) each side; the bars marked ¼ R are equal.\n\nFrom the nearer slice centre go down to the bottom of the flat side and half as far again. A quarter of the way in to the up-down axis is the standard jaw corner. Join side, your corner (J or J′) and chin.',
			onPaper:
				'Mark C and both ends of the chin: the standard place of C is below F. Mark both jaw corners by eye. On each side join flat side, jaw corner and chin with [straight lines](jaw-line).',
			show: {
				...simpleSliced,
				...shownAs('normal', ['face-point', ...SLICE_CENTRES, 'proportion-line', 'tick-chin']),
				...drawnBold(SIMPLE_JAW_STEPS, ['chin-end'])
			},
			drawIn: SIMPLE_JAW_STEPS,
			places: JAW_PLACES,
			proportionNote: true,
			form: 'jaw'
		},
		{
			slug: 'jaw-side',
			title: 'Side of the jaw',
			caption:
				'Show where the face turns to the side. The line through the slice centre, parallel to the radius to F, ends at the front edge of the flat side. From that end draw a [line](jaw-side-line) to the end of the chin; a chin moved forward or back bends it. Shade the jaw below it lightly.\n\nDraw a [second line](jaw-low-line) from halfway down that edge. Move its start halfway down the rest and shade below it darker. Then blend.',
			onPaper:
				'Draw [both lines](jaw-side-line). Shade lightly below the first and darker below the second, then blend. Do the same on the other side. Every face differs, so look at your model.',
			show: {
				...simpleSliced,
				...shownAs('normal', ['face-drop', ...SLICE_CENTRES, ...JAW_BLOCK]),
				...shownAs('faint', ['chin-point', ...JAW_SIDES[0]!]),
				...shownAs('bold', SIMPLE_JAW_SIDE_STEPS.flat())
			},
			drawIn: SIMPLE_JAW_SIDE_STEPS,
			proportionNote: true,
			form: 'jaw'
		},
		{
			slug: 'round-sides',
			title: 'Round the sides',
			caption:
				'The flat side has a hard edge and the chin has hard corners. Cut them off with short straight lines, then round the cuts.\n\nHalve the line from the nearer slice centre down to the bottom of the flat side. From its middle go forward round the face, at that height, to the front of the [rounded edge](cheek-edge): the cheek point, K.\n\nThe cheekbone stands out most there: a low, smooth hill; some heads show none. Copy it across.',
			onPaper:
				'Soften the edge of the flat side and the corners of the chin. Mark K at the front of the [soft edge](cheek-edge), halfway between brow line and nose base. Copy it across.',
			show: {
				...simpleSkin,
				...shownAs('normal', SLICE_CENTRES),
				...shownAs('bold', SIMPLE_CHEEK_STEPS.flat())
			},
			drawIn: SIMPLE_CHEEK_STEPS,
			proportionNote: true,
			form: 'cheekbone'
		},
		{
			slug: 'face-rules',
			title: 'Face rules',
			caption:
				'Draw three light rules round the face. The standard place of the eyes is halfway from the top of the ball to the chin, where the [bars marked ½](half-upper) meet.\n\nThe nose base has its tick. The mouth sits a third of the way from there to the chin, at the first mark.\n\nEach rule stands for a straight line through the head, parallel to the ear-to-ear axis. To see them, set Face chords to Straight in the Layers tab.',
			onPaper:
				'Mark the eyes and nose base. Split the gap from the nose base to the chin into [three equal parts](mouth-thirds): the first mark down is the mouth. Draw a curve round the face at each.',
			show: {
				...simpleSkin,
				...shownAs('normal', ['proportion-line', 'tick-nose', 'tick-chin']),
				...shownAs('bold', SIMPLE_RULE_STEPS.flat())
			},
			drawIn: SIMPLE_RULE_STEPS,
			places: ['eyes'],
			proportionNote: true,
			form: FACE_FORM
		},
		{
			slug: 'eyes',
			title: 'Eyes',
			caption:
				'Rule a [straight line](eye-thirds) inside the head, level with the eyes and parallel to the ear-to-ear axis, a little behind the front of the face. On each side it ends as far out as the third mark from the middle on the [straight half of the eye rule](eye-half).\n\nIts three equal parts are the standard eye, gap and eye. Draw your eyes: [balls](eyeball) one part wide, each in a soft [hollow](hollow-rim). Bend two [lids](upper-lid) round each ball, with [double edges](upper-lid-front).',
			onPaper:
				'Rule the [line](eye-thirds) inside the head and divide it into three. The outer parts are the standard eyes. Draw your two [balls](eyeball), a [hollow](hollow-rim) round each, the [lids](upper-lid), then the pupils at the front.',
			show: {
				...simpleRuled,
				'eye-rule': 'normal',
				...shownAs('faint', [...bothSides('inner-corner'), ...bothSides('outer-corner')]),
				...drawnBold(SIMPLE_EYE_STEPS, ['middle-mark-back'])
			},
			drawIn: SIMPLE_EYE_STEPS,
			places: ['middle-mark-back'],
			proportionNote: true,
			form: 'lids'
		},
		{
			slug: 'brows',
			title: 'Brows',
			caption:
				'On a standard head each [brow](brow) is one soft arch on the ridge above the eye. Mark three places by eye.\n\nThe standard start is above the inner corner of the eye, a little lower than the brow line. The standard peak is as high as the brow line, above the outer half of the eye.\n\nThe standard tail is as low as the start, a little further out than the outer corner. Join your marks with one soft line.',
			onPaper:
				'Mark the start, the peak and the tail over each eye, then join them with one [soft line](brow).',
			show: {
				...simpleLids,
				...shownAs('normal', [...bothSides('inner-corner'), ...bothSides('outer-corner')]),
				...shownAs('bold', SIMPLE_BROW_STEPS.flat())
			},
			drawIn: SIMPLE_BROW_STEPS,
			places: ['brow-start', 'brow-peak', 'simple-brow-tail'],
			proportionNote: true,
			form: 'brows'
		},
		{
			slug: 'nose',
			title: 'Nose',
			caption:
				'Start with a [wedge](bridge). The root is on the line down from F, level with the eyes. The base is below it, on the nose base rule.\n\nThe standard tip is a [quarter of R](nose-out) in front of the base; the bars marked ¼ R are equal. The standard wings are on the rule, as far out as the inner corners of the eyes. Join your marks. Then round the wedge: three [balls](tip-ball), [soft lines](bridge-top) and two [nostrils](nostril).',
			onPaper:
				'Mark root, base, tip and wings and join them lightly. Draw a [ball](tip-ball) for the tip and [one half as big](wing-ball) in each wing. Draw [soft lines](bridge-top) and [nostrils](nostril). Rub out the wedge and balls.',
			show: {
				...simpleLids,
				...shownAs('normal', [
					...bothSides('brow'),
					'face-point',
					'nose-rule',
					...bothSides('inner-corner')
				]),
				'nose-base': 'faint',
				...shownAs('bold', SIMPLE_NOSE_STEPS.flat())
			},
			drawIn: SIMPLE_NOSE_STEPS,
			places: ['nose-tip', 'wing'],
			proportionNote: true,
			form: 'nose-shape'
		},
		{
			slug: 'mouth',
			title: 'Mouth',
			caption:
				'The mouth rule is a third down from nose base to chin. Mark the corners on it, outside the wings.\n\nRule a [line](nose-out-thirds) forward from nose base as far as the tip, in three equal parts. The standard front is straight below its first mark, at mouth height.\n\nThrough your front rule a [line](lip-heights) from nose base to chin height, parallel to the up-down axis, in six equal parts. The standard lips reach from its first mark to its third.',
			onPaper:
				'Mark both corners and the front, and draw the [line of the mouth](mouth-line) through them. Give the [upper lip](upper-lip-edge) two peaks with a dip between, the [lower lip](lower-lip-edge) one full curve.',
			show: {
				...simpleFace,
				...shownAs('normal', [
					'mouth-rule',
					'nose-tip',
					'proportion-line',
					'tick-nose',
					'tick-mouth',
					'tick-chin',
					'mouth-thirds'
				]),
				...shownAs('faint', ['nose-base', ...bothSides('wing')]),
				...drawnBold(SIMPLE_MOUTH_STEPS, LIP_PLACES)
			},
			drawIn: SIMPLE_MOUTH_STEPS,
			places: ['mouth-front', ...LIP_PLACES],
			proportionNote: true,
			form: 'mouth'
		},
		{
			slug: 'ears',
			title: 'Ears',
			caption:
				'The top of each [ear](ear) is at the brow line, the standard place of its lobe at the nose base. Its front edge is on the line down from the slice centre.\n\nFrom there go back, parallel to the radius to F, to the edge of the flat side. Halfway along that line go out a little to the standard back corner.\n\nDraw the ear round at the top, narrow at the lobe, then the [rim](ear-rim) and the inside.',
			onPaper:
				'Draw the [ear](ear) from the brow line down to the lobe, then the [rim](ear-rim). Inside draw a [ridge](ear-ridge) like a Y and a [flap](ear-flap) at the front, and shade the bowl. Copy it across.',
			show: {
				...simpleFace,
				...shownAs('normal', [
					...LIPS,
					...SLICE_CENTRES,
					'proportion-line',
					'tick-brow',
					'tick-nose',
					'gap-nose'
				]),
				...drawnBold(SIMPLE_EAR_STEPS, ['ear-lobe'])
			},
			drawIn: SIMPLE_EAR_STEPS,
			nearOnly: bothSides('ear-corner'),
			places: EAR_PLACES,
			proportionNote: true,
			form: 'ears-inside'
		},
		{
			slug: 'outline',
			title: 'Outline',
			caption:
				'Last, draw the [outline](outline): the edge where the head turns away from you. Go round the skull, down past the ear, along the jaw to the chin and up the other side of the face.\n\nWhere the nose, a lip or an ear stands in front of something, draw its edge too. The outline moves when the head turns, so draw it for the view you have. Then rub out the construction. What is left is a head.',
			onPaper:
				'Draw one [firm line](outline) round the head, then the edges of the nose, lips and ears that stand in front. Rub out the construction lines.',
			show: {
				...shownAs('faint', Object.keys(simpleFace)),
				...shownAs('normal', [
					...FACE,
					...LIPS,
					...['ear', 'ear-rim', ...EAR_PARTS].flatMap(bothSides),
					'centre-line'
				]),
				...shownAs('faint', bothSides('pupil')),
				outline: 'bold'
			},
			drawIn: ['outline'],
			proportionNote: true,
			form: 'ears-inside'
		}
	]
};
