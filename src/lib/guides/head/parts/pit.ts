import { angleBetween, direction, MAX_PARALLEL_DEGREES } from '#lib/guides/claims.ts';
import { framesOf, type Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { pitUnder } from '#lib/guides/head/form/ball.ts';
import type { Line, NumberRecord, Point, Vec3 } from '#lib/guides/lesson.ts';
import { chinPoint } from './jaw.ts';
import { FORWARD, R } from './marks.ts';

const UP: Vec3 = [0, 1, 0];
const OUT: Vec3 = [1, 0, 0];

export const PIT_STEPS = ['head-top', 'head-height', 'pit-drop', 'pit-back', 'pit'];

// They belong to the body: placed on a head that is lined up with it, they turn and lean with the body.
export function pitRecords(
	head: Head,
	bend: Bend
): { lines: Line[]; points: Point[]; numbers: NumberRecord[] } {
	const { toHead } = framesOf(bend);
	const wayOf = (way: Vec3) => direction([toHead([0, 0, 0]), toHead(way)]);
	// both ways, so that no level view sees every tick end-on
	const across = [wayOf(OUT), wayOf(FORWARD)];
	const [, chin, front] = chinPoint(head);
	const pit = pitUnder(chin);
	const top: Vec3 = [0, R, front];
	const under: Vec3 = [0, pit[1], front];
	const familyOf = (family: string, way: Vec3) =>
		angleBetween(wayOf(way), way) <= MAX_PARALLEL_DEGREES ? { family } : {};
	const line = (
		from: Vec3,
		to: Vec3,
		rest: Pick<Line, 'id' | 'label' | 'why' | 'tag' | 'tagAt' | 'parts' | 'across' | 'markParallel'>
	): Line => ({
		...rest,
		colour: '--line-neck',
		kind: 'straight',
		helper: true,
		points: [toHead(from), toHead(to)],
		...(from[1] === to[1] ? familyOf('front-back', FORWARD) : familyOf('up-down', UP))
	});
	const drop = line([0, chin, front], under, {
		id: 'pit-drop',
		label: 'A third of the height of the head',
		tag: '⅓',
		why: 'As long as one of the three parts of the height of the head. It ends at the height of the pit of the neck. With the head straight above the body it starts at C.'
	});
	return {
		lines: [
			line([0, R, 0], top, {
				id: 'head-top',
				markParallel: true,
				label: 'Line forward, at the top',
				why: 'With the head straight above the body it runs from the top of the ball straight forward, to straight above C. It carries the height of the top to the front.'
			}),
			line(top, [0, chin, front], {
				id: 'head-height',
				markParallel: true,
				label: 'Height of the head',
				parts: 3,
				across,
				tag: '⅓',
				// on the forehead, clear of the features
				tagAt: 1 / 6,
				why: 'In three equal parts. With the head straight above the body it runs from the height of the top of the ball down to C. One part more gives the height of the pit of the neck.'
			}),
			drop,
			line(under, pit, {
				id: 'pit-back',
				label: 'Back to the pit',
				why: 'Straight back on the body to the pit of the neck. With the head straight above the body it starts straight below C, because the pit lies further back than the chin.'
			})
		],
		points: [
			{
				id: 'pit',
				label: 'Pit',
				name: 'Pit of the neck',
				why: 'The small hollow between the inner ends of the two collarbones. It belongs to the body, so a turn or a lean of the head alone leaves it where it is.',
				at: toHead(pit),
				// a little up, so its label stays in a level side view
				faces: wayOf([0, 0.3, 1]),
				lines: ['pit-drop', 'pit-back']
			}
		],
		numbers: [
			{
				id: 'pit-drop',
				value: (R - chin) / 3,
				unit: 'R',
				ref: 'pit-drop',
				source: 'measured',
				measure: () => Math.hypot(...direction(drop.points!))
			}
		]
	};
}
