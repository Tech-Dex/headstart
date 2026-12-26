import type { Head } from '#lib/guides/head/field.ts';
import { browCircle, middleCircle } from '#lib/guides/head/form/ball.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import type { Family, Line, NumberRecord, Point, Vec3 } from '#lib/guides/lesson.ts';
import { R, CENTRE } from './marks.ts';

export const FACE_POINT: Vec3 = [0, 0, R];

export const AXIS_OUT = 1.15 * R;

const CHORD_X = 0.6 * R;

const CHORD_HALF = Math.sqrt(R ** 2 - CHORD_X ** 2);

const CHORD: [Vec3, Vec3] = [
	[CHORD_X, 0, -CHORD_HALF],
	[CHORD_X, 0, CHORD_HALF]
];

const CHORD_MIDDLE: Vec3 = [
	(CHORD[0][0] + CHORD[1][0]) / 2,
	(CHORD[0][1] + CHORD[1][1]) / 2,
	(CHORD[0][2] + CHORD[1][2]) / 2
];

export const EAR_POINT: Vec3 = [R, 0, 0];

const FAR_EAR_POINT: Vec3 = [-R, 0, 0];

export const openingLines = (): Line[] => [
	{
		id: 'circle',
		label: 'Circle',
		colour: '--line-ink',
		kind: 'paper',
		why: 'The ball of the skull, seen flat: the first line on the paper.'
	},
	{
		id: 'cross-upright',
		label: 'Upright line',
		colour: '--line-ink',
		kind: 'paper',
		why: 'One half of the centre cross. It crosses the level line at the middle of the circle.'
	},
	{
		id: 'cross-level',
		label: 'Level line',
		colour: '--line-ink',
		kind: 'paper',
		why: 'One half of the centre cross. It crosses the upright line at the middle of the circle.'
	},
	{
		id: 'radius-to-f',
		label: 'Radius to F',
		colour: '--line-axes',
		kind: 'straight',
		family: 'front-back',
		points: [CENTRE, FACE_POINT],
		why: 'From the middle of the ball to F: the front-back axis, where the head points. Its length is R, the unit for every length in the lesson.'
	},
	{
		id: 'brow-ends',
		label: 'Brow line ends',
		colour: '--line-brow',
		kind: 'paper',
		why: 'The two dots where the brow line meets the circle. The brow line runs from one to the other through F.'
	},
	{
		id: 'brow-major',
		label: 'Brow line major axis',
		colour: '--line-brow',
		kind: 'paper',
		why: 'The long axis of the brow line ellipse. In the flat view it lies on the level line, from dot to dot.'
	},
	{
		id: 'brow-minor',
		label: 'Brow line minor axis',
		colour: '--line-brow',
		kind: 'paper',
		why: 'The short axis of the brow line ellipse, at a right angle to the major axis. In the flat view it lies on the upright line.'
	},
	{
		id: 'brow-line',
		label: 'Brow line',
		colour: '--line-brow',
		kind: 'curve',
		points: browCircle(),
		why: 'The ellipse round the ball through F, square to the middle plane. On a standard head the peak of each brow is as high as this.'
	},
	{
		id: 'brow-plane',
		label: 'Brow plane',
		colour: '--line-brow',
		kind: 'plane',
		points: browCircle(),
		why: 'The flat cut through the ball that holds the brow line, the radius to F and the chord.'
	},
	{
		id: 'chord',
		label: 'Chord',
		colour: '--line-ink',
		kind: 'straight',
		family: 'front-back',
		facing: true,
		markParallel: true,
		points: CHORD,
		why: 'A straight line inside the brow line, parallel to the radius to F, with both ends on the brow line. Its middle is M.'
	},
	{
		id: 'ear-to-ear-axis',
		label: 'Ear-to-ear axis',
		colour: '--line-axes',
		kind: 'straight',
		family: 'left-right',
		points: [
			[-AXIS_OUT, 0, 0],
			[AXIS_OUT, 0, 0]
		],
		why: 'The line from the middle of the ball through M. It meets the brow line at E and E′.'
	},
	{
		id: 'square-line',
		label: 'Square line',
		colour: '--line-ink',
		kind: 'paper',
		squareTo: 'ear-to-ear-axis',
		why: 'A ruler line through the middle of the circle, at a right angle on the paper to the drawn ear-to-ear axis. In the flat view its ends are the ends of the centre line.'
	},
	{
		id: 'centre-ends',
		label: 'Centre line ends',
		colour: '--line-centre',
		kind: 'paper',
		why: 'The two dots where the centre line meets the circle. The centre line runs from one to the other through F.'
	},
	{
		id: 'centre-major',
		label: 'Centre line major axis',
		colour: '--line-centre',
		kind: 'paper',
		squareTo: 'ear-to-ear-axis',
		why: 'The long axis of the centre line ellipse. In the flat view it lies on the square line, from dot to dot.'
	},
	{
		id: 'centre-minor',
		label: 'Centre line minor axis',
		colour: '--line-centre',
		kind: 'paper',
		why: 'The short axis of the centre line ellipse, at a right angle to the major axis. It lies on the ear-to-ear axis.'
	},
	{
		id: 'middle-plane',
		label: 'Middle plane',
		colour: '--line-centre',
		kind: 'plane',
		points: middleCircle(),
		why: 'Cuts the head into its left and right halves, through F, square to the ear-to-ear axis.'
	},
	{
		id: 'centre-line',
		label: 'Centre line',
		colour: '--line-centre',
		kind: 'curve',
		points: middleCircle(),
		why: 'Where the middle plane meets the ball. It runs down the middle of the face.'
	},
	{
		id: 'up-down-tangent',
		label: 'Tangent at F',
		colour: '--line-ink',
		kind: 'straight',
		family: 'up-down',
		points: [
			[0, -0.5 * R, R],
			[0, 0.5 * R, R]
		],
		why: 'Touches the centre line at F, so it shows the up-down direction there.'
	},
	{
		id: 'up-down-axis',
		label: 'Up-down axis',
		colour: '--line-axes',
		kind: 'straight',
		family: 'up-down',
		points: [
			[0, -AXIS_OUT, 0],
			[0, AXIS_OUT, 0]
		],
		why: 'The tangent at F, copied through the middle of the ball.'
	}
];

export const OPENING_POINTS: readonly Point[] = [
	{
		id: 'face-point',
		label: 'F',
		name: 'Face point',
		why: 'Where the face looks. The centre line and the brow line cross here.',
		at: FACE_POINT,
		lines: ['brow-line', 'centre-line']
	},
	{
		id: 'chord-middle',
		label: 'M',
		name: 'Middle of the chord',
		why: 'Halfway along the chord. The ear-to-ear axis runs from the middle of the ball through it.',
		at: CHORD_MIDDLE,
		lines: ['chord'],
		middleOf: 'chord'
	},
	{
		id: 'ear-point',
		label: 'E',
		name: 'Ear point',
		why: 'Where the ear-to-ear axis meets the brow line on one side.',
		at: EAR_POINT,
		lines: ['ear-to-ear-axis', 'brow-line']
	},
	{
		id: 'far-ear-point',
		label: 'E′',
		name: 'Far ear point',
		why: 'Where the ear-to-ear axis meets the brow line on the other side.',
		at: FAR_EAR_POINT,
		lines: ['ear-to-ear-axis', 'brow-line']
	}
];

export const FAMILIES: readonly Family[] = [
	{
		id: 'front-back',
		label: 'Front-back',
		why: 'Lines that run from the back of the head to the face.',
		reference: 'radius-to-f'
	},
	{
		id: 'left-right',
		label: 'Left-right',
		why: 'Lines that run from one ear to the other.',
		reference: 'ear-to-ear-axis'
	},
	{
		id: 'up-down',
		label: 'Up-down',
		why: 'Lines that run from the chin to the top of the head.',
		reference: 'up-down-axis'
	}
];

export const radiusNumber = ({ fieldOf }: Head): NumberRecord => ({
	id: 'radius',
	value: R,
	unit: 'R',
	ref: 'radius-to-f',
	source: 'measured',
	measure: () => surfaceDistance(fieldOf('ball'), CENTRE, FACE_POINT)
});
