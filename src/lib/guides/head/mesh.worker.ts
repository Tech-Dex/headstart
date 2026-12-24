import { BALL_RADIUS, headOf } from './field.ts';
import { mesh } from './mesher.ts';
import type { Shape } from './shape.ts';

const H = 0.03;
// shortcut: the top and the back are those of the ball, take them from reachOf when a part stands out above or behind it
const EDGE = BALL_RADIUS + 2 * H;

export type Order = { form: string; key: string; shape: Shape };

onmessage = ({ data: { form, key, shape } }: MessageEvent<Order>) => {
	// shortcut: a sent shape is a copy, so the head is built again for each form, keep the last one when a slider sends many
	const { fieldOf, reachOf } = headOf(shape);
	const wide = Math.max(EDGE, reachOf(form, 0, 1) + 2 * H);
	const floor = -reachOf(form, 1, -1) - 2 * H;
	const front = reachOf(form, 2, 1) + 2 * H;
	const built = mesh(fieldOf(form), H, [-wide, floor, -EDGE], [wide, EDGE, front]);
	postMessage(
		{ form, key, ...built },
		{ transfer: [built.positions.buffer, built.normals.buffer, built.index.buffer] }
	);
};
