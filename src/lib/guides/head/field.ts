import type { Vec3 } from '#lib/guides/lesson.ts';

export const BALL_RADIUS = 1;

const ring = (at: (angle: number) => Vec3): Vec3[] =>
	Array.from({ length: 97 }, (_, i) => at((i / 96) * 2 * Math.PI));
export const browCircle = () =>
	ring((a) => [BALL_RADIUS * Math.sin(a), 0, BALL_RADIUS * Math.cos(a)]);
export const middleCircle = () =>
	ring((a) => [0, BALL_RADIUS * Math.sin(a), BALL_RADIUS * Math.cos(a)]);

export type Field = (p: Vec3) => number;

export const headField: Field = ([x, y, z]) => Math.hypot(x, y, z) - BALL_RADIUS;

// shortcut: assumes `from` is inside the form and the ray leaves it once within `far`; upgrade to sphere tracing when the form gets concave.
export function surfaceDistance(field: Field, from: Vec3, direction: Vec3, far = 10) {
	const length = Math.hypot(...direction);
	const at = (t: number): Vec3 => [
		from[0] + (direction[0] * t) / length,
		from[1] + (direction[1] * t) / length,
		from[2] + (direction[2] * t) / length
	];
	let [inside, outside] = [0, far];
	for (let i = 0; i < 50; i++) {
		const mid = (inside + outside) / 2;
		if (field(at(mid)) < 0) inside = mid;
		else outside = mid;
	}
	return (inside + outside) / 2;
}

export function normal(field: Field, [x, y, z]: Vec3, e = 0.005): Vec3 {
	const g: Vec3 = [
		field([x + e, y, z]) - field([x - e, y, z]),
		field([x, y + e, z]) - field([x, y - e, z]),
		field([x, y, z + e]) - field([x, y, z - e])
	];
	const length = Math.hypot(...g) || 1;
	return [g[0] / length, g[1] / length, g[2] / length];
}
