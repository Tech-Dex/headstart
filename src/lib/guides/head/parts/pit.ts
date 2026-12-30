import { direction } from '#lib/guides/claims.ts';
import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { pitUnder } from '#lib/guides/head/form/ball.ts';
import type { Line, NumberRecord, Point, Vec3 } from '#lib/guides/lesson.ts';
import { arcOf, onBody, OUT, UP } from './body.ts';
import { chinPoint } from './jaw.ts';
import { FORWARD, inR, LIFT, R } from './marks.ts';

export const PIT_STEPS = [
	'head-top',
	'head-height',
	['part-1', 'part-2', 'part-3'],
	'pit-drop',
	'part-4',
	'pit-back',
	'pit',
	'chin-arc'
];

// They belong to the body: placed on a head that is lined up with it, they turn and lean with the body.
export function pitRecords(
	head: Head,
	bend: Bend
): { lines: Line[]; points: Point[]; numbers: NumberRecord[] } {
	const { toHead, wayOf, familyOf } = onBody(bend);
	// both ways, so that no level view sees every tick end-on
	const across = [wayOf(OUT), wayOf(FORWARD)];
	const [, chin, front] = chinPoint(head);
	const pit = pitUnder(chin);
	const top: Vec3 = [0, R, front];
	const under: Vec3 = [0, pit[1], front];
	const line = (
		from: Vec3,
		to: Vec3,
		rest: Omit<Line, 'colour' | 'kind' | 'points' | 'family'> & { colour?: Line['colour'] }
	): Line => ({
		colour: '--line-neck',
		...rest,
		kind: 'straight',
		points: [toHead(from), toHead(to)],
		family: from[1] === to[1] ? familyOf('front-back', FORWARD) : familyOf('up-down', UP)
	});
	const drop = line([0, chin, front], under, {
		id: 'pit-drop',
		label: 'A third of the height of the head',
		across,
		parts: 1,
		ends: true,
		markSize: 1.6,
		helper: true,
		why: 'As long as one of the three parts of the height of the head. It ends at the height of the pit of the neck. With the head straight above the body it starts at C.'
	});
	const third = (R - chin) / 3;
	const parts = [1, 2, 3, 4].map((n) => {
		const high: Vec3 = [0, R - (n - 1) * third, front + LIFT];
		return line(high, [0, high[1] - third, high[2]], {
			id: `part-${n}`,
			label: n === 4 ? 'One part more' : `Part ${n} of the height of the head`,
			colour: n % 2 ? '--line-ink' : '--line-neck',
			tag: inR(third),
			// clear of the mouth
			...(n === 3 && { tagAt: 0.72 }),
			why: 'One of four equal bars: three make the height of the head, the fourth goes down to the height of the pit of the neck.'
		});
	});
	return {
		lines: [
			...parts,
			line([0, R, 0], top, {
				id: 'head-top',
				parallelAt: 0.5,
				helper: true,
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
				ends: true,
				markSize: 1.6,
				parallelAt: 0.25,
				helper: true,
				why: 'In three equal parts. With the head straight above the body it runs from the height of the top of the ball down to C. One part more gives the height of the pit of the neck.'
			}),
			drop,
			line(under, pit, {
				id: 'pit-back',
				markParallel: true,
				parallelAt: 0.5,
				helper: true,
				label: 'Back to the pit',
				why: 'Straight back on the body to the pit of the neck. With the head straight above the body it starts straight below C, because the pit lies further back than the chin. It is parallel to the line at the top in every pose.'
			}),
			arcOf(bend, [0, chin, front], {
				id: 'chin-arc',
				label: 'How C has moved',
				why: 'The way of C against the body when the head turns or leans: from where C is while the head is straight above the body, to C now. With the head straight there is no arc.'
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
				outward: wayOf([0, 0, 1]),
				lines: ['pit-drop', 'pit-back']
			}
		],
		numbers: [
			{
				id: 'pit-drop',
				value: third,
				unit: 'R',
				ref: 'pit-drop',
				source: 'measured',
				measure: () => Math.hypot(...direction(drop.points!))
			}
		]
	};
}
