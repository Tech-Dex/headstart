import { direction } from '#lib/guides/claims.ts';
import { framesOf, type Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import {
	knobUnder,
	NECK_WIDTH,
	neckSideUnder,
	neckWidthBy,
	pitUnder
} from '#lib/guides/head/form/ball.ts';
import type { Line, NumberRecord, Point, StandardMark, Vec3 } from '#lib/guides/lesson.ts';
import { onBody, OUT, UP } from './body.ts';
import { chinPoint } from './jaw.ts';
import {
	between,
	bothSides,
	earOn,
	FORWARD,
	idOn,
	inR,
	mirrored,
	R,
	standardMark,
	sweep,
	type Sign
} from './marks.ts';

export const KNOB_STEPS = ['knob-back', 'ball-back', 'knob-drop', 'knob', 'chin-arc'];
export const NECK_BASE_STEPS = [
	'base-middle',
	bothSides('base-fifths'),
	bothSides('neck-carry'),
	'base-width',
	bothSides('neck-side'),
	'base-oval'
];

const STANDARD_HALF = NECK_WIDTH / 2;
const OVAL_PIECES = 96;
const ARC_PIECES = 24;

// They belong to the body, as the bars of the pit do.
export function neckBaseRecords(
	head: Head,
	bend: Bend,
	neckWidth: number
): { lines: Line[]; points: Point[]; numbers: NumberRecord[]; standards: StandardMark[] } {
	const { toBody, toHead, wayOf, familyOf } = onBody(bend);
	const [, chin, front] = chinPoint(head);
	const pit = pitUnder(chin);
	const knob = knobUnder(chin);
	const middle = between(pit, knob, 0.5);
	const standard = neckSideUnder(chin, NECK_WIDTH);
	const real = neckSideUnder(chin, neckWidthBy(neckWidth));
	const line = (
		from: Vec3,
		to: Vec3,
		rest: Pick<Line, 'id' | 'label' | 'why'> & Partial<Line>
	): Line =>
		({
			colour: '--line-neck',
			kind: 'straight',
			helper: true,
			points: [toHead(from), toHead(to)],
			...rest
		}) as Line;
	const leftRight = familyOf('left-right', OUT);
	const across = [wayOf(UP), wayOf(FORWARD)];
	const width = line(mirrored(standard, -1), standard, {
		id: 'base-width',
		label: 'Line across the base of the neck',
		family: leftRight,
		markParallel: true,
		parallelAt: 0.75,
		parts: 2,
		ends: true,
		across,
		tag: `2 × ${inR(STANDARD_HALF)}`,
		tagAt: 0.25,
		tagBelow: true,
		why: 'Through the middle of the line from the pit to the knob, parallel to the shoulder line. Its two ends are the standard places of the sides of the neck.'
	});
	const fifths = (side: Sign) =>
		line(pit, [pit[0] + side * R, pit[1], pit[2]], {
			id: idOn('base-fifths', side),
			label: `Part of the shoulder line in fifths, on the side of ${earOn(side)}`,
			family: leftRight,
			parts: 5,
			ends: true,
			across,
			why: 'The part of the shoulder line beside the pit, as long as R, in five equal parts. Three of them are half the standard width of the neck.'
		});
	const carry = (side: Sign) =>
		line([side * STANDARD_HALF, pit[1], pit[2]], mirrored(standard, side), {
			id: idOn('neck-carry', side),
			family: 'base-rise',
			label: `Three fifths carried up to the side of ${earOn(side)}`,
			why: 'It carries three fifths of R from the shoulder line up and back to the line across the base of the neck. It is parallel to the line from the pit to the knob.'
		});
	const neckSide = (side: Sign): Point => ({
		id: idOn('neck-side', side),
		label: 'Side',
		name: `Side of the neck, on the side of ${earOn(side)}`,
		why: 'Where the side of the neck meets its base. Its standard place is three fifths of R from the middle of the line between the pit and the knob. It belongs to the body, so a turn or a lean of the head alone leaves it where it is.',
		at: toHead(mirrored(real, side)),
		faces: wayOf([side, 0.3, 1]),
		labelNear: true,
		labelAt: 'out',
		outward: wayOf([side, 0, 0]),
		lines: ['base-width', 'base-oval']
	});
	return {
		lines: [
			line([0, chin, front], [0, chin, -R], {
				id: 'knob-back',
				label: 'Line back from C',
				family: familyOf('front-back', FORWARD),
				markParallel: true,
				parallelAt: 0.6,
				why: 'With the head straight above the body it runs from C straight back, to below the back of the ball. It carries the height of the chin to the back of the neck.'
			}),
			{
				id: 'chin-arc',
				label: 'How C has moved',
				colour: '--line-neck',
				kind: 'curve',
				helper: true,
				points: sweep(0, 1, ARC_PIECES, (part) =>
					toHead(
						framesOf({ turn: bend.turn * part, lean: bend.lean * part }).toBody([0, chin, front])
					)
				),
				why: 'The way of C against the body when the head turns or leans: from the start of the line back, where C is while the head is straight above the body, to C now. With the head straight there is no arc.'
			},
			line([0, 0, -R], [0, chin, -R], {
				id: 'ball-back',
				label: 'Line down from the back of the ball',
				family: familyOf('up-down', UP),
				markParallel: true,
				parallelAt: 0.6,
				why: 'With the head straight above the body it runs from the back of the ball straight down to the height of the chin. The knob is a little in front of its end.'
			}),
			line([0, chin, knob[2]], knob, {
				id: 'knob-drop',
				label: 'A little down to the knob',
				family: familyOf('up-down', UP),
				why: 'By eye: with the head straight above the body, the knob is about as high as the chin, or a little lower.'
			}),
			line(pit, knob, {
				id: 'base-middle',
				label: 'Line from the pit to the knob',
				family: 'base-rise',
				parts: 2,
				across: [wayOf(OUT), wayOf(UP)],
				why: 'It rises from the front of the neck to its back. The sides of the neck are level with its middle.'
			}),
			fifths(1),
			fifths(-1),
			carry(1),
			carry(-1),
			width,
			{
				id: 'base-oval',
				label: 'Base of the neck',
				colour: '--line-neck',
				kind: 'curve',
				points: sweep(0, 2 * Math.PI, OVAL_PIECES, (turn) => {
					const [, y, z] = between(middle, pit, Math.cos(turn));
					return toHead([real[0] * Math.sin(turn), y, z]);
				}),
				why: 'The tilted oval through the pit, the knob and both side marks, high at the back and low at the front. The muscles of a finished neck cover most of it.'
			}
		],
		points: [
			{
				id: 'knob',
				label: 'Knob',
				name: 'Knob at the back of the neck',
				why: 'The small bump where the back of the neck meets the back. It belongs to the body, so a turn or a lean of the head alone leaves it where it is.',
				at: toHead(knob),
				labelThrough: true,
				labelAt: 'below',
				lines: ['knob-back', 'ball-back', 'knob-drop']
			},
			neckSide(1),
			neckSide(-1)
		],
		numbers: [
			{
				id: 'neck-out',
				value: STANDARD_HALF,
				unit: 'R',
				ref: 'base-width',
				source: 'measured',
				measure: () => Math.hypot(...direction(width.points!)) / 2
			}
		],
		standards: [{ ...standardMark('neck-side', 'Side of the neck', standard), toBody }]
	};
}
