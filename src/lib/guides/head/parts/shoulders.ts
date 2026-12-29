import { angleBetween, direction, MAX_PARALLEL_DEGREES } from '#lib/guides/claims.ts';
import { framesOf, type Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { middleCircle, pitUnder, SHOULDER_OUT } from '#lib/guides/head/form/ball.ts';
import { plus } from '#lib/guides/head/form/maths.ts';
import type { Line, NumberRecord, Point, Vec3 } from '#lib/guides/lesson.ts';
import { EAR_POINT } from './opening.ts';
import { bothSides, inR, mirrored, R, type Sign } from './marks.ts';

export const SHOULDER_STEPS = [
	'shoulder-line',
	bothSides('shoulder-carry'),
	bothSides('shoulder'),
	'body-plane'
];

const OUT: Vec3 = [1, 0, 0];
// as large as the Middle plane, down and back from the pit, which lies on its edge
const PLANE_FROM_PIT: Vec3 = [0, -0.6 * R, -0.8 * R];

// They belong to the body, as the bars of the pit do.
export function shoulderRecords(
	head: Head,
	bend: Bend
): { lines: Line[]; points: Point[]; numbers: NumberRecord[] } {
	const { toHead } = framesOf(bend);
	const wayOf = (way: Vec3) => direction([toHead([0, 0, 0]), toHead(way)]);
	const pit = pitUnder(head.LEVELS.chin);
	const outBy = (out: number) => toHead(plus(pit, OUT, out));
	const line: Line = {
		id: 'shoulder-line',
		label: 'Shoulder line',
		colour: '--line-neck',
		kind: 'straight',
		points: [outBy(-SHOULDER_OUT), outBy(SHOULDER_OUT)],
		family: angleBetween(wayOf(OUT), OUT) <= MAX_PARALLEL_DEGREES ? 'left-right' : undefined,
		comparedTo: 'ear-to-ear-axis',
		markParallel: true,
		parallelAt: 0.8,
		parts: 4,
		ends: true,
		across: [wayOf([0, 1, 0]), wayOf([0, 0, 1])],
		tag: `4 × ${inR(R)}`,
		tagAt: 0.62,
		tagBelow: true,
		why: 'A straight line through the pit of the neck, from one shoulder point to the other. It belongs to the body: it is parallel to the ear-to-ear axis only while head and body are lined up. Real shoulders are wider or narrower, and many slope down.'
	};
	const carry = (side: Sign): Line => ({
		id: bothSides('shoulder-carry')[side === 1 ? 0 : 1]!,
		label: `Length carried down from ${side === 1 ? 'E' : 'E′'}`,
		colour: '--line-neck',
		kind: 'straight',
		helper: true,
		points: [toHead(mirrored(EAR_POINT, side)), outBy(side * R)],
		why: `Carries the length from the middle of the ball to ${side === 1 ? 'E' : 'E′'} down to the shoulder line. With the head straight above the body it starts at ${side === 1 ? 'E' : 'E′'}.`
	});
	const shoulder = (side: Sign): Point => ({
		id: bothSides('shoulder')[side === 1 ? 0 : 1]!,
		label: 'Shoulder',
		name: `Shoulder point, on the side of ${side === 1 ? 'E' : 'E′'}`,
		why: 'The end of the shoulder line. It belongs to the body, so a turn or a lean of the head alone leaves it where it is.',
		at: outBy(side * SHOULDER_OUT),
		faces: wayOf([side, 0.3, 1]),
		labelNear: true,
		outward: wayOf([side, 0, 0]),
		lines: ['shoulder-line']
	});
	return {
		lines: [
			line,
			carry(1),
			carry(-1),
			{
				id: 'body-plane',
				label: 'Body plane',
				colour: '--line-neck',
				kind: 'plane',
				points: middleCircle().map((p) => toHead(plus(plus(p, pit, 1), PLANE_FROM_PIT, 1))),
				why: 'Cuts the torso into its left and right halves, through the pit of the neck, square to the shoulder line. While head and body are lined up it lies on the middle plane.'
			}
		],
		points: [shoulder(1), shoulder(-1)],
		numbers: [
			{
				id: 'shoulder-out',
				value: SHOULDER_OUT,
				unit: 'R',
				ref: 'shoulder-line',
				source: 'measured',
				measure: () => Math.hypot(...direction(line.points)) / 2
			}
		]
	};
}
