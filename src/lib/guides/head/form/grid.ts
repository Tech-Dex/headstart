import type { Vec3 } from '#lib/guides/lesson.ts';
import { clamp, size } from './maths.ts';

export type Grid = {
	step: number;
	from: Vec3;
	count: Vec3;
	unit: number;
};

// the weights of three neighbours, `off` from the middle one: a quadratic spline, so the skin has no creases
const before = (off: number) => 0.5 * (0.5 - off) ** 2;
const middle = (off: number) => 0.75 - off * off;
const after = (off: number) => 0.5 * (0.5 + off) ** 2;

// the distance to the skin of the torso, from the pit of the neck; beyond the grid it is only a guess
export function distancesIn(
	{ step, from, count: [nx, ny, nz], unit }: Grid,
	distances: string
): (place: Vec3) => number {
	const grid = new Int16Array(
		Uint8Array.from(atob(distances), (letter) => letter.charCodeAt(0)).buffer
	);
	return ([side, y, z]: Vec3) => {
		const [a, b, c] = [
			(Math.abs(side) - from[0]) / step,
			(y - from[1]) / step,
			(z - from[2]) / step
		];
		const [u, v, w] = [clamp(a, 1, nx - 2), clamp(b, 1, ny - 2), clamp(c, 1, nz - 2)];
		const [i, j, k] = [Math.round(u), Math.round(v), Math.round(w)];
		const [fu, fv, fw] = [u - i, v - j, w - k];
		const [z0, z1, z2] = [before(fw), middle(fw), after(fw)];
		const [y0, y1, y2] = [before(fv), middle(fv), after(fv)];
		const row = (n: number) => z0 * grid[n - 1]! + z1 * grid[n]! + z2 * grid[n + 1]!;
		const slab = (n: number) => y0 * row(n - nz) + y1 * row(n) + y2 * row(n + nz);
		const n = (i * ny + j) * nz + k;
		const inside =
			before(fu) * slab(n - ny * nz) + middle(fu) * slab(n) + after(fu) * slab(n + ny * nz);
		return inside / unit + step * size(a - u, b - v, c - w);
	};
}
