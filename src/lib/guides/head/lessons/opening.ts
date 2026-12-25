import type { MiddleRule, StepData } from '#lib/guides/lesson.ts';

export const paperShown = {
	circle: 'normal',
	'cross-upright': 'faint',
	'cross-level': 'faint'
} as const;

const browShown = {
	...paperShown,
	'face-point': 'normal',
	'radius-to-f': 'normal',
	'brow-line': 'normal'
} as const;

export const axesDrawn = {
	...browShown,
	'ear-to-ear-axis': 'normal',
	'ear-point': 'normal',
	'far-ear-point': 'normal',
	'middle-plane': 'faint',
	'centre-line': 'normal',
	'up-down-axis': 'normal'
} as const;

export const OPENING_MIDDLE: MiddleRule = {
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
};

// both Lessons start with these Steps
export const OPENING: readonly StepData[] = [
	{
		slug: 'circle',
		title: 'Circle',
		caption:
			'Draw a [circle](circle). It is the ball of the skull, seen flat. The whole head grows from it.',
		onPaper: 'Draw a [circle](circle).',
		show: { circle: 'bold' },
		drawIn: ['circle'],
		form: 'none'
	},
	{
		slug: 'centre-cross',
		title: 'Centre cross',
		caption:
			'Draw an [upright line](cross-upright) and a [level line](cross-level) through the middle of the circle: the centre cross. Where they cross is the middle of the ball.\n\nFrom here on the circle is a ball you can turn; the circle and the cross stay flat on the paper, facing you.',
		onPaper:
			'Draw an [upright line](cross-upright) and a [level line](cross-level) that cross at the middle of the circle.',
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
			'Draw a straight line from the middle of the ball to F: the [radius to F](radius-to-f). On the ball it is {radius} long; every length in this lesson is measured in R. It shows where the head points: it is the front-back axis.',
		onPaper: 'Draw a [straight line](radius-to-f) from the middle of the cross to F.',
		show: { ...paperShown, 'face-point': 'normal', 'radius-to-f': 'bold' },
		drawIn: ['radius-to-f'],
		form: 'ball'
	},
	{
		slug: 'brow-line',
		title: 'Brow line',
		caption:
			'Mark the two dots where the [brow line](brow-line) meets the circle. Then draw the brow line: an ellipse from dot to dot through F, round the ball like an equator.\n\nIn the flat view its [major axis](brow-major) (the long one) is the level line, from dot to dot, and its [minor axis](brow-minor) (the short one) lies on the upright line. The radius to F lies in its plane.',
		onPaper:
			'Mark the two dots on the circle, then draw an [ellipse](brow-line) from dot to dot through F.',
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
			'The brow line lies in a flat cut through the ball, the brow plane (shown faint). In it, draw a [chord](chord) inside the brow line, parallel to the radius to F: a straight line with both ends on the brow line. Mark its middle, M; the ticks show the two halves are equal.\n\nDraw a line from the middle of the ball through M: that is the [ear-to-ear axis](ear-to-ear-axis). It meets the brow line at the ear points E and E′.\n\nThis chord method is exact on the ball; on paper it is exact in the flat view and close with a mild lens.',
		onPaper:
			'Draw a [chord](chord) parallel to the radius to F, mark its middle M, then draw a [line](ear-to-ear-axis) from the middle of the cross through M to the brow line on both sides.',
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
			'Draw the [square line](square-line): through the middle of the circle, at a right angle on the paper to the ear-to-ear axis (corner mark). Mark the two dots where it meets the circle.\n\nDraw the [centre line](centre-line): an ellipse from dot to dot through F. Its [major axis](centre-major) lies on the square line, its [minor axis](centre-minor) on the ear-to-ear axis. This is exact in the flat view; with a lens the true dots can slide off the line or vanish.\n\nThe centre line lies in the middle plane (faint), which is square to the ear-to-ear axis and halves the head, left and right.\n\nLast, draw a short [straight line](up-down-tangent) touching the centre line at F, and a parallel one through the middle of the ball: the [up-down axis](up-down-axis). In a level side view the ear-to-ear axis is only a dot: turn the head a little first.',
		onPaper:
			'In the flat view, rule the [square line](square-line) and mark its dots. Draw the [ellipse](centre-line) from dot to dot through F. Rule a [short line](up-down-tangent) touching it at F and a [parallel](up-down-axis) through the middle.',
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
];
