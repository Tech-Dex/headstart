import { addedTo, GRID, neckMesh, outlinedFirst, torsoMesh, type Outlined } from './form-mesh.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { straightenedNeck, type Straightened } from '#lib/guides/head/form/neck-bend.ts';
import { solvedLines, type SolvedLines } from '#lib/guides/head/form/skin-lines.ts';
import { NECK_FORMS, SHADED_FORMS, type NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { LINED_UP } from './bend.ts';
import type { Order } from './forms.ts';

export type NeckOrder = Order & { form: NeckForm; withTorso: boolean };
export type BuiltNeck = {
	neck: Outlined;
	follows: Straightened;
	torso?: Outlined;
	pitLevel: number;
	lines: SolvedLines;
};

onmessage = ({
	data: { form, shape, bend = LINED_UP, rough, withTorso }
}: MessageEvent<NeckOrder>) => {
	const made = neckOf(shape, bend);
	const pitLevel = made.places.PIT[1];
	const neck = outlinedFirst(
		neckMesh(made, rough ? GRID.rough : GRID.full, form),
		made.ownSkin.neck
	);
	const before = SHADED_FORMS.includes(form) && NECK_FORMS[NECK_FORMS.indexOf(form) - 1];
	if (before) neck.added = addedTo(made.formsOf(before).neck, made.ownSkin.neck, neck);
	const follows = straightenedNeck(neck, pitLevel, bend, made.awayFromHead, made.restsOf(form));
	const built: BuiltNeck = {
		neck,
		follows,
		pitLevel,
		lines: solvedLines(shape, bend, form)
	};
	if (withTorso) {
		// it stays on the Stage under every other turn and lean, so it is that of the straight neck
		const straight = neckOf(shape);
		const torso = torsoMesh(straight, form, rough ? GRID.roughTorso : GRID.torso);
		built.torso = outlinedFirst(torso, straight.ownSkin.torso);
		if (before)
			built.torso.added = addedTo(
				straight.formsOf(before).torso,
				straight.ownSkin.torso,
				built.torso
			);
		// from the pit, so that the Stage can move it
		const { positions } = built.torso;
		for (let i = 1; i < positions.length; i += 3) positions[i]! -= pitLevel;
	}
	const parts = [built.neck, ...(built.torso ? [built.torso] : [])];
	const { straight, upright, moves, onHead } = follows;
	postMessage(built, {
		transfer: [
			...parts.flatMap(({ positions, normals, index, added }) => [
				...[positions, normals, index],
				...(added ? [added] : [])
			]),
			...[straight, upright, moves, onHead],
			...built.lines.laid.values()
		].map(({ buffer }) => buffer)
	});
};
