import {
	BROW,
	browHeight,
	EYE,
	EYE_LEVEL,
	FACE_FORM,
	NOSE,
	SLICE_OUT
} from '#lib/guides/head/field.ts';
import type { Line, Vec3 } from '#lib/guides/lesson.ts';
import { OUTER_CORNER } from './eyes.ts';
import { faceRule } from './face-rules.ts';
import { onBothSides, ahead, featurePoints, bothSides } from './marks.ts';

const browPoint = ([x, y]: readonly [number, number]) => ahead('brows', [x, y, 0]);

const BROW_MARKS = {
	start: browPoint(BROW.start),
	peak: browPoint(BROW.peak),
	tail: browPoint(BROW.tail)
};

const OUTER_MARK = ahead(FACE_FORM, [OUTER_CORNER[0], OUTER_CORNER[1], 0]);

export const BROW_POINTS = featurePoints([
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
]);

const BROW_CURVE = 24;

export function browLines(): Line[] {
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

export const BROW_STEPS = [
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
