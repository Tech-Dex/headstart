import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { BEHIND, partOf } from '#lib/guides/head/form/skin-lines.ts';
import { kept, type Line, type NumberRecord, type Point, type Vec3 } from '#lib/guides/lesson.ts';
import { bothSides, earOn, idOn, type Sign } from './marks.ts';
import { onBody } from './body.ts';
import { onSkinOf } from './on-skin.ts';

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
export const TRAPEZIUS_STEPS = [
	bothSides('bone-two-thirds'),
	bothSides('trapezius-front'),
	bothSides('hollow')
];

// They start at the head and end on the body, so they bend with the neck between.
export function muscleRecords(
	head: Head,
	bend: Bend,
	neckWidth: number
): { lines: Line[]; points: Point[]; numbers: NumberRecord[] } {
	const { lineOn, pointOn, skinLines } = onSkinOf(head, bend, neckWidth);
	const { toHead, wayOf } = onBody(bend);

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
			lineOn({
				id,
				label: `${['Inner', 'Middle', 'Outer'][i]} third of the collarbone`,
				line: 'bone',
				side,
				form: 'side-muscle-end',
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
		lineOn({
			id: 'trapezius-front',
			label: 'Front edge of the trapezius',
			line: 'nape',
			side,
			form: 'trapezius',
			why: 'From the back of the skull down the side of the neck, then out over the shoulder to where the outer third of the collarbone begins.'
		})
	];

	const point = (
		side: Sign,
		id: string,
		at: () => Vec3,
		rest: Omit<Point, 'id' | 'at' | 'outward'>
	): Point =>
		kept({
			...rest,
			id: idOn(id, side),
			name: `${rest.name}, on the side of ${earOn(side)}`,
			lines: rest.lines.map((line) => idOn(line, side)),
			labelNear: true,
			outward: wayOf([side, 0, 0]),
			get at() {
				return at();
			}
		} as const);
	const topOn = (side: Sign, back: number) => () => toHead(skinLines().topOf(side, back).at);
	const boneMark = (side: Sign, part: number, form: 'side-muscle-end' | 'trapezius') => () =>
		pointOn(form, partOf(skinLines().on('bone', form, side), part).place.at);
	const pointsOf = (side: Sign): Point[] => [
		point(side, 'muscle-top-front', topOn(side, BEHIND.front), {
			label: 'Front edge',
			name: 'Top of the front edge of the side muscle',
			unwritten: true,
			why: 'On the ring of the nose base level, just behind the lobe of the ear.',
			lines: ['side-muscle-front']
		}),
		point(side, 'muscle-top-back', topOn(side, BEHIND.back), {
			label: 'Back edge',
			name: 'Top of the back edge of the side muscle',
			unwritten: true,
			why: 'On the ring of the nose base level, as far behind the back line of the ear as the front edge is before it.',
			lines: ['side-muscle-back']
		}),
		point(side, 'bone-third', boneMark(side, 1 / 3, 'side-muscle-end'), {
			label: '1/3',
			name: 'First third of the collarbone',
			faces: wayOf([0, 1, 1]),
			labelAt: 'below',
			why: 'A third of the way along the collarbone from its inner end. The side muscle ends inside it.',
			lines: ['bone-part-1', 'bone-part-2']
		}),
		point(side, 'bone-two-thirds', boneMark(side, 2 / 3, 'trapezius'), {
			label: '2/3',
			name: 'Second third of the collarbone',
			faces: wayOf([0, 1, 1]),
			labelAt: 'below',
			why: 'Two thirds of the way along the collarbone. The front edge of the trapezius ends here.',
			lines: ['bone-part-2', 'bone-part-3', 'trapezius-front']
		}),
		point(
			side,
			'hollow',
			() => {
				const { PIT } = skinLines();
				return pointOn('trapezius', [side * 0.78, PIT[1] + 0.24, PIT[2] - 0.36]);
			},
			{
				label: 'Hollow',
				name: 'Hollow above the collarbone',
				faces: wayOf([0, 1, 1]),
				labelAt: 'above',
				why: 'The skin sinks in between the side muscle and the trapezius, over the middle third of the collarbone.',
				lines: ['bone-part-2', 'side-muscle-end-back', 'trapezius-front']
			}
		)
	];
	return {
		lines: SIDES.flatMap(linesOf),
		points: SIDES.flatMap(pointsOf),
		numbers: []
	};
}
