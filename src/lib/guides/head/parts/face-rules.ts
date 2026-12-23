import {
	EYE_LEVEL,
	FACE_FORM,
	fieldOf,
	LEVELS,
	MOUTH,
	MOUTH_LEVEL,
	surfaceDistance
} from '#lib/guides/head/field.ts';
import type { Line, NumberRecord, Point, Vec3 } from '#lib/guides/lesson.ts';
import { CHIN_POINT, halfWidth } from './jaw.ts';
import { R, type Sign, LIFT, bothSides } from './marks.ts';
import { RULE_X } from './slices.ts';

const HALF_X = 1.12 * R;

const RULE_PIECES = 48;

// a chord through the up-down axis, and the level curve round the front of the face between its ends
export function faceRule(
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

export const DOTS: readonly {
	id: string;
	name: string;
	rule: Rule;
	percent: number;
	why: string;
}[] = [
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

export const faceRuleLines = (): Line[] => [...ruleLines(), ...measureLines()];

export const dotPoints = (): Point[] =>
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

export const dotNumbers = (): NumberRecord[] =>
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

export const EYES_TICK: Point = {
	id: 'tick-eyes',
	label: 'Eyes',
	name: 'Halfway down the head',
	why: 'Halfway from the top of the ball to the chin. It cuts the green bar into two equal halves.',
	at: [RULE_X, EYE_LEVEL, 0],
	lines: ['eye-rule', 'half-upper', 'half-lower', 'head-upper', 'head-lower'],
	tickOn: 'proportion-line',
	tickFrom: HALF_X - 0.06 * R
};

const ruleSteps = (rule: Rule) => [
	`${rule}-rule`,
	`${rule}-half`,
	...DOTS.filter((dot) => dot.rule === rule).flatMap(({ id }) => [`${id}-forward`, bothSides(id)])
];

export const RULE_STEPS = [
	['half-upper', 'half-lower'],
	'tick-eyes',
	['head-upper', 'head-lower'],
	...ruleSteps('eye'),
	...ruleSteps('nose'),
	'nose-to-chin',
	...ruleSteps('mouth')
];

export const EYE_DOTS = DOTS.filter(({ rule }) => rule === 'eye').map(({ id }) => id);
