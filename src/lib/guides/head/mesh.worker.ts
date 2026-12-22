import { BALL_RADIUS, fieldOf } from './field.ts';
import { mesh } from './mesher.ts';

const H = 0.03;
const EDGE = BALL_RADIUS + 2 * H;

onmessage = ({ data: form }: MessageEvent<string>) => {
	const built = mesh(fieldOf(form), H, [-EDGE, -EDGE, -EDGE], [EDGE, EDGE, EDGE]);
	postMessage(
		{ form, ...built },
		{ transfer: [built.positions.buffer, built.normals.buffer, built.index.buffer] }
	);
};
