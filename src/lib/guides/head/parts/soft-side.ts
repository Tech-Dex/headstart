import type { Head } from '#lib/guides/head/field.ts';
import { SLICE_OUT, SLICE_RADIUS, sliceCircle } from '#lib/guides/head/form/ball.ts';
import { SOFT_SIDE } from '#lib/guides/head/form/soft-side.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { kept, type HeldMark, type Line, type Point, type Vec3 } from '#lib/guides/lesson.ts';
import { jawEdge, jawMark } from './jaw.ts';
import {
	R,
	CENTRE,
	LIFT,
	between,
	onForm,
	onBothSides,
	ahead,
	featurePoints,
	sweep,
	bothSides
} from './marks.ts';
import { SLICE_CENTRE } from './slices.ts';

const RING_PIECES = 96;

function softEdgeLines(head: Head): Line[] {
	const { edge, flat, ball } = SOFT_SIDE;
	const measure = { colour: '--line-ink', facing: true } as const;
	const side = { colour: '--line-planes', kind: 'curve' } as const;
	const turnOf = ([x, y]: Vec3, [fromX, fromY]: Vec3 = CENTRE) => Math.atan2(y - fromY, x - fromX);
	const overBall = sweep(turnOf(edge), turnOf(ball), 16, (turn): Vec3 => [
		R * Math.cos(turn),
		R * Math.sin(turn),
		0
	]);
	const length = edge[1] - flat[1];
	const swing = sweep(turnOf(flat, edge), turnOf(ball, edge), 24, (turn): Vec3 => [
		edge[0] + length * Math.cos(turn),
		edge[1] + length * Math.sin(turn),
		0
	]);
	return [
		{
			...measure,
			id: 'soft-quarters',
			label: 'Slice centre to the top edge, in four',
			kind: 'straight',
			family: 'up-down',
			parts: 4,
			points: [SLICE_CENTRE, edge],
			why: 'The upper half of the up-down line through the slice centre, in four equal parts.'
		},
		{
			...measure,
			id: 'soft-length',
			label: 'First part, down from the edge',
			kind: 'straight',
			family: 'up-down',
			tag: '¼',
			points: [edge, flat],
			why: 'One of the four parts, from the edge down to the mark on the flat side.'
		},
		{
			...measure,
			id: 'soft-swing',
			label: 'The length, swung round the edge',
			kind: 'curve',
			helper: true,
			// the ball is round, so the straight way to its mark is a hair shorter than the length on it
			points: [...swing.slice(0, -1), ball],
			why: 'Turns the length round the edge, from the mark on the flat side over to the ball.'
		},
		{
			...measure,
			id: 'soft-ball-length',
			label: 'The same length on the ball',
			kind: 'curve',
			tag: '¼',
			points: [...overBall.slice(0, -1), ball],
			why: 'As long as the first part on the flat side, measured over the ball from the same edge, straight towards the top of the head.'
		},
		{
			id: 'soft-cut',
			label: 'Straight cut across the edge',
			colour: '--line-planes',
			kind: 'straight',
			facing: true,
			points: [flat, ball],
			why: 'A short straight line from mark to mark. It takes the hard edge off, and the soft curve runs just outside it.'
		},
		...onBothSides({
			...side,
			id: 'soft-curve',
			label: 'Soft curve over the cut',
			get points() {
				return sweep(turnOf(flat), turnOf(ball), 16, (turn) =>
					onForm(head, 'soft-side', CENTRE, [Math.cos(turn), Math.sin(turn), 0])
				);
			},
			why: 'From mark to mark, bent out a little from the straight cut. It shows how round the edge is.'
		}),
		...onBothSides({
			...side,
			id: 'soft-flat-ring',
			label: 'Circle inside the side slice',
			points: sweep(0, 2 * Math.PI, RING_PIECES, (turn) => [
				flat[0] + LIFT,
				flat[1] * Math.sin(turn),
				flat[1] * Math.cos(turn)
			]),
			why: 'Round the slice centre through the mark on the flat side, so three quarters as big as the side slice. The soft edge starts here, all the way round.'
		}),
		...onBothSides({
			...side,
			id: 'soft-ball-ring',
			label: 'Outer edge of the soft side',
			get points() {
				return sweep(0, 2 * Math.PI, RING_PIECES, (turn) =>
					onForm(head, 'soft-side', [ball[0], 0, 0], [0, Math.sin(turn), Math.cos(turn)])
				);
			},
			why: 'Beside the old edge through the mark on the ball, all the way round. At the bottom it runs just above the jaw corner. The soft edge ends here.'
		})
	];
}

// from the up-down axis at this height, out to the skin
const outFrom = (head: Head, y: number, turn: number, form = 'cheekbone') =>
	onForm(head, form, [0, y, 0], [Math.sin(turn), 0, Math.cos(turn)]);

// The lower mark belongs to the bone, so it and its two lines keep their place under every soft cheek.
const BONE = 'cheekbone-alone';

function cheekMarks(head: Head) {
	const [side, y] = head.CHEEK_K;
	return {
		start: ahead(head, 'cheekbone', [side, 0, 0]),
		k: ahead(head, 'cheekbone', [side, y, 0]),
		back: outFrom(head, y, Math.PI / 2),
		low: ahead(head, BONE, [side, head.LEVELS.nose, 0])
	};
}

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// a smooth curve on the skin from the brow line through K to the place on the round jaw line nearest to the jaw mark
function cheekPath(head: Head): Vec3[] {
	const { start, k } = cheekMarks(head);
	const mark = jawMark(head);
	const apart = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));
	const end = jawEdge(head).reduce((a, b) => (apart(b, mark) < apart(a, mark) ? b : a));
	const [upper, lower] = [apart(start, k), apart(k, end)];
	// at K the curve runs in a direction between those of its two parts, closer to the shorter one
	const atK = between(
		between(CENTRE, minus(k, start), 1 / upper),
		between(CENTRE, minus(end, k), 1 / lower),
		upper / (upper + lower)
	);
	const fromK = (by: number): Vec3 => [k[0] + by * atK[0], k[1] + by * atK[1], k[2] + by * atK[2]];
	const bent = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, pieces: number) =>
		sweep(0, 1, pieces, (t) => {
			const middle = between(b, c, t);
			return between(between(between(a, b, t), middle, t), between(middle, between(c, d, t), t), t);
		});
	const pieces = 36;
	const above = bent(start, between(start, k, 1 / 3), fromK(-upper / 3), k, 12);
	const below = bent(k, fromK(lower / 3), between(k, end, 2 / 3), end, pieces);
	// out from the up-down axis at K, and from the middle of the round jaw at the end
	const inner = between(head.JAW_ROUND.chin, head.JAW_ROUND.corner, 1 / 4);
	const laid = (p: Vec3, from: Vec3) => onForm(head, 'cheekbone', from, minus(p, from));
	return [
		start,
		...above.slice(1, -1).map((p) => laid(p, [0, p[1], 0])),
		k,
		...below.slice(1, -1).map((p, i) => laid(p, between([0, k[1], 0], inner, (i + 1) / pieces))),
		end
	];
}

// above the brow line, where the front part of the outer line starts
const CHEEK_EDGE_TOP = 0.41 * R;

function cheekLines(head: Head): Line[] {
	const { k, back, low } = cheekMarks(head);
	const cheek = kept({
		get path() {
			return cheekPath(head);
		}
	});
	const side = { colour: '--line-planes', kind: 'curve' } as const;
	const down = (from: number, to: number, form = 'cheekbone') =>
		sweep(from, to, 24, (y) => ahead(head, form, [k[0], y, 0]));
	const turnOf = ([x, , z]: Vec3) => Math.atan2(x, z);
	return [
		...onBothSides({
			id: 'side-slice-on-skin',
			label: 'Side slice, on the soft side',
			colour: '--line-skull',
			kind: 'curve',
			get points() {
				return sliceCircle(1).map(([, y, z]) => onForm(head, 'cheekbone', [0, y, z], [1, 0, 0]));
			},
			why: 'The old edge of the flat side, laid on the soft skin. Seen straight from the side it is the same circle.'
		}),
		{
			id: 'cheek-halves',
			label: 'Slice centre to the bottom of the slice, in two',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			halves: true,
			points: [SLICE_CENTRE, [SLICE_OUT, -SLICE_RADIUS, 0]],
			why: 'The lower half of the up-down line through the slice centre, from the height of the brow line to the nose base. Its middle gives the height of the cheekbone.'
		},
		...onBothSides({
			...side,
			id: 'cheek-edge',
			label: 'Outer edge of the soft side, front part',
			get points() {
				return down(CHEEK_EDGE_TOP, k[1]);
			},
			why: 'The front of the line you drew round the soft side. It runs down through K.'
		}),
		...onBothSides({
			...side,
			id: 'cheek-level',
			label: 'Top of the cheekbone',
			get points() {
				return [
					back,
					...sweep(Math.PI / 2, turnOf(k), 24, (turn) => outFrom(head, k[1], turn)).slice(1, -1),
					k
				];
			},
			why: 'Round the side of the face from the back mark to K, all at one height.'
		}),
		...onBothSides({
			...side,
			id: 'cheek-down',
			label: 'From K down the face',
			get points() {
				return down(k[1], head.LEVELS.nose, BONE);
			},
			why: 'Follows the face down from K to the height of the nose base, no further out to the side. The face goes back a little here, so the line bends.'
		}),
		...onBothSides({
			...side,
			id: 'cheek-under',
			label: 'Under the cheekbone',
			get points() {
				return [
					low,
					...sweep(0, 1, 24, (t) =>
						outFrom(
							head,
							low[1] + t * (back[1] - low[1]),
							turnOf(low) + t * (Math.PI / 2 - turnOf(low)),
							BONE
						)
					).slice(1, -1),
					outFrom(head, k[1], Math.PI / 2, BONE)
				];
			},
			why: 'From the lower mark back up to the back mark. A cheekbone runs out here.'
		}),
		...onBothSides({
			id: 'cheek-jaw-in',
			label: 'From the jaw mark in to the round jaw line',
			colour: '--line-ink',
			kind: 'straight',
			helper: true,
			get points() {
				return [jawMark(head), cheek.path.at(-1)!];
			},
			why: 'The mark is on the straight jaw line. The chin is round now, so the cheek line ends a little further in, on the round one.'
		}),
		...onBothSides({
			...side,
			id: 'cheek-line',
			label: 'Cheek line',
			get points() {
				return cheek.path;
			},
			why: 'From the brow line through K to the jaw line. The front of the face turns to the side here.'
		})
	];
}

export const softSideLines = (head: Head): Line[] => [...softEdgeLines(head), ...cheekLines(head)];

const SOFT_POINTS = featurePoints([
	{
		id: 'soft-flat-mark',
		label: 'Flat mark',
		name: 'Mark on the flat side',
		at: SOFT_SIDE.flat,
		why: 'A quarter of the way down from the top edge of the flat side to the slice centre.',
		unwritten: true,
		lines: ['soft-quarters', 'soft-length', 'soft-cut'],
		sideLines: ['soft-curve', 'soft-flat-ring']
	},
	{
		id: 'soft-ball-mark',
		label: 'Ball mark',
		name: 'Mark on the ball',
		at: SOFT_SIDE.ball,
		why: 'As far from the edge over the ball as the other mark is down from it.',
		unwritten: true,
		lines: ['soft-ball-length', 'soft-cut'],
		sideLines: ['soft-curve', 'soft-ball-ring']
	}
]);

function cheekPoints(head: Head): Point[] {
	const { start, k, back, low } = cheekMarks(head);
	return featurePoints([
		{
			id: 'cheek-start',
			label: 'Start mark',
			name: 'Start of the cheek line',
			at: start,
			why: 'Where the outer line of the soft side crosses the brow line.',
			unwritten: true,
			lines: ['brow-line'],
			sideLines: ['cheek-edge', 'cheek-line']
		},
		{
			id: 'cheek-jaw-mark',
			label: 'Jaw mark',
			name: 'Mark on the straight jaw line',
			at: jawMark(head),
			why: 'The mark where the cut across the corner of the chin ended: a quarter of the way from the end of the chin to the jaw corner.',
			unwritten: true,
			lines: [],
			sideLines: ['chin-side-parts', 'chin-cut', 'cheek-jaw-in']
		},
		{
			id: 'cheek-point',
			label: 'K',
			name: 'Cheek point',
			at: k,
			why: 'Where a cheekbone stands out most: on the outer edge of the soft side, halfway in height between the brow line and the nose base.',
			lines: [],
			sideLines: ['cheek-edge', 'cheek-level', 'cheek-down', 'cheek-line']
		},
		{
			id: 'cheek-back-mark',
			label: 'Back mark',
			name: 'Back mark of the cheekbone',
			at: back,
			why: 'At the height of K, on the up-down line through the slice centre.',
			unwritten: true,
			lines: ['cheek-halves'],
			sideLines: ['cheek-level', 'cheek-under']
		},
		{
			id: 'cheek-low-mark',
			label: 'Lower mark',
			name: 'Lower mark of the cheekbone',
			at: low,
			why: 'Under K at the height of the nose base, as far out to the side as K.',
			unwritten: true,
			lines: [],
			sideLines: ['cheek-down', 'cheek-under']
		}
	]);
}

export const softSidePoints = (head: Head): Point[] => [...SOFT_POINTS, ...cheekPoints(head)];

export const heldMarks = ({ cheeks }: Shape): HeldMark[] =>
	cheeks === 0
		? []
		: [
				{
					point: 'cheek-low-mark',
					said: `Lower mark: it keeps its standard place. Your cheek is ${
						cheeks < 0
							? 'hollow, so the mark stands off the skin'
							: 'full, so the mark lies under the skin'
					}.`
				}
			];

export const SOFT_AXES: readonly Line[] = [
	{
		id: 'soft-major',
		label: 'Inner circle major axis',
		colour: '--line-planes',
		kind: 'paper',
		why: 'The long axis of the circle inside the side slice. In the flat view it lies on the long axis of the side slice and is three quarters as long.'
	},
	{
		id: 'soft-minor',
		label: 'Inner circle minor axis',
		colour: '--line-planes',
		kind: 'paper',
		why: 'The short axis of the circle inside the side slice. In the flat view it lies on the ear-to-ear axis.'
	}
];

export const SOFT_MARKS = ['soft-flat-mark', 'soft-ball-mark'].map(bothSides);

export const SOFT_STEPS = [
	'soft-quarters',
	'soft-length',
	SOFT_MARKS[0]!,
	'soft-swing',
	'soft-ball-length',
	SOFT_MARKS[1]!,
	'soft-cut',
	bothSides('soft-curve'),
	['soft-major', 'soft-minor'],
	bothSides('soft-flat-ring'),
	bothSides('soft-ball-ring')
];

export const CHEEK_DOTS = ['cheek-back-mark', 'cheek-point', 'cheek-low-mark'].map(bothSides);

export const CHEEK_STEPS = [
	'cheek-halves',
	CHEEK_DOTS[0]!,
	bothSides('cheek-level'),
	CHEEK_DOTS[1]!,
	bothSides('cheek-down'),
	CHEEK_DOTS[2]!,
	bothSides('cheek-under')
];

export const CHEEK_LINE_STEPS = [
	bothSides('cheek-start'),
	bothSides('cheek-point'),
	bothSides('chin-side-parts'),
	bothSides('cheek-jaw-mark'),
	bothSides('cheek-jaw-in'),
	bothSides('cheek-line')
];
