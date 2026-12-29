import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { neckSideUnder, neckWidthBy } from '#lib/guides/head/form/ball.ts';
import { tubeOn } from '#lib/guides/head/form/neck-tube.ts';
import { kept, type Line, type NumberRecord, type Point, type Vec3 } from '#lib/guides/lesson.ts';
import { bothSides, earOn, idOn, LIFT, mirrored, type Sign } from './marks.ts';

export const NECK_SIDE_STEPS = [
	bothSides('neck-top'),
	bothSides('neck-side-line'),
	'neck-front-line'
];

const PIECES = 24;

// On the skin of the tube that stands alone: they start at the head, end at the body and bend with the neck between.
export function neckSideRecords(
	head: Head,
	bend: Bend,
	neckWidth: number
): { lines: Line[]; points: Point[]; numbers: NumberRecord[] } {
	const width = neckWidthBy(neckWidth);
	const { PIT, chin, tops, ruled } = tubeOn(head, { ...bend, width });
	const side = (sign: Sign): Line =>
		kept({
			id: idOn('neck-side-line', sign),
			label: `Side of the neck, on the side of ${earOn(sign)}`,
			colour: '--line-neck',
			kind: 'curve',
			get points() {
				const foot = mirrored(neckSideUnder(chin, width), sign);
				return ruled(mirrored(tops.side, sign), foot, PIECES, LIFT);
			},
			why: 'From behind the jaw down to the side mark on the base of the neck. Its top goes with the head and its foot stays with the body, so it bends when the head turns or leans.'
		} as const);
	const top = (sign: Sign): Point => ({
		id: idOn('neck-top', sign),
		label: 'Top',
		name: `Top of the side of the neck, on the side of ${earOn(sign)}`,
		why: 'Behind the jaw corner and level with it, where the neck comes out from under the head. It goes with the head.',
		at: mirrored(tops.side, sign),
		faces: [sign, 0, -0.35] satisfies Vec3,
		labelAt: 'out',
		labelNear: true,
		lines: [idOn('neck-side-line', sign)]
	});
	return {
		lines: [
			side(1),
			side(-1),
			kept({
				id: 'neck-front-line',
				label: 'Front of the neck',
				colour: '--line-neck',
				kind: 'curve',
				get points() {
					return ruled(tops.front, PIT, PIECES, LIFT);
				},
				why: 'From under the chin down to the pit, along the front of the neck. Its top goes with the head and its foot stays with the body, so it bends when the head turns or leans.'
			} as const)
		],
		points: [top(1), top(-1)],
		numbers: []
	};
}
