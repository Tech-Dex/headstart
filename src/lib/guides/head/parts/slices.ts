import type { Head } from '#lib/guides/head/field.ts';
import {
	levelCircle,
	LEVEL_RADIUS,
	SLICE_OUT,
	SLICE_RADIUS,
	sliceCircle
} from '#lib/guides/head/form/ball.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import type { Line, NumberRecord, Point, StandardMark, Vec3 } from '#lib/guides/lesson.ts';
import { R, CENTRE, inR } from './marks.ts';
import { AXIS_OUT, EAR_POINT } from './opening.ts';

export const SLICE_CENTRE: Vec3 = [SLICE_OUT, 0, 0];

const FAR_SLICE_CENTRE: Vec3 = [-SLICE_OUT, 0, 0];

export const RULE_X = 1.2 * R;

const GAP_X = 1.26 * R;

export function sliceLines(): Line[] {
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
		why: 'The nose base ring copied straight down to the height of the chin. The standard place of the chin is as far below the nose base as the nose base is below the brow line. The jaw comes later.',
		centre: 'on the up-down axis carried on down'
	}
] as const;

const ringLines = ({ LEVELS }: Head): Line[] =>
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

const EQUAL_GAPS =
	'The two gaps from the hairline to the nose base are equal, and so is the standard gap from there to the chin.';

function gapLines({ LEVELS }: Head): Line[] {
	const gaps = [
		[
			'hairline',
			'top of the ball',
			'hairline',
			'--line-hair',
			R,
			LEVELS.hairline,
			'What is left of R above the hairline.'
		],
		['brow', 'hairline', 'brow', '--line-brow', LEVELS.hairline, 0, EQUAL_GAPS],
		['nose', 'brow', 'nose base', '--line-nose', 0, LEVELS.nose, EQUAL_GAPS],
		[
			'chin',
			'nose base',
			'chin',
			'--line-jaw',
			LEVELS.nose,
			LEVELS.chin,
			'The standard gap is as long as the two above it.'
		]
	] as const;
	return gaps.map(([name, from, to, colour, high, low, note]) => ({
		id: `gap-${name}`,
		label: `Gap from ${from} to ${to}`,
		colour,
		kind: 'straight',
		family: 'up-down',
		beside: true,
		tag: inR(high - low),
		// clear of the Mouth tick, a third of the way down
		...(name === 'chin' && { tagAt: 1 / 3 }),
		points: [
			[GAP_X, low, 0],
			[GAP_X, high, 0]
		],
		why: `From the ${from} to the ${to}: ${inR(high - low)}. ${note}`
	}));
}

const LEVEL_WHY =
	'The height of this level on the proportion line. The bar beside it is the gap to the tick above.';

function tickPoints({ LEVELS }: Head): Point[] {
	const ticks = [
		[
			'top',
			'Top',
			'Top of the ball',
			R,
			['proportion-line'],
			'Where the proportion line starts, as high as the top of the ball.'
		],
		[
			'hairline',
			'Hairline',
			'Tops of the side slices',
			LEVELS.hairline,
			['hairline', 'gap-hairline'],
			LEVEL_WHY
		],
		['brow', 'Brow', 'Height of F', 0, ['brow-line', 'gap-brow'], LEVEL_WHY],
		[
			'nose',
			'Nose base',
			'Bottoms of the side slices',
			LEVELS.nose,
			['nose-level', 'gap-nose'],
			LEVEL_WHY
		],
		[
			'chin',
			'Chin',
			'Lowest place of the chin',
			LEVELS.chin,
			['chin-level', 'gap-chin'],
			'The height of the chin on the proportion line. Its standard place is one more gap below the nose base, as long as the gap from the brow line to the nose base.',
			'below'
		]
	] as const;
	return ticks.map(([name, label, full, y, lines, why, labelAt]) => ({
		id: `tick-${name}`,
		label,
		name: full,
		why,
		at: [RULE_X, y, 0],
		lines,
		// under the end of the ruler there is room for how far it moved
		labelAt,
		tickOn: 'proportion-line'
	}));
}

export const SLICE_AXES: readonly Line[] = [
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
	}
];

export const levelLines = (head: Head): Line[] => [
	{
		id: 'up-down-drop',
		label: 'Up-down axis, carried on down',
		colour: '--line-axes',
		kind: 'straight',
		family: 'up-down',
		points: [
			[0, -AXIS_OUT, 0],
			[0, head.LEVELS.chin, 0]
		],
		why: 'The up-down axis, made longer down to the height of the chin. The middle of the chin ring sits at its end.'
	},
	...ringLines(head),
	{
		id: 'proportion-line',
		label: 'Proportion line',
		colour: '--line-ink',
		kind: 'straight',
		family: 'up-down',
		beside: true,
		points: [
			[RULE_X, head.LEVELS.chin, 0],
			[RULE_X, R, 0]
		],
		why: 'A ruler beside the head, from the top of the ball to the chin. Each tick is at the height of a level.'
	},
	...gapLines(head)
];

export const chinStandard = ({ LEVELS }: Head): StandardMark => ({
	id: 'chin',
	name: 'Chin',
	points: ['tick-chin'],
	at: [RULE_X, 2 * LEVELS.nose, 0],
	level: [1, 0, 0]
});

export const slicePoints = (head: Head): Point[] => [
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
	...tickPoints(head)
];

export function sliceNumbers({ fieldOf, LEVELS }: Head): NumberRecord[] {
	// just under the flat side, because on it the field is zero all the way to the edge
	const sliceReach = (direction: Vec3) =>
		surfaceDistance(fieldOf('sliced'), [SLICE_OUT - 0.001, 0, 0], direction);
	return [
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
		}
	];
}

export const SLICE_CENTRES = ['slice-centre', 'far-slice-centre'];

// both sides together: which one is nearer, with its axes drawn, depends on the pose
export const SLICE_OUTLINES = [
	['side-slice', 'far-side-slice'],
	['slice-up-down', 'far-slice-up-down'],
	['slice-front-back', 'far-slice-front-back']
];

export const CENTRE_STEPS = ['ear-quarters', SLICE_CENTRES];

export const LONG_AXIS_STEPS = ['radius-thirds', 'carry-r', 'slice-major'];

export const SHORT_AXIS_STEPS = ['h', 'carry-h', 'slice-minor'];

export const LEVEL_STEPS = [
	'up-down-drop',
	...RINGS.flatMap(({ name, id }) => [[`${name}-major`, `${name}-minor`], id]),
	'proportion-line',
	'tick-top',
	['tick-hairline', 'gap-hairline'],
	['tick-brow', 'gap-brow'],
	['tick-nose', 'gap-nose'],
	['tick-chin', 'gap-chin']
];
