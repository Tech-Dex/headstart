import { headOf } from './field.ts';
import { GRID, neckMesh, torsoMesh } from './form-mesh.ts';
import { neckOn, PLAIN_NECK } from '#lib/guides/head/form/neck.ts';
import type { Order } from './forms.ts';
import type { Mesh } from './mesher.ts';

// the torso comes with the first neck only: after that it moves up and down with the pit
export type BuiltNeck = { neck: Mesh; torso?: Mesh; pitLevel: number };

let torsoSent = false;

onmessage = ({ data: { shape, rough } }: MessageEvent<Order>) => {
	const made = neckOn(headOf(shape), PLAIN_NECK);
	const pitLevel = made.places.PIT[1];
	const built: BuiltNeck = { neck: neckMesh(made, rough ? GRID.rough : GRID.full), pitLevel };
	if (!torsoSent) {
		built.torso = torsoMesh(made);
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
