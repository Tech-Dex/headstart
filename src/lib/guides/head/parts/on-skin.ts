import { LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { plus } from '#lib/guides/head/form/maths.ts';
import { neckPoseOf } from '#lib/guides/head/form/neck-bend.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import {
	BONE_COVERED,
	partOf,
	roundLines,
	type Round,
	skinLinesFor,
	type SkinLine,
	type SkinPlace
} from '#lib/guides/head/form/skin-lines.ts';
import { RING } from '#lib/guides/head/form/strand.ts';
import type { NeckShape } from '#lib/guides/head/shape.ts';
import { kept, type Line, type NumberRecord, type Point, type Vec3 } from '#lib/guides/lesson.ts';
import { onBody } from './body.ts';
import { earOn, idOn, LIFT, type Sign } from './marks.ts';

export type NeckRecords = { lines: Line[]; points: Point[]; numbers: NumberRecord[] };

type OnSkin = Pick<Line, 'id' | 'label' | 'why'> & {
	colour?: Line['colour'];
	light?: true;
	// over a line that is drawn in the same place
	onTop?: true;
	line: SkinLine;
	// how a round form under the skin is drawn, on every form of the body
	look?: { coveredBy: number; kind?: 'tube'; ring?: number };
	// none for a line in the middle
	side?: Sign;
	// the form of the Step that draws it first
	form: NeckForm;
};

// how deep in the skin a round form still shows
export const UNDER_SKIN = { bone: 0.35, soft: 0.2 } as const;

type OnBone = Pick<Line, 'id' | 'label' | 'why'> & {
	side: Sign;
	colour?: Line['colour'];
	cut?: (places: SkinPlace[]) => SkinPlace[];
};

// Lines on the bones and muscles of the neck. Each form of the body has its own skin, so they are laid on that of the
// Step, and only when something draws them.
export function onSkinOf(head: Head, bend: Bend, shape: NeckShape) {
	const skinLines = (at = bend) => skinLinesFor(head, neckPoseOf(shape, at));
	const { toHead, wayOf } = onBody(bend);
	// shortcut: the bone of the straight neck in every pose, it moves by less than 0.001; use the pose when that shows
	const boneOn = (side: Sign) => skinLines(LINED_UP).bone(side);

	const lifted = ({ at, out }: SkinPlace, by = LIFT) => plus(at, out, by);
	// a line along the collarbone, or this piece of it: it stays on the bone in every Step
	const boneLineOn = ({ side, cut = (places) => places, ...rest }: OnBone): Line =>
		kept({
			colour: '--line-neck',
			...rest,
			id: idOn(rest.id, side),
			label: `${rest.label}, on the side of ${earOn(side)}`,
			kind: 'curve',
			coveredBy: BONE_COVERED,
			get points() {
				return cut(boneOn(side)).map((place) => toHead(lifted(place)));
			}
		} as const);
	const lineOn = ({ line, side, form, onTop, look, ...rest }: OnSkin): Line => {
		const placesOn = (at: Bend, form: NeckForm) => {
			return skinLines(at)
				.on(line, form, side ?? 1)
				.map((place) => lifted(place, onTop && 2.5 * LIFT));
		};
		const laid = new Map<NeckForm, Line>();
		const lineOnForm = (body: string): Line => {
			const form = body as NeckForm;
			const made =
				laid.get(form) ??
				(kept({
					colour: '--line-neck',
					...rest,
					...(side && {
						id: idOn(rest.id, side),
						label: `${rest.label}, on the side of ${earOn(side)}`
					}),
					kind: 'curve',
					...look,
					get points() {
						return placesOn(bend, form).map(toHead);
					},
					onBody: lineOnForm,
					followed: (built: Bend) => {
						const key = `${line} ${form} ${side ?? 1} ${onTop ?? false}`;
						return skinLines(built)
							.followed(key, () => placesOn(built, form), bend)
							.map(toHead);
					}
				} as const) as Line);
			laid.set(form, made);
			return made;
		};
		return lineOnForm(form);
	};
	// A round form under the skin with its rings, for the Step that shows why the lines over it bow.
	const roundOn = ({ round, ...rest }: Omit<OnSkin, 'id' | 'line'> & { round: Round }): Line[] =>
		roundLines(round).map((line, i) =>
			lineOn({
				...rest,
				id: line,
				line,
				look: { coveredBy: UNDER_SKIN.soft, ...(!i && { kind: 'tube', ring: RING }) },
				...(i && {
					label: `Ring: ${rest.label}`,
					why: 'Round the form under the skin. It shows how round or how flat the form is there.',
					colour: '--line-ink',
					light: true
				})
			})
		);
	// a mark on the lines of the skin, which goes along with them while the Stage bends the neck
	type SkinLines = ReturnType<typeof skinLines>;
	const markOnLines = (rest: Omit<Point, 'at'>, placeOn: (lines: SkinLines) => Vec3): Point =>
		kept({
			...rest,
			get at() {
				return toHead(placeOn(skinLines()));
			},
			followed: (built: Bend) => {
				const lines = skinLines(built);
				return toHead(lines.followed(rest.id, () => [placeOn(lines)], bend)[0]!);
			}
		} as const);
	// a place in the frame of the body, on the skin of this form
	const pointOn = (form: NeckForm, place: Vec3) => toHead(skinLines().laid(form, place).at);
	const markOn = (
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
	const topOn = (side: Sign, back: number, form: NeckForm) => () =>
		toHead(skinLines().topOf(side, back, form).at);
	const boneMark = (side: Sign, part: number) => () => toHead(partOf(boneOn(side), part).place.at);
	return { lineOn, roundOn, boneLineOn, pointOn, markOn, markOnLines, topOn, boneMark, skinLines };
}
