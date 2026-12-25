import type { Head } from '#lib/guides/head/field.ts';
import { kept, type Line, type Vec3 } from '#lib/guides/lesson.ts';
import type { Sign } from './marks.ts';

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

const AXES = [0, 1, 2] as const;

export function boxEdges({ reachOf }: Head, form: string): Line[] {
	const reach = kept({
		get low() {
			return AXES.map((axis) => -reachOf(form, axis, -1));
		},
		get high() {
			return AXES.map((axis) => reachOf(form, axis, 1));
		}
	});
	const at = (corner: Corner) =>
		AXES.map((axis) => (corner[axis] > 0 ? reach.high : reach.low)[axis]!) as unknown as Vec3;
	return BOX_EDGES.map(([id, label, family, from, to]) =>
		kept({
			id: `${form}-${id}`,
			label,
			colour: '--line-ink',
			kind: 'straight',
			family,
			box: form,
			get points() {
				return [at(from), at(to)];
			},
			why: BOX_WHY[family]
		})
	);
}
