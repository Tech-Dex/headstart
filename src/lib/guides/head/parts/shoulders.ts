import { angleBetween, direction, MAX_PARALLEL_DEGREES } from '#lib/guides/claims.ts';
import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { middleCircle, pitUnder, SHOULDER_OUT } from '#lib/guides/head/form/ball.ts';
import { plus } from '#lib/guides/head/form/maths.ts';
import type { Line, NumberRecord, Point, Vec3 } from '#lib/guides/lesson.ts';
import { arcOf, onBody, OUT } from './body.ts';
import { EAR_POINT } from './opening.ts';
import { bothSides, CENTRE, earOn, idOn, inR, mirrored, R, type Sign } from './marks.ts';

export const SHOULDER_STEPS = [
	'shoulder-line',
	bothSides('ear-r'),
	bothSides('shoulder-carry'),
	bothSides('shoulder'),
	bothSides('ear-arc')
];

// as large as the Middle plane, down and back from the pit, which lies on its edge
const PLANE_FROM_PIT: Vec3 = [0, -0.6 * R, -0.8 * R];

// on the ear-to-ear axis, so they stay with the head
const EAR_R = ([1, -1] as const).map((side): Line => ({
	id: idOn('ear-r', side),
	label: `R, from the middle of the ball to ${earOn(side)}`,
	colour: '--line-neck',
	kind: 'straight',
	family: 'left-right',
	helper: true,
	points: [CENTRE, mirrored(EAR_POINT, side)],
	parts: 1,
	ends: true,
	tag: inR(R),
	tagBelow: true,
	why: 'Half the width of the ball, on the ear-to-ear axis. The shoulder line has four parts of this length.'
}));

// They belong to the body, as the bars of the pit do.
export function shoulderRecords(
	head: Head,
	bend: Bend
): { lines: Line[]; points: Point[]; numbers: NumberRecord[] } {
	const { toHead, wayOf } = onBody(bend);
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
		id: idOn('shoulder-carry', side),
		label: `R carried down to the side of ${earOn(side)}`,
		colour: '--line-neck',
		kind: 'straight',
		helper: true,
		points: [toHead(mirrored(EAR_POINT, side)), outBy(side * R)],
		why: `With the head straight above the body it carries R from ${earOn(side)} down to the shoulder line. It stays with the body, so it leaves ${earOn(side)} when the head turns or leans.`
	});
	const earArc = (side: Sign) =>
		arcOf(bend, mirrored(EAR_POINT, side), {
			id: idOn('ear-arc', side),
			label: `How ${earOn(side)} has moved`,
			why: `The way of ${earOn(side)} against the body when the head turns or leans: from where it is while the head is straight above the body, to where it is now. With the head straight there is no arc.`
		});
	const shoulder = (side: Sign): Point => ({
		id: idOn('shoulder', side),
		label: 'Shoulder',
		name: `Shoulder point, on the side of ${earOn(side)}`,
		why: 'The end of the shoulder line, level with the pit from front to back too. It is a mark for the drawing: a real shoulder lies a little lower and further back. It belongs to the body, so a turn or a lean of the head alone leaves it where it is.',
		at: outBy(side * SHOULDER_OUT),
		faces: wayOf([side, 0.3, 1]),
		labelNear: true,
		outward: wayOf([side, 0, 0]),
		lines: ['shoulder-line']
	});
	return {
		lines: [
			line,
			...EAR_R,
			carry(1),
			carry(-1),
			earArc(1),
			earArc(-1),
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
