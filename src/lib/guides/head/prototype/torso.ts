import { TORSO_DISTANCES, TORSO_GRID } from './torso-grid.ts';

const { step, from_, count } = TORSO_GRID;
const [nx, ny, nz] = count;
const bytes = Uint8Array.from(atob(TORSO_DISTANCES), (c) => c.charCodeAt(0));
const grid = new Int16Array(bytes.buffer);
const clamp = (t: number, low: number, high: number) => Math.min(high, Math.max(low, t));

// The distance to the skin of the torso, smooth between the grid points (a quadratic spline). The pit is at [0, -2.097, 0.3].
export function torsoAt(side: number, y: number, z: number) {
	const x = Math.abs(side);
	const [a, b, c] = [(x - from_[0]) / step, (y - from_[1]) / step, (z - from_[2]) / step];
	const [u, v, w] = [clamp(a, 1, nx - 2), clamp(b, 1, ny - 2), clamp(c, 1, nz - 2)];
	const [i, j, k] = [Math.round(u), Math.round(v), Math.round(w)];
	const [fu, fv, fw] = [u - i, v - j, w - k];
	const [x0, x1, x2] = [0.5 * (0.5 - fu) ** 2, 0.75 - fu * fu, 0.5 * (0.5 + fu) ** 2];
	const [y0, y1, y2] = [0.5 * (0.5 - fv) ** 2, 0.75 - fv * fv, 0.5 * (0.5 + fv) ** 2];
	const [z0, z1, z2] = [0.5 * (0.5 - fw) ** 2, 0.75 - fw * fw, 0.5 * (0.5 + fw) ** 2];
	const row = (n: number) => z0 * grid[n - 1]! + z1 * grid[n]! + z2 * grid[n + 1]!;
	const slab = (n: number) => y0 * row(n - nz) + y1 * row(n) + y2 * row(n + nz);
	const n = (i * ny + j) * nz + k;
	const inside = (x0 * slab(n - ny * nz) + x1 * slab(n) + x2 * slab(n + ny * nz)) / 10000;
	return inside + step * Math.sqrt((a - u) ** 2 + (b - v) ** 2 + (c - w) ** 2);
}
