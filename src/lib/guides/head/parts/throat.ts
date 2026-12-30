import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import type { NeckShape } from '#lib/guides/head/shape.ts';
import { kept, type Line, type NumberRecord, type Point } from '#lib/guides/lesson.ts';
import { onBody } from './body.ts';
import { bothSides, type Sign } from './marks.ts';
import { onSkinOf } from './on-skin.ts';

const SIDES = [1, -1] as const;

export const APPLE_IDS: readonly string[] = ['adams-apple', 'adams-apple-mark'];
export const THROAT_STEPS = ['throat-corner', 'throat-under', 'throat-front', ...APPLE_IDS];
export const VEIN_STEPS = [bothSides('vein-start'), bothSides('vein-end'), bothSides('vein')];

type NeckRecords = { lines: Line[]; points: Point[]; numbers: NumberRecord[] };

// In the middle of the neck: from the chin, which goes with the head, to the pit, which stays with the body.
export function throatRecords(head: Head, bend: Bend, shape: NeckShape): NeckRecords {
	const { lineOn, skinLines } = onSkinOf(head, bend, shape);
	const { toHead, wayOf } = onBody(bend);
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
			kept({
				id: 'throat-corner',
				label: 'Corner',
				name: 'Corner of the throat',
				why: 'Where the underside of the jaw turns down into the neck. It follows only part of a turn of the head.',
				faces,
				labelAt: 'above',
				lines: ['throat-under', 'throat-front'],
				get at() {
					return toHead(skinLines().cornerOfThroat());
				}
			} as const),
			...(apple
				? [
						kept({
							id: 'adams-apple-mark',
							label: 'Adam’s apple',
							name: 'Adam’s apple, where it stands out most',
							why: 'On the front of the throat, about halfway from the corner to the pit.',
							faces,
							lines: ['adams-apple', 'throat-front'],
							get at() {
								return toHead(skinLines().topOfApple());
							}
						} as const)
					]
				: [])
		],
		numbers: []
	};
}

export function veinRecords(head: Head, bend: Bend, shape: NeckShape): NeckRecords {
	const { lineOn, markOn, skinLines } = onSkinOf(head, bend, shape);
	const { toHead } = onBody(bend);
	const endOf = (side: Sign, end: 0 | -1) => () =>
		toHead(skinLines().on('vein', 'vein', side).at(end)!.at);
	return {
		lines: SIDES.map((side) =>
			lineOn({
				id: 'vein',
				label: 'Vein',
				line: 'vein',
				light: true,
				side,
				form: 'vein',
				why: 'From below the jaw corner across the side muscle to just above the collarbone. It often shows under strain, and its path differs from person to person.'
			})
		),
		points: SIDES.flatMap((side) => [
			markOn(side, 'vein-start', endOf(side, 0), {
				label: 'Start',
				name: 'Start of the vein',
				unwritten: true,
				why: 'A little below the jaw corner.',
				lines: ['vein']
			}),
			markOn(side, 'vein-end', endOf(side, -1), {
				label: 'End',
				name: 'End of the vein',
				unwritten: true,
				why: 'Just above the collarbone, outside the first third mark and behind the second end of the side muscle.',
				lines: ['vein']
			})
		]),
		numbers: []
	};
}
