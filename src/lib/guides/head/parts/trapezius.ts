import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { knobUnder, NECK_WIDTH, neckSideUnder, neckWidthBy } from '#lib/guides/head/form/ball.ts';
import { plus } from '#lib/guides/head/form/maths.ts';
import { BEHIND, BONE_COVERED } from '#lib/guides/head/form/skin-lines.ts';
import type { NeckShape } from '#lib/guides/head/shape.ts';
import { kept, type Line, type NumberRecord, type Point, type Vec3 } from '#lib/guides/lesson.ts';
import { onBody, OUT, UP } from './body.ts';
import { bothSides, earOn, FORWARD, idOn, mirrored, R, type Sign } from './marks.ts';
import { onSkinOf } from './on-skin.ts';

const SIDES = [1, -1] as const;
const NECK_HALF = NECK_WIDTH / 2;
const FORWARD_BY = R / 4;
// the trapezius lies this deep over its cuts and their corners
const CORNER_COVERED = 0.2;

export const SLOPE_START_STEPS = [
	bothSides('trapezius-carry'),
	bothSides('trapezius-out'),
	bothSides('trapezius-forward'),
	bothSides('trapezius-slope-mark')
];
export const TRAPEZIUS_STEPS = [
	bothSides('trapezius-top'),
	bothSides('trapezius-back'),
	bothSides('trapezius-slope'),
	bothSides('trapezius-top-edge'),
	bothSides('trapezius-spine-top'),
	bothSides('trapezius-spine')
];
export const TRAPEZIUS_FRONT_STEPS = [
	bothSides('trapezius-corner'),
	bothSides('bone-two-thirds'),
	bothSides('trapezius-cut-neck'),
	bothSides('trapezius-cut-shoulder'),
	bothSides('trapezius-front'),
	bothSides('hollow')
];

// First how high and how broad it is, then its front edge. The cuts between marks of the body stay with the body.
export function trapeziusRecords(
	head: Head,
	bend: Bend,
	shape: NeckShape
): { lines: Line[]; points: Point[]; numbers: NumberRecord[] } {
	const { lineOn, pointOn, markOn, topOn, boneMark, skinLines } = onSkinOf(head, bend, shape);
	const { toHead, wayOf, familyOf } = onBody(bend);
	const cut = (
		side: Sign,
		id: string,
		ends: () => readonly [Vec3, Vec3],
		rest: Pick<Line, 'label' | 'why'> & Partial<Line>
	): Line =>
		kept({
			...rest,
			id: idOn(id, side),
			label: `${rest.label}, on the side of ${earOn(side)}`,
			colour: '--line-neck',
			kind: 'straight',
			helper: true,
			coveredBy: CORNER_COVERED,
			get points() {
				return ends();
			}
		});
	const KNOB = knobUnder(head.LEVELS.chin);
	const besideKnob = plus(KNOB, OUT, NECK_HALF);
	const slope = plus(besideKnob, FORWARD, FORWARD_BY);
	const cornerOn = (side: Sign) =>
		toHead(mirrored(neckSideUnder(head.LEVELS.chin, neckWidthBy(shape.neckWidth)), side));
	const slopeOn = (side: Sign) => toHead(mirrored(slope, side));
	const oldSide = neckSideUnder(head.LEVELS.chin, NECK_WIDTH);
	const across = [wayOf(UP), wayOf(FORWARD)];
	const cutsOf = (side: Sign): Line[] => [
		cut(
			side,
			'trapezius-carry',
			() => [toHead(mirrored(oldSide, side)), toHead(mirrored(besideKnob, side))],
			{
				label: 'Three fifths carried on to the height of the knob',
				family: 'base-rise',
				why: 'The line that carried three fifths of R to the middle of the base of the neck, drawn on as far again. It ends level with the knob.'
			}
		),
		cut(side, 'trapezius-out', () => [toHead(KNOB), toHead(mirrored(besideKnob, side))], {
			label: 'Out from the knob',
			family: familyOf('left-right', OUT),
			parts: 3,
			ends: true,
			across,
			why: 'Three fifths of a part of the shoulder line, as wide as the standard neck, and parallel to that line. The trapezius is as high as the knob here.'
		}),
		cut(side, 'trapezius-forward', () => [toHead(mirrored(besideKnob, side)), slopeOn(side)], {
			label: 'Forward to the slope mark',
			family: familyOf('front-back', FORWARD),
			ends: true,
			parts: 1,
			across: [wayOf(UP), wayOf(OUT)],
			why: 'By eye a little longer than one fifth of R, straight forward on the body.'
		}),
		cut(side, 'trapezius-back', () => [topOn(side, BEHIND.nape, 'trapezius')(), slopeOn(side)], {
			label: 'Cut of the trapezius down the back of the neck',
			why: 'From the top on the skull to the slope mark. The neck gets this broad at the back.'
		}),
		cut(side, 'trapezius-slope', () => [slopeOn(side), boneMark(side, 1)()], {
			label: 'Slope of the shoulder',
			why: 'From the slope mark straight to the end of the collarbone. It says how high the trapezius stands over the shoulder. Both ends belong to the body.'
		}),
		cut(
			side,
			'trapezius-cut-neck',
			() => [topOn(side, BEHIND.nape, 'trapezius')(), cornerOn(side)],
			{
				label: 'Cut of the trapezius down the neck',
				why: 'From the top on the skull to the side mark of the base of the neck. The front edge of the trapezius runs near it.'
			}
		),
		cut(side, 'trapezius-cut-shoulder', () => [cornerOn(side), boneMark(side, 2 / 3)()], {
			label: 'Cut of the trapezius over the shoulder',
			why: 'From the side mark of the base of the neck to the second mark on the collarbone. Both belong to the body, so it stays when the head turns.'
		})
	];

	const linesOf = (side: Sign): Line[] => [
		lineOn({
			id: 'trapezius-top-edge',
			label: 'Top edge of the trapezius',
			line: 'ridge',
			side,
			form: 'trapezius',
			why: 'From the skull down the back of the neck, then along the slope to the end of the collarbone. It is the outline of the shoulder from the front.'
		}),
		lineOn({
			id: 'trapezius-spine',
			label: 'Back of the trapezius down to the knob',
			line: 'spine',
			side,
			form: 'trapezius',
			why: 'It starts on the ring halfway between the top and the middle of the back, and ends at the knob. Seen nearly from the side it is about the outline of the back of the neck.'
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
	const pointsOf = (side: Sign): Point[] => [
		markOn(side, 'trapezius-top', topOn(side, BEHIND.nape, 'trapezius'), {
			label: 'Top',
			name: 'Top of the trapezius',
			unwritten: true,
			why: 'On the ring of the nose base level, behind the back edge of the side muscle by a third of the gap between the two edges of that muscle.',
			lines: ['trapezius-back', 'trapezius-top-edge', 'trapezius-cut-neck', 'trapezius-front']
		}),
		markOn(side, 'trapezius-spine-top', topOn(side, BEHIND.spine, 'trapezius'), {
			label: 'Back',
			name: 'Start of the line down the back of the neck',
			unwritten: true,
			why: 'On the ring of the nose base level, halfway between the top of the trapezius and the middle plane.',
			lines: ['trapezius-spine']
		}),
		markOn(side, 'trapezius-slope-mark', () => slopeOn(side), {
			label: 'Slope',
			name: 'Start of the slope of the trapezius',
			faces: wayOf([side, 1, 0]),
			labelAt: 'out',
			coveredBy: CORNER_COVERED,
			why: 'Beside the knob and as high as it, where the back of the neck turns into the slope of the shoulder. It belongs to the body.',
			lines: ['trapezius-forward', 'trapezius-back', 'trapezius-slope']
		}),
		markOn(side, 'trapezius-corner', () => cornerOn(side), {
			label: 'Corner',
			name: 'Corner of the trapezius',
			faces: wayOf([side, 0.3, 1]),
			labelAt: 'above',
			coveredBy: CORNER_COVERED,
			why: 'The side mark of the base of the neck, which is drawn already. The neck turns into the shoulder here. It belongs to the body.',
			lines: ['trapezius-cut-neck', 'trapezius-cut-shoulder']
		}),
		markOn(side, 'bone-two-thirds', boneMark(side, 2 / 3), {
			label: '2/3',
			name: 'Second third of the collarbone',
			coveredBy: BONE_COVERED,
			faces: wayOf([0, 1, 1]),
			labelAt: 'below',
			why: 'Two thirds of the way along the collarbone. The front edge of the trapezius ends here.',
			lines: ['bone-part-2', 'bone-part-3', 'trapezius-front']
		}),
		markOn(
			side,
			'hollow',
			() => {
				const { PIT } = skinLines();
				return pointOn('trapezius', [side * 0.9, PIT[1] + 0.2, PIT[2] - 0.36]);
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
		lines: SIDES.flatMap((side) => [...cutsOf(side), ...linesOf(side)]),
		points: SIDES.flatMap(pointsOf),
		numbers: [
			{
				id: 'trapezius-out',
				value: NECK_HALF,
				unit: 'R',
				ref: 'trapezius-out',
				source: 'measured',
				measure: () => Math.hypot(...plus(besideKnob, KNOB, -1))
			}
		]
	};
}
