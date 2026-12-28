import { headOf } from './field.ts';
import { GRID, neckMesh, outlinedFirst, torsoMesh, type Outlined } from './form-mesh.ts';
import { neckOn, PLAIN_NECK } from '#lib/guides/head/form/neck.ts';
import type { Order } from './forms.ts';

// the torso comes with the first neck only: after that it moves up and down with the pit
export type BuiltNeck = { neck: Outlined; torso?: Outlined; pitLevel: number };

let torsoSent = false;

onmessage = ({ data: { shape, rough } }: MessageEvent<Order>) => {
	const made = neckOn(headOf(shape), PLAIN_NECK);
	const pitLevel = made.places.PIT[1];
	const built: BuiltNeck = {
		neck: outlinedFirst(neckMesh(made, rough ? GRID.rough : GRID.full), made.ownSkin.neck),
		pitLevel
	};
	if (!torsoSent) {
		built.torso = outlinedFirst(torsoMesh(made), made.ownSkin.torso);
		// from the pit, so that the Stage can move it
		const { positions } = built.torso;
		for (let i = 1; i < positions.length; i += 3) positions[i]! -= pitLevel;
		torsoSent = true;
	}
	const parts = [built.neck, ...(built.torso ? [built.torso] : [])];
	postMessage(built, {
		transfer: parts.flatMap(({ positions, normals, index }) => [
			positions.buffer,
			normals.buffer,
			index.buffer
		])
	});
};
