import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import type { NeckShape } from '#lib/guides/head/shape.ts';
import type { Point } from '#lib/guides/lesson.ts';
import { onBody } from './body.ts';
import { crossLines, roundLines } from '#lib/guides/head/form/skin-lines.ts';
import { bothSides, earOn, idOn, ringAxes, roundSteps, type Sign } from './marks.ts';
import { onSkinOf, type NeckRecords } from './on-skin.ts';

const SIDES = [1, -1] as const;

export const APPLE_ROUND = roundLines('apple-ball');
const APPLE_STEPS = [...APPLE_ROUND, ...crossLines('apple'), 'adams-apple', 'adams-apple-mark'];
export const APPLE_IDS: readonly string[] = APPLE_STEPS;
export const THROAT_STEPS = ['throat-corner', 'throat-under', 'throat-front', ...APPLE_STEPS];
export const VEIN_ROUND_STEPS = roundSteps(
	'vein-tube',
	'vein-tube',
	crossLines('vein').length
).slice(1);
export const VEIN_STEPS = [
	bothSides('vein-start'),
	bothSides('vein-end'),
	bothSides('vein'),
	...VEIN_ROUND_STEPS,
	...crossLines('vein').map(bothSides)
];

// In the middle of the neck: from the chin, which goes with the head, to the pit, which stays with the body.
export function throatRecords(head: Head, bend: Bend, shape: NeckShape): NeckRecords {
	const { lineOn, roundOn, markOnLines } = onSkinOf(head, bend, shape);
	const { wayOf } = onBody(bend);
	const faces = wayOf([0, -0.3, 1]);
	const apple = shape.adamsApple > 0;
	return {
		lines: [
			lineOn({
				id: 'throat-under',
				label: 'Underside of the jaw',
				line: 'under-chin',
				form: 'throat',
				why: 'From the chin back to the corner of the throat, in the middle under the chin.'
			}),
			lineOn({
				id: 'throat-front',
				label: 'Front of the throat',
				line: 'throat',
				form: 'throat',
				why: 'From the corner under the chin down to the pit. Its foot stays with the body, so it bends when the head turns or leans.'
			}),
			...(apple
				? [
						...roundOn({
							round: 'apple-ball',
							form: 'throat',
							label: 'Adam’s apple as a ball',
							why: 'Think of a small ball under the skin. The skin goes over it and makes the bump.'
						}),
						...crossLines('apple').map((line) =>
							lineOn({
								id: line,
								label: 'Cross contour of the Adam’s apple',
								line,
								form: 'throat',
								why: 'Straight across the bump, on the skin: it rises over the ball and falls again.'
							})
						),
						lineOn({
							id: 'adams-apple',
							label: 'Adam’s apple',
							colour: '--line-ink',
							line: 'apple',
							onTop: true,
							form: 'throat',
							why: 'A small bump on the front of the throat, below the corner. It is larger in many men.'
						})
					]
				: [])
		],
		points: [
			markOnLines(
				{
					id: 'throat-corner',
					label: 'Corner',
					name: 'Corner of the throat',
					why: 'Where the underside of the jaw turns down into the neck. It follows only part of a turn of the head.',
					faces,
					labelAt: 'above',
					lines: ['throat-under', 'throat-front']
				},
				(lines) => lines.cornerOfThroat()
			),
			...(apple
				? [
						markOnLines(
							{
								id: 'adams-apple-mark',
								label: 'Adam’s apple',
								name: 'Adam’s apple, where it stands out most',
								why: 'On the front of the throat, about halfway from the corner to the pit.',
								faces,
								lines: ['adams-apple', 'throat-front']
							},
							(lines) => lines.topOfApple()
						)
					]
				: [])
		],
		numbers: []
	};
}

export function veinRecords(head: Head, bend: Bend, shape: NeckShape): NeckRecords {
	const { lineOn, roundOn, markOnLines } = onSkinOf(head, bend, shape);
	const { wayOf } = onBody(bend);
	const endMark = (
		side: Sign,
		end: 0 | -1,
		id: string,
		rest: Pick<Point, 'label' | 'name' | 'why'>
	) =>
		markOnLines(
			{
				...rest,
				id: idOn(id, side),
				name: `${rest.name}, on the side of ${earOn(side)}`,
				unwritten: true,
				labelNear: true,
				outward: wayOf([side, 0, 0]),
				lines: [idOn('vein', side)]
			},
			(lines) => lines.on('vein', 'vein', side).at(end)!.at
		);
	const tubeOf = (side: Sign) => {
		const tube = roundOn({
			round: 'vein-tube',
			side,
			form: 'vein',
			label: 'Vein as a cylinder',
			why: 'A thin bent cylinder just under the skin. It thins out at both ends.'
		});
		return [
			...tube,
			...tube
				.slice(1)
				.flatMap((ring, i) => ringAxes('vein-tube', i + 1, side, 'Vein', ring, wayOf([0, 0, 1])))
		];
	};
	return {
		lines: SIDES.flatMap((side) => [
			lineOn({
				id: 'vein',
				label: 'Vein',
				line: 'vein',
				light: true,
				side,
				form: 'vein',
				why: 'From below the jaw corner across the side muscle to just above the collarbone. It often shows under strain, and its path differs from person to person.'
			}),
			...tubeOf(side),
			...crossLines('vein').map((line) =>
				lineOn({
					id: line,
					label: 'Cross contour of the vein',
					line,
					light: true,
					side,
					form: 'vein',
					why: 'A very short line across the vein, on the skin. It rises only a little, because the vein is a low ridge.'
				})
			)
		]),
		points: SIDES.flatMap((side) => [
			endMark(side, 0, 'vein-start', {
				label: 'Start',
				name: 'Start of the vein',
				why: 'A little below the jaw corner.'
			}),
			endMark(side, -1, 'vein-end', {
				label: 'End',
				name: 'End of the vein',
				why: 'Just above the collarbone, outside the first third mark and behind the second end of the side muscle.'
			})
		]),
		numbers: []
	};
}
