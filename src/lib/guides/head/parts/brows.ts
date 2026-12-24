import { EYE_LEVEL, FACE_FORM, type Head } from '#lib/guides/head/field.ts';
import type { Line, Point, StandardMark, Vec3 } from '#lib/guides/lesson.ts';
import { eyeMarks } from './eyes.ts';
import { dotPercent, faceRule } from './face-rules.ts';
import { onBothSides, ahead, featurePoints, bothSides } from './marks.ts';

const browPoint = (head: Head, [x, y]: readonly [number, number]) =>
	ahead(head, 'brows', [x, y, 0]);

const browMarks = (head: Head) => ({
	start: browPoint(head, head.BROW.start),
	peak: browPoint(head, head.BROW.peak),
	tail: browPoint(head, head.BROW.tail)
});

// seen from the front, the straight line from the wing past the outer corner is this far out at the height of the tail
export function browStandards(head: Head): StandardMark[] {
	const [wingX, wingY] = head.NOSE.wing;
	const [cornerX, cornerY] = eyeMarks(head).outer;
	const [, y, z] = browMarks(head).tail;
	return [
		{
			id: 'brow-tail',
			name: 'Tail',
			points: bothSides('brow-tail'),
			at: [wingX + ((cornerX - wingX) * (y - wingY)) / (cornerY - wingY), y, z],
			level: [1, 0, 0]
		}
	];
}

export function browPoints(head: Head): Point[] {
	const { start, peak, tail } = browMarks(head);
	const [x, y] = eyeMarks(head).outer;
	return featurePoints([
		{
			id: 'brow-start',
			label: 'Start',
			name: 'Start of the brow',
			at: start,
			why: 'As high as the brow rule, up and then forward from the inner corner of the eye.',
			labelAt: 'above',
			lines: ['brow-start-up', 'brow-start-forward'],
			sideLines: ['brow']
		},
		{
			id: 'brow-peak',
			label: 'Peak',
			name: 'Peak of the brow',
			at: peak,
			why: 'As high as the brow line, up and then forward from the middle between the pupil and the outer corner.',
			labelAt: 'above',
			lines: ['brow-peak-up', 'brow-peak-forward'],
			sideLines: ['brow']
		},
		{
			id: 'brow-tail',
			label: 'Tail',
			name: 'Tail of the brow',
			at: tail,
			why: 'As high as the start. Its standard place is on the line from the wing of the nose past the outer corner mark.',
			labelAt: 'above',
			lines: ['brow-reach'],
			sideLines: ['brow']
		},
		{
			id: 'outer-mark',
			label: dotPercent(head, 'eye-outer'),
			name: 'Outer corner, marked on the face',
			at: ahead(head, FACE_FORM, [x, y, 0]),
			why: 'The outer corner mark of the eye rule, on the face in front of the corner itself.',
			labelAt: 'below',
			lines: ['eye-rule', 'brow-reach']
		}
	]);
}

const BROW_CURVE = 24;

export function browLines(head: Head): Line[] {
	const { BROW, browHeight, EYE, NOSE } = head;
	const marks = browMarks(head);
	const [, , depth] = EYE.centre;
	const legs = (
		[
			['start', 'Start of the brow', 'the inner corner of the eye', 'brow rule'],
			['peak', 'Peak of the brow', 'the middle between pupil and outer corner', 'brow line']
		] as const
	).flatMap(([name, label, from, to]): Line[] => {
		const mark = marks[name];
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
		Object.assign(
			faceRule(
				head,
				'brow-rule',
				{ y: BROW.start[1], colour: '--line-brows', label: 'Brow rule' },
				'The height of the start and the tail of the brows: the first mark on the eye heights line.',
				'brows'
			),
			{ helper: true as const }
		),
		{
			id: 'eye-half-out',
			label: 'Pupil to outer corner, in two',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			helper: true,
			parts: 2,
			points: [EYE.centre, eyeMarks(head).outer],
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
			points: [NOSE.wing, browStandards(head)[0]!.at],
			why: 'From the wing of the nose past the outer corner dot of the eye rule. The standard place of the tail is where this line is as high as the start of the brow.'
		},
		...onBothSides({
			id: 'brow',
			label: 'Eyebrow',
			colour: '--line-brows',
			kind: 'curve',
			get points() {
				return Array.from({ length: BROW_CURVE + 1 }, (_, i) => {
					const x = BROW.start[0] + (i / BROW_CURVE) * (BROW.tail[0] - BROW.start[0]);
					return browPoint(head, [x, browHeight(x)]);
				});
			},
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
