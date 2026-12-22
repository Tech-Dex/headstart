import { BALL_RADIUS, fieldOf, reachOf } from './field.ts';
import { mesh } from './mesher.ts';

const H = 0.03;
const EDGE = BALL_RADIUS + 2 * H;

onmessage = ({ data: form }: MessageEvent<string>) => {
	const floor = -reachOf(form, 1, -1) - 2 * H;
	const front = reachOf(form, 2, 1) + 2 * H;
	const built = mesh(fieldOf(form), H, [-EDGE, floor, -EDGE], [EDGE, EDGE, front]);
	postMessage(
		{ form, ...built },
		{ transfer: [built.positions.buffer, built.normals.buffer, built.index.buffer] }
	);
};
