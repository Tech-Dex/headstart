import type { Head } from '#lib/guides/head/field.ts';
import { kept, type Line, type Vec3 } from '#lib/guides/lesson.ts';
import type { Bend } from '#lib/guides/head/bend.ts';
import {
	knobUnder,
	neckSideUnder,
	neckWidthBy,
	pitLevelUnder
} from '#lib/guides/head/form/ball.ts';
import { FLOOR } from '#lib/guides/head/form/neck-grown.ts';
import { NECK_FORMS } from '#lib/guides/head/form/neck-forms.ts';
import { tubeOn } from '#lib/guides/head/form/neck-tube.ts';
import { onBody, OUT, UP } from './body.ts';
import { FORWARD, mirrored, type Sign } from './marks.ts';

type Corner = readonly [Sign, Sign, Sign];

const BOX_WHY = {
	'left-right':
		'An edge of the box round the form. It runs from ear side to ear side, as long as the form is wide.',
	'up-down':
		'An edge of the box round the form. It runs from bottom to top, as long as the form is tall.',
	'front-back':
		'An edge of the box round the form. It runs from back to front, as long as the form is deep.'
};

const BOX_EDGES: readonly [string, string, keyof typeof BOX_WHY, Corner, Corner][] = [
	['box-front-top', 'Front top box edge', 'left-right', [-1, 1, 1], [1, 1, 1]],
	['box-front-bottom', 'Front bottom box edge', 'left-right', [-1, -1, 1], [1, -1, 1]],
	['box-back-top', 'Back top box edge', 'left-right', [-1, 1, -1], [1, 1, -1]],
	['box-back-bottom', 'Back bottom box edge', 'left-right', [-1, -1, -1], [1, -1, -1]],
	['box-front-near', 'Front box edge by E', 'up-down', [1, -1, 1], [1, 1, 1]],
	['box-front-far', 'Front box edge by E′', 'up-down', [-1, -1, 1], [-1, 1, 1]],
	['box-back-near', 'Back box edge by E', 'up-down', [1, -1, -1], [1, 1, -1]],
	['box-back-far', 'Back box edge by E′', 'up-down', [-1, -1, -1], [-1, 1, -1]],
	['box-top-near', 'Top box edge by E', 'front-back', [1, 1, -1], [1, 1, 1]],
	['box-top-far', 'Top box edge by E′', 'front-back', [-1, 1, -1], [-1, 1, 1]],
	['box-bottom-near', 'Bottom box edge by E', 'front-back', [1, -1, -1], [1, -1, 1]],
	['box-bottom-far', 'Bottom box edge by E′', 'front-back', [-1, -1, -1], [-1, -1, 1]]
];

type Reach = { readonly low: readonly number[]; readonly high: readonly number[] };
const AXES = [0, 1, 2] as const;
const cornerOf = ({ low, high }: Reach, corner: Corner) =>
	AXES.map((axis) => (corner[axis] > 0 ? high : low)[axis]!) as unknown as Vec3;

export function boxEdges({ reachOf }: Head, form: string): Line[] {
	const reach = kept({
		get low() {
			return AXES.map((axis) => -reachOf(form, axis, -1));
		},
		get high() {
			return AXES.map((axis) => reachOf(form, axis, 1));
		}
	});
	return BOX_EDGES.map(([id, label, family, from, to]) =>
		kept({
			id: `${form}-${id}`,
			label,
			colour: '--line-ink',
			kind: 'straight',
			family,
			box: form,
			get points() {
				return [cornerOf(reach, from), cornerOf(reach, to)];
			},
			why: BOX_WHY[family]
		})
	);
}

// the torso from the pit of the neck, the same for every shape; measure it again when scripts/torso-grid.ts makes another
const TORSO = { low: [-2.32, FLOOR, -1.35], high: [2.32, 0, 0.96] };

const BODY_BOXES = [
	{
		id: 'neck',
		on: 'neckBox',
		label: 'of the neck',
		forms: NECK_FORMS,
		why: 'An edge of the box round the neck, from the level of the pit up to where it goes in under the head. The slope to the shoulders stays outside it. The box stands straight on the body, so its size changes when the head moves.'
	},
	{
		id: 'torso',
		on: 'torsoBox',
		label: 'of the upper torso',
		forms: NECK_FORMS.filter((form) => form !== 'tube'),
		why: 'An edge of the box round the upper torso, as wide and as deep as the torso and up to the level of the pit. The slope to the neck stays outside it. It moves with the body.'
	}
] as const;

const WAYS = { 'left-right': OUT, 'up-down': UP, 'front-back': FORWARD };

export function bodyBoxEdges(head: Head, bend: Bend, neckWidth: number): Line[] {
	const { toHead, familyOf } = onBody(bend);
	const reach = kept({
		// shortcut: it goes round eight marks of the neck, not its skin, so the skin can come out of it a little (0.12 R while lined up); measure the skin when the box must fit in every pose
		get neck(): Reach {
			const width = neckWidthBy(neckWidth);
			const { PIT, chin, tops, toBody } = tubeOn(head, { ...bend, width });
			const foot = neckSideUnder(chin, width);
			const places = [
				PIT,
				knobUnder(chin),
				foot,
				mirrored(foot, -1),
				...[tops.front, tops.back, tops.side, mirrored(tops.side, -1)].map(toBody)
			];
			const most = (end: 'min' | 'max') =>
				AXES.map((axis) => Math[end](...places.map((place) => place[axis])));
			const [left, , back] = most('min');
			return { low: [left!, PIT[1], back!], high: most('max') };
		},
		get torso(): Reach {
			const pit = pitLevelUnder(head.LEVELS.chin);
			const fromPit = ([x, y, z]: number[]) => [x!, pit + y!, z!];
			return { low: fromPit(TORSO.low), high: fromPit(TORSO.high) };
		}
	});
	return BODY_BOXES.flatMap(({ id: part, label: ofPart, on, forms, why }) =>
		BOX_EDGES.map(([id, label, family, from, to]) =>
			kept({
				id: `${part}-${id}`,
				label: `${label} ${ofPart}`,
				colour: '--line-ink',
				kind: 'straight',
				family: familyOf(family, WAYS[family]),
				bodyBox: { on, forms },
				get points() {
					return [toHead(cornerOf(reach[part], from)), toHead(cornerOf(reach[part], to))];
				},
				why
			} as const)
		)
	);
}
