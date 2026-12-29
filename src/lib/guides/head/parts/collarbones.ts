import { direction } from '#lib/guides/claims.ts';
import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { neckWidthBy } from '#lib/guides/head/form/ball.ts';
import { plus, surfaceDistance, type Field } from '#lib/guides/head/form/maths.ts';
import { collarboneAt, collarbonesOn } from '#lib/guides/head/form/neck-parts.ts';
import { blended, tubeOn } from '#lib/guides/head/form/neck-tube.ts';
import { WIDEST_JOIN } from '#lib/guides/head/form/strand.ts';
import { kept, type Line, type NumberRecord, type Point, type Vec3 } from '#lib/guides/lesson.ts';
import { onBody, OUT } from './body.ts';
import { eyeMarks } from './eyes.ts';
import { bothSides, earOn, idOn, inR, LIFT, mirrored, type Sign } from './marks.ts';

export const COLLARBONE_STEPS = [
	bothSides('eye-wide'),
	[...bothSides('gap-carry-in'), ...bothSides('gap-carry-out')],
	'bone-gap',
	bothSides('collarbone'),
	'body-plane'
];
// each eye has its own bar and its own way down
export const NEAR_EYE_ONLY = COLLARBONE_STEPS.slice(0, 2).flat();

// The line runs along the top of the bone: from the middle of the bone this way out to the skin.
const WAY_RISES = Math.atan(0.8);
const WAY: Vec3 = [0, Math.sin(WAY_RISES), Math.cos(WAY_RISES)];
// How far the skin of the torso is at these two distances on that way, for each place of the line. The torso is the
// same for every head, so these few numbers stand in for its grid, which the page loads only with the neck.
// shortcut: measured once by hand, make them in scripts/torso-grid.ts when the grid, the bones or the way out changes again
const SAMPLED = [0.05, 0.2] as const;
const TORSO = [
	[0.053, 0.174],
	[0.041, 0.164],
	[0.036, 0.159],
	[0.031, 0.156],
	[0.03, 0.158],
	[0.032, 0.162],
	[0.033, 0.167],
	[0.034, 0.172],
	[0.031, 0.173],
	[0.023, 0.167],
	[0.014, 0.158],
	[0.006, 0.148],
	[-0.004, 0.134],
	[-0.016, 0.117],
	[-0.033, 0.093],
	[-0.047, 0.067],
	[-0.053, 0.05],
	[-0.05, 0.045]
] as const;

// They belong to the body, so a turn or a lean leaves them. A wider neck moves only their inner ends a little.
export function collarboneRecords(
	head: Head,
	bend: Bend,
	neckWidth: number
): { lines: Line[]; points: Point[]; numbers: NumberRecord[] } {
	const { toHead, wayOf, familyOf } = onBody(bend);
	const { PIT, tube } = tubeOn(head, { ...bend, width: neckWidthBy(neckWidth) });
	const half = head.EYE.radius;
	const middles: readonly Vec3[] = [
		[half, -0.015, -0.04],
		...TORSO.slice(1).map((_, i) => collarboneAt(i / 4))
	];
	const onSkin = (sign: Sign) =>
		middles.map((middle, i) => {
			const from = plus(PIT, mirrored(middle, sign), 1);
			const [near, far] = TORSO[i]!;
			const torso = (out: number) =>
				near + ((far - near) * (out - SAMPLED[0])) / (SAMPLED[1] - SAMPLED[0]);
			const before: Field = (p) => blended(tube(p), torso((p[2] - from[2]) / WAY[2]), WIDEST_JOIN);
			const out = surfaceDistance(collarbonesOn(before, PIT), from, WAY, 0.4);
			return toHead(plus(from, WAY, out + LIFT));
		});
	const { pupil, inner, outer } = eyeMarks(head);
	// in front of the eyeball, or the lids would cover it
	const eyeEnds = [inner, outer].map(([x, y]): Vec3 => [x, y, pupil[2] + 5 * LIFT]);
	const gapEnds = [-1, 1].map((sign) => plus(PIT, OUT, sign * half));
	const ofSide = (sign: Sign): Line[] => [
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
		kept({
			id: idOn('collarbone', sign),
			label: `Collarbone, on the side of ${earOn(sign)}`,
			colour: '--line-neck',
			kind: 'curve',
			get points() {
				return onSkin(sign);
			},
			why: 'A shallow S along the top of the bone, from beside the pit to the top of the shoulder. It belongs to the body, so a turn or a lean of the head alone leaves it where it is.'
		} as const)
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
		points: [],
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
