import {
	formatNumber,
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
	type Show,
	type ShowMap,
	type Vec3
} from '#lib/guides/lesson.ts';
import {
	BALL_RADIUS,
	browCircle,
	fieldOf,
	JAW,
	levelCircle,
	LEVEL_RADIUS,
	LEVELS,
	middleCircle,
	reachOf,
	SLICE_OUT,
	SLICE_RADIUS,
	sliceCircle,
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
const EYE_LEVEL = (R + LEVELS.chin) / 2;
const MOUTH_LEVEL = LEVELS.nose + (LEVELS.chin - LEVELS.nose) / 3;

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

function boxEdges(form: string): Line[] {
	const at = ([x, y, z]: Corner): Vec3 => [
		x * reachOf(form, 0, x),
		y * reachOf(form, 1, y),
		z * reachOf(form, 2, z)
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

// a chord through the up-down axis, and the level curve round the front of the face between its ends
function faceRule(rule: Rule, why: string): Line {
	const { y, colour, label } = RULES[rule];
	const half = halfWidth(y);
	return {
		id: `${rule}-rule`,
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
			const reach = surfaceDistance(jawField, [0, y, 0], out);
			return [(reach + LIFT) * out[0], y, (reach + LIFT) * out[2]];
		}),
		why
	};
}

const RULES = {
	eye: { y: EYE_LEVEL, colour: '--line-eyes', label: 'Eye rule' },
	nose: { y: LEVELS.nose, colour: '--line-nose', label: 'Nose base rule' },
	mouth: { y: MOUTH_LEVEL, colour: '--line-ink', label: 'Mouth rule' }
} as const;
type Rule = keyof typeof RULES;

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
		percent: 45,
		why: 'Between the inner corner of the eye and the pupil.'
	}
];

const dotPlace = ({ rule, percent }: (typeof DOTS)[number], side: Sign) => {
	const { y } = RULES[rule];
	const x = (side * percent * halfWidth(y)) / 100;
	return {
		at: [x, y, 0] as Vec3,
		wrap: [x, y, surfaceDistance(jawField, [x, y, 0], [0, 0, 1])] as Vec3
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
			'eye',
			'The height of the eyes, halfway from the top of the ball to the chin. It ends on the up-down lines through S and S′.'
		),
		faceRule('nose', 'The height of the nose base. It ends at the bottoms of the side slices.'),
		faceRule(
			'mouth',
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
		...ruleLines(),
		...measureLines(),
		...boxEdges('ball'),
		...boxEdges('sliced'),
		...boxEdges('jaw')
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
		...dotPoints()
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
		...dotNumbers()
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

const isEllipseHelper = (id: string) => /-(ends|major|minor)$|^square-line$/.test(id);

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
		},
		{
			slug: 'slice-centre',
			title: 'Slice centre and long axis',
			caption:
				'The sides of the head are flatter than the ball, so you will cut a flat side off each side. First find where. Split the ear-to-ear axis, from the middle to the ear point nearer to you, into four equal parts. The third mark, {slice-out} out, is the slice centre: S on the side of E, S′ on the side of E′. Mark the other one just as far out. On paper do all this in the flat view: with a lens the equal parts and the two sides look unequal, and the long axis moves. The cut will leave a circle, seen as an ellipse. Find its major axis (the long one). R is the upper half of the square line, the major axis that gave you the centre line and the middle plane. Split R into three equal parts. Through the nearer slice centre rule a line parallel to R, so at a right angle on the paper to the ear-to-ear axis. From the second mark from the middle on R go across, parallel to the ear-to-ear axis: where you meet the new line, the major axis ends, {slice-radius} from the slice centre, about two parts of R. Make it as long the other way. The bars marked ⅔ R are the same length; with a lens the Stage hides them and the dashed line.',
			onPaper:
				'In the flat view, mark the slice centre three quarters of the way from the middle to the nearer ear point. Rule a line through it, parallel to the square line. Carry two thirds of R (the upper half of the square line) across to it and mark that length each way. In a level side view the ear-to-ear axis is only a dot: turn the head a little first.',
			show: { ...axesDrawn, 'square-line': 'normal', ...shownAs('bold', LONG_AXIS_STEPS.flat()) },
			drawIn: LONG_AXIS_STEPS,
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
			form: 'sliced'
		},
		{
			slug: 'jaw-near-side',
			title: 'Jaw and chin, near side',
			caption:
				'Now pull the jaw and chin down from the ball. The proportions are a guide for learning; real people differ. First the chin point, C. From F draw a straight line down, parallel to the up-down axis. From the middle of the chin ring draw a line forward, parallel to the radius to F. They meet at C. Next the jaw corner on the side nearer to you: J on the side of S, J′ on the side of S′. From the nearer slice centre go straight down, parallel to the up-down axis, {jaw-down}: split the way to the bottom of the slice into two equal parts and add one more. That height is halfway between the nose base and the chin. From the end rule a line in to the up-down axis, parallel to the ear-to-ear axis, and split it into four equal parts. The first mark in is the jaw corner. Then the width of the chin: a quarter of R, {chin-half}, from C towards the nearer side. Take it from the ear-to-ear axis: the first of the four parts from the middle to the ear point. Carry it forward beside the radius to F, then down beside the line from F. The bars marked ¼ R are the same length on the head. Last, draw the jaw line: from the bottom of the slice to the jaw corner, then to the end of the chin. On paper measure in the flat view: with a lens equal parts look unequal.',
			onPaper:
				'In the flat view, find C. From the nearer slice centre drop a line one and a half times as long as the way to the bottom of the slice. From its end rule a line to the up-down axis, split it into four and mark the jaw corner one part in. Copy a quarter of the way from the middle to the ear point beside C, then join the bottom of the slice, the jaw corner and the end of the chin.',
			show: {
				...jawShown,
				'ear-quarters': 'normal',
				...shownAs('bold', NEAR_JAW_STEPS.flat())
			},
			drawIn: NEAR_JAW_STEPS,
			nearOnly: JAW_SIDES.flat(),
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
			form: 'jaw'
		},
		{
			slug: 'face-rules',
			title: 'Face rules',
			caption:
				'Rule the face before you draw any feature. The eyes sit halfway from the top of the ball to the chin: split the up-down axis into the two equal halves marked ½. The eye rule runs through the place where they meet; the bars beside the head show the same two halves. The nose base has its height already. The mouth sits a third of the way from the nose base to the chin. At each height draw a rule from one side of the head to the other. The eye rule ends on the up-down lines through S and S′, the nose base rule at the bottoms of the side slices, the mouth rule on the jaw lines. Now mark dots out from the middle of each rule. Each number says how far the dot is from the middle of the rule towards its end, measured on the straight rule through the head, not round the curve. The count starts at the up-down axis. The Stage draws the straight half on the side nearer to you. From each mark on it go forward, parallel to the radius to F, to the curve: there is the dot. The other side is the same. Eye rule: pupil {eye-pupil}, inner corner {eye-inner}, outer corner {eye-outer}. Nose base rule: wing of the nose {nose-wing}. Mouth rule: corner of the mouth {mouth-corner}. Set Face chords to Straight in the Layers tab to see the whole straight rules, all parallel to the ear-to-ear axis. These proportions are a guide for learning; real people differ.',
			onPaper:
				'In the flat view, rule straight lines for the eyes, the nose base and the mouth, and draw the curve of each round the face. Mark the parts out from the middle of each straight line, then go forward from each mark, parallel to the radius to F, to the curve. Seen straight from the front, the mark and the dot are the same place.',
			show: {
				...jawShown,
				...shownAs('normal', ['face-drop', 'chin-point', 'chin-edge', ...JAW_SIDES.flat()]),
				...shownAs('faint', ['jaw-corners']),
				...shownAs('bold', RULE_STEPS.flat())
			},
			drawIn: RULE_STEPS,
			form: 'jaw'
		}
	]
};

export function resolveHead(): ResolvedGuide {
	const all = records();
	const lesson = resolveLesson(CONSTRUCTION, all);
	const last = lesson.steps.at(-1)!;
	const free = Object.fromEntries(
		Object.entries(last.show)
			.filter(([id]) => !isEllipseHelper(id) && !all.lines.find((line) => line.id === id)?.helper)
			.map(([id, show]) => [id, show === 'bold' ? 'normal' : show])
	);
	return { lessons: [lesson], free: view(free, last.form, all), records: all };
}

export const HEAD_MODEL: GuideModel = { settings: [], resolve: resolveHead };
