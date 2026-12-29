import { framesOf, type Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import { neckWidthBy } from '#lib/guides/head/form/ball.ts';
import { plus } from '#lib/guides/head/form/maths.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { skinLinesFor, type SkinLine, type SkinPlace } from '#lib/guides/head/form/skin-lines.ts';
import { kept, type Line, type Vec3 } from '#lib/guides/lesson.ts';
import { earOn, idOn, LIFT, type Sign } from './marks.ts';

type OnSkin = Pick<Line, 'id' | 'label' | 'why'> & {
	line: SkinLine;
	side: Sign;
	// the form of the Step that draws it first
	form: NeckForm;
	colour?: Line['colour'];
	// only this piece of it
	cut?: (places: readonly SkinPlace[]) => SkinPlace[];
};

// Lines on the bones and muscles of the neck. Each form of the body has its own skin, so they are laid on that of the
// Step, and only when something draws them.
export function onSkinOf(head: Head, bend: Bend, neckWidth: number) {
	const width = neckWidthBy(neckWidth);
	const skinLines = (at = bend) => skinLinesFor(head, { ...at, width });
	const { toHead } = framesOf(bend);

	const lineOn = ({ line, side, form, cut, ...rest }: OnSkin): Line => {
		const placesOn = (at: Bend, form: NeckForm) => {
			const all = skinLines(at).on(line, form, side);
			return (cut?.(all) ?? all).map(({ at, out }) => plus(at, out, LIFT));
		};
		const laid = new Map<NeckForm, Line>();
		const onBody = (body: string): Line => {
			const form = body as NeckForm;
			const made =
				laid.get(form) ??
				kept({
					colour: '--line-neck',
					...rest,
					id: idOn(rest.id, side),
					label: `${rest.label}, on the side of ${earOn(side)}`,
					kind: 'curve',
					get points() {
						return placesOn(bend, form).map(toHead);
					},
					onBody,
					followed: (built: Bend) => {
						const { followed } = skinLines(built);
						return placesOn(built, form).map((place) => toHead(followed(place, bend)));
					}
				} as const);
			laid.set(form, made);
			return made;
		};
		return onBody(form);
	};
	// a place in the frame of the body, on the skin of this form
	const pointOn = (form: NeckForm, place: Vec3) => toHead(skinLines().laid(form, place).at);
	return { lineOn, pointOn, skinLines };
}
