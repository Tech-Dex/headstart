import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { neckSideUnder, neckWidthBy } from '#lib/guides/head/form/ball.ts';
import { following, laidStraight } from '#lib/guides/head/form/neck-bend.ts';
import { tubeOn } from '#lib/guides/head/form/neck-tube.ts';
import { kept, type Line, type NumberRecord, type Point, type Vec3 } from '#lib/guides/lesson.ts';
import { chinPoint } from './jaw.ts';
import { bothSides, earOn, idOn, LIFT, mirrored, type Sign } from './marks.ts';

export const NECK_SIDE_STEPS = [
	'jaw-drop',
	'jaw-in',
	bothSides('jaw-curve'),
	'top-back',
	bothSides('neck-top'),
	bothSides('neck-side-line'),
	'chin-back',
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
	const { PIT, chin, tops, ruled, toHead } = tubeOn(head, { ...bend, width });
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
			why: 'From behind the jaw down to the side mark on the base of the neck. Its top goes with the head and its foot stays with the body, so it bends when the head moves.'
		} as const);
	const top = (sign: Sign): Point => ({
		id: idOn('neck-top', sign),
		label: 'Top',
		name: `Top of the side of the neck, on the side of ${earOn(sign)}`,
		why: 'Beside the end of the short line back from the jaw corner, where the neck comes out from under the head. It goes with the head.',
		at: mirrored(tops.side, sign),
		faces: [sign, 0, -0.35] satisfies Vec3,
		labelAt: 'out',
		labelNear: true,
		lines: [idOn('neck-side-line', sign)]
	});
	const { corner } = head.JAW;
	const ofHead = { colour: '--line-neck', kind: 'straight', family: 'front-back' } as const;
	return {
		lines: [
			{
				...ofHead,
				id: 'top-back',
				label: 'Line back from the jaw corner',
				facing: true,
				points: [corner, [corner[0], corner[1], tops.side[2]]],
				why: 'From the jaw corner straight back, by eye nearly as long as one of the four parts of the line in to it. The side of the neck starts beside its end.'
			},
			{
				...ofHead,
				id: 'chin-back',
				label: 'Line back from C to the neck',
				markParallel: true,
				parallelAt: 0.95,
				parallelBehind: true,
				points: [chinPoint(head), tops.front],
				why: 'From C back along the line that gave C its height, to the front of the neck: a little past halfway to the up-down axis. The front of the neck starts at its end.'
			},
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
				// a nod takes the join under the chin with it, so there the line of this pose would lie under the skin
				followed: (built: Bend) => {
					const tube = tubeOn(head, { ...built, width });
					const places = tube.ruled(tube.tops.front, PIT, PIECES, LIFT).map(tube.toBody);
					const laid = laidStraight(places, PIT[1], built, tube.faceAt);
					return following(laid, PIT[1], bend).map(toHead);
				},
				why: 'From under the chin down to the pit, along the front of the neck. Its top goes with the head and its foot stays with the body, so it bends when the head moves.'
			} as const)
		],
		points: [top(1), top(-1)],
		numbers: []
	};
}
