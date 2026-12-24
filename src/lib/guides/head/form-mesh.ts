import { BALL_RADIUS, type Head } from './field.ts';
import { mesh, type Mesh } from './mesher.ts';

// rough while the learner drags a Shape slider, full for everything else
export const GRID = { rough: 0.06, full: 0.03 };

export function formMesh({ fieldOf, reachOf }: Head, form: string, h: number): Mesh {
	// shortcut: the top and the back are those of the ball, take them from reachOf when a part stands out above or behind it
	const edge = BALL_RADIUS + 2 * h;
	const wide = Math.max(edge, reachOf(form, 0, 1) + 2 * h);
	const floor = -reachOf(form, 1, -1) - 2 * h;
	const front = reachOf(form, 2, 1) + 2 * h;
	return mesh(fieldOf(form), h, [-wide, floor, -edge], [wide, edge, front]);
}
