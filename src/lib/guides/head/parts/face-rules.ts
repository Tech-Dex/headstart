import { FACE_FORM, headOf, type Head } from '#lib/guides/head/field.ts';
import { EYE_LEVEL } from '#lib/guides/head/form/ball.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import {
	kept,
	type Line,
	type NumberRecord,
	type Point,
	type StandardMark,
	type Vec3
} from '#lib/guides/lesson.ts';
import { halfWidth, standardChin } from './jaw.ts';
import { R, type Sign, LIFT, FORWARD, bothSides, standardMark } from './marks.ts';
import { RULE_X } from './slices.ts';

const HALF_X = 1.12 * R;

const RULE_PIECES = 48;

// a chord through the up-down axis, and the level curve round the front of the face between its ends
export function faceRule(
	head: Head,
	id: string,
	{ y, colour, label }: Pick<Line, 'colour' | 'label'> & { y: number },
	why: string,
	form = FACE_FORM
): Line {
	const half = halfWidth(head, y);
	return kept({
		id,
		label,
		colour,
		kind: 'straight',
		family: 'left-right',
		points: [
			[-half, y, 0],
			[half, y, 0]
		],
		get wrap() {
			return Array.from({ length: RULE_PIECES + 1 }, (_, i): Vec3 => {
				const a = (i / RULE_PIECES) * Math.PI;
				const out: Vec3 = [-Math.cos(a), 0, Math.sin(a)];
				const reach = surfaceDistance(head.fieldOf(form), [0, y, 0], out);
				return [(reach + LIFT) * out[0], y, (reach + LIFT) * out[2]];
			});
		},
		why
	});
}

export const DOTS: readonly {
	id: string;
	name: string;
	rule: Rule;
	// the drawing rule, as a share of the straight half of its line
	percent: number;
	out: (head: Head) => number;
	why: string;
}[] = [
	{
		id: 'eye-inner',
		name: 'Inner corner of the eye',
		rule: 'eye',
		percent: 25,
		out: ({ EYE }) => EYE.centre[0] - EYE.radius,
		why: 'Its standard place is half as far out as that of the pupil, so that the gap between the eyes is as wide as one eye.'
	},
	{
		id: 'eye-pupil',
		name: 'Pupil',
		rule: 'eye',
		percent: 50,
		out: ({ EYE }) => EYE.centre[0],
		why: 'Its standard place is halfway from the middle of the eye rule to its end.'
	},
	{
		id: 'eye-outer',
		name: 'Outer corner of the eye',
		rule: 'eye',
		percent: 75,
		out: ({ EYE }) => EYE.centre[0] + EYE.radius,
		why: 'As far outside the pupil as the inner corner is inside it.'
	},
	{
		id: 'nose-wing',
		name: 'Wing of the nose',
		rule: 'nose',
		percent: 25,
		out: ({ NOSE }) => NOSE.wing[0],
		why: 'Its standard place is a quarter of the way from the middle of the rule to its end, as far out as that of the inner corner of the eye.'
	},
	{
		id: 'mouth-corner',
		name: 'Corner of the mouth',
		rule: 'mouth',
		percent: 45,
		out: ({ MOUTH }) => MOUTH.half,
		why: 'Its standard place is 45% of the way from the middle of the rule to its end, between the inner corner of the eye and the pupil.'
	}
];

const RULES = {
	eye: { colour: '--line-eyes', label: 'Eye rule' },
	nose: { colour: '--line-nose', label: 'Nose base rule' },
	mouth: { colour: '--line-ink', label: 'Mouth rule' }
} as const;

type Rule = keyof typeof RULES;

const ruleLevel = ({ LEVELS, MOUTH_LEVEL }: Head, rule: Rule) =>
	({ eye: EYE_LEVEL, nose: LEVELS.nose, mouth: MOUTH_LEVEL })[rule];

function dotPlace(head: Head, { rule, out }: (typeof DOTS)[number], side: Sign) {
	const y = ruleLevel(head, rule);
	const x = side * out(head);
	return {
		at: [x, y, 0] as Vec3,
		wrap: [x, y, surfaceDistance(head.fieldOf(FACE_FORM), [x, y, 0], [0, 0, 1])] as Vec3
	};
}

const shareOut = (head: Head, { rule, out }: (typeof DOTS)[number]) =>
	(100 * out(head)) / halfWidth(head, ruleLevel(head, rule));

export const dotPercent = (head: Head, id: string) =>
	`${Math.round(
		shareOut(
			head,
			DOTS.find((dot) => dot.id === id)!
		)
	)}%`;

// the straight measure behind the wrapped rules, on the side facing the learner
function measureLines(head: Head): Line[] {
	const halves = (Object.keys(RULES) as Rule[]).map((rule): Line => {
		const { colour, label } = RULES[rule];
		const y = ruleLevel(head, rule);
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
				[halfWidth(head, y), y, 0]
			],
			why: `Half of the ${label.toLowerCase()} as a straight line, from the up-down axis to its end. The numbers on the dots are parts of this line${rule === 'mouth' ? '' : '; its marks are the quarters'}.`
		};
	});
	const forwards = DOTS.map((dot): Line => {
		const { at, wrap } = dotPlace(head, dot, 1);
		return {
			id: `${dot.id}-forward`,
			label: `${dot.name}, carried forward`,
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			helper: true,
			points: [at, wrap],
			why: 'From the mark on the straight rule forward to the curve round the face.'
		};
	});
	return [...halves, ...forwards];
}

function ruleLines(head: Head): Line[] {
	const { LEVELS } = head;
	const middle = (R + LEVELS.chin) / 2;
	return [
		faceRule(
			head,
			'eye-rule',
			{ ...RULES.eye, y: ruleLevel(head, 'eye') },
			'The height of the eyes. Their standard place is halfway from the top of the ball to the chin. The rule ends on the up-down lines through S and S′.'
		),
		faceRule(
			head,
			'nose-rule',
			{ ...RULES.nose, y: ruleLevel(head, 'nose') },
			'The height of the nose base. It ends at the bottoms of the side slices.'
		),
		faceRule(
			head,
			'mouth-rule',
			{ ...RULES.mouth, y: ruleLevel(head, 'mouth') },
			'The height of the mouth, a third of the way from the nose base to the chin. It ends on the jaw lines.'
		),
		...(
			[
				['half-upper', 'Upper half of the head', middle, R],
				['half-lower', 'Lower half of the head', LEVELS.chin, middle]
			] as const
		).map(([id, label, low, high]): Line => ({
			id,
			label,
			colour: '--line-eyes',
			kind: 'straight',
			family: 'up-down',
			beside: true,
			tag: '½',
			tagLeft: true,
			points: [
				[HALF_X, low, 0],
				[HALF_X, high, 0]
			],
			why: 'One of two equal bars from the top of the ball to the chin. The standard place of the eyes is where they meet.'
		})),
		...(
			[
				['head-upper', 'Upper half, on the head', middle, R],
				['head-lower', 'Lower half, on the head', LEVELS.chin, middle]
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
			why: 'One of two equal halves of the up-down axis, from the top of the ball to the middle of the chin ring. The standard height of the eyes is where they meet.'
		})),
		{
			id: 'nose-to-chin',
			label: 'Nose base to chin, in three',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			parts: 3,
			points: [[0, LEVELS.nose, R], standardChin(head)],
			why: 'The gap from the nose base to the chin, in three equal parts. The mouth sits at the first mark down.'
		},
		{
			id: 'mouth-thirds',
			label: 'Nose base to chin beside the head, in three',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			beside: true,
			parts: 3,
			points: [
				[RULE_X, LEVELS.nose, 0],
				[RULE_X, LEVELS.chin, 0]
			],
			why: 'The part of the proportion line from the nose base to the chin, in three equal parts. The mouth sits at the first mark down.'
		}
	];
}

export const faceRuleLines = (head: Head): Line[] => [...ruleLines(head), ...measureLines(head)];

export const dotPoints = (head: Head): Point[] =>
	DOTS.flatMap((dot) =>
		([1, -1] as const).map((side): Point => ({
			id: side === 1 ? dot.id : `far-${dot.id}`,
			label: dotPercent(head, dot.id),
			name: `${dot.name}, on the side of ${side === 1 ? 'E' : 'E′'}`,
			why: dot.why,
			...dotPlace(head, dot, side),
			labelNear: true,
			...((dot.rule === 'mouth' || dot.id === 'eye-pupil') && { labelAt: 'below' as const }),
			lines: [`${dot.rule}-rule`, `${dot.rule}-half`]
		}))
	);

// each states a drawing rule, so it is the same on every head
export const DOT_NUMBERS: readonly NumberRecord[] = DOTS.map((dot) => ({
	id: dot.id,
	value: dot.percent,
	unit: '%',
	ref: `${dot.rule}-half`,
	...(dot.id === 'eye-pupil'
		? { source: 'loomis' }
		: { source: 'measured', measure: () => shareOut(headOf(NEUTRAL), dot) })
}));

export const EYES_TICK: Point = {
	id: 'tick-eyes',
	label: 'Eyes',
	name: 'Height of the eyes',
	why: 'The height of the eyes on the proportion line. Their standard place is halfway from the top of the ball to the chin, where the two equal green bars meet.',
	at: [RULE_X, EYE_LEVEL, 0],
	lines: ['eye-rule', 'half-upper', 'half-lower', 'head-upper', 'head-lower'],
	tickOn: 'proportion-line',
	tickFrom: HALF_X - 0.06 * R
};

export const mouthHeightPoints = ({ MOUTH_LEVEL }: Head): Point[] => [
	{
		id: 'tick-mouth',
		label: 'Mouth',
		name: 'Height of the mouth',
		why: 'The height of the mouth on the proportion line: a third of the way from the nose base to the chin.',
		at: [RULE_X, MOUTH_LEVEL, 0],
		lines: ['mouth-rule', 'mouth-thirds', 'nose-to-chin'],
		tickOn: 'proportion-line'
	},
	// the mouth rule covers the first mark of the line in three, so that one gets a dot
	{
		id: 'mouth-mark',
		label: '⅓',
		name: 'First of three equal parts from the nose base to the chin',
		why: 'A third of the way from the nose base to the chin. The mouth rule runs through it.',
		at: [0, MOUTH_LEVEL, R],
		faces: FORWARD,
		lines: ['nose-to-chin', 'mouth-rule']
	}
];

export function faceStandards(head: Head): StandardMark[] {
	const onRule = (id: string, name?: string): StandardMark => {
		const dot = DOTS.find((each) => each.id === id)!;
		const y = ruleLevel(head, dot.rule);
		return standardMark(id, name ?? dot.name, [(dot.percent / 100) * halfWidth(head, y), y, 0]);
	};
	return [
		{
			id: 'eyes',
			name: 'Eyes',
			points: [EYES_TICK.id],
			at: [RULE_X, (R + head.LEVELS.chin) / 2, 0],
			level: [1, 0, 0]
		},
		onRule('eye-pupil', 'Eyes'),
		onRule('nose-wing'),
		onRule('mouth-corner')
	];
}

const dotSteps = (rule: Rule) => [
	`${rule}-half`,
	...DOTS.filter((dot) => dot.rule === rule).flatMap(({ id }) => [`${id}-forward`, bothSides(id)])
];

export const MOUTH_HEIGHT_STEPS = [
	['nose-to-chin', 'mouth-thirds'],
	['mouth-mark', 'tick-mouth']
];

export const RULE_STEPS = [
	['half-upper', 'half-lower'],
	'tick-eyes',
	['head-upper', 'head-lower'],
	'eye-rule',
	'nose-rule',
	...MOUTH_HEIGHT_STEPS,
	'mouth-rule'
];

export const DOT_STEPS = (Object.keys(RULES) as Rule[]).flatMap(dotSteps);

export const EYE_DOTS = DOTS.filter(({ rule }) => rule === 'eye').map(({ id }) => id);
