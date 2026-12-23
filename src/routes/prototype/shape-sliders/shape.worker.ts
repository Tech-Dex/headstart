import { BALL_RADIUS, fieldOf, reachOf } from '#lib/guides/head/field.ts';
import { mesh } from '#lib/guides/head/mesher.ts';

onmessage = ({ data: { id, form, h } }: MessageEvent<{ id: number; form: string; h: number }>) => {
	const started = performance.now();
	const edge = BALL_RADIUS + 2 * h;
	const built = mesh(
		fieldOf(form),
		h,
		[-edge, -reachOf(form, 1, -1) - 2 * h, -edge],
		[edge, edge, reachOf(form, 2, 1) + 2 * h]
	);
	postMessage(
		{ id, ms: performance.now() - started, ...built },
		{ transfer: [built.positions.buffer, built.normals.buffer, built.index.buffer] }
	);
};
