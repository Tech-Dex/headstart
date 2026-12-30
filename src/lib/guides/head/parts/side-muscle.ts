import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import {
	BEHIND,
	BONE_COVERED,
	crossLines,
	partOf,
	roundLines
} from '#lib/guides/head/form/skin-lines.ts';
import type { NeckShape } from '#lib/guides/head/shape.ts';
import type { Line, Point } from '#lib/guides/lesson.ts';
import { bothSides, ringAxes, roundSteps, type Sign } from './marks.ts';
import { onBody } from './body.ts';
import { onSkinOf, type NeckRecords } from './on-skin.ts';

const SIDES = [1, -1] as const;

export const SIDE_MUSCLE_STEPS = [
	bothSides('muscle-top-front'),
	bothSides('side-muscle-front'),
	bothSides('muscle-top-back'),
	bothSides('side-muscle-back')
];
export const BONE_PARTS = ['bone-part-1', 'bone-part-2', 'bone-part-3'];
export const SIDE_MUSCLE_END_STEPS = [
	...BONE_PARTS.map(bothSides),
	bothSides('bone-third'),
	bothSides('side-muscle-end-front'),
	bothSides('side-muscle-end-back')
];

export const MUSCLE_ROUND_STEPS = [
	...roundSteps('cord', 'cord', crossLines('ends').length),
	roundLines('band').slice(1).flatMap(bothSides),
	bothSides('band')
];
export const MUSCLE_CONTOUR_STEPS = [...MUSCLE_ROUND_STEPS, ...crossLines('ends').map(bothSides)];

// They start at the head and end on the body, so they bend with the neck between.
export function muscleRecords(head: Head, bend: Bend, shape: NeckShape): NeckRecords {
	const { lineOn, roundOn, boneLineOn, markOn, topOn, boneMark } = onSkinOf(head, bend, shape);
	const { wayOf } = onBody(bend);

	const cordOn = (side: Sign): Line[] => {
		const cord = roundOn({
			round: 'cord',
			side,
			form: 'side-muscle-end',
			label: 'First end of the side muscle as a cylinder',
			why: 'A round cord under the skin, down to beside the pit. The cross contours over it bow round.'
		});
		return [
			...cord,
			...cord
				.slice(1)
				.flatMap((ring, i) =>
					ringAxes('cord', i + 1, side, 'First end of the side muscle', ring, wayOf([0, 0, 1]))
				),
			lineOn({
				id: 'cord-middle',
				label: 'Middle line of the first end of the side muscle',
				line: 'cord-middle',
				side,
				form: 'side-muscle-end',
				colour: '--line-ink',
				why: 'It runs through the middle of the cord, under the skin; in a three-quarter view it lies between the two edges of the muscle. The minor axis of each ellipse lies along it.'
			})
		];
	};
	const linesOf = (side: Sign): Line[] => [
		lineOn({
			id: 'side-muscle-front',
			label: 'Front edge of the side muscle',
			line: 'front',
			side,
			form: 'side-muscle',
			why: 'From behind the lobe of the ear round the neck to the pit. Its top goes with the head and its foot stays with the body, so it bends when the head turns or leans.'
		}),
		lineOn({
			id: 'side-muscle-back',
			label: 'Back edge of the side muscle',
			line: 'back',
			side,
			form: 'side-muscle',
			why: 'From further back on the skull to the inner end of the collarbone. The muscle is broad and thin at the skull and a round cord at the pit, so its two edges come closer on the way down.'
		}),
		...BONE_PARTS.map((id, i) =>
			boneLineOn({
				id,
				label: `${['Inner', 'Middle', 'Outer'][i]} third of the collarbone`,
				side,
				colour: i % 2 ? '--line-neck' : '--line-ink',
				cut: (places) => {
					const [from, to] = [partOf(places, i / 3), partOf(places, (i + 1) / 3)];
					return [from.place, ...places.slice(from.before, to.before), to.place];
				},
				why: 'One of three equal parts of the collarbone, measured along it. The side muscle holds on to the inner one and the trapezius to the outer one. The hollow lies over the middle one.'
			})
		),
		lineOn({
			id: 'side-muscle-end-front',
			label: 'Front edge of the second end',
			line: 'end-front',
			side,
			form: 'side-muscle-end',
			why: 'It leaves the back edge of the side muscle low on the neck and goes to the inner third of the collarbone. Between the two is a small gap.'
		}),
		lineOn({
			id: 'side-muscle-end-back',
			label: 'Back edge of the second end',
			line: 'end-back',
			side,
			form: 'side-muscle-end',
			why: 'It leaves the back edge of the side muscle halfway down and ends on the collarbone, a little inside the first third mark.'
		}),
		...cordOn(side),
		...roundOn({
			round: 'band',
			side,
			form: 'side-muscle-end',
			label: 'Second end of the side muscle as a flat band',
			why: 'A broad, thin sheet under the skin, down to the collarbone. The lines over it make a flatter bow.'
		}),
		...crossLines('ends').map((line) =>
			lineOn({
				id: line,
				label: 'Cross contour of the side muscle',
				line,
				side,
				form: 'side-muscle-end',
				why: 'Round the side of the neck at one height, on the skin: a round bow over the first end and a flatter one over the second end.'
			})
		)
	];

	const pointsOf = (side: Sign): Point[] => [
		markOn(side, 'muscle-top-front', topOn(side, BEHIND.front, 'side-muscle'), {
			label: 'Front edge',
			name: 'Top of the front edge of the side muscle',
			unwritten: true,
			why: 'On the ring of the nose base level, just behind the lobe of the ear.',
			lines: ['side-muscle-front']
		}),
		markOn(side, 'muscle-top-back', topOn(side, BEHIND.back, 'side-muscle'), {
			label: 'Back edge',
			name: 'Top of the back edge of the side muscle',
			unwritten: true,
			why: 'On the ring of the nose base level, behind the back line of the ear, by eye about as far as the front edge is before it.',
			lines: ['side-muscle-back']
		}),
		markOn(side, 'bone-third', boneMark(side, 1 / 3), {
			label: '1/3',
			name: 'First third of the collarbone',
			coveredBy: BONE_COVERED,
			faces: wayOf([0, 1, 1]),
			labelAt: 'below',
			why: 'A third of the way along the collarbone from its inner end. The side muscle ends inside it.',
			lines: ['bone-part-1', 'bone-part-2']
		})
	];
	return {
		lines: SIDES.flatMap(linesOf),
		points: SIDES.flatMap(pointsOf),
		numbers: []
	};
}
