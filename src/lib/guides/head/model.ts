import {
	resolveLesson,
	view,
	type Family,
	type GuideModel,
	type Line,
	type LessonData,
	type NumberRecord,
	type Point,
	type Records,
	type ResolvedGuide,
	type Vec3
} from '#lib/guides/lesson.ts';
import {
	BALL_RADIUS,
	browCircle,
	fieldOf,
	middleCircle,
	surfaceDistance
} from '#lib/guides/head/field.ts';

const R = BALL_RADIUS;
const CENTRE: Vec3 = [0, 0, 0];
const FACE_POINT: Vec3 = [0, 0, R];
const AXIS_OUT = 1.15 * R;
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
const EAR_POINT: Vec3 = [R, 0, 0];
const FAR_EAR_POINT: Vec3 = [-R, 0, 0];

type Sign = 1 | -1;
type Corner = readonly [Sign, Sign, Sign];
const BOX_WHY = {
	'left-right':
		'An edge of the box round the form. It runs from ear side to ear side, as long as the form is wide.',
	'up-down':
		'An edge of the box round the form. It runs from bottom to top, as long as the form is tall.',
	'front-back':
		'An edge of the box round the form. It runs from back to front, as long as the form is deep.'
};
const BOX_EDGES: readonly [string, string, keyof typeof BOX_WHY, Corner, Corner][] = [
	['box-front-top', 'Front top box edge', 'left-right', [-1, 1, 1], [1, 1, 1]],
	['box-front-bottom', 'Front bottom box edge', 'left-right', [-1, -1, 1], [1, -1, 1]],
	['box-back-top', 'Back top box edge', 'left-right', [-1, 1, -1], [1, 1, -1]],
	['box-back-bottom', 'Back bottom box edge', 'left-right', [-1, -1, -1], [1, -1, -1]],
	['box-front-near', 'Front box edge by E', 'up-down', [1, -1, 1], [1, 1, 1]],
	['box-front-far', 'Front box edge by E′', 'up-down', [-1, -1, 1], [-1, 1, 1]],
	['box-back-near', 'Back box edge by E', 'up-down', [1, -1, -1], [1, 1, -1]],
	['box-back-far', 'Back box edge by E′', 'up-down', [-1, -1, -1], [-1, 1, -1]],
	['box-top-near', 'Top box edge by E', 'front-back', [1, 1, -1], [1, 1, 1]],
	['box-top-far', 'Top box edge by E′', 'front-back', [-1, 1, -1], [-1, 1, 1]],
	['box-bottom-near', 'Bottom box edge by E', 'front-back', [1, -1, -1], [1, -1, 1]],
	['box-bottom-far', 'Bottom box edge by E′', 'front-back', [-1, -1, -1], [-1, -1, 1]]
];

// shortcut: measured along the head axes; measure the form's own bounds when the jaw arrives.
function boxEdges(form: string): Line[] {
	const field = fieldOf(form);
	const reach = (x: number, y: number, z: number) => surfaceDistance(field, CENTRE, [x, y, z]);
	const at = ([x, y, z]: Corner): Vec3 => [
		x * reach(x, 0, 0),
		y * reach(0, y, 0),
		z * reach(0, 0, z)
	];
	return BOX_EDGES.map(([id, label, family, from, to]) => ({
		id: `${form}-${id}`,
		label,
		colour: '--line-ink',
		kind: 'straight',
		family,
		box: form,
		points: [at(from), at(to)],
		why: BOX_WHY[family]
	}));
}

function records(): Records {
	const lines: Line[] = [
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
			why: 'The ellipse round the ball through F, square to the middle plane. The brow sits on it.'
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
		},
		...boxEdges('ball'),
		...boxEdges('sliced')
	];
	const points: Point[] = [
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
	const families: Family[] = [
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
	const numbers: NumberRecord[] = [
		{
			id: 'radius',
			value: R,
			unit: 'R',
			ref: 'radius-to-f',
			source: 'measured',
			measure: () => surfaceDistance(fieldOf('ball'), CENTRE, FACE_POINT)
		}
	];
	return { lines, points, families, numbers };
}

const paperShown = { circle: 'normal', 'cross-upright': 'faint', 'cross-level': 'faint' } as const;
const browShown = {
	...paperShown,
	'face-point': 'normal',
	'radius-to-f': 'normal',
	'brow-line': 'normal'
} as const;

const ELLIPSE_HELPERS = ['square-line', 'centre-ends', 'centre-major', 'centre-minor'];

const CONSTRUCTION: LessonData = {
	id: 'construction',
	title: 'Construction',
	middle: {
		plane: 'middle-plane',
		centre: 'centre-line',
		allowedBefore: [
			'circle',
			'cross-upright',
			'cross-level',
			'face-point',
			'radius-to-f',
			'brow-ends',
			'brow-major',
			'brow-minor',
			'brow-line',
			'brow-plane',
			'chord',
			'chord-middle',
			'ear-to-ear-axis',
			'ear-point',
			'far-ear-point'
		]
	},
	steps: [
		{
			slug: 'circle',
			title: 'Circle',
			caption:
				'Draw a circle. It is the ball of the skull, seen flat. The whole head grows from it.',
			onPaper: 'Draw a circle.',
			show: { circle: 'bold' },
			drawIn: ['circle'],
			form: 'none'
		},
		{
			slug: 'centre-cross',
			title: 'Centre cross',
			caption:
				'Draw an upright line and a level line through the middle of the circle: the centre cross. Where they cross is the middle of the ball. From here on the circle is a ball you can turn; the circle and the cross stay flat on the paper, facing you.',
			onPaper: 'Draw an upright line and a level line that cross at the middle of the circle.',
			show: { circle: 'normal', 'cross-upright': 'bold', 'cross-level': 'bold' },
			drawIn: ['cross-upright', 'cross-level'],
			form: 'ball'
		},
		{
			slug: 'face-point',
			title: 'Face point',
			caption:
				'Mark the face point, F: the one point on the ball where the face looks. Turn the head to aim it. The brow line and the centre line will cross at F.',
			onPaper: 'Mark one dot on the ball where you want the face to look.',
			show: { ...paperShown, 'face-point': 'bold' },
			drawIn: ['face-point'],
			form: 'ball'
		},
		{
			slug: 'radius-to-f',
			title: 'Radius to F',
			caption:
				'Draw a straight line from the middle of the ball to F: the radius to F. On the ball it is {radius} long; every length in this lesson is measured in R. It shows where the head points: it is the front-back axis.',
			onPaper: 'Draw a straight line from the middle of the cross to F.',
			show: { ...paperShown, 'face-point': 'normal', 'radius-to-f': 'bold' },
			drawIn: ['radius-to-f'],
			form: 'ball'
		},
		{
			slug: 'brow-line',
			title: 'Brow line',
			caption:
				'Mark the two dots where the brow line meets the circle. Then draw the brow line: an ellipse from dot to dot through F, round the ball like an equator. In the flat view its major axis (the long one) is the level line, from dot to dot, and its minor axis (the short one) lies on the upright line. The radius to F lies in its plane.',
			onPaper: 'Mark the two dots on the circle, then draw an ellipse from dot to dot through F.',
			show: {
				...paperShown,
				'face-point': 'normal',
				'radius-to-f': 'normal',
				'brow-ends': 'bold',
				'brow-major': 'bold',
				'brow-minor': 'bold',
				'brow-line': 'bold'
			},
			drawIn: ['brow-ends', 'brow-major', 'brow-minor', 'brow-line'],
			lensNote: {
				flat: 'Flat view: the two dots sit exactly on the ends of the level line.',
				lens: 'This view has a lens. When you look down on the head, the two dots sit lower than the ends of the level line; when you look up, higher. The major axis moves the same way but less, so the dots are not its ends. The more you look up or down, the wider the gap; close to a top or bottom view there are no dots. Try it in the flat view first; it is easier.'
			},
			form: 'ball'
		},
		{
			slug: 'ear-to-ear-axis',
			title: 'Ear-to-ear axis',
			caption:
				'The brow line lies in a flat cut through the ball, the brow plane (shown faint). In it, draw a chord inside the brow line, parallel to the radius to F: a straight line with both ends on the brow line. Mark its middle, M; the ticks show the two halves are equal. Draw a line from the middle of the ball through M: that is the ear-to-ear axis. It meets the brow line at the ear points E and E′. This chord method is exact on the ball; on paper it is exact in the flat view and close with a mild lens.',
			onPaper:
				'Draw a chord parallel to the radius to F, mark its middle M, then draw a line from the middle of the cross through M to the brow line on both sides.',
			show: {
				...browShown,
				'brow-plane': 'faint',
				chord: 'bold',
				'chord-middle': 'bold',
				'ear-to-ear-axis': 'bold',
				'ear-point': 'bold',
				'far-ear-point': 'bold'
			},
			drawIn: ['chord', 'chord-middle', 'ear-to-ear-axis', 'ear-point', 'far-ear-point'],
			lensNote: {
				flat: 'Flat view: the middle you measure on paper is exactly M.',
				lens: 'This view has a lens. Unless you see the head exactly from the side, the near half of the chord looks longer than the far half, and the middle you measure on paper is not quite M. Try it in the flat view first; it is easier.'
			},
			form: 'ball'
		},
		{
			slug: 'centre-line',
			title: 'Centre line and middle plane',
			caption:
				'Draw the square line: through the middle of the circle, at a right angle on the paper to the ear-to-ear axis (corner mark). Mark the two dots where it meets the circle. Draw the centre line: an ellipse from dot to dot through F. Its major axis lies on the square line, its minor axis on the ear-to-ear axis. This is exact in the flat view; with a lens the true dots can slide off the line or vanish. The centre line lies in the middle plane (faint), which is square to the ear-to-ear axis and halves the head, left and right. Last, draw a short straight line touching the centre line at F, and a parallel one through the middle of the ball: the up-down axis.',
			onPaper:
				'In the flat view, draw a line through the middle of the cross, square to the ear-to-ear axis, and mark two dots where it meets the circle. Draw an ellipse from dot to dot through F, then a short line touching it at F and a parallel line through the middle of the cross. In a level side view the ear-to-ear axis is only a dot: turn the head a little first.',
			show: {
				...browShown,
				'ear-to-ear-axis': 'normal',
				'ear-point': 'normal',
				'far-ear-point': 'normal',
				'square-line': 'bold',
				'centre-ends': 'bold',
				'centre-major': 'bold',
				'centre-minor': 'bold',
				'middle-plane': 'faint',
				'centre-line': 'bold',
				'up-down-tangent': 'bold',
				'up-down-axis': 'bold'
			},
			drawIn: [
				'square-line',
				'centre-ends',
				'centre-major',
				'centre-minor',
				'centre-line',
				'up-down-tangent',
				'up-down-axis'
			],
			lensNote: {
				flat: 'Flat view: the two dots sit exactly on the ends of the square line. In a level side view neither can be drawn.',
				lens: 'This view has a lens. When the head is turned, the two dots slide off the square line, away from the ear nearer to you, and the major axis moves the same way but less, so the dots are not its ends. Close to a side view there are no dots. The short line at F and the up-down axis are parallel on the head, but on paper they can lean towards each other. Try it in the flat view first; it is easier.'
			},
			form: 'ball'
		}
	]
};

export function resolveHead(): ResolvedGuide {
	const all = records();
	const lesson = resolveLesson(CONSTRUCTION, all);
	const last = lesson.steps.at(-1)!;
	const free = Object.fromEntries(
		Object.entries(last.show)
			.filter(([id]) => !ELLIPSE_HELPERS.includes(id))
			.map(([id, show]) => [id, show === 'bold' ? 'normal' : show])
	);
	return { lessons: [lesson], free: view(free, last.form, all), records: all };
}

export const HEAD_MODEL: GuideModel = { settings: [], resolve: resolveHead };
