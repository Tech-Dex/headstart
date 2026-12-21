import { BALL_RADIUS, headField } from './field.ts';
import { mesh } from './mesher.ts';

const H = 0.03;
const EDGE = BALL_RADIUS + 2 * H;

onmessage = ({ data: form }: MessageEvent<string>) => {
	// shortcut: every form state meshes the bare ball; pass the form to the field when the side slices arrive.
	const built = mesh(headField, H, [-EDGE, -EDGE, -EDGE], [EDGE, EDGE, EDGE]);
	postMessage(
		{ form, ...built },
		{ transfer: [built.positions.buffer, built.normals.buffer, built.index.buffer] }
	);
};
