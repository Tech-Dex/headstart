import { headOf } from './field.ts';
import { formMesh, GRID } from './form-mesh.ts';
import type { Order } from './forms.ts';

onmessage = ({ data: { form, shape, rough } }: MessageEvent<Order>) => {
	// shortcut: a sent shape is a copy, so the head is built again for each form, keep the last one when that takes more than a millisecond
	const built = formMesh(headOf(shape), form, rough ? GRID.rough : GRID.full);
	postMessage(built, {
		transfer: [built.positions.buffer, built.normals.buffer, built.index.buffer]
	});
};
