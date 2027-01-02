import { FACE_FORM, type Head } from '#lib/guides/head/field.ts';
import { EYE_LEVEL } from '#lib/guides/head/form/ball.ts';
import { STANDARD_BROW } from '#lib/guides/head/form/brows.ts';
import type { Line, Point, StandardMark, Vec3 } from '#lib/guides/lesson.ts';
import { eyeMarks } from './eyes.ts';
import { dotPercent, faceRule } from './face-rules.ts';
import { onBothSides, ahead, featurePoints, bothSides, standardMark } from './marks.ts';

const browPoint = (head: Head, [x, y]: readonly [number, number]) =>
	ahead(head, 'brows', [x, y, 0]);

const browMarks = (head: Head) => ({
	start: browPoint(head, head.BROW.start),
	peak: browPoint(head, head.BROW.peak),
	tail: browPoint(head, head.BROW.tail)
});

// the first mark on the eye heights line
const RULE_LEVEL = STANDARD_BROW.end;

// as high as the drawing rules say, and as far forward as the learner's marks
function rulePlaces(head: Head) {
	const { start, peak, tail } = browMarks(head);
	const [wingX, wingY] = head.NOSE.wing;
	const [cornerX, cornerY] = eyeMarks(head).outer;
	// seen from the front, the straight line from the wing past the outer corner is this far out at that height
	const reach = wingX + ((cornerX - wingX) * (RULE_LEVEL - wingY)) / (cornerY - wingY);
	return {
		start: [start[0], RULE_LEVEL, start[2]],
		peak: [peak[0], STANDARD_BROW.peak, peak[2]],
		tail: [reach, RULE_LEVEL, tail[2]],
		tailByEye: [tail[0], RULE_LEVEL, tail[2]]
	} as const satisfies Record<string, Vec3>;
}

export function browStandards(head: Head): StandardMark[] {
	const { start, peak, tail, tailByEye } = rulePlaces(head);
	return [
		standardMark('brow-start', 'Start', start),
		standardMark('brow-peak', 'Peak', peak),
		standardMark('brow-tail', 'Tail', tail),
		// the simple Lesson draws no line from the wing
		{ ...standardMark('brow-tail', 'Tail', tailByEye), id: 'simple-brow-tail' }
	];
}

export const BROW_PLACES = ['brow-start', 'brow-peak', 'brow-tail'];

export function browPoints(head: Head): Point[] {
	const { start, peak, tail } = browMarks(head);
	const [x, y] = eyeMarks(head).outer;
	return featurePoints([
		{
			id: 'brow-start',
			label: 'Start',
			name: 'Start of the brow',
			at: start,
			why: 'Above the inner corner of the eye. Its standard place is a little lower than the brow line.',
			labelAt: 'above',
			labelClear: 1,
			lines: ['brow-start-up', 'brow-start-forward'],
			sideLines: ['brow']
		},
		{
			id: 'brow-peak',
			label: 'Peak',
			name: 'Peak of the brow',
			at: peak,
			why: 'Above the middle between the pupil and the outer corner of the eye. Its standard place is as high as the brow line.',
			labelAt: 'above',
			labelClear: 2.5,
			lines: ['brow-peak-up', 'brow-peak-forward'],
			sideLines: ['brow']
		},
		{
			id: 'brow-tail',
			label: 'Tail',
			name: 'Tail of the brow',
			at: tail,
			why: 'As high as the start. Its standard place is a little further out than the outer corner of the eye.',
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

// Seen from above, the smallest curve over these places that bends one way only. A low brow lies on the edge of the
// hollow, so on the skin itself its line would bend in and out. It passes in front of the skin there, inside the hair.
function bentOneWay(places: readonly Vec3[]): Vec3[] {
	const slope = (a: Vec3, b: Vec3) => (b[2] - a[2]) / (b[0] - a[0]);
	const touched: Vec3[] = [];
	for (const place of places) {
		while (
			touched.length > 1 &&
			slope(touched.at(-2)!, touched.at(-1)!) <= slope(touched.at(-1)!, place)
		)
			touched.pop();
		touched.push(place);
	}
	return places.map(([x, y, z]) => {
		const next = touched.findIndex(([at]) => at >= x);
		const [a, b] = [touched[Math.max(0, next - 1)]!, touched[next]!];
		return [x, y, a === b ? z : a[2] + slope(a, b) * (x - a[0])];
	});
}

export function browLines(head: Head): Line[] {
	const { BROW, browHeight, EYE, NOSE } = head;
	const places = rulePlaces(head);
	const [, , depth] = EYE.centre;
	const legs = (
		[
			['start', 'Start of the brow', 'the inner corner of the eye', 'brow rule'],
			[
				'peak',
				'Peak of the brow',
				'halfway between the middle of the eye and its outer corner',
				'brow line'
			]
		] as const
	).flatMap(([name, label, from, to]): Line[] => {
		const mark = places[name];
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
				why: `From there straight forward to the front of the brow, as high as the ${to}.`
			}
		];
	});
	return [
		Object.assign(
			faceRule(
				head,
				'brow-rule',
				{ y: RULE_LEVEL, colour: '--line-brows', label: 'Brow rule' },
				'The standard height of the start and the tail of the brows: the first mark on the eye heights line.',
				'brows'
			),
			{ helper: true as const }
		),
		{
			id: 'eye-half-out',
			label: 'Middle of the eye to outer corner, in two',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			helper: true,
			parts: 2,
			points: [EYE.centre, eyeMarks(head).outer],
			why: 'From the middle of the eyeball to the outer corner, on the corner line. The peak of the brow is above its middle.'
		},
		...legs,
		{
			id: 'brow-reach',
			label: 'Wing, outer corner, tail',
			colour: '--line-ink',
			kind: 'straight',
			facing: true,
			helper: true,
			points: [NOSE.wing, places.tail],
			why: 'From the wing of the nose past the outer corner dot of the eye rule. The standard place of the tail is where this line is as high as the brow rule.'
		},
		...onBothSides({
			id: 'brow',
			label: 'Eyebrow',
			colour: '--line-brows',
			kind: 'curve',
			get points() {
				return bentOneWay(
					Array.from({ length: BROW_CURVE + 1 }, (_, i) => {
						const x = BROW.start[0] + (i / BROW_CURVE) * (BROW.tail[0] - BROW.start[0]);
						return browPoint(head, [x, browHeight(x)]);
					})
				);
			},
			why: 'One soft line from the start through the peak to the tail, on the bone above the eye. On a standard head it is an arch.'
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
