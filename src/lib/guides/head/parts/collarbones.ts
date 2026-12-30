import { direction } from '#lib/guides/claims.ts';
import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { pitUnder, SHOULDER_OUT } from '#lib/guides/head/form/ball.ts';
import { crossAt, crossLines } from '#lib/guides/head/form/skin-lines.ts';
import { plus } from '#lib/guides/head/form/maths.ts';
import { collarboneAt, collarboneRing, collarboneRings } from '#lib/guides/head/form/neck-parts.ts';
import type { NeckShape } from '#lib/guides/head/shape.ts';
import type { Line, Point, Vec3 } from '#lib/guides/lesson.ts';
import { onBody, OUT, UP } from './body.ts';
import { eyeMarks } from './eyes.ts';
import { onSkinOf, type NeckRecords } from './on-skin.ts';
import { bothSides, earOn, FORWARD, idOn, inR, LIFT, mirrored, R, type Sign } from './marks.ts';

export const BONE_GAP_STEPS = [
	bothSides('eye-wide'),
	[...bothSides('gap-carry-in'), ...bothSides('gap-carry-out')],
	'bone-gap',
	'body-plane'
];
// each eye has its own bar and its own way down
export const NEAR_EYE_ONLY = BONE_GAP_STEPS.slice(0, 2).flat();
export const COLLARBONE_STEPS = [
	bothSides('bone-up'),
	bothSides('bone-back'),
	bothSides('bone-bend'),
	bothSides('bone-end-back'),
	bothSides('bone-end-in'),
	bothSides('bone-end'),
	bothSides('bone-cut-in'),
	bothSides('bone-cut-middle'),
	bothSides('bone-cut-out'),
	bothSides('collarbone')
];

const RINGS = crossLines('bone').map((line, i) => ({
	id: `bone-ring-${i + 1}`,
	at: crossAt(line)
}));
const BONE_RINGS = RINGS.flatMap(({ id }) => bothSides(id));
export const BONE_CYLINDER = [...bothSides('bone-tube'), ...BONE_RINGS];
export const BONE_CONTOUR_STEPS = [
	bothSides('bone-tube'),
	BONE_RINGS,
	...crossLines('bone').map(bothSides)
];
// the bone shows through the skin on it, but not through the neck or the shoulder
const UNDER_SKIN = 0.35;

// From the pit: over the first mark of the shoulder line, and behind the shoulder point.
const BEND = { out: R, up: 0.125, back: R / 3 } as const;
const END = { in: 0.25, back: R / 2 } as const;

// They belong to the body, so a turn or a lean leaves them. A wider neck moves only their inner ends a little.
export function collarboneRecords(head: Head, pose: Bend, shape: NeckShape): NeckRecords {
	const { toHead, wayOf, familyOf } = onBody(pose);
	const { boneLineOn, lineOn } = onSkinOf(head, pose, shape);
	const PIT = pitUnder(head.LEVELS.chin);
	const half = head.EYE.radius;
	const { pupil, inner, outer } = eyeMarks(head);
	// in front of the eyeball, or the lids would cover it
	const eyeEnds = [inner, outer].map(([x, y]): Vec3 => [x, y, pupil[2] + 5 * LIFT]);
	const gapEnds = [-1, 1].map((sign) => plus(PIT, OUT, sign * half));
	const at = (sign: Sign, out: number, up = 0, back = 0): Vec3 =>
		plus(PIT, [sign * out, up, -back], 1);
	const bend = (sign: Sign) => at(sign, BEND.out, BEND.up, BEND.back);
	const end = (sign: Sign) => at(sign, SHOULDER_OUT - END.in, 0, END.back);
	const bonesOf = (sign: Sign): Line[] => {
		const line = (
			id: string,
			from: Vec3,
			to: Vec3,
			rest: Pick<Line, 'label' | 'why'> & Partial<Line>
		) =>
			({
				colour: '--line-neck',
				kind: 'straight',
				points: [toHead(from), toHead(to)],
				...rest,
				id: idOn(id, sign),
				label: `${rest.label}, on the side of ${earOn(sign)}`
			}) as Line;
		const frontBack = { family: familyOf('front-back', FORWARD), helper: true } as const;
		const up = at(sign, BEND.out, BEND.up);
		const behind = at(sign, SHOULDER_OUT, 0, END.back);
		const corner = at(sign, 2 * half);
		return [
			line('bone-up', at(sign, BEND.out), up, {
				label: 'A little up from the first mark',
				family: familyOf('up-down', UP),
				helper: true,
				why: 'From the mark halfway to the shoulder point up to the height of the collarbone, by eye an eighth of a part of that line.'
			}),
			line('bone-back', up, bend(sign), {
				label: 'Back to the bend of the collarbone',
				...frontBack,
				why: 'Straight back on the body, by eye a third of a part of the shoulder line, and parallel to the line back to the pit in every pose. It gives the angle when the body is turned.'
			}),
			line('bone-end-back', at(sign, SHOULDER_OUT), behind, {
				label: 'Back from the shoulder point',
				...frontBack,
				why: 'Straight back on the body, by eye half a part of the shoulder line, and parallel to the line back to the pit in every pose.'
			}),
			line('bone-end-in', behind, end(sign), {
				label: 'In to the end of the collarbone',
				family: familyOf('left-right', OUT),
				helper: true,
				why: 'A quarter of a part of the shoulder line, parallel to that line. It gives the outer end of the collarbone.'
			}),
			line('bone-cut-in', at(sign, half), corner, {
				label: 'First cut of the collarbone',
				why: 'Along the shoulder line, half the gap again. The bone starts beside it.'
			}),
			line('bone-cut-middle', corner, bend(sign), {
				label: 'Middle cut of the collarbone',
				why: 'From the end of the first cut to the bend, out and back round the neck.'
			}),
			line('bone-cut-out', bend(sign), end(sign), {
				label: 'Outer cut of the collarbone',
				why: 'From the bend to the end on top of the shoulder. The bone turns outwards again and rises a little over this cut.'
			})
		];
	};
	const markOf = (sign: Sign, id: string, label: string, place: Vec3, why: string): Point => ({
		id: idOn(id, sign),
		label,
		name: `${label} of the collarbone, on the side of ${earOn(sign)}`,
		why,
		at: toHead(place),
		faces: wayOf([0, 1, 1]),
		labelNear: true,
		labelAt: 'above',
		outward: wayOf([sign, 0, 0]),
		lines: ['bone-back', 'bone-end-in', 'bone-cut-out'].map((line) => idOn(line, sign))
	});
	const marksOf = (sign: Sign) => [
		markOf(
			sign,
			'bone-bend',
			'Bend',
			bend(sign),
			'Where the collarbone stops slanting back and turns outwards again. It is behind the first mark of the shoulder line and a little higher.'
		),
		markOf(
			sign,
			'bone-end',
			'End',
			end(sign),
			'The outer end of the collarbone, on top of the shoulder: behind the shoulder point and a little inside it.'
		)
	];
	const onBone = (sign: Sign, places: readonly Vec3[]) =>
		places.map((place) => toHead(plus(PIT, mirrored(place, sign), 1)));
	const roundBone = (sign: Sign): Line[] => [
		{
			id: idOn('bone-tube', sign),
			label: `Collarbone as a cylinder, on the side of ${earOn(sign)}`,
			colour: '--line-neck',
			kind: 'tube',
			coveredBy: UNDER_SKIN,
			points: onBone(sign, [0, 1, 2, 3, 4].map(collarboneAt)),
			rings: collarboneRings().map((ring) => onBone(sign, ring)),
			why: 'The bone without the skin: a bent cylinder, thinner towards the shoulder.'
		},
		...RINGS.map(({ id, at }): Line => ({
			id: idOn(id, sign),
			label: `Ring round the collarbone, on the side of ${earOn(sign)}`,
			colour: '--line-ink',
			kind: 'curve',
			light: true,
			coveredBy: UNDER_SKIN,
			points: onBone(sign, collarboneRing(at, LIFT)),
			why: 'All the way round the bone. The cross contour on the skin follows its upper part.'
		}))
	];
	const ofSide = (sign: Sign): Line[] => [
		...roundBone(sign),
		{
			id: idOn('eye-wide', sign),
			label: `Width of the eyeball, on the side of ${earOn(sign)}`,
			colour: '--line-neck',
			kind: 'straight',
			family: 'left-right',
			points: eyeEnds.map((end) => mirrored(end, sign)),
			parts: 1,
			ends: true,
			tag: inR(2 * half),
			tagBelow: true,
			why: 'As wide as the eyeball; the lids reach a little further. It is parallel to the ear-to-ear axis. The gap between the collarbones is as long.'
		},
		...(['in', 'out'] as const).map((end, i): Line => ({
			id: idOn(`gap-carry-${end}`, sign),
			label: `Width of the eye carried down, ${end === 'in' ? 'inner' : 'outer'} corner`,
			colour: '--line-neck',
			kind: 'straight',
			helper: true,
			points: [mirrored(eyeEnds[i]!, sign), toHead(mirrored(gapEnds[i]!, sign))],
			why: 'It joins an end of the bar on the eye to an end of the gap between the collarbones, because the two are as long as each other.'
		})),
		...bonesOf(sign),
		boneLineOn({
			id: 'collarbone',
			label: 'Collarbone',
			side: sign,
			why: 'A shallow S along the top of the bone, from beside the pit to the top of the shoulder. It belongs to the body, so a turn or a lean of the head alone leaves it where it is.'
		}),
		...crossLines('bone').map((line) =>
			lineOn({
				id: line,
				label: 'Cross contour of the collarbone',
				line,
				side: sign,
				form: 'collarbones',
				coveredBy: UNDER_SKIN,
				why: 'Straight across the bone, on the skin: up its upper side, over the top and down its lower side. It shows that the bone is round.'
			})
		)
	];
	const gap = {
		id: 'bone-gap',
		label: 'Gap between the collarbones',
		colour: '--line-neck',
		kind: 'straight',
		family: familyOf('left-right', OUT),
		points: gapEnds.map(toHead),
		parts: 2,
		ends: true,
		across: [wayOf([0, 1, 0]), wayOf([0, 0, 1])],
		tag: inR(2 * half),
		tagBelow: true,
		why: 'On the shoulder line, half an eyeball to each side of the pit. The collarbones start beside its ends.'
	} satisfies Line;
	return {
		lines: [...ofSide(1), ...ofSide(-1), gap],
		points: [...marksOf(1), ...marksOf(-1)],
		numbers: [
			{
				id: 'bone-gap',
				value: 2 * half,
				unit: 'R',
				ref: 'bone-gap',
				source: 'measured',
				measure: () => Math.hypot(...direction(gap.points))
			}
		]
	};
}
