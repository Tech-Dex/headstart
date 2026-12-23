import {
	formatNumber,
	resolveLesson,
	view,
	type Family,
	type GuideModel,
	type Line,
	type LessonData,
	type MiddleRule,
	type NumberRecord,
	type Point,
	type Records,
	type ResolvedGuide,
	type Show,
	type ShowMap,
	type StepData,
	type Vec3
} from '#lib/guides/lesson.ts';
import {
	BALL_RADIUS,
	BROW,
	browCircle,
	browHeight,
	EAR,
	EAR_INSIDE,
	earEdge,
	EYE,
	HOLLOW,
	LID,
	hollowEdge,
	EYE_LEVEL,
	CHEEK_K,
	FACE_FORM,
	fieldOf,
	JAW,
	JAW_ROUND,
	levelCircle,
	LEVEL_RADIUS,
	LEVELS,
	lipEdges,
	middleCircle,
	MOUTH,
	MOUTH_LEVEL,
	NOSE,
	NOSE_BALLS,
	noseBodyField,
	NOSTRIL,
	onEar,
	reachOf,
	SLICE_OUT,
	SLICE_RADIUS,
	sliceCircle,
	SOFT_SIDE,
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
const SLICE_CENTRE: Vec3 = [SLICE_OUT, 0, 0];
const FAR_SLICE_CENTRE: Vec3 = [-SLICE_OUT, 0, 0];
const RULE_X = 1.2 * R;
const GAP_X = 1.26 * R;
const HALF_X = 1.12 * R;

const CHIN_POINT: Vec3 = [0, LEVELS.chin, R];
const QUARTER = JAW.chinEnd[0];

const inR = (value: number) => formatNumber({ value, unit: 'R' });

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

const AXES = [0, 1, 2] as const;
function boxEdges(form: string): Line[] {
	const [left, bottom, back] = AXES.map((axis) => -reachOf(form, axis, -1)) as [
		number,
		number,
		number
	];
	const [right, top, front] = AXES.map((axis) => reachOf(form, axis, 1)) as [
		number,
		number,
		number
	];
	const at = ([x, y, z]: Corner): Vec3 => [
		x > 0 ? right : left,
		y > 0 ? top : bottom,
		z > 0 ? front : back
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

// just under the flat side, because on it the field is zero all the way to the edge
const sliceReach = (direction: Vec3) =>
	surfaceDistance(fieldOf('sliced'), [SLICE_OUT - 0.001, 0, 0], direction);

function sliceLines(): Line[] {
	return (
		[
			['', 'S', 'E', 1],
			['far-', 'S′', 'E′', -1]
		] as const
	).flatMap(([prefix, s, e, side]): Line[] => {
		const x = side * SLICE_OUT;
		return [
			{
				id: `${prefix}side-slice`,
				label: `Side slice at ${s}`,
				colour: '--line-skull',
				kind: 'curve',
				points: sliceCircle(side),
				why: `The edge of the flat side that is left when the ball is cut at ${s}, on the side of ${e}. The cut is square to the ear-to-ear axis.`
			},
			{
				id: `${prefix}slice-up-down`,
				label: `Up-down line at ${s}`,
				colour: '--line-skull',
				kind: 'straight',
				family: 'up-down',
				points: [
					[x, -SLICE_RADIUS, 0],
					[x, SLICE_RADIUS, 0]
				],
				why: `Halves the side slice through ${s}. Its top end gives the hairline, its bottom end the nose base.`
			},
			{
				id: `${prefix}slice-front-back`,
				label: `Front-back line at ${s}`,
				colour: '--line-skull',
				kind: 'straight',
				family: 'front-back',
				points: [
					[x, 0, -SLICE_RADIUS],
					[x, 0, SLICE_RADIUS]
				],
				why: `Halves the side slice through ${s}, level with the brow line.`
			}
		];
	});
}

const RINGS = [
	{
		name: 'hairline',
		label: 'Hairline',
		id: 'hairline',
		colour: '--line-hair',
		why: 'A level ring round the ball through the tops of both side slices.',
		centre: 'on the up-down axis'
	},
	{
		name: 'nose',
		label: 'Nose base level',
		id: 'nose-level',
		colour: '--line-nose',
		why: 'A level ring round the ball through the bottoms of both side slices. It gives the height of the nose base, not its place on the face.',
		centre: 'on the up-down axis'
	},
	{
		name: 'chin',
		label: 'Chin level',
		id: 'chin-level',
		colour: '--line-jaw',
		why: 'The nose base ring copied straight down, as far below the nose base as the nose base is below the brow line. It gives the height of the chin; the jaw comes later.',
		centre: 'on the up-down axis carried on down'
	}
] as const;

const ringLines = (): Line[] =>
	RINGS.flatMap(({ name, label, id, colour, why, centre }): Line[] => [
		{
			id: `${name}-major`,
			label: `${label} major axis`,
			colour,
			kind: 'paper',
			squareTo: 'up-down-axis',
			why: 'The long axis of the ring. In the flat view it is at a right angle to the up-down axis on the paper.'
		},
		{
			id: `${name}-minor`,
			label: `${label} minor axis`,
			colour,
			kind: 'paper',
			why: `The short axis of the ring. In the flat view it lies ${centre}.`
		},
		{ id, label, colour, kind: 'curve', points: levelCircle(LEVELS[name]), why }
	]);

function gapLines(): Line[] {
	const gaps = [
		['hairline', 'top of the ball', 'hairline', '--line-hair', R, LEVELS.hairline],
		['brow', 'hairline', 'brow', '--line-brow', LEVELS.hairline, 0],
		['nose', 'brow', 'nose base', '--line-nose', 0, LEVELS.nose],
		['chin', 'nose base', 'chin', '--line-jaw', LEVELS.nose, LEVELS.chin]
	] as const;
	return gaps.map(([name, from, to, colour, high, low]) => ({
		id: `gap-${name}`,
		label: `Gap from ${from} to ${to}`,
		colour,
		kind: 'straight',
		family: 'up-down',
		beside: true,
		tag: inR(high - low),
		points: [
			[GAP_X, low, 0],
			[GAP_X, high, 0]
		],
		why:
			name === 'hairline'
				? `From the ${from} to the ${to}: ${inR(high - low)}. What is left of R above the hairline.`
				: `From the ${from} to the ${to}: ${inR(high - low)}. The three gaps from the hairline to the chin are equal.`
	}));
}

function tickPoints(): Point[] {
	const ticks = [
		['top', 'Top', 'Top of the ball', R, ['proportion-line']],
		[
			'hairline',
			'Hairline',
			'Tops of the side slices',
			LEVELS.hairline,
			['hairline', 'gap-hairline']
		],
		['brow', 'Brow', 'Height of F', 0, ['brow-line', 'gap-brow']],
		['nose', 'Nose base', 'Bottoms of the side slices', LEVELS.nose, ['nose-level', 'gap-nose']],
		['chin', 'Chin', 'One gap below the nose base', LEVELS.chin, ['chin-level', 'gap-chin']]
	] as const;
	return ticks.map(([name, label, full, y, lines]) => ({
		id: `tick-${name}`,
		label,
		name: full,
		why:
			name === 'top'
				? 'Where the proportion line starts, as high as the top of the ball.'
				: 'The height of this level on the proportion line. The bar beside it is the gap to the tick above.',
		at: [RULE_X, y, 0],
		lines,
		tickOn: 'proportion-line'
	}));
}

const jawField = fieldOf('jaw');
const halfWidth = (y: number) => surfaceDistance(jawField, [0, y, 0], [1, 0, 0]);

function jawLines(): Line[] {
	const [cornerX, cornerY] = JAW.corner;
	const profile = Array.from({ length: 13 }, (_, i): Vec3 => {
		const y = LEVELS.nose + (i / 12) * (cornerY - LEVELS.nose);
		return [i === 12 ? cornerX : halfWidth(y), y, 0];
	});
	const foot: Vec3 = [SLICE_OUT, cornerY, 0];
	const quarters: [string, string, number, number, string][] = [
		[
			'quarter',
			'A quarter of R, at the middle',
			0,
			0,
			'The first of the four parts of the ear-to-ear axis, from the middle of the ball.'
		],
		[
			'quarter-at-f',
			'A quarter of R, at F',
			0,
			R,
			'The first part of the ear-to-ear axis, carried forward to F.'
		],
		[
			'chin-half',
			'Half of the chin',
			LEVELS.chin,
			R,
			'From C to the end of the chin: the first part of the ear-to-ear axis, carried forward and then down.'
		]
	];
	return [
		{
			id: 'face-drop',
			label: 'Line down from F',
			colour: '--line-centre',
			kind: 'straight',
			family: 'up-down',
			parts: 2,
			points: [FACE_POINT, CHIN_POINT],
			why: 'Straight down from F to the chin, down the middle of the face. The mark halfway is the height of the nose base.'
		},
		{
			id: 'chin-forward',
			label: 'Forward to the chin',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			helper: true,
			points: [[0, LEVELS.chin, 0], CHIN_POINT],
			why: 'From the middle of the chin ring, parallel to the radius to F. It meets the line down from F at C, so the chin is as far forward as F.'
		},
		{
			id: 'jaw-drop',
			label: 'Down from the slice centre',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			parts: 3,
			tag: inR(-cornerY),
			points: [SLICE_CENTRE, foot],
			why: 'Straight down from the nearer slice centre, in three equal parts. Two parts reach the bottom of the slice; the third gives the height of the jaw corner, halfway from the nose base to the chin.'
		},
		{
			id: 'jaw-in',
			label: 'In to the jaw corner',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			parts: 4,
			points: [[0, cornerY, 0], foot],
			why: 'From the up-down axis out to the end of the line down from the slice centre, in four equal parts. The third mark from the axis is the jaw corner.'
		},
		...quarters.map(([id, label, y, z, why]): Line => ({
			id,
			label,
			colour: id === 'chin-half' ? '--line-jaw' : '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			tag: '¼ R',
			points: [
				[0, y, z],
				[QUARTER, y, z]
			],
			why
		})),
		{
			id: 'quarter-forward',
			label: 'A quarter of R, carried forward',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			helper: true,
			points: [
				[QUARTER, 0, 0],
				[QUARTER, 0, R]
			],
			why: 'Runs beside the radius to F and is as long, so the quarter of R stays the same length at F.'
		},
		{
			id: 'quarter-down',
			label: 'A quarter of R, carried down',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			helper: true,
			points: [[QUARTER, 0, R], JAW.chinEnd],
			why: 'Runs beside the line down from F and is as long, so the quarter of R stays the same length at C. It ends at the end of the chin.'
		},
		{
			id: 'jaw-corners',
			label: 'Jaw corner to jaw corner',
			colour: '--line-jaw',
			kind: 'straight',
			family: 'left-right',
			markParallel: true,
			halves: true,
			points: [[-cornerX, cornerY, 0], JAW.corner],
			why: 'A straight line through the head from J to J′. The up-down axis cuts it into two equal halves; the double marks show them.'
		},
		{
			id: 'chin-edge',
			label: 'Front edge of the chin',
			colour: '--line-jaw',
			kind: 'straight',
			family: 'left-right',
			halves: true,
			points: [[-QUARTER, LEVELS.chin, R], JAW.chinEnd],
			why: 'From one end of the chin to the other. C is its middle; the double marks show the equal halves.'
		},
		...([1, -1] as const).map((side): Line => ({
			id: side === 1 ? 'jaw-line' : 'far-jaw-line',
			label: side === 1 ? 'Jaw line through J' : 'Jaw line through J′',
			colour: '--line-jaw',
			kind: 'curve',
			points: [...profile, JAW.chinEnd].map(([x, y, z]): Vec3 => [side * x, y, z]),
			why: `From the bottom of the side slice down to ${side === 1 ? 'J' : 'J′'}, then to the end of the chin.`
		}))
	];
}

const RULE_PIECES = 48;
// keeps a rule clear of the meshed form under it
const LIFT = 0.004;

const between = (a: Vec3, b: Vec3, t: number): Vec3 => [
	a[0] + t * (b[0] - a[0]),
	a[1] + t * (b[1] - a[1]),
	a[2] + t * (b[2] - a[2])
];
// from inside the form out to its surface
const onForm = (form: string, from: Vec3, towards: Vec3): Vec3 => {
	const size = Math.hypot(...towards);
	const way: Vec3 = [towards[0] / size, towards[1] / size, towards[2] / size];
	const reach = surfaceDistance(fieldOf(form), from, way) + LIFT;
	return [from[0] + reach * way[0], from[1] + reach * way[1], from[2] + reach * way[2]];
};
const onJaw = (from: Vec3, towards: Vec3) => onForm('jaw-shape', from, towards);
// Straight down, the line fits a level head only and cuts across below the chin when the head is tipped up;
// further forward, it lies above the bottom of the chin.
const CHIN_LEAN = Math.PI / 6;
// from the jaw corner along the jaw, round the end of the chin and across its front to the middle
function jawEdge(): Vec3[] {
	const { chin, corner } = JAW_ROUND;
	const along: Vec3 = [chin[0] - corner[0], chin[1] - corner[1], chin[2] - corner[2]];
	const length = Math.hypot(...along);
	const width = Math.hypot(along[0], along[1]);
	const side: Vec3 = [-along[1] / width, along[0] / width, 0];
	const front: Vec3 = [0, -Math.cos(CHIN_LEAN), Math.sin(CHIN_LEAN)];
	// leaves along the jaw and arrives along the front of the chin, so the line has no kink at either end
	const pull = 0.5 / length;
	const leave: Vec3 = [side[0] + pull * along[0], side[1] + pull * along[1], pull * along[2]];
	const arrive: Vec3 = [0.5, front[1], front[2]];
	const round = (t: number): Vec3 =>
		between(
			between(between(side, leave, t), between(leave, arrive, t), t),
			between(between(leave, arrive, t), between(arrive, front, t), t),
			t
		);
	return [
		// each part starts where the one before it ends
		...sweep(0, 1, 24, (t) => onJaw(between(corner, chin, t), side)).slice(1),
		...sweep(0, 1, 24, (t) => onJaw(chin, round(t))).slice(1),
		...sweep(chin[0], 0, 6, (x) => onJaw([x, chin[1], chin[2]], front)).slice(1)
	];
}
// down the front of the face, round the chin and back under it, in the middle plane
function chinRoll(): Vec3[] {
	const [, y, z] = JAW_ROUND.chin;
	const surface = (from: Vec3, turn: number) => onJaw(from, [0, -Math.sin(turn), Math.cos(turn)]);
	const back: Vec3 = [0, JAW_ROUND.corner[1], 0];
	return [
		...sweep(LEVELS.nose, y, 12, (at) => surface([0, at, z], 0)),
		...sweep(0, Math.PI / 2, 16, (turn) => surface([0, y, z], turn)).slice(1),
		...sweep(0, 1, 16, (t) => surface(between([0, y, z], back, t), Math.PI / 2)).slice(1)
	];
}
// on the front half of the slice edge, turned down from the front-back line through S
const onSliceEdge = (turn: number): Vec3 => [
	SLICE_OUT,
	-SLICE_RADIUS * Math.sin(turn),
	SLICE_RADIUS * Math.cos(turn)
];
function jawSideLines(): Line[] {
	const onBlock = (p: Vec3) => onForm('jaw', CENTRE, p);
	const chinEnd = onBlock(JAW.chinEnd);
	const frontEnd: Vec3 = [SLICE_OUT, 0, SLICE_RADIUS];
	const middle = Math.PI / 4;
	const bottom: Vec3 = [SLICE_OUT, -SLICE_RADIUS, 0];
	// the flat side of the block runs a little past the edge of the slice; the turning skin starts where it ends
	const flatEdge = (turn: number) =>
		onForm('jaw', [SLICE_OUT - LIFT, 0, 0], [0, -Math.sin(turn), Math.cos(turn)]);
	const low = (3 * Math.PI) / 8;
	const turns = Array.from({ length: 5 }, (_, i) => middle + (i / 4) * (low - middle));
	const outTo = (turn: number): Vec3 => {
		const [, y, z] = flatEdge(turn);
		return [SLICE_OUT, y, z];
	};
	// a strip of the flat side, then a strip from there to the end of the chin; the shared pair joins them without a gap
	const tone = (from: number) => {
		const flat = sweep(from, Math.PI / 2, 24, flatEdge);
		const down = sweep(0, 1, 12, (t) => onBlock(between(bottom, JAW.corner, t))).slice(1);
		const edge = sweep(Math.PI / 2, from, 24, (turn) => onBlock(onSliceEdge(turn)));
		return {
			points: [...edge, flat[0]!, ...[...flat, ...down].map(() => chinEnd)],
			band: [...flat.toReversed(), flat[0]!, ...flat, ...down]
		};
	};
	const shade = { colour: '--line-shade', kind: 'curve', helper: true, tone: true } as const;
	const ruled = { colour: '--line-planes' } as const;
	const measure = { colour: '--line-ink', kind: 'straight', facing: true, helper: true } as const;
	return [
		...onBothSides({
			...ruled,
			id: 'jaw-side-line',
			kind: 'straight',
			label: 'Front of the face to side of the jaw',
			points: [onBlock(frontEnd), chinEnd],
			why: 'From the front end of the front-back line through S to the end of the chin. Here the face has turned about halfway from the front to the side.'
		}),
		...onBothSides({
			...shade,
			id: 'jaw-side-tone',
			label: 'Side of the jaw',
			...tone(0),
			why: 'Everything between the line and the jaw line. It faces more to the side than to the front.'
		}),
		{
			...measure,
			id: 'jaw-turn-chord',
			label: 'Front end to bottom of the slice, in two',
			halves: true,
			points: [frontEnd, bottom],
			why: 'A straight line across the lower front quarter of the slice. Its middle shows the way to the middle of the edge.'
		},
		{
			...measure,
			id: 'jaw-turn-out',
			label: 'S through the middle, just past the edge',
			points: [SLICE_CENTRE, outTo(middle)],
			why: 'From S through the middle of the straight line, so it halves that quarter of the edge. It goes on to where the flat side ends, just past the edge of the slice.'
		},
		...onBothSides({
			...ruled,
			id: 'jaw-turn-line',
			kind: 'straight',
			label: 'Second line, from halfway down the edge',
			helper: true,
			points: [flatEdge(middle), chinEnd],
			why: 'From just past the middle of the slice edge, where the flat side ends, to the end of the chin. Here the face has turned about halfway again, from the first line to the jaw line.'
		}),
		{
			...measure,
			id: 'jaw-low-out',
			label: 'S to halfway down the rest of the edge',
			points: [SLICE_CENTRE, outTo(low)],
			why: 'It halves the lower half of that quarter of the edge once more, so a quarter of it is left below.'
		},
		...onBothSides({
			...ruled,
			id: 'jaw-low-line',
			kind: 'straight',
			label: 'Second line, moved down',
			points: [flatEdge(low), chinEnd],
			slide: turns.map((turn) => ({ points: [flatEdge(turn), chinEnd] })),
			why: 'The second line, moved down to where this head gets darkest. On a real face the place differs a lot.'
		}),
		...onBothSides({
			...shade,
			id: 'jaw-turn-tone',
			label: 'Darker part of the side of the jaw',
			...tone(low),
			slide: turns.map(tone),
			why: 'Everything between the moved line and the jaw line. It faces almost straight to the side. On a real face its size differs a lot.'
		})
	];
}
function jawShapeLines(): Line[] {
	const cornerY = JAW.corner[1];
	const side = sweep(LEVELS.nose, cornerY, 12, (y) => [
		y === cornerY ? JAW.corner[0] : halfWidth(y),
		y,
		0
	]);
	return [
		...onBothSides({
			id: 'chin-half-parts',
			label: 'C to the end of the chin, in two',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			parts: 2,
			markSize: 0.6,
			helper: true,
			points: [CHIN_POINT, JAW.chinEnd],
			why: 'Half of the front edge of the chin. The cut starts at its middle mark.'
		}),
		...onBothSides({
			id: 'chin-side-parts',
			label: 'End of the chin to the jaw corner, in four',
			colour: '--line-ink',
			kind: 'straight',
			parts: 4,
			markSize: 0.6,
			helper: true,
			points: [JAW.chinEnd, JAW.corner],
			why: 'The straight part of the jaw line. The cut ends at the first mark from the chin.'
		}),
		...onBothSides({
			id: 'chin-cut',
			label: 'Cut across the corner of the chin',
			colour: '--line-nose',
			kind: 'straight',
			points: [between(CHIN_POINT, JAW.chinEnd, 1 / 2), JAW_MARK],
			why: 'A short straight line from mark to mark. It takes the hard corner off, and the round line runs just inside it.'
		}),
		{
			id: 'chin-roll',
			label: 'Roll of the chin',
			colour: '--line-nose',
			kind: 'curve',
			points: chinRoll(),
			why: 'Down the middle of the face, round the chin and back under it towards the ball. It shows that the chin rolls under and does not fold.'
		},
		...onBothSides({
			id: 'jaw-curve',
			label: 'Round jaw line',
			colour: '--line-jaw',
			kind: 'curve',
			points: [...side, ...jawEdge()],
			why: 'From the bottom of the side slice through the jaw corner, along the jaw, just inside the cut and under the middle of the chin.'
		})
	];
}

const RING_PIECES = 96;
function softSideLines(): Line[] {
	const { edge, flat, ball, full } = SOFT_SIDE;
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
	const lowest = Math.asin(full / ball[1]);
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
			points: sweep(turnOf(flat), turnOf(ball), 16, (turn) =>
				onForm('soft-side', CENTRE, [Math.cos(turn), Math.sin(turn), 0])
			),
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
			why: 'Round the slice centre through the mark on the flat side, so three quarters as big as the side slice. The soft edge starts here, except at the bottom, where it runs out.'
		}),
		...onBothSides({
			...side,
			id: 'soft-ball-ring',
			label: 'Outer edge of the soft side',
			points: sweep(lowest, Math.PI - lowest, RING_PIECES, (turn) =>
				onForm('soft-side', [ball[0], 0, 0], [0, Math.sin(turn), Math.cos(turn)])
			),
			why: 'Beside the old edge through the mark on the ball, from the front over the top to the back. The soft edge ends here.'
		})
	];
}

// from the up-down axis at this height, out to the skin
const outFrom = (form: string, y: number, turn: number) =>
	onForm(form, [0, y, 0], [Math.sin(turn), 0, Math.cos(turn)]);
function cheekMarks() {
	const [side, y] = CHEEK_K;
	return {
		start: ahead('cheekbone', [side, 0, 0]),
		k: ahead('cheekbone', [side, y, 0]),
		back: outFrom('cheekbone', y, Math.PI / 2),
		low: ahead('cheekbone', [side, LEVELS.nose, 0])
	};
}
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const JAW_MARK = between(JAW.chinEnd, JAW.corner, 1 / 4);
// a smooth curve on the skin from the brow line through K to the place on the round jaw line nearest to the jaw mark
function cheekPath(): Vec3[] {
	const { start, k } = cheekMarks();
	const apart = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));
	const end = jawEdge().reduce((a, b) => (apart(b, JAW_MARK) < apart(a, JAW_MARK) ? b : a));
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
	const inner = between(JAW_ROUND.chin, JAW_ROUND.corner, 1 / 4);
	const laid = (p: Vec3, from: Vec3) => onForm('cheekbone', from, minus(p, from));
	return [
		start,
		...above.slice(1, -1).map((p) => laid(p, [0, p[1], 0])),
		k,
		...below.slice(1, -1).map((p, i) => laid(p, between([0, k[1], 0], inner, (i + 1) / pieces))),
		end
	];
}
function cheekLines(): Line[] {
	const { k, back, low } = cheekMarks();
	const path = cheekPath();
	const side = { colour: '--line-planes', kind: 'curve' } as const;
	const down = (from: number, to: number) =>
		sweep(from, to, 24, (y) => ahead('cheekbone', [k[0], y, 0]));
	const turnOf = ([x, , z]: Vec3) => Math.atan2(x, z);
	return [
		...onBothSides({
			id: 'side-slice-on-skin',
			label: 'Side slice, on the soft side',
			colour: '--line-skull',
			kind: 'curve',
			points: sliceCircle(1).map(([, y, z]) => onForm('cheekbone', [0, y, z], [1, 0, 0])),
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
			points: down(-SOFT_SIDE.full, k[1]),
			why: 'The front of the line you drew round the soft side. It runs down through K.'
		}),
		...onBothSides({
			...side,
			id: 'cheek-level',
			label: 'Top of the cheekbone',
			points: [
				back,
				...sweep(Math.PI / 2, turnOf(k), 24, (turn) => outFrom('cheekbone', k[1], turn)).slice(
					1,
					-1
				),
				k
			],
			why: 'Round the side of the face from the back mark to K, all at one height.'
		}),
		...onBothSides({
			...side,
			id: 'cheek-down',
			label: 'From K down the face',
			points: down(k[1], LEVELS.nose),
			why: 'Follows the face down from K to the height of the nose base, no further out to the side. The face goes back a little here, so the line bends.'
		}),
		...onBothSides({
			...side,
			id: 'cheek-under',
			label: 'Under the cheekbone',
			points: [
				low,
				...sweep(0, 1, 24, (t) =>
					outFrom(
						'cheekbone',
						low[1] + t * (back[1] - low[1]),
						turnOf(low) + t * (Math.PI / 2 - turnOf(low))
					)
				).slice(1, -1),
				back
			],
			why: 'From the lower mark back up to the back mark. The cheekbone runs out here.'
		}),
		...onBothSides({
			id: 'cheek-jaw-in',
			label: 'From the jaw mark in to the round jaw line',
			colour: '--line-ink',
			kind: 'straight',
			helper: true,
			points: [JAW_MARK, path.at(-1)!],
			why: 'The mark is on the straight jaw line. The chin is round now, so the cheek line ends a little further in, on the round one.'
		}),
		...onBothSides({
			...side,
			id: 'cheek-line',
			label: 'Cheek line',
			points: path,
			why: 'From the brow line through K to the jaw line. The front of the face turns to the side here.'
		})
	];
}

// a chord through the up-down axis, and the level curve round the front of the face between its ends
function faceRule(
	id: string,
	{ y, colour, label }: Pick<Line, 'colour' | 'label'> & { y: number },
	why: string,
	form = FACE_FORM
): Line {
	const half = halfWidth(y);
	return {
		id,
		label,
		colour,
		kind: 'straight',
		family: 'left-right',
		points: [
			[-half, y, 0],
			[half, y, 0]
		],
		wrap: Array.from({ length: RULE_PIECES + 1 }, (_, i): Vec3 => {
			const a = (i / RULE_PIECES) * Math.PI;
			const out: Vec3 = [-Math.cos(a), 0, Math.sin(a)];
			const reach = surfaceDistance(fieldOf(form), [0, y, 0], out);
			return [(reach + LIFT) * out[0], y, (reach + LIFT) * out[2]];
		}),
		why
	};
}

// the same line or point on both sides of the middle plane
const mirrored = ([x, y, z]: Vec3, side: Sign): Vec3 => [side * x, y, z];
const onBothSides = (line: Line & { points: readonly Vec3[] }): Line[] => [
	line,
	{
		...line,
		id: `far-${line.id}`,
		label: `${line.label}, on the side of E′`,
		points: line.points.map((p) => mirrored(p, -1)),
		...(line.band && { band: line.band.map((p) => mirrored(p, -1)) }),
		...(line.slide && {
			slide: line.slide.map(({ points, band }) => ({
				points: points.map((p) => mirrored(p, -1)),
				...(band && { band: band.map((p) => mirrored(p, -1)) })
			}))
		})
	}
];

// straight ahead from inside the form to its surface
const ahead = (form: string, [x, y, z]: Vec3): Vec3 => [
	x,
	y,
	z + surfaceDistance(fieldOf(form), [x, y, z], [0, 0, 1]) + LIFT
];

const browPoint = ([x, y]: readonly [number, number]) => ahead('brows', [x, y, 0]);
const BROW_MARKS = {
	start: browPoint(BROW.start),
	peak: browPoint(BROW.peak),
	tail: browPoint(BROW.tail)
};
const PUPIL: Vec3 = [EYE.centre[0], EYE_LEVEL, EYE.centre[2] + EYE.radius];
// on the corner line, at the two ends of the eyeball
const INNER_CORNER: Vec3 = [EYE.centre[0] - EYE.radius, EYE_LEVEL, EYE.centre[2]];
const OUTER_CORNER: Vec3 = [EYE.centre[0] + EYE.radius, EYE_LEVEL, EYE.centre[2]];
const LID_PIECES = 32;

// shortcut: the mesher rounds the crease where the nose meets the face and the lids meet the eyeball and would bury a line in it, so the line is lifted; drop the lift when the mesher keeps sharp edges.
const CREASE_LIFT = 0.015;

// the edge of a lid on the eyeball, moved this far out from the middle of the ball
function lid(rise: number, out: number): Vec3[] {
	const grown = (EYE.radius + out) / EYE.radius;
	return Array.from({ length: LID_PIECES + 1 }, (_, i): Vec3 => {
		const u = (2 * i) / LID_PIECES - 1;
		const [x, y] = [EYE.radius * u, rise * (1 - u ** 2)];
		const z = Math.sqrt(Math.max(0, EYE.radius ** 2 - x ** 2 - y ** 2));
		return [EYE.centre[0] + grown * x, EYE.centre[1] + grown * y, EYE.centre[2] + grown * z];
	});
}

const RIM_PIECES = 48;

function hollowLines(): Line[] {
	const [x, y, front] = PUPIL;
	const sides = (
		[
			[
				'in',
				'Inner side of the hollow',
				HOLLOW.inner,
				[0, INNER_CORNER[0]],
				'the middle and the 25% mark'
			],
			[
				'out',
				'Outer side of the hollow',
				HOLLOW.outer,
				[OUTER_CORNER[0], halfWidth(y)],
				'the 75% mark and the end'
			]
		] as const
	).flatMap(([name, label, at, [from, to], between]): Line[] => [
		{
			id: `hollow-${name}`,
			label,
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			parts: 2,
			points: [
				[from, y, 0],
				[to, y, 0]
			],
			why: `The part of the straight eye rule between ${between}, in two equal parts. The edge of the hollow is straight in front of the middle.`
		},
		{
			id: `hollow-${name}-forward`,
			label: `${label}, forward`,
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			helper: true,
			points: [[at, y, 0], ahead(FACE_FORM, [at, y, 0])],
			why: 'From the middle mark straight forward to the front of the face, where the edge of the hollow is.'
		}
	]);
	const deep = EYE.centre[2];
	const halvings = (
		[
			[
				'halves',
				'Eye heights, halved',
				2,
				1.3,
				'The long mark is the middle: the front of the eyeball.'
			],
			[
				'quarters',
				'Eye heights, halved again',
				4,
				0.9,
				'The middle marks halve each half. The upper one is the top of the upper lid.'
			],
			[
				'eighths',
				'Eye heights, halved a third time',
				8,
				0.5,
				'The short marks halve each quarter: eight equal parts. The first is the top of the hollow, the one under the long mark the bottom of the lower lid.'
			]
		] as const
	).map(([name, label, parts, markSize, why]): Line => ({
		id: `heights-${name}`,
		label,
		colour: '--line-ink',
		kind: 'straight',
		facing: true,
		helper: true,
		parts,
		markSize,
		points: [
			[x, 0, front],
			[x, HOLLOW.bottom, front]
		],
		why
	}));
	return [
		{
			id: 'heights-across',
			label: 'Across to the eye heights',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			points: [
				[0, 0, deep],
				[x, 0, deep]
			],
			why: 'From the third mark on the radius to F across, straight above the corner line, as far as the 50% mark.'
		},
		{
			id: 'heights-forward',
			label: 'Forward to the eye heights',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			points: [
				[x, 0, deep],
				[x, 0, front]
			],
			why: 'From there forward, straight above the line from the 50% mark to the front of the ball.'
		},
		{
			id: 'eye-heights',
			label: 'Eye heights',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			helper: true,
			points: [
				[x, 0, front],
				[x, HOLLOW.bottom, front]
			],
			why: 'From the height of the brow line down past the front of the eyeball, and as far again, and halved three times. The pupil is at the middle mark.'
		},
		...halvings,
		...sides,
		...onBothSides({
			id: 'hollow-rim',
			label: 'Edge of the hollow',
			colour: '--line-eyes',
			kind: 'curve',
			points: Array.from({ length: RIM_PIECES + 1 }, (_, i) =>
				ahead(FACE_FORM, [...hollowEdge((i / RIM_PIECES) * 2 * Math.PI), 0])
			),
			why: 'An oval on the front of the face through the four marks. The hollow is cut straight back from it.'
		}),
		{
			id: 'hollow-depth',
			label: 'Depth of the hollow',
			colour: '--line-eyes',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			points: [ahead(FACE_FORM, [HOLLOW.inner, y, 0]), [HOLLOW.inner, y, HOLLOW.back]],
			why: 'From the edge of the hollow straight back to the corner line: the hollow is cut as deep as this.'
		}
	];
}

function eyeLines(): Line[] {
	const [, , depth] = EYE.centre;
	return [
		{
			id: 'eye-quarters',
			label: 'Radius to F, in four',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			parts: 4,
			points: [CENTRE, FACE_POINT],
			why: 'The radius to F in four equal parts. The third mark from the middle is as far forward as the corners of the eyes.'
		},
		{
			id: 'eye-drop',
			label: 'Down to the eyes',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			points: [
				[0, 0, depth],
				[0, EYE_LEVEL, depth]
			],
			why: 'From the third mark on the radius to F straight down to the height of the eyes. The line through the eye corners crosses its end.'
		},
		{
			id: 'eye-chord',
			label: 'Corner line of the eyes',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			parts: 3,
			points: [mirrored(OUTER_CORNER, -1), OUTER_CORNER],
			why: 'One straight line through the head and all four corners of the eyes. Its three equal parts are an eye, the gap between the eyes and an eye.'
		},
		{
			id: 'ball-rule',
			label: 'R, in four',
			colour: '--line-ink',
			kind: 'paper',
			parts: 4,
			tag: 'R',
			litWith: ['ball-parts', 'carry-ball', 'eyeball'],
			why: 'A radius of the circle, in four equal parts. It is as long as this from every side, so the size of the eyeball can be measured on it. Flat view only.'
		},
		{
			id: 'ball-parts',
			label: 'Three parts of R, in four',
			colour: '--line-ink',
			kind: 'paper',
			parts: 4,
			tag: '¾ R',
			litWith: ['ball-rule', 'carry-ball', 'eyeball'],
			why: 'Three of the four parts of R, split into four again. One of these parts is the radius of the eyeball. Flat view only.'
		},
		{
			id: 'carry-ball',
			label: 'Radius of the eyeball, carried across',
			colour: '--line-eyes',
			kind: 'paper',
			tag: '0.19 R',
			litWith: ['ball-rule', 'ball-parts', 'eyeball'],
			why: 'The two bars are the same length. The dashed line carries the length to the 50% mark, the middle of the ball. Flat view only.'
		},
		{
			id: 'eyeball',
			label: 'Eyeball',
			colour: '--line-eyes',
			kind: 'paper',
			why: 'The outline of the ball of the eye. In the flat view it is a circle of the same size from every side; its middle is the 50% mark.'
		},
		...hollowLines(),
		{
			id: 'lid-ball',
			label: 'Ball of the lids',
			colour: '--line-ink',
			kind: 'paper',
			helper: true,
			why: 'A second ball round the same middle, bigger than the eyeball by a quarter of its radius. The lids are cut out of it.'
		},
		{
			id: 'lid-rule',
			label: 'Radius of the eyeball, in four and one part more',
			colour: '--line-ink',
			kind: 'paper',
			parts: 5,
			litWith: ['eyeball', 'lid-ball'],
			why: 'The radius of the eyeball split into four equal parts, and carried on by one more. The last part is the thickness of the lids. Flat view only.'
		},
		...(
			[
				[
					'upper-lid',
					'Upper lid',
					LID.up,
					'highest above the pupil, at the second mark of the eye heights line'
				],
				[
					'lower-lid',
					'Lower lid',
					-LID.down,
					'lowest under the pupil, at the fifth mark of the eye heights line'
				]
			] as const
		).flatMap(([id, label, rise, where]) => {
			const inner = lid(rise, CREASE_LIFT);
			return [
				...onBothSides({
					id,
					label,
					colour: '--line-eyes',
					kind: 'curve',
					points: inner,
					why: `The edge of the lid on the eyeball, from corner to corner. It is ${where}.`
				}),
				...onBothSides({
					id: `${id}-front`,
					label: `${label}, front edge`,
					colour: '--line-eyes',
					kind: 'curve',
					helper: true,
					points: lid(rise, LID.thick + LIFT),
					band: inner,
					why: 'The same curve on the bigger ball, a quarter of the radius further from the middle of the ball. The strip between the two edges is the thickness of the lid.'
				})
			];
		})
	];
}

const FORWARD: Vec3 = [0, 0, 1];
const DOTS: readonly { id: string; name: string; rule: Rule; percent: number; why: string }[] = [
	{
		id: 'eye-inner',
		name: 'Inner corner of the eye',
		rule: 'eye',
		percent: 25,
		why: 'Half as far out as the pupil, so the gap between the eyes is as wide as one eye.'
	},
	{
		id: 'eye-pupil',
		name: 'Pupil',
		rule: 'eye',
		percent: 50,
		why: 'Halfway from the middle of the eye rule to its end.'
	},
	{
		id: 'eye-outer',
		name: 'Outer corner of the eye',
		rule: 'eye',
		percent: 75,
		why: 'As far outside the pupil as the inner corner is inside it.'
	},
	{
		id: 'nose-wing',
		name: 'Wing of the nose',
		rule: 'nose',
		percent: 25,
		why: 'As far out as the inner corner of the eye.'
	},
	{
		id: 'mouth-corner',
		name: 'Corner of the mouth',
		rule: 'mouth',
		percent: MOUTH.percent,
		why: 'Between the inner corner of the eye and the pupil.'
	}
];

type FeaturePoint = Pick<
	Point,
	'id' | 'label' | 'name' | 'at' | 'why' | 'labelAt' | 'unwritten'
> & {
	lines: readonly string[];
	// each side has its own copy of these lines
	sideLines?: readonly string[];
};
const EYE_POINTS: readonly FeaturePoint[] = [
	...(
		[
			['inner', 'Inner corner of the eye', INNER_CORNER],
			['pupil', 'Middle of the eyeball', EYE.centre],
			['outer', 'Outer corner of the eye', OUTER_CORNER]
		] as const
	).map(([name, title, at]) => ({
		id: `${name === 'pupil' ? 'middle' : name}-mark-back`,
		label: `${DOTS.find(({ id }) => id === `eye-${name}`)!.percent}%`,
		name: `${title}, marked on the corner line`,
		at,
		why: 'Where the line from the same mark on the straight half of the eye rule crosses the corner line.',
		labelAt: name === 'pupil' ? ('above' as const) : ('below' as const),
		lines: ['eye-chord', `eye-${name}-forward`]
	})),
	...(
		[
			['inner', 'Inner', INNER_CORNER],
			['outer', 'Outer', OUTER_CORNER]
		] as const
	).map(([name, label, at]) => ({
		id: `${name}-corner`,
		label,
		name: `${label} corner of the eye`,
		at,
		why: 'At the mark on the corner line, where the two lids meet.',
		labelAt: 'below' as const,
		lines: ['eye-chord'],
		sideLines: ['upper-lid', 'lower-lid']
	})),
	{
		id: 'pupil',
		label: 'Pupil',
		name: 'Pupil',
		at: PUPIL,
		why: 'The front of the eyeball, halfway between the two corners.',
		lines: ['eye-heights']
	}
];
const OUTER_MARK = ahead(FACE_FORM, [OUTER_CORNER[0], OUTER_CORNER[1], 0]);
const SOFT_POINTS: readonly FeaturePoint[] = [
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
];
const CHEEK_MARKS = cheekMarks();
const CHEEK_POINTS: readonly FeaturePoint[] = [
	{
		id: 'cheek-start',
		label: 'Start mark',
		name: 'Start of the cheek line',
		at: CHEEK_MARKS.start,
		why: 'Where the outer line of the soft side crosses the brow line.',
		unwritten: true,
		lines: ['brow-line'],
		sideLines: ['cheek-edge', 'cheek-line']
	},
	{
		id: 'cheek-jaw-mark',
		label: 'Jaw mark',
		name: 'Mark on the straight jaw line',
		at: JAW_MARK,
		why: 'The mark where the cut across the corner of the chin ended: a quarter of the way from the end of the chin to the jaw corner.',
		unwritten: true,
		lines: [],
		sideLines: ['chin-side-parts', 'chin-cut', 'cheek-jaw-in']
	},
	{
		id: 'cheek-point',
		label: 'K',
		name: 'Cheek point',
		at: CHEEK_MARKS.k,
		why: 'Where the cheekbone stands out most: on the outer edge of the soft side, halfway in height between the brow line and the nose base.',
		lines: [],
		sideLines: ['cheek-edge', 'cheek-level', 'cheek-down', 'cheek-line']
	},
	{
		id: 'cheek-back-mark',
		label: 'Back mark',
		name: 'Back mark of the cheekbone',
		at: CHEEK_MARKS.back,
		why: 'At the height of K, on the up-down line through the slice centre.',
		unwritten: true,
		lines: ['cheek-halves'],
		sideLines: ['cheek-level', 'cheek-under']
	},
	{
		id: 'cheek-low-mark',
		label: 'Lower mark',
		name: 'Lower mark of the cheekbone',
		at: CHEEK_MARKS.low,
		why: 'Under K at the height of the nose base, as far out to the side as K.',
		unwritten: true,
		lines: [],
		sideLines: ['cheek-down', 'cheek-under']
	}
];
const BROW_POINTS: readonly FeaturePoint[] = [
	{
		id: 'brow-start',
		label: 'Start',
		name: 'Start of the brow',
		at: BROW_MARKS.start,
		why: 'As high as the brow rule, up and then forward from the inner corner of the eye.',
		labelAt: 'above',
		lines: ['brow-start-up', 'brow-start-forward'],
		sideLines: ['brow']
	},
	{
		id: 'brow-peak',
		label: 'Peak',
		name: 'Peak of the brow',
		at: BROW_MARKS.peak,
		why: 'As high as the brow line, up and then forward from the middle between the pupil and the outer corner.',
		labelAt: 'above',
		lines: ['brow-peak-up', 'brow-peak-forward'],
		sideLines: ['brow']
	},
	{
		id: 'brow-tail',
		label: 'Tail',
		name: 'Tail of the brow',
		at: BROW_MARKS.tail,
		why: 'As high as the start, on the line from the wing of the nose past the outer corner mark.',
		labelAt: 'above',
		lines: ['brow-reach'],
		sideLines: ['brow']
	},
	{
		id: 'outer-mark',
		label: `${(100 * OUTER_CORNER[0]) / SLICE_OUT}%`,
		name: 'Outer corner, marked on the face',
		at: OUTER_MARK,
		why: 'The outer corner mark of the eye rule, on the face in front of the corner itself.',
		labelAt: 'below',
		lines: ['eye-rule', 'brow-reach']
	}
];
const WING_POINT: FeaturePoint = {
	id: 'wing',
	label: 'Wing',
	name: 'Wing of the nose',
	at: NOSE.wing,
	why: 'The wing mark of the nose base rule, on the face.',
	labelAt: 'out',
	lines: ['nose-rule', 'wing-chord', 'brow-reach'],
	sideLines: ['nose-side', 'nose-edge']
};

const featurePoints = (points: readonly FeaturePoint[]): Point[] =>
	points.flatMap(({ sideLines = [], ...point }) =>
		([1, -1] as const).map((side): Point => {
			const far = side === 1 ? '' : 'far-';
			return {
				...point,
				id: `${far}${point.id}`,
				name: `${point.name}, on the side of ${side === 1 ? 'E' : 'E′'}`,
				at: mirrored(point.at, side),
				faces: FORWARD,
				labelNear: true,
				lines: [...point.lines, ...sideLines.map((line) => `${far}${line}`)]
			};
		})
	);

const BROW_CURVE = 24;

function browLines(): Line[] {
	const [, , depth] = EYE.centre;
	const legs = (
		[
			['start', 'Start of the brow', 'the inner corner of the eye', 'brow rule'],
			['peak', 'Peak of the brow', 'the middle between pupil and outer corner', 'brow line']
		] as const
	).flatMap(([name, label, from, to]): Line[] => {
		const mark = BROW_MARKS[name];
		const above: Vec3 = [mark[0], mark[1], depth];
		return [
			{
				id: `brow-${name}-up`,
				label: `${label}, up`,
				colour: '--line-ink',
				kind: 'straight',
				family: 'up-down',
				facing: true,
				helper: true,
				points: [[mark[0], EYE_LEVEL, depth], above],
				why: `From ${from} straight up to the height of the ${to}.`
			},
			{
				id: `brow-${name}-forward`,
				label: `${label}, forward`,
				colour: '--line-ink',
				kind: 'straight',
				family: 'front-back',
				facing: true,
				helper: true,
				points: [above, mark],
				why: `From there straight forward to the front of the face, as high as the ${to}.`
			}
		];
	});
	return [
		{
			...faceRule(
				'brow-rule',
				{ y: BROW.start[1], colour: '--line-brows', label: 'Brow rule' },
				'The height of the start and the tail of the brows: the first mark on the eye heights line.',
				'brows'
			),
			helper: true
		},
		{
			id: 'eye-half-out',
			label: 'Pupil to outer corner, in two',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			helper: true,
			parts: 2,
			points: [EYE.centre, OUTER_CORNER],
			why: 'From straight behind the pupil to the outer corner, on the corner line. The peak of the brow is above its middle.'
		},
		...legs,
		{
			id: 'brow-reach',
			label: 'Wing, outer corner, tail',
			colour: '--line-ink',
			kind: 'straight',
			facing: true,
			helper: true,
			points: [NOSE.wing, BROW_MARKS.tail],
			why: 'From the wing of the nose past the outer corner dot of the eye rule. The brow ends where this line is as high as the start of the brow.'
		},
		...onBothSides({
			id: 'brow',
			label: 'Eyebrow',
			colour: '--line-brows',
			kind: 'curve',
			points: Array.from({ length: BROW_CURVE + 1 }, (_, i) => {
				const x = BROW.start[0] + (i / BROW_CURVE) * (BROW.tail[0] - BROW.start[0]);
				return browPoint([x, browHeight(x)]);
			}),
			why: 'One soft arch from the start over the peak to the tail, on the ridge above the eye.'
		})
	];
}

function noseLines(): Line[] {
	const { root, base, tip, wing } = NOSE;
	const quarterOfR: Pick<Line, 'colour' | 'tag' | 'tagLeft' | 'helper'> & { family: string } = {
		helper: true,
		colour: '--line-nose',
		tag: '¼ R',
		tagLeft: true,
		family: 'front-back'
	};
	return [
		{
			...quarterOfR,
			id: 'r-quarter',
			label: 'A quarter of R, at F',
			kind: 'straight',
			facing: true,
			points: [[0, 0, 0.75 * R], FACE_POINT],
			why: 'The last of the four parts of the radius to F. The nose sticks out by the same length.'
		},
		{
			id: 'nose-depth',
			label: 'R at the nose base, in four',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			helper: true,
			parts: 4,
			points: [[0, LEVELS.nose, 0], base],
			why: 'The radius to F carried down to the nose base, between the up-down axis and the line down from F. It is as long as R, so its four parts are quarters of R too.'
		},
		{
			...quarterOfR,
			id: 'nose-out',
			label: 'How far the nose sticks out',
			kind: 'straight',
			facing: true,
			points: [base, tip],
			why: 'One more quarter of R, straight forward from the nose base to the tip.'
		},
		{
			id: 'wing-chord',
			label: 'Wing to wing',
			colour: '--line-nose',
			kind: 'straight',
			family: 'left-right',
			points: [mirrored(wing, -1), wing],
			why: 'A straight line from one wing dot of the nose base rule to the other. It is the back edge of the underside of the nose.'
		},
		{
			id: 'bridge',
			label: 'Bridge of the nose',
			colour: '--line-nose',
			kind: 'straight',
			points: [root, tip],
			why: 'From the root between the eyes to the tip. It lies in the middle plane.'
		},
		...onBothSides({
			id: 'nose-side',
			label: 'Side of the nose',
			colour: '--line-nose',
			kind: 'straight',
			points: [root, wing].map(([x, y, z]): Vec3 => [x, y, z + CREASE_LIFT]),
			why: 'From the root down to the wing, where the side of the nose meets the face.'
		}),
		...onBothSides({
			id: 'nose-edge',
			label: 'Lower edge of the nose',
			colour: '--line-nose',
			kind: 'straight',
			points: [tip, wing],
			why: 'From the tip back to the wing: the edge between the side of the nose and its underside.'
		})
	];
}

// from inside the rounded nose to its surface
const onNose = (from: Vec3, way: Vec3): Vec3 => {
	const reach = surfaceDistance(noseBodyField, from, way, 1) + LIFT;
	const length = Math.hypot(...way);
	return [0, 1, 2].map((i) => from[i]! + (way[i]! * reach) / length) as unknown as Vec3;
};
const sweep = (from: number, to: number, pieces: number, at: (turn: number) => Vec3) =>
	Array.from({ length: pieces + 1 }, (_, i) => at(from + ((to - from) * i) / pieces));

function noseShapeLines(): Line[] {
	const { tip, wing } = NOSE_BALLS;
	const curve = { colour: '--line-nose', kind: 'curve' } as const;
	const ball = { colour: '--line-ink', kind: 'paper', helper: true } as const;
	const [back, front] = [NOSTRIL.back, NOSTRIL.front];
	const [wayX, wayZ] = [front[0] - back[0], front[2] - back[2]];
	const long = Math.hypot(wayX, wayZ);
	return [
		{
			...ball,
			id: 'tip-ball',
			label: 'Ball of the tip',
			why: 'It fits between the base and the tip, and sits on the underside of the wedge.'
		},
		...['wing-ball', 'far-wing-ball'].map((id, i): Line => ({
			...ball,
			id,
			label: `Ball of the wing${i ? ', on the side of E′' : ''}`,
			why: 'Half as big as the ball of the tip. It reaches out as far as the wing mark.'
		})),
		{
			...curve,
			id: 'tip-curve',
			label: 'Under the tip',
			points: sweep(-0.78 * Math.PI, -0.22 * Math.PI, 24, (t) =>
				onNose(tip.centre, [Math.cos(t), Math.sin(t), 0.6])
			),
			why: 'The lower half of the ball of the tip.'
		},
		{
			...curve,
			id: 'bridge-top',
			label: 'Top of the nose',
			points: sweep(EYE_LEVEL, tip.centre[1], 24, (y) => onNose([0, y, 0.9], FORWARD)),
			why: 'Down the middle, from the root over the bridge to the front of the tip. It gives the shape of the nose from the side.'
		},
		...onBothSides({
			...curve,
			id: 'bridge-curve',
			label: 'Side of the bridge',
			points: sweep(0, 1, 24, (t) => {
				const y = EYE_LEVEL + t * (tip.centre[1] + 0.06 - EYE_LEVEL);
				return onNose([0, y, 0.9], [0.06 + 0.05 * (1 - t) ** 3 + 0.02 * t, 0, 0.13 + 0.17 * t]);
			}),
			why: 'From the inner end of the eye down along the bridge to the ball of the tip, where the front turns into the side. Shade beyond it.'
		}),
		...onBothSides({
			...curve,
			id: 'wing-curve',
			label: 'Wing',
			points: sweep(-0.45 * Math.PI, 0.4 * Math.PI, 24, (t) =>
				onNose(wing.centre, [Math.cos(t), Math.sin(t), 0.45])
			),
			why: 'Round the outer side of the ball of the wing, where the wing meets the cheek.'
		}),
		...onBothSides({
			...curve,
			id: 'nostril',
			label: 'Nostril',
			points: sweep(0, 2 * Math.PI, 32, (t) => {
				const along = Math.cos(t) * (long / 2 + NOSTRIL.radius);
				const across = Math.sin(t) * NOSTRIL.radius;
				return onNose(
					[
						(back[0] + front[0]) / 2 + (along * wayX - across * wayZ) / long,
						LEVELS.nose + 0.04,
						(back[2] + front[2]) / 2 + (along * wayZ + across * wayX) / long
					],
					[0, -1, 0]
				);
			}),
			why: 'An oval in the underside, between the ball of the tip and the ball of the wing.'
		})
	];
}

const MOUTH_POINTS: readonly FeaturePoint[] = [
	{
		id: 'mouth-end',
		label: 'Corner',
		name: 'Corner of the mouth, on the face',
		at: MOUTH.corner,
		labelAt: 'below',
		why: 'The mouth mark of the mouth rule, on the face.',
		lines: ['mouth-rule', 'mouth-chord', 'mouth-line', 'upper-lip-edge', 'lower-lip-edge']
	}
];
const MOUTH_FRONT: Point = {
	id: 'mouth-front',
	label: 'Front',
	name: 'Front of the mouth',
	at: MOUTH.front,
	why: 'Half as far forward as the tip of the nose, at the height of the mouth.',
	faces: FORWARD,
	lines: ['mouth-drop', 'mouth-bend']
};
const EAR_CORNERS = ([1, -1] as const).map((side): Point => ({
	id: side === 1 ? 'ear-corner' : 'far-ear-corner',
	label: 'Back',
	name: `Back corner of the ear, on the side of ${side === 1 ? 'E' : 'E′'}`,
	at: mirrored(EAR.corner, side),
	why: 'Where the line back from halfway to the ear point meets the line out from halfway to the back of the slice.',
	faces: [side, 0, 0],
	labelAt: 'above',
	lines: ['ear-carry-back', 'ear-carry-out', 'ear-back']
}));

const NOSE_POINTS: readonly Point[] = [
	{
		id: 'nose-root',
		label: 'Root',
		name: 'Root of the nose',
		at: NOSE.root,
		why: 'On the line down from F, level with the eyes. The bridge starts here.',
		faces: FORWARD,
		lines: ['eye-rule', 'face-drop', 'bridge', 'nose-side', 'far-nose-side']
	},
	{
		id: 'nose-base',
		label: 'Base',
		name: 'Nose base',
		at: NOSE.base,
		why: 'On the line down from F, level with the nose base rule.',
		faces: FORWARD,
		labelAt: 'below',
		lines: ['nose-rule', 'face-drop', 'nose-depth', 'nose-out']
	},
	{
		id: 'nose-tip',
		label: 'Tip',
		name: 'Tip of the nose',
		at: NOSE.tip,
		why: 'A quarter of R straight in front of the nose base.',
		faces: FORWARD,
		lines: ['nose-out', 'bridge', 'nose-edge', 'far-nose-edge']
	}
];

const LIP_CURVE = 48;

function mouthLines(): Line[] {
	const edge = (height: (x: number) => number, lift = 0) =>
		sweep(-MOUTH.half, MOUTH.half, LIP_CURVE, (x) => {
			const [ax, ay, az] = ahead('mouth', [x, MOUTH_LEVEL + height(x), 0]);
			return [ax, ay, az + lift * (1 - (x / MOUTH.half) ** 2)];
		});
	const curve = { colour: '--line-ink', kind: 'curve' } as const;
	const middle: Vec3 = [0, MOUTH_LEVEL, MOUTH.corner[2]];
	return [
		{
			id: 'mouth-chord',
			label: 'Corner to corner of the mouth',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			parts: 2,
			points: [mirrored(MOUTH.corner, -1), MOUTH.corner],
			why: 'A straight line through the head from one corner of the mouth to the other. The middle plane cuts it at the mark into two equal halves.'
		},
		...onBothSides({
			id: 'mouth-bar',
			label: 'Half of the mouth',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			tag: inR(MOUTH.half),
			points: [middle, MOUTH.corner],
			why: `From the middle plane to the corner of the mouth: ${inR(MOUTH.half)} on this head. The other half is as long.`
		}).map((bar): Line =>
			// one label is enough: both bars are as long
			bar.id === 'far-mouth-bar' ? { ...bar, tagLeft: true } : { ...bar, tag: undefined }
		),
		{
			id: 'nose-out-half',
			label: 'How far the nose sticks out, in two',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			parts: 2,
			points: [NOSE.base, NOSE.tip],
			why: 'From the nose base to the tip. The mouth comes forward as far as its middle.'
		},
		{
			id: 'mouth-drop',
			label: 'Down to the front of the mouth',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			helper: true,
			points: [[0, LEVELS.nose, MOUTH.front[2]], MOUTH.front],
			why: 'From the middle of the nose length straight down to the height of the mouth.'
		},
		{
			...curve,
			id: 'mouth-bend',
			label: 'Bend of the mouth',
			points: sweep(-Math.PI / 2, Math.PI / 2, LIP_CURVE, (turn) => {
				const x = MOUTH.half * Math.sin(turn);
				return ahead('mouth-bend', [x, MOUTH_LEVEL, 0]);
			}),
			why: 'From corner to corner through the front mark: the teeth stand in this curve, and the lips lie over them.'
		},
		{
			id: 'lip-heights',
			label: 'Nose base to chin, in six',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			parts: 6,
			// in front of the lips, so that the first marks can be counted
			facing: true,
			markSize: 1.5,
			helper: true,
			points: [
				[0, LEVELS.nose, MOUTH.front[2]],
				[0, LEVELS.chin, MOUTH.front[2]]
			],
			why: 'The three parts from the nose base to the chin, each halved, carried forward to the front of the mouth. The upper lip reaches up to the first mark, the mouth is at the second, the lower lip reaches down to the third.'
		},
		{
			id: 'lip-carry',
			label: 'Forward from the chin',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			helper: true,
			points: [CHIN_POINT, [0, LEVELS.chin, MOUTH.front[2]]],
			why: 'Carries the height of the chin forward, as far as the front of the mouth stands out.'
		},
		...(
			[
				['upper-lip-level', 'first', 'upper lip', MOUTH.lip, '1'],
				['lower-lip-level', 'third', 'lower lip', -MOUTH.lip, '3']
			] as const
		).map(([id, mark, lip, height, tag]): Line => ({
			...curve,
			id,
			label: `Round the mouth at the ${mark} mark`,
			tag,
			colour: '--line-skull',
			helper: true,
			points: edge(() => height),
			why: `It stays at the height of the ${mark} mark all the way round the mouth. The ${lip} touches it at any angle of the head.`
		})),
		{
			...curve,
			id: 'mouth-line',
			label: 'Line of the mouth',
			points: edge(() => 0, CREASE_LIFT),
			why: 'Where the lips meet, from corner to corner round the front of the face.'
		},
		{
			...curve,
			id: 'upper-lip-edge',
			label: 'Edge of the upper lip',
			points: edge((x) => lipEdges(x).upper),
			why: 'Up from each corner to a peak as high as the first mark, with a small dip between the two peaks.'
		},
		{
			...curve,
			id: 'lower-lip-edge',
			label: 'Edge of the lower lip',
			points: edge((x) => -lipEdges(x).lower),
			why: 'One curve from corner to corner. Its lowest place is the third mark, halfway from the nose base to the chin.'
		}
	];
}

// shortcut: a hand-kept place well inside the edge of the ear; work it out from EAR when a setting can change the ear
const EAR_CENTRE: Vec3 = [0.15, 0.3, 0];
const earCurve = (from: number, to: number, inset: number) =>
	sweep(from * Math.PI, to * Math.PI, 72, (turn) => {
		const way: Vec3 = [Math.cos(turn), -Math.sin(turn), 0];
		const reach = surfaceDistance((p) => earEdge(p) + inset, EAR_CENTRE, way, 1);
		return onEar(EAR_CENTRE[0] + reach * way[0], EAR_CENTRE[1] + reach * way[1], LIFT);
	});

// a bent line on the face of the ear, rounded where it turns
const onEarFace = (marks: readonly (readonly [number, number])[]) => {
	const [first, middle] = marks as [readonly [number, number], readonly [number, number]];
	const last = marks[2];
	return sweep(0, 1, 24, (t) => {
		const mix = (axis: 0 | 1) =>
			last
				? first[axis] * (1 - t) ** 2 +
					(4 * middle[axis] - first[axis] - last[axis]) * t * (1 - t) +
					last[axis] * t ** 2
				: first[axis] + (middle[axis] - first[axis]) * t;
		return onEar(mix(0), mix(1), LIFT);
	});
};

function earLines(): Line[] {
	const { corner, rim } = EAR;
	const [out, , back] = corner;
	const guide = { colour: '--line-ink', kind: 'straight', facing: true } as const;
	const curve = { colour: '--line-ears', kind: 'curve' } as const;
	return [
		{
			...guide,
			id: 'ear-out',
			label: 'Slice centre to ear point, in two',
			family: 'left-right',
			parts: 2,
			points: [SLICE_CENTRE, EAR_POINT],
			why: 'The part of the ear-to-ear axis outside the flat side. The back of the ear stands out as far as its middle.'
		},
		{
			...guide,
			id: 'ear-wide',
			label: 'Slice centre to the back of the slice, in two',
			family: 'front-back',
			parts: 2,
			points: [SLICE_CENTRE, [SLICE_OUT, 0, -SLICE_RADIUS]],
			why: 'The back half of the front-back line of the side slice. The ear reaches back as far as its middle.'
		},
		{
			...guide,
			id: 'ear-carry-back',
			label: 'Back to the corner of the ear',
			family: 'front-back',
			helper: true,
			points: [[out, 0, 0], corner],
			why: 'From the middle mark between the slice centre and the ear point straight back.'
		},
		{
			...guide,
			id: 'ear-carry-out',
			label: 'Out to the corner of the ear',
			family: 'left-right',
			helper: true,
			points: [[SLICE_OUT, 0, back], corner],
			why: 'From the middle mark on the back half of the front-back line straight out.'
		},
		{
			...guide,
			id: 'ear-back',
			label: 'Back line of the ear',
			colour: '--line-ears',
			family: 'up-down',
			points: [corner, [out, LEVELS.nose, back]],
			why: 'From the back corner straight down to the height of the nose base. The ear touches it at the widest place.'
		},
		...onBothSides({
			...curve,
			id: 'ear',
			label: 'Ear',
			points: earCurve(0.81, -0.66, 0),
			why: 'As high as the brow line at the top and the nose base at the lobe, between the up-down line of the side slice and the back line of the ear. It stays open at the front, where the ear joins the head.'
		}),
		...onBothSides({
			...curve,
			id: 'ear-rim',
			label: 'Rim of the ear',
			points: earCurve(0.95, -0.4, rim),
			why: 'Runs inside the edge of the ear, round the top and down the back towards the lobe.'
		}),
		{
			...guide,
			id: 'ear-heights',
			label: 'Height of the ear, in six',
			family: 'up-down',
			parts: 6,
			helper: true,
			points: [SLICE_CENTRE, [SLICE_OUT, LEVELS.nose, 0]],
			why: 'The front edge of the ear in three equal parts, each halved. The ridge splits at the second mark, the flap starts at the third, the lobe starts at the fourth.'
		},
		...onBothSides({
			...curve,
			id: 'ear-ridge',
			label: 'Inner ridge',
			points: onEarFace([EAR_INSIDE.stem.from, EAR_INSIDE.stem.to, EAR_INSIDE.upper.to]),
			why: 'The stem and the upper arm of a Y. The stem follows the back edge up from the lobe; the arm turns in under the rim.'
		}),
		...onBothSides({
			...curve,
			id: 'ear-ridge-arm',
			label: 'Lower arm of the ridge',
			points: onEarFace([EAR_INSIDE.lower.from, EAR_INSIDE.lower.to]),
			why: 'The thinner arm of the Y. It splits off at the second mark and runs forward under the rim.'
		}),
		...onBothSides({
			...curve,
			id: 'ear-root',
			label: 'Start of the rim',
			points: onEarFace([EAR_INSIDE.root.from, EAR_INSIDE.root.to]),
			why: 'The rim starts inside the bowl, near half of the height of the ear.'
		}),
		...onBothSides({
			...curve,
			id: 'ear-flap',
			label: 'Front flap',
			points: sweep(-0.5 * Math.PI, 0.5 * Math.PI, 16, (turn) => {
				const { from, to, thick } = EAR_INSIDE.flap;
				const end = turn < 0 ? from : to;
				return onEar(end[0] + thick * Math.cos(turn), end[1] + thick * Math.sin(turn), LIFT);
			}),
			why: 'A small flap at the front edge. Its top is at the third mark. It covers part of the bowl.'
		})
	];
}

const RULES = {
	eye: { y: EYE_LEVEL, colour: '--line-eyes', label: 'Eye rule' },
	nose: { y: LEVELS.nose, colour: '--line-nose', label: 'Nose base rule' },
	mouth: { y: MOUTH_LEVEL, colour: '--line-ink', label: 'Mouth rule' }
} as const;
type Rule = keyof typeof RULES;

const dotPlace = ({ rule, percent }: (typeof DOTS)[number], side: Sign) => {
	const { y } = RULES[rule];
	const x = (side * percent * halfWidth(y)) / 100;
	return {
		at: [x, y, 0] as Vec3,
		wrap: [x, y, surfaceDistance(fieldOf(FACE_FORM), [x, y, 0], [0, 0, 1])] as Vec3
	};
};

// the straight measure behind the wrapped rules, on the side facing the learner
function measureLines(): Line[] {
	const halves = (Object.keys(RULES) as Rule[]).map((rule): Line => {
		const { y, colour, label } = RULES[rule];
		return {
			id: `${rule}-half`,
			label: `${label}, straight half`,
			colour,
			kind: 'straight',
			family: 'left-right',
			facing: true,
			helper: true,
			...(rule === 'mouth' ? {} : { parts: 4 }),
			points: [
				[0, y, 0],
				[halfWidth(y), y, 0]
			],
			why: `Half of the ${label.toLowerCase()} as a straight line, from the up-down axis to its end. The numbers on the dots are parts of this line${rule === 'mouth' ? '' : '; its marks are the quarters'}.`
		};
	});
	const forwards = DOTS.map((dot): Line => {
		const { at, wrap } = dotPlace(dot, 1);
		return {
			id: `${dot.id}-forward`,
			label: `${dot.name}, carried forward`,
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			helper: true,
			points: [at, wrap],
			why: 'From the mark on the straight rule forward to the curve round the face. The dot sits where it arrives.'
		};
	});
	return [...halves, ...forwards];
}

function ruleLines(): Line[] {
	const lower = EYE_LEVEL - LEVELS.chin;
	return [
		faceRule(
			'eye-rule',
			RULES.eye,
			'The height of the eyes, halfway from the top of the ball to the chin. It ends on the up-down lines through S and S′.'
		),
		faceRule(
			'nose-rule',
			RULES.nose,
			'The height of the nose base. It ends at the bottoms of the side slices.'
		),
		faceRule(
			'mouth-rule',
			RULES.mouth,
			'The height of the mouth, a third of the way from the nose base to the chin. It ends on the jaw lines.'
		),
		...(
			[
				['half-upper', 'Upper half of the head', EYE_LEVEL],
				['half-lower', 'Lower half of the head', LEVELS.chin]
			] as const
		).map(([id, label, y]): Line => ({
			id,
			label,
			colour: '--line-eyes',
			kind: 'straight',
			family: 'up-down',
			beside: true,
			tag: '½',
			tagLeft: true,
			points: [
				[HALF_X, y, 0],
				[HALF_X, y + lower, 0]
			],
			why: 'One of two equal bars from the top of the ball to the chin. The eyes sit where they meet.'
		})),
		...(
			[
				['head-upper', 'Upper half, on the head', EYE_LEVEL, R],
				['head-lower', 'Lower half, on the head', LEVELS.chin, EYE_LEVEL]
			] as const
		).map(([id, label, low, high]): Line => ({
			id,
			label,
			colour: '--line-eyes',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			tag: '½',
			points: [
				[0, low, 0],
				[0, high, 0]
			],
			why: 'One of two equal halves of the up-down axis, from the top of the ball to the middle of the chin ring. The eye rule runs through the place where they meet.'
		})),
		{
			id: 'nose-to-chin',
			label: 'Nose base to chin, in three',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			parts: 3,
			points: [[0, LEVELS.nose, R], CHIN_POINT],
			why: 'The gap from the nose base to the chin, in three equal parts. The mouth sits at the first mark down.'
		}
	];
}

const dotPoints = (): Point[] =>
	DOTS.flatMap((dot) =>
		([1, -1] as const).map((side): Point => ({
			id: side === 1 ? dot.id : `far-${dot.id}`,
			label: `${dot.percent}%`,
			name: `${dot.name}, on the side of ${side === 1 ? 'E' : 'E′'}`,
			why: dot.why,
			...dotPlace(dot, side),
			labelNear: true,
			...((dot.rule === 'mouth' || dot.id === 'eye-pupil') && { labelAt: 'below' as const }),
			lines: [`${dot.rule}-rule`, `${dot.rule}-half`]
		}))
	);

const dotNumbers = (): NumberRecord[] =>
	DOTS.map((dot) => ({
		id: dot.id,
		value: dot.percent,
		unit: '%',
		ref: `${dot.rule}-half`,
		...(dot.id === 'eye-pupil'
			? { source: 'loomis' }
			: {
					source: 'measured',
					measure: () => (100 * dotPlace(dot, 1).wrap[0]) / halfWidth(RULES[dot.rule].y)
				})
	}));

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
		},
		{
			id: 'ear-quarters',
			label: 'Middle to ear point, in four',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			parts: 4,
			points: [CENTRE, EAR_POINT],
			why: `The ear-to-ear axis from the middle of the ball to the nearer ear point, in four equal parts. The third mark is ${inR(SLICE_OUT)} out: there the ball is cut.`
		},
		{
			id: 'radius-thirds',
			label: 'R in three parts',
			colour: '--line-ink',
			kind: 'paper',
			squareTo: 'ear-to-ear-axis',
			parts: 3,
			tag: 'R',
			litWith: ['centre-line', 'middle-plane'],
			why: 'The upper half of the square line, in three equal parts. In the flat view this is half of the major axis that gave you the centre line and the middle plane. The major axis of the side slice is then about two of these parts each way from the slice centre.'
		},
		{
			id: 'h',
			label: 'h, in three parts',
			colour: '--line-ink',
			kind: 'paper',
			squareTo: 'ear-to-ear-axis',
			parts: 3,
			tag: 'h',
			why: 'From the nearer ear point to the circle, at a right angle on the paper to the ear-to-ear axis. In the flat view the minor axis of the side slice is about two of its three parts each way from the slice centre.'
		},
		{
			id: 'carry-r',
			label: 'Two parts of R, carried across',
			colour: '--line-ink',
			kind: 'paper',
			tag: '⅔ R',
			litWith: ['radius-thirds', 'slice-major'],
			carriedAlong: 'ear-to-ear-axis',
			why: 'The two bars are the same length: two parts of R, copied to the slice centre. The dashed line, parallel on the paper to the ear-to-ear axis, carries the length across. Where it stops, the major axis of the side slice ends. Flat view only.'
		},
		{
			id: 'carry-h',
			label: 'Two parts of h, carried across',
			colour: '--line-ink',
			kind: 'paper',
			tag: '⅔ h',
			litWith: ['h', 'slice-major', 'slice-minor'],
			carriedAlong: 'ear-to-ear-axis',
			why: 'The four bars are the same length: two parts of h. The dashed line carries it across to the major axis. The arcs are a compass swing round the slice centre, which lays the same length on the ear-to-ear axis both ways. Where they stop, the minor axis of the side slice ends, front and back. Flat view only.'
		},
		{
			id: 'slice-major',
			label: 'Side slice major axis',
			colour: '--line-skull',
			kind: 'paper',
			squareTo: 'ear-to-ear-axis',
			why: 'The long axis of the side slice ellipse. In the flat view it crosses the ear-to-ear axis at the slice centre, at a right angle on the paper.'
		},
		{
			id: 'slice-minor',
			label: 'Side slice minor axis',
			colour: '--line-skull',
			kind: 'paper',
			why: 'The short axis of the side slice ellipse. It lies on the ear-to-ear axis.'
		},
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
		},
		...sliceLines(),
		{
			id: 'up-down-drop',
			label: 'Up-down axis, carried on down',
			colour: '--line-axes',
			kind: 'straight',
			family: 'up-down',
			points: [
				[0, -AXIS_OUT, 0],
				[0, LEVELS.chin, 0]
			],
			why: 'The up-down axis, made longer down to the height of the chin. The middle of the chin ring sits at its end.'
		},
		...ringLines(),
		{
			id: 'proportion-line',
			label: 'Proportion line',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			beside: true,
			points: [
				[RULE_X, LEVELS.chin, 0],
				[RULE_X, R, 0]
			],
			why: 'A ruler beside the head, from the top of the ball to the chin. Each tick is at the height of a level.'
		},
		...gapLines(),
		...jawLines(),
		...jawSideLines(),
		...jawShapeLines(),
		...softSideLines(),
		...cheekLines(),
		...ruleLines(),
		...measureLines(),
		...eyeLines(),
		...browLines(),
		...noseLines(),
		...noseShapeLines(),
		...mouthLines(),
		...earLines(),
		{
			id: 'outline',
			label: 'Outline',
			colour: '--line-outline',
			kind: 'paper',
			why: 'Where the form turns away from you. It changes with every turn of the head, so draw it last, from the view you have.'
		},
		...boxEdges('ball'),
		...boxEdges('sliced'),
		...[
			'jaw',
			'jaw-shape',
			'soft-side',
			'cheekbone',
			'eyes',
			'lids',
			'brows',
			'nose',
			'nose-shape',
			'mouth-bend',
			'mouth',
			'ears',
			'ears-inside'
		].flatMap(boxEdges)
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
		},
		{
			id: 'slice-centre',
			label: 'S',
			name: 'Slice centre',
			why: 'Three quarters of the way from the middle of the ball to E. The side slice is drawn round it.',
			at: SLICE_CENTRE,
			lines: ['ear-to-ear-axis', 'slice-up-down', 'slice-front-back']
		},
		{
			id: 'far-slice-centre',
			label: 'S′',
			name: 'Far slice centre',
			why: 'Three quarters of the way from the middle of the ball to E′. The other side slice is drawn round it.',
			at: FAR_SLICE_CENTRE,
			lines: ['ear-to-ear-axis', 'far-slice-up-down', 'far-slice-front-back']
		},
		...tickPoints(),
		{
			id: 'tick-eyes',
			label: 'Eyes',
			name: 'Halfway down the head',
			why: 'Halfway from the top of the ball to the chin. It cuts the green bar into two equal halves.',
			at: [RULE_X, EYE_LEVEL, 0],
			lines: ['eye-rule', 'half-upper', 'half-lower', 'head-upper', 'head-lower'],
			tickOn: 'proportion-line',
			tickFrom: HALF_X - 0.06 * R
		},
		{
			id: 'chin-point',
			label: 'C',
			name: 'Chin point',
			why: 'The middle of the chin. The line straight down from F and the line forward from the middle of the chin ring meet here.',
			at: CHIN_POINT,
			faces: [0, 0, 1],
			lines: ['face-drop', 'chin-forward']
		},
		{
			id: 'jaw-corner',
			label: 'J',
			name: 'Jaw corner',
			why: 'Halfway in height from the nose base to the chin, three quarters of the way from the up-down axis to the line down from S.',
			at: JAW.corner,
			faces: [1, 0, 0.35],
			lines: ['jaw-line', 'jaw-corners']
		},
		{
			id: 'far-jaw-corner',
			label: 'J′',
			name: 'Far jaw corner',
			why: 'The mirror of J: as far from the up-down axis on the side of S′, on a line parallel to the ear-to-ear axis.',
			at: [-JAW.corner[0], JAW.corner[1], JAW.corner[2]],
			faces: [-1, 0, 0.35],
			lines: ['far-jaw-line', 'jaw-corners']
		},
		...dotPoints(),
		...featurePoints([
			...SOFT_POINTS,
			...CHEEK_POINTS,
			...EYE_POINTS,
			...BROW_POINTS,
			WING_POINT,
			...MOUTH_POINTS
		]),
		...NOSE_POINTS,
		MOUTH_FRONT,
		...EAR_CORNERS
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
		},
		{
			id: 'slice-out',
			value: SLICE_OUT,
			unit: 'R',
			ref: 'ear-quarters',
			source: 'measured',
			measure: () => surfaceDistance(fieldOf('sliced'), CENTRE, EAR_POINT)
		},
		{
			id: 'slice-radius',
			value: SLICE_RADIUS,
			unit: 'R',
			ref: 'slice-major',
			source: 'measured',
			measure: () => sliceReach([0, 1, 0])
		},
		{
			id: 'gap',
			value: SLICE_RADIUS,
			unit: 'R',
			ref: 'gap-brow',
			source: 'measured',
			measure: () => sliceReach([0, 1, 0])
		},
		{
			id: 'top-gap',
			value: R - LEVELS.hairline,
			unit: 'R',
			ref: 'gap-hairline',
			source: 'measured',
			measure: () => surfaceDistance(fieldOf('sliced'), [0, LEVELS.hairline, 0], [0, 1, 0])
		},
		{
			id: 'ring-radius',
			value: LEVEL_RADIUS,
			unit: 'R',
			ref: 'hairline-major',
			source: 'measured',
			measure: () => surfaceDistance(fieldOf('ball'), [0, LEVELS.hairline, 0], [0, 0, 1])
		},
		{
			id: 'jaw-down',
			value: -JAW.corner[1],
			unit: 'R',
			ref: 'jaw-drop',
			source: 'measured',
			measure: () => surfaceDistance(jawField, [JAW.corner[0], 0, 0], [0, -1, 0])
		},
		{
			id: 'chin-half',
			value: QUARTER,
			unit: 'R',
			ref: 'chin-half',
			source: 'measured',
			measure: () => surfaceDistance(jawField, [0, LEVELS.chin + 0.001, R - 0.001], [1, 0, 0])
		},
		...dotNumbers(),
		{
			id: 'eyeball-radius',
			value: EYE.radius,
			unit: 'R',
			ref: 'carry-ball',
			source: 'measured',
			measure: () => surfaceDistance(fieldOf('eyes'), EYE.centre, [0, 0, 1])
		},
		{
			id: 'nose-out',
			value: NOSE.tip[2] - NOSE.base[2],
			unit: 'R',
			ref: 'nose-out',
			source: 'measured',
			measure: () => surfaceDistance(fieldOf('nose'), [0, LEVELS.nose + 1e-6, R], [0, 0, 1])
		},
		{
			id: 'mouth-half',
			value: MOUTH.half,
			unit: 'R',
			ref: 'far-mouth-bar',
			source: 'measured',
			measure: () =>
				(MOUTH.percent / 100) * surfaceDistance(fieldOf('mouth'), [0, MOUTH_LEVEL, 0], [1, 0, 0])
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

const axesDrawn = {
	...browShown,
	'ear-to-ear-axis': 'normal',
	'ear-point': 'normal',
	'far-ear-point': 'normal',
	'middle-plane': 'faint',
	'centre-line': 'normal',
	'up-down-axis': 'normal'
} as const;

const SLICE_CENTRES = ['slice-centre', 'far-slice-centre'];
// both sides together: which one is nearer, with its axes drawn, depends on the pose
const SLICE_OUTLINES = [
	['side-slice', 'far-side-slice'],
	['slice-up-down', 'far-slice-up-down'],
	['slice-front-back', 'far-slice-front-back']
];
const LONG_AXIS_STEPS = ['ear-quarters', SLICE_CENTRES, 'radius-thirds', 'carry-r', 'slice-major'];
const SLICE_STEPS = ['h', 'carry-h', 'slice-minor', ...SLICE_OUTLINES];
const LEVEL_STEPS = [
	'up-down-drop',
	...RINGS.flatMap(({ name, id }) => [[`${name}-major`, `${name}-minor`], id]),
	'proportion-line',
	'tick-top',
	['tick-hairline', 'gap-hairline'],
	['tick-brow', 'gap-brow'],
	['tick-nose', 'gap-nose'],
	['tick-chin', 'gap-chin']
];
const shownAs = (show: Show, ids: readonly string[]): ShowMap =>
	Object.fromEntries(ids.map((id) => [id, show]));

const JAW_SIDES = [
	['jaw-corner', 'far-jaw-corner'],
	['jaw-line', 'far-jaw-line']
];
const CHIN_STEPS = ['chin-forward', 'face-drop', 'chin-point'];
const NEAR_JAW_STEPS = [
	...CHIN_STEPS,
	'jaw-drop',
	'jaw-in',
	JAW_SIDES[0]!,
	'quarter',
	'quarter-forward',
	'quarter-at-f',
	'quarter-down',
	'chin-half',
	JAW_SIDES[1]!
];
const FAR_JAW_STEPS = ['jaw-corners', JAW_SIDES[0]!, 'chin-edge', JAW_SIDES[1]!];
const bothSides = (id: string) => [id, `far-${id}`];
const ruleSteps = (rule: Rule) => [
	`${rule}-rule`,
	`${rule}-half`,
	...DOTS.filter((dot) => dot.rule === rule).flatMap(({ id }) => [`${id}-forward`, bothSides(id)])
];
const RULE_STEPS = [
	['half-upper', 'half-lower'],
	'tick-eyes',
	['head-upper', 'head-lower'],
	...ruleSteps('eye'),
	...ruleSteps('nose'),
	'nose-to-chin',
	...ruleSteps('mouth')
];
const EYE_HEIGHTS = ['eye-heights', 'heights-halves', 'heights-quarters', 'heights-eighths'];
const EYE_DOTS = DOTS.filter(({ rule }) => rule === 'eye').map(({ id }) => id);
const BACK_MARKS = ['inner', 'middle', 'outer'].map((name) => bothSides(`${name}-mark-back`));
const CORNER_LINE_STEPS = ['eye-quarters', 'eye-drop', 'eye-chord', ...BACK_MARKS];
const EYEBALL_STEPS = ['ball-rule', 'ball-parts', 'carry-ball', 'eyeball', bothSides('pupil')];
const HEIGHT_STEPS = ['heights-across', 'heights-forward', ...EYE_HEIGHTS];
const HOLLOW_STEPS = [
	'hollow-in',
	'hollow-in-forward',
	'hollow-out',
	'hollow-out-forward',
	bothSides('hollow-rim'),
	'hollow-depth'
];
const EYELID_STEPS = [
	bothSides('inner-corner'),
	bothSides('outer-corner'),
	bothSides('upper-lid'),
	bothSides('lower-lid')
];
const THICKNESS_STEPS = [
	'lid-rule',
	'lid-ball',
	[...bothSides('upper-lid'), ...bothSides('lower-lid')].map((id) => `${id}-front`)
];
const BROW_STEPS = [
	'brow-rule',
	'brow-start-up',
	'brow-start-forward',
	bothSides('brow-start'),
	'eye-half-out',
	'brow-peak-up',
	'brow-peak-forward',
	bothSides('brow-peak'),
	'brow-reach',
	bothSides('brow-tail'),
	bothSides('brow')
];
const NOSE_STEPS = [
	'nose-root',
	'nose-base',
	'r-quarter',
	'nose-depth',
	'nose-out',
	'nose-tip',
	'wing-chord',
	'bridge',
	bothSides('nose-side'),
	bothSides('nose-edge')
];
const WEDGE = ['bridge', 'wing-chord', ...['nose-side', 'nose-edge'].flatMap(bothSides)];
const NOSE_SHAPE_STEPS = [
	'tip-ball',
	['wing-ball', 'far-wing-ball'],
	'bridge-top',
	bothSides('bridge-curve'),
	'tip-curve',
	bothSides('wing-curve'),
	bothSides('nostril')
];
const MOUTH_WIDTH_STEPS = [
	'mouth-half',
	'mouth-corner-forward',
	bothSides('mouth-corner'),
	'mouth-chord',
	bothSides('mouth-bar')
];
const MOUTH_DEPTH_STEPS = [
	bothSides('mouth-end'),
	'nose-out-half',
	'mouth-drop',
	'mouth-front',
	'mouth-bend'
];
const LIP_STEPS = [
	bothSides('mouth-end'),
	'lip-carry',
	'lip-heights',
	['upper-lip-level', 'lower-lip-level'],
	'mouth-line',
	'upper-lip-edge',
	'lower-lip-edge'
];
const LIPS = ['mouth-line', 'upper-lip-edge', 'lower-lip-edge'];
const EAR_STEPS = [
	'ear-out',
	'ear-wide',
	'ear-carry-back',
	'ear-carry-out',
	bothSides('ear-corner'),
	'ear-back',
	bothSides('ear'),
	bothSides('ear-rim')
];
const EAR_PARTS = ['ear-ridge', 'ear-ridge-arm', 'ear-root', 'ear-flap'];
const EAR_INSIDE_STEPS = ['ear-heights', ...EAR_PARTS.map(bothSides)];
const JAW_BLOCK = [...JAW_SIDES[1]!, 'chin-edge'];
const JAW_SIDE_STEPS = ['jaw-side-line', 'jaw-side-tone'].map(bothSides);
const JAW_TURN_STEPS = [
	'jaw-turn-chord',
	'jaw-turn-out',
	bothSides('jaw-turn-line'),
	'jaw-low-out',
	['jaw-low-line', 'jaw-turn-tone'].flatMap(bothSides)
];
const JAW_SHAPE_STEPS = ['chin-half-parts', 'chin-side-parts', 'chin-cut', 'jaw-curve'].map(
	bothSides
);
const SOFT_MARKS = ['soft-flat-mark', 'soft-ball-mark'].map(bothSides);
const SOFT_STEPS = [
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
const CHEEK_DOTS = ['cheek-back-mark', 'cheek-point', 'cheek-low-mark'].map(bothSides);
const CHEEK_STEPS = [
	'cheek-halves',
	CHEEK_DOTS[0]!,
	bothSides('cheek-level'),
	CHEEK_DOTS[1]!,
	bothSides('cheek-down'),
	CHEEK_DOTS[2]!,
	bothSides('cheek-under')
];
const CHEEK_LINE_STEPS = [
	bothSides('cheek-start'),
	bothSides('cheek-point'),
	bothSides('chin-side-parts'),
	bothSides('cheek-jaw-mark'),
	bothSides('cheek-jaw-in'),
	bothSides('cheek-line')
];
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

const ruledShown = {
	...skinShown,
	...shownAs('normal', [
		'face-drop',
		'chin-point',
		...JAW_SIDES[0]!,
		...bothSides('jaw-curve'),
		'half-upper',
		'half-lower',
		'tick-eyes'
	]),
	...shownAs('faint', ['eye-rule', 'nose-rule', 'mouth-rule'])
};

const LID_EDGES = [...bothSides('upper-lid'), ...bothSides('lower-lid')];
const LIDS = [...LID_EDGES, ...LID_EDGES.map((id) => `${id}-front`), ...bothSides('pupil')];

const NOSE_CURVES = [
	'tip-curve',
	'bridge-top',
	...['bridge-curve', 'wing-curve', 'nostril'].flatMap(bothSides)
];
const FACE = [...LIDS, ...bothSides('brow'), ...NOSE_CURVES];

const isEllipseHelper = (id: string) => /-(ends|major|minor)$|^square-line$/.test(id);

const OPENING_MIDDLE: MiddleRule = {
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
const OPENING: readonly StepData[] = [
	{
		slug: 'circle',
		title: 'Circle',
		caption: 'Draw a circle. It is the ball of the skull, seen flat. The whole head grows from it.',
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
];

const CONSTRUCTION: LessonData = {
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
			title: 'Slice centre and long axis',
			caption:
				'The sides of the head are flatter than the ball, so you will cut a flat side off each side. First find where. Split the ear-to-ear axis, from the middle to the ear point nearer to you, into four equal parts. The third mark, {slice-out} out, is the slice centre: S on the side of E, S′ on the side of E′. Mark the other one just as far out. On paper do all this in the flat view: with a lens the equal parts and the two sides look unequal, and the long axis moves. The cut will leave a circle, seen as an ellipse. Find its major axis (the long one). R is the upper half of the square line, the major axis that gave you the centre line and the middle plane. Split R into three equal parts. Through the nearer slice centre rule a line parallel to R, so at a right angle on the paper to the ear-to-ear axis. From the second mark from the middle on R go across, parallel to the ear-to-ear axis: where you meet the new line, the major axis ends, {slice-radius} from the slice centre, about two parts of R. Make it as long the other way. The bars marked ⅔ R are the same length; with a lens the Stage hides them and the dashed line.',
			onPaper:
				'In the flat view, mark the slice centre three quarters of the way from the middle to the nearer ear point. Rule a line through it, parallel to the square line. Carry two thirds of R (the upper half of the square line) across to it and mark that length each way. In a level side view the ear-to-ear axis is only a dot: turn the head a little first.',
			show: { ...axesDrawn, 'square-line': 'normal', ...shownAs('bold', LONG_AXIS_STEPS.flat()) },
			drawIn: LONG_AXIS_STEPS,
			proportionNote: true,
			form: 'ball'
		},
		{
			slug: 'side-slices',
			title: 'Side slices',
			caption:
				'Now find the minor axis (the short one), again in the flat view. It lies on the ear-to-ear axis. Rule h: from the ear point nearer to you up to the circle, parallel to the major axis and to R. Split h into three equal parts. From the second mark from the ear point go across, parallel to the ear-to-ear axis, to the major axis. From the nearer slice centre up to that meeting point is two parts of h. Put the compass point on the slice centre, open it to the meeting point and swing it onto the ear-to-ear axis both ways: once towards the middle of the ball, once the other way. The minor axis ends at these two points, so the cut goes as far back as it goes forward, about two parts of h each way. This holds however far you turn the head, because h grows and shrinks with the turn. If the second swing lands past the end of the ear-to-ear axis, make the axis longer. The bars marked ⅔ h are the same length; with a lens the Stage hides them. Draw the ellipse round both axes: it is the edge of the flat side. In the flat view the other slice is the same ellipse, drawn round the other slice centre. Last, draw two straight lines through each slice centre, from edge to edge of the flat side: one parallel to the up-down axis and one parallel to the radius to F.',
			onPaper:
				'In the flat view, rule h from the ear point to the circle, parallel to the long axis. Carry two thirds of h across to the long axis, swing that height round the slice centre onto the ear-to-ear axis both ways, towards the middle of the ball and away from it. Draw the ellipse round both axes.',
			show: {
				...axesDrawn,
				...shownAs('normal', [...SLICE_CENTRES, 'square-line', 'radius-thirds', 'slice-major']),
				...shownAs('bold', SLICE_STEPS.flat())
			},
			drawIn: SLICE_STEPS,
			form: 'sliced'
		},
		{
			slug: 'levels',
			title: 'Proportion line and levels',
			caption:
				'The side slices give the heights of the face. Draw the hairline: a ring round the ball through the tops of both side slices. Draw the nose base level the same way, through their bottoms. Copy that ring straight down, as far below the nose base as the nose base is below the brow line: the chin level. In the flat view the major axis of each ring is {ring-radius} each way, at a right angle on the paper to the up-down axis; the minor axis lies on the up-down axis, which you carry on down for the chin. The rings give heights only; the jaw comes later. Beside the ball draw the proportion line, parallel to the up-down axis, from the top of the ball to the chin, with a tick at the height of each level. On the head the gaps from hairline to brow, brow to nose base and nose base to chin are equal: {gap} each. Click a tick to light its level and its gap.',
			onPaper:
				'Draw a ring through the tops of the side slices and one through their bottoms, copy the lower ring down as far again as it is below the brow line, then rule a line beside the ball and tick each level on it.',
			show: {
				...axesDrawn,
				...shownAs('normal', [...SLICE_CENTRES, ...SLICE_OUTLINES.flat()]),
				...shownAs('bold', LEVEL_STEPS.flat())
			},
			drawIn: LEVEL_STEPS,
			proportionNote: true,
			form: 'sliced'
		},
		{
			slug: 'jaw-near-side',
			title: 'Jaw and chin, near side',
			caption:
				'Now pull the jaw and chin down from the ball. First the chin point, C. From F draw a straight line down, parallel to the up-down axis. From the middle of the chin ring draw a line forward, parallel to the radius to F. They meet at C. Next the jaw corner on the side nearer to you: J on the side of S, J′ on the side of S′. From the nearer slice centre go straight down, parallel to the up-down axis, {jaw-down}: split the way to the bottom of the slice into two equal parts and add one more. That height is halfway between the nose base and the chin. From the end rule a line in to the up-down axis, parallel to the ear-to-ear axis, and split it into four equal parts. The first mark in is the jaw corner. Then the width of the chin: a quarter of R, {chin-half}, from C towards the nearer side. Take it from the ear-to-ear axis: the first of the four parts from the middle to the ear point. Carry it forward beside the radius to F, then down beside the line from F. The bars marked ¼ R are the same length on the head. Last, draw the jaw line: from the bottom of the slice to the jaw corner, then to the end of the chin. On paper measure in the flat view: with a lens equal parts look unequal.',
			onPaper:
				'In the flat view, find C. From the nearer slice centre drop a line one and a half times as long as the way to the bottom of the slice. From its end rule a line to the up-down axis, split it into four and mark the jaw corner one part in. Copy a quarter of the way from the middle to the ear point beside C, then join the bottom of the slice, the jaw corner and the end of the chin.',
			show: {
				...jawShown,
				'ear-quarters': 'normal',
				...shownAs('bold', NEAR_JAW_STEPS.flat())
			},
			drawIn: NEAR_JAW_STEPS,
			nearOnly: JAW_SIDES.flat(),
			proportionNote: true,
			form: 'jaw'
		},
		{
			slug: 'jaw-far-side',
			title: 'Jaw and chin, far side',
			caption:
				'Copy the jaw across. From the jaw corner you have, draw a straight line through the up-down axis, parallel to the ear-to-ear axis. Carry it on past the axis, as far as the jaw corner is from it; the double marks show the two halves are equal. There is the other jaw corner, so the line runs from J to J′. Draw the front edge of the chin the same way: through C, parallel to the ear-to-ear axis, with two equal halves. Then draw the other jaw line, from the bottom of its slice to its jaw corner and on to the end of the chin. Most of it is behind the form when the head is turned, so draw it lightly. On paper measure in the flat view: with a lens the farther half of each line can look shorter.',
			onPaper:
				'Rule a line from the jaw corner across the up-down axis, parallel to the ear-to-ear axis, and mark the same length on the other side. Rule the same kind of line from the end of the chin through C, and as far again. Then draw the far jaw line lightly.',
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
				'The front of the face looks forward, the side of the jaw looks sideways. Show where one becomes the other. Find the front end of the front-back line through S or S′, the one nearer to you: it is on the edge of the side slice, level with the brow line. From there rule one straight line down to the end of the chin. Below it lies the side of the jaw, between your line, the edge of the slice and the jaw line. Shade all of it with one light tone and leave the front white. With light from the front, a part that looks sideways gets less light, so it is darker. Do the same on the other side where you can see it. The face is round here, so your line is only a guide, not a sharp edge. The next Step softens it.',
			onPaper:
				'Rule a light line from the front end of the front-back line through S, or S′, to the end of the chin. Shade everything between it and the jaw line with one light tone.',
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
				'The face turns slowly, so give its side a second, darker tone. If the head looks straight at you, turn it a little first. Rule a line from the front end of the front-back line to the bottom of the slice; the double marks show its equal halves. From S or S′ go through its middle, just past the edge, and rule a second line to the end of the chin. Here the face is still turning. On this head the darkest part starts lower: halve the rest of the edge by eye and move your second line down to there. Below it the jaw looks almost straight to the side, so shade it once more. Then blend the tones until no edge shows. This is only an example: that place differs a lot from face to face, so look at your model. Do the same on the other side.',
			onPaper:
				'In the flat view, rule the second line from halfway down the edge. Halve the rest and move the line down. Shade below it again and blend. Every face differs: look at your model.',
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
				'The chin has hard corners, like a box. Cut each corner off, then soften the cut. Start at the end of the chin nearer to you. Mark the middle of the way from C to that end. Then go from the same end along the jaw line: split the way to the jaw corner into four equal parts and take the first mark. Join your two marks with a short straight line. The corner is cut off. Do the same at the other end of the chin. Now draw one smooth curve on each side: from the bottom of the side slice through the jaw corner, along the jaw line, just inside the cut and under the middle of the chin. It runs a little behind C, because the front edge is round too. Rub out the corners. Cut more for a narrow chin, less for a square one.',
			onPaper:
				'In the flat view, at each end of the chin mark halfway to C and a quarter of the way to the jaw corner. Join them. Draw a smooth curve just inside. Rub out corners.',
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
				'The jaw has an underside. It lies between the two jaw lines you drew and runs from the chin back to the ball. The jaw line is the edge where the side of the face turns under. At the chin this edge is not a fold: the front rolls round into the underside. Show the roll with one curve down the middle: straight down the front of the face, round the chin, then back under it towards the ball. Tip the head to see how it works. With the head tipped well up you see the underside, so draw the jaw line and the underside below it. With the head level or tipped down the underside is hidden.',
			onPaper:
				'With the head tipped well up, draw one curve down the middle of the face, round the chin and back under it. Draw no edge across the chin.',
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
				'The side slice left a hard edge. Cut it off, then soften it. Work in the flat view, at the top of the nearer slice. Split the line from the slice centre up to the edge into quarters. The first quarter from the edge gives the first mark. Swing the same length over the edge onto the ball: the second mark. The lengths marked ¼ are equal on the head, not always on paper. Join the marks with a straight cut and bend it out. Round the slice centre draw a circle through the lower mark: an ellipse three quarters as big as the slice. Its major axis lies on that of the slice, its minor axis on the ear-to-ear axis. Follow the old edge through the upper mark to front and back. Between these lines the edge is soft; low down it narrows and ends at the nose base.',
			onPaper:
				'In the flat view, draw a second oval inside the slice, three quarters as big. Put a mark outside the top edge by eye. Join the marks, bend the line outwards, follow the edge.',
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
				'Three marks place the cheekbone. Work on the side nearer to you. In the flat view, halve the line from the slice centre down to the bottom of the slice. Its middle is the back mark, halfway in height between the brow line and the nose base. From there go forward round the face at that same height, until you meet the outer line of the soft side. That is K, the cheek point. From K follow the face down to the height of the nose base, no further out to the side: the lower mark. Join it to the back mark with a soft curve. The bone lies between these lines. It is one smooth hill, not a ball stuck on the face: highest at K, a low ridge towards the back mark, and flat again at the lower mark. Copy it across.',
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
				'The cheek line refines the first line you ruled on the side of the jaw. It shows where the front of the face turns to the side. It is one curve through three marks. The first is on the brow line, where the outer line of the soft side crosses it. The second is K. The third is on the straight jaw line, a quarter of the way from the end of the chin to the jaw corner. The chin is round now, so go in from that mark to the round jaw line and end there. Draw from the brow line down to K, then let the curve swing in towards the chin. Draw it lightly: the face rolls over it. It helps you shade later: with the light in front, the front of the face is light and the side behind this line gets darker. Copy it across.',
			onPaper:
				'Mark where the soft edge crosses the brow line, K, and a quarter of the jaw line from the chin. Join the three with one light curve. End it on the round jaw line.',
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
				'Rule the face before you draw any feature. The eyes sit halfway from the top of the ball to the chin: split the up-down axis into the two equal halves marked ½. The eye rule runs through the place where they meet; the bars beside the head show the same two halves. The nose base has its height already. The mouth sits a third of the way from the nose base to the chin. At each height draw a rule from one side of the head to the other. The eye rule ends on the up-down lines through S and S′, the nose base rule at the bottoms of the side slices, the mouth rule on the jaw lines. Now mark dots out from the middle of each rule. Each number says how far the dot is from the middle of the rule towards its end, measured on the straight rule through the head, not round the curve. The count starts at the up-down axis. The Stage draws the straight half on the side nearer to you. From each mark on it go forward, parallel to the radius to F, to the curve: there is the dot. The other side is the same. Eye rule: pupil {eye-pupil}, inner corner {eye-inner}, outer corner {eye-outer}. Nose base rule: wing of the nose {nose-wing}. Mouth rule: corner of the mouth {mouth-corner}. Set Face chords to Straight in the Layers tab to see the whole straight rules, all parallel to the ear-to-ear axis.',
			onPaper:
				'In the flat view, rule straight lines for the eyes, the nose base and the mouth, and draw the curve of each round the face. Mark the parts out from the middle of each straight line, then go forward from each mark, parallel to the radius to F, to the curve. Seen straight from the front, the mark and the dot are the same place.',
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
			proportionNote: true,
			form: FACE_FORM
		},
		{
			slug: 'corner-line',
			title: 'Corner line',
			caption:
				'The eyes sit deeper than the front of the face. Split the radius to F into four equal parts. From the third mark, counted from the middle of the head, go straight down, parallel to the up-down axis, to the height of the eyes. Through that end rule the corner line, parallel to the ear-to-ear axis. Now carry the marks of the eye rule onto it. The thin lines run forward from the straight half of the eye rule, parallel to the radius to F. Where they cross the corner line, mark the same numbers: inner corner {eye-inner}, middle of the eye {eye-pupil}, outer corner {eye-outer}. An eye, the gap and the other eye are equally wide.',
			onPaper:
				'In the flat view, go three quarters of the way from the middle of the head to F, then down to the eyes. Rule the corner line there and carry the three marks onto it.',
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
				'Each eye is a ball. It sits on the corner line, with its middle at the middle mark. When the head turns, the marks move closer together on paper, but the ball stays the same size. So take its size from the circle. Draw a radius of the circle, R, and split it into four equal parts. Beside it draw three of those parts as one length and split that into four again. One small part is the radius of the ball, {eyeball-radius}. The two green bars are the same length. Put the compass on the middle mark, open it to that length and draw the ball. Then go forward from the middle mark, parallel to the radius to F, to the front of the ball: the pupil. This is exact in the flat view; with a lens the Stage hides the two rulers.',
			onPaper:
				'In the flat view, split R into four. Split three of those parts into four again. One small part is the radius of the ball, from every side.',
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
				'This line measures the hollow, the lids and the brows. It touches the front of the ball, parallel to the up-down axis. Find its top first. From the third mark on the radius to F go across, parallel to the ear-to-ear axis, until you are straight above the middle of the ball. Then go forward, parallel to the radius to F, until you are straight above the pupil. Rule the line down through the pupil and as far again below it. Now halve it three times. First the long mark, at the pupil. Then the middle of each half: two medium marks. Then the middle of each quarter: four short marks. That makes eight equal parts. Zoom in to see them.',
			onPaper:
				'In the flat view, rule the line from the height of the brow line down through the pupil, and as far again. Halve it, halve the halves, then halve the quarters.',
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
				'Cut a hollow round each ball. Its edge is an oval through four marks. The top is the first short mark on the eye heights line, the bottom is the end of that line. For the sides use the straight half of the eye rule. Mark halfway between the up-down axis and the {eye-inner} mark, and halfway between the {eye-outer} mark and the end. Carry both marks forward, parallel to the radius to F, to the face. Join the four marks with an oval. Then cut straight back, parallel to the radius to F, as far as the corner line. The green line that runs back from the inner side shows how deep; turn the head to see it. Towards the outer side the face bends back, so the cut runs out.',
			onPaper:
				'In the flat view, mark the top, the bottom and the two sides, then join them with an oval. At the inner side go straight back to the corner line.',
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
				...shownAs('bold', HOLLOW_STEPS.flat())
			},
			drawIn: HOLLOW_STEPS,
			proportionNote: true,
			form: 'eyes'
		},
		{
			slug: 'eyelids',
			title: 'Eyelids',
			caption:
				'First draw where the lids touch the ball. The corners are the two ends of the ball on the corner line. The heights are on the eye heights line. The upper lid is highest at the upper medium mark. The lower lid is lowest at the short mark just under the pupil. Join corner, height and corner with one curve above the pupil and one below. Bend both round the ball. The curves lie on the ball, so in a turned view they pass a little behind the marks.',
			onPaper:
				'In the flat view, join the two corners with one curve over the pupil and one under it. Bend both round the ball.',
			show: {
				...ruledShown,
				...shownAs('normal', ['eye-chord', ...EYE_HEIGHTS]),
				...shownAs('faint', ['eyeball', ...bothSides('hollow-rim'), ...bothSides('pupil')]),
				...shownAs('bold', EYELID_STEPS.flat())
			},
			drawIn: EYELID_STEPS,
			proportionNote: true,
			form: 'eyes'
		},
		{
			slug: 'lid-thickness',
			title: 'Thickness of the lids',
			caption:
				'The lids have a thickness. Take it from the ball itself. Split the radius of the ball into four equal parts, and carry the line on by one part more. That last part is the thickness of the lids. Put the compass on the middle of the ball, open it to the end of the line and draw a bigger ball. Then draw both lid curves again on the bigger ball: every point moves one part straight out from the middle. Shade the strip between the two curves. This is exact in the flat view; with a lens the Stage hides the ruler.',
			onPaper:
				'In the flat view, split the radius of the ball into four and go one part further. Draw a bigger ball there, draw both curves again on it, and shade the strip between.',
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
				'Rule the brow rule at the first mark on the eye heights line. As a straight line it is parallel to the ear-to-ear axis; the Stage bends it round the face, unless you set Face chords to Straight in the Layers tab. The start: from the inner corner go straight up to the height of the brow rule, then straight forward to the face. The peak: halve the way from behind the pupil to the outer corner. From there go up to the height of the brow line, then forward. The lines up are parallel to the up-down axis, the lines forward to the radius to F. The tail: rule a line from the wing of the nose past the outer corner mark of the eye rule, until it is as high as the brow rule. This line is parallel to nothing. Join the three marks with one arch.',
			onPaper:
				'In the flat view, mark the start over the inner corner, the peak at the brow line and the tail on the line from the wing. Join them with one arch.',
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
			proportionNote: true,
			form: 'brows'
		},
		{
			slug: 'nose',
			title: 'Nose',
			caption:
				'Build the nose as a wedge. The root is on the line down from F, level with the eyes. The base is on the same line, level with the nose base rule. The wings are your marks on that rule. The tip is straight in front of the base, a quarter of R, {nose-out}. To find it, rule a line from the up-down axis to the base, parallel to the radius to F and as long. Split it into four and carry it on by one part: there is the tip. Join wing to wing, parallel to the ear-to-ear axis. Then join root to tip, root to each wing and tip to each wing. These lines are parallel to nothing. The underside is flat. A real nose is rounder; soften the wedge later.',
			onPaper:
				'In the flat view, mark the root, the base, the wings and the tip, then join them with straight lines.',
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
			proportionNote: true,
			form: 'nose'
		},
		{
			slug: 'nose-shape',
			title: 'Shape the nose',
			caption:
				'Turn the wedge into a nose. Draw a ball for the tip: it fits between the base and the tip, and sits on the underside. Draw a ball half as big in each wing; it reaches out to the wing mark. Draw soft curves over them. First one line down the middle, from the root to the front of the tip: it gives the nose its shape from the side. From the front keep it very light; there is no edge. Next one on each side of the bridge: there the front turns into the side, so shade beyond it. Go round under the tip and round the outer side of each wing. Put a nostril in the underside between the tip and each wing. Rub out the wedge and the balls. This is one simple nose, not a rule: real noses differ, so look at the person you draw.',
			onPaper:
				'Draw a ball for the tip and smaller ones for the wings. Draw the top line, the two sides, the tip and the wings. Add the nostrils, then rub out the wedge and the balls.',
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
				'Find the corners of the mouth first. On the straight half of the mouth rule they are the {mouth-corner} marks, and you carried them forward to the face. Join the two corners with a straight line through the head. It is parallel to the ear-to-ear axis, and the middle plane cuts it into two equal halves. Mark the middle: on each side of it lies a bar of {mouth-half}, measured on this head. Turn the head: in the flat view the two halves of this straight line stay equal on paper. The mouth itself will bend round the front of the face, so there the far half looks shorter.',
			onPaper:
				'In the flat view, mark both corners and join them with a light straight line. Mark its middle.',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, 'mouth-rule']),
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
				'The mouth is not flat. The teeth stand in a curve, like the front of a barrel, and the lips lie over them. So the middle of the mouth is further forward than the corners. On this head it comes forward half as far as the nose. Halve the straight line from the nose base to the tip. From the middle mark rule a line down, parallel to the up-down axis, to the height of the mouth: there is the front of the mouth. Now draw the bend: one curve from corner to corner through the front mark. The corners stay back on the face. Turn the head to the side: the mouth stands out under the nose, then the face goes back in above the chin. On real people it stands out more or less.',
			onPaper:
				'Halve the length of the nose, rule down from the middle to the height of the mouth, and mark the front. Draw a curve from corner to corner through it.',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, 'mouth-chord']),
				...shownAs('faint', ['nose-base', 'nose-tip', ...bothSides('pupil')]),
				...shownAs('bold', MOUTH_DEPTH_STEPS.flat())
			},
			drawIn: MOUTH_DEPTH_STEPS,
			proportionNote: true,
			form: 'mouth-bend'
		},
		{
			slug: 'mouth',
			title: 'Mouth',
			caption:
				'Now the heights. The gap from the nose base to the chin has three equal parts; halve each, which makes six. Carry the gap forward, parallel to the radius to F, to the line down through the front of the mouth, so the marks lie at the lips and not behind them. Count from the top. The mouth is at the second mark. Draw a light curve round the mouth at the first mark and one at the third. Each keeps its height all the way round, so when you tip the head they bend on paper, and the lips still touch them. Now draw the line of the mouth along its bend. The upper lip rises to the first curve in two peaks with a dip between. The lower lip is one full curve down to the third. Real lips are thinner or fuller.',
			onPaper:
				'Rule the six parts down through the front of the mouth. Draw light curves round it at the first and third marks. Draw the line of the mouth, then both lips between the curves.',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, 'nose-out-half']),
				...shownAs('faint', ['mouth-bend', ...bothSides('pupil')]),
				...shownAs('bold', LIP_STEPS.flat())
			},
			drawIn: LIP_STEPS,
			proportionNote: true,
			form: 'mouth'
		},
		{
			slug: 'ears',
			title: 'Ears',
			caption:
				'Each ear is as high as the gap from the brow line to the nose base. Its front edge is on the up-down line of the side slice, its back edge stands out from the head. Work on the side nearer to you. Halve the way from the slice centre to the ear point, S to E or S′ to E′. Halve the way from the slice centre to the back of the slice. From the first mark go back, parallel to the radius to F. From the second go out, parallel to the ear-to-ear axis. They meet at the back corner. Rule a line down from it, parallel to the up-down axis, to the height of the nose base. Draw the ear between the two edges: round at the top, narrow at the lobe, open at the front. Add the rim. Copy it across. Real ears differ.',
			onPaper:
				'In a level side view, tip the head a little first. Find the back corner from the two halves and rule the back line down. Draw the ear, then the rim.',
			show: {
				...ruledShown,
				...shownAs('normal', [...FACE, ...LIPS]),
				...shownAs('faint', bothSides('pupil')),
				...shownAs('bold', EAR_STEPS.flat())
			},
			drawIn: EAR_STEPS,
			nearOnly: bothSides('ear-corner'),
			proportionNote: true,
			form: 'ears'
		},
		{
			slug: 'ear-inside',
			title: 'Inside the ear',
			caption:
				'Zoom in and fill the ear. Split its height on the front edge into three equal parts and halve each, which makes six. Count the marks from the top. Inside the rim runs a ridge shaped like a Y. Start it at the fourth mark and go up beside the back edge. At the second mark it splits: a wide arm goes on up under the rim, a thin arm goes forward. In front of the ridge is the bowl, the deepest place. The rim starts inside the bowl, near the third mark, so draw a short line there. From the third mark down a small flap stands at the front edge, over the bowl. Below the fourth mark is the lobe, soft and plain. Shade the bowl darkest. Copy it across. No two ears are alike, so look at the one you draw.',
			onPaper:
				'Mark six equal parts down the front edge. Draw the Y ridge, the start of the rim and the flap, then shade the bowl.',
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
				'Last, draw the outline: the edge where the head turns away from you. Go round the skull, down past the ear, along the jaw to the chin and up the other side of the face. When the head is turned a little less than halfway to the side and not tipped much, that far side stands out a little at the cheekbone, then goes in towards the chin. Where the nose, a lip or an ear stands in front of something, draw its edge too. The outline is not a line on the head. Turn the head and it moves, so draw it for the view you have. Press harder here than on the lines of the construction, then rub those out. What is left is a head.',
			onPaper:
				'Draw one firm line round the head, then the edges of the nose, lips and ears that stand in front. Rub out the construction lines.',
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
	'nose-to-chin',
	'mouth-rule'
];
const SIMPLE_EYE_STEPS = [
	'eye-half',
	'eye-chord',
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
	'nose-out-half',
	'lip-heights',
	'mouth-front',
	...LIPS
];
const SIMPLE_EAR_STEPS = [
	'ear-wide',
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

const SIMPLE: LessonData = {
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
				'The sides of the head are flat. Three quarters of the way from the middle to the nearer ear point is the slice centre, S or S′. In the flat view the major axis (the long one) runs through it, parallel on the paper to the square line, about two thirds of R each way. The minor axis (the short one) lies on the ear-to-ear axis; the more that side faces you, the longer it is. Draw both ellipses.',
			onPaper:
				'In the flat view, mark the slice centre three quarters of the way to the ear point. Draw the long axis, two thirds of R each way, and the short axis. Draw both ellipses.',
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
				'Draw two straight lines through each slice centre: one parallel to the up-down axis, one parallel to the radius to F. The upright one ends at the hairline and at the nose base. The brow line is halfway. One more equal gap down is the chin. Beside the head draw the proportion line, parallel to the up-down axis, with a tick at each height. The three bars down to the chin are equal.',
			onPaper:
				'Draw the two lines through S and S′. Beside the head draw the proportion line, tick the hairline, the brow and the nose base, then one more equal gap to the chin.',
			show: {
				...simpleSliced,
				...shownAs('normal', SLICE_CENTRES),
				...shownAs('bold', SIMPLE_HEIGHT_STEPS.flat())
			},
			drawIn: SIMPLE_HEIGHT_STEPS,
			proportionNote: true,
			form: 'sliced'
		},
		{
			slug: 'jaw',
			title: 'Jaw and chin',
			caption:
				'Go straight down from F, parallel to the up-down axis, to the height of the chin: the chin point, C. The chin reaches a quarter of R to each side; the bars marked ¼ R are equal. From the nearer slice centre go straight down to the bottom of the flat side and half as far again. A quarter of the way in to the up-down axis is the jaw corner, J or J′. Join side, corner and chin.',
			onPaper:
				'Mark C under F and the two ends of the chin. Mark both jaw corners by eye. On each side join flat side, jaw corner and chin with straight lines.',
			show: {
				...simpleSliced,
				...shownAs('normal', ['face-point', ...SLICE_CENTRES, 'proportion-line', 'tick-chin']),
				...shownAs('bold', SIMPLE_JAW_STEPS.flat())
			},
			drawIn: SIMPLE_JAW_STEPS,
			proportionNote: true,
			form: 'jaw'
		},
		{
			slug: 'jaw-side',
			title: 'Side of the jaw',
			caption:
				'Show where the front of the face turns to the side. The line through the slice centre, parallel to the radius to F, ends at the front edge of the flat side. From that end rule a straight line to the end of the chin. Shade the jaw below it lightly. Rule a second line from halfway down that edge. Move its start halfway down the rest of the edge and shade below it darker. Then blend.',
			onPaper:
				'Rule both lines. Shade lightly below the first and darker below the second, then blend. Do the same on the other side. Every face differs, so look at your model.',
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
				'The flat side has a hard edge and the chin has hard corners. Cut them off with short straight lines, then round the cuts. Now the cheekbone. Halve the line from the nearer slice centre down to the bottom of the flat side. From its middle go forward round the face, at the same height, to the front of the rounded edge: the cheek point, K. The cheekbone stands out most there, as a low, smooth hill. Copy it across.',
			onPaper:
				'Soften the edge of the flat side and the corners of the chin. Mark K at the front of the soft edge, halfway between brow line and nose base. Copy it across.',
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
				'Draw three light rules round the face. The eyes sit halfway from the top of the ball to the chin: the bars marked ½ are equal. The nose base has its tick already. The mouth sits a third of the way from there to the chin, at the first mark. Each rule stands for a straight line through the head, parallel to the ear-to-ear axis. To see those lines, set Face chords to Straight in the Layers tab.',
			onPaper:
				'Mark the three heights by eye, then draw a light curve round the face at each: the eyes, the nose base and the mouth.',
			show: {
				...simpleSkin,
				...shownAs('normal', ['proportion-line', 'tick-nose', 'tick-chin']),
				...shownAs('bold', SIMPLE_RULE_STEPS.flat())
			},
			drawIn: SIMPLE_RULE_STEPS,
			proportionNote: true,
			form: FACE_FORM
		},
		{
			slug: 'eyes',
			title: 'Eyes',
			caption:
				'Rule a straight line inside the head, level with the eyes and parallel to the ear-to-ear axis, a little behind the front of the face. On each side it ends as far out as the third mark from the middle on the straight half of the eye rule. Its three equal parts are an eye, the gap and an eye. Draw a ball in each eye part, in a soft hollow. Bend two lids round the ball, with double edges.',
			onPaper:
				'Rule the line inside the head and divide it into three. Draw a ball in each outer part and a hollow round it. Draw the lids round the ball, then the pupil at its front.',
			show: {
				...simpleRuled,
				'eye-rule': 'normal',
				...shownAs('faint', [...bothSides('inner-corner'), ...bothSides('outer-corner')]),
				...shownAs('bold', SIMPLE_EYE_STEPS.flat())
			},
			drawIn: SIMPLE_EYE_STEPS,
			proportionNote: true,
			form: 'lids'
		},
		{
			slug: 'brows',
			title: 'Brows',
			caption:
				'Each brow is one soft arch on the ridge above the eye. Mark three places by eye. The start is above the inner corner of the eye, a little lower than the brow line. The peak is as high as the brow line, above the outer half of the eye. The tail is as low as the start, a little further out than the outer corner. Join the three with one arch.',
			onPaper:
				'Mark the start, the peak and the tail over each eye, then join them with one soft arch.',
			show: {
				...simpleLids,
				...shownAs('normal', [...bothSides('inner-corner'), ...bothSides('outer-corner')]),
				...shownAs('bold', SIMPLE_BROW_STEPS.flat())
			},
			drawIn: SIMPLE_BROW_STEPS,
			proportionNote: true,
			form: 'brows'
		},
		{
			slug: 'nose',
			title: 'Nose',
			caption:
				'Start with a wedge. The root is on the line down from F, level with the eyes. The base is below it, on the nose base rule. The tip is a quarter of R in front of the base; the bars marked ¼ R are equal. The wings are on the rule, as far out as the inner corners of the eyes. Join them. Then round the wedge: three balls, soft lines and two nostrils.',
			onPaper:
				'Mark root, base, tip and wings and join them lightly. Draw a ball for the tip and one half as big in each wing. Draw soft lines and nostrils. Rub out the wedge and balls.',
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
			proportionNote: true,
			form: 'nose-shape'
		},
		{
			slug: 'mouth',
			title: 'Mouth',
			caption:
				'Mark the corners on the mouth rule, a little further out than the wings of the nose. The mouth bends forward round the teeth. Halve the line from the nose base to the tip and go straight down from its middle, parallel to the up-down axis, to the height of the chin. Split this line into six equal parts. The upper lip reaches the first mark, the front of the mouth the second, the lower lip the third.',
			onPaper:
				'Mark both corners and the front, and draw the line of the mouth through them. Give the upper lip two peaks with a dip between, the lower lip one full curve.',
			show: {
				...simpleFace,
				...shownAs('normal', ['mouth-rule', 'nose-tip']),
				...shownAs('faint', ['nose-base', ...bothSides('wing')]),
				...shownAs('bold', SIMPLE_MOUTH_STEPS.flat())
			},
			drawIn: SIMPLE_MOUTH_STEPS,
			proportionNote: true,
			form: 'mouth'
		},
		{
			slug: 'ears',
			title: 'Ears',
			caption:
				'Each ear is as high as the gap from the brow line to the nose base. Its front edge is on the line down from the slice centre. From the slice centre go back, parallel to the radius to F, to the edge of the flat side. The ear reaches to the middle of that line and stands out a little. Draw it round at the top, narrow at the lobe, then add the rim and the parts inside.',
			onPaper:
				'Draw the ear between the brow line and the nose base, then the rim. Inside draw a ridge like a Y and a flap at the front, and shade the bowl. Copy it across.',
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
				...shownAs('bold', SIMPLE_EAR_STEPS.flat())
			},
			drawIn: SIMPLE_EAR_STEPS,
			proportionNote: true,
			form: 'ears-inside'
		},
		{
			slug: 'outline',
			title: 'Outline',
			caption:
				'Last, draw the outline: the edge where the head turns away from you. Go round the skull, down past the ear, along the jaw to the chin and up the other side of the face. Where the nose, a lip or an ear stands in front of something, draw its edge too. The outline moves when the head turns, so draw it for the view you have. Then rub out the construction. What is left is a head.',
			onPaper:
				'Draw one firm line round the head, then the edges of the nose, lips and ears that stand in front. Rub out the construction lines.',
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

export function resolveHead(): ResolvedGuide {
	const all = records();
	const full = resolveLesson(CONSTRUCTION, all);
	const last = full.steps.at(-1)!;
	const named = all.points.map(({ id }) => id).filter((id) => id in ruledShown);
	const free = Object.fromEntries(
		Object.entries({ ...last.show, ...shownAs('normal', named) })
			.filter(
				([id]) =>
					!isEllipseHelper(id) &&
					!WEDGE.includes(id) &&
					!all.lines.find((line) => line.id === id)?.helper
			)
			.map(([id, show]) => [id, show === 'bold' ? 'normal' : show])
	);
	// the Free view offers them in this order
	return {
		lessons: [resolveLesson(SIMPLE, all), full],
		free: view(free, last.form, all),
		records: all
	};
}

export const HEAD_MODEL: GuideModel = { settings: [], resolve: resolveHead };
