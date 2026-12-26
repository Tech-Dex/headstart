import type { Head } from './field.ts';
import { BALL_RADIUS, SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { mesh, type Mesh } from './mesher.ts';

// rough while the learner drags a Shape slider, full for everything else
export const GRID = { rough: 0.06, full: 0.03 };

export function formMesh({ fieldOf, reachOf, EAR }: Head, form: string, h: number): Mesh {
	// shortcut: the top and the back are those of the ball, take them from reachOf when a part stands out above or behind it
	const edge = BALL_RADIUS + 2 * h;
	const wide = Math.max(edge, reachOf(form, 0, 1) + 2 * h);
	const floor = -reachOf(form, 1, -1) - 2 * h;
	const front = reachOf(form, 2, 1) + 2 * h;
	// the ears are thin from side to side, and so is the gap behind them
	const ears: [number, number] | undefined = form.startsWith('ears')
		? [SLICE_OUT - 0.03, EAR.corner[0] + 0.03]
		: undefined;
	return mesh(fieldOf(form), h, [-wide, floor, -edge], [wide, edge, front], ears);
}
