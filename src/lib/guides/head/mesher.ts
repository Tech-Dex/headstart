import type { Vec3 } from '#lib/guides/lesson.ts';
import { normal, type Field } from './field.ts';

export type Mesh = { positions: Float32Array; normals: Float32Array; index: Uint32Array };

const AXES = [0, 1, 2] as const;
const corner = (c: number): Vec3 => [c & 1, (c >> 1) & 1, (c >> 2) & 1];
const EDGES = [1, 2, 4].flatMap((bit) =>
	[0, 1, 2, 3, 4, 5, 6, 7]
		.filter((c) => !(c & bit))
		.map((c): [Vec3, Vec3] => [corner(c), corner(c | bit)])
);

// A field never changes faster than the distance walked, so one sample in the middle of a block
// tells when the surface cannot reach it.
const BLOCK = 4;

export function mesh(field: Field, h: number, lo: Vec3, hi: Vec3): Mesh {
	const [nx, ny, nz] = AXES.map((axis) => Math.ceil((hi[axis] - lo[axis]) / h) + 1) as [
		number,
		number,
		number
	];
	const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
	const v = new Float32Array(nx * ny * nz);
	const sample = (i: number, j: number, k: number) =>
		field([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h]);
	const middle = (BLOCK - 1) / 2;
	const reach = (middle * Math.sqrt(3) + 1) * h;
	for (let bk = 0; bk < nz; bk += BLOCK)
		for (let bj = 0; bj < ny; bj += BLOCK)
			for (let bi = 0; bi < nx; bi += BLOCK) {
				const mid = sample(bi + middle, bj + middle, bk + middle);
				const far = Math.abs(mid) > reach;
				for (let k = bk; k < Math.min(bk + BLOCK, nz); k++)
					for (let j = bj; j < Math.min(bj + BLOCK, ny); j++)
						for (let i = bi; i < Math.min(bi + BLOCK, nx); i++)
							v[at(i, j, k)] = far ? mid : sample(i, j, k);
			}
	const value = (n: number) => v[n]!;

	const positions: number[] = [];
	const cell = new Int32Array(v.length).fill(-1);
	const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => at(...corner(c)));
	// most cells are far from the surface
	const crossed = (n: number) => {
		const inside = value(n) < 0;
		for (const c of corners) if (value(n + c) < 0 !== inside) return true;
		return false;
	};
	for (let k = 0; k < nz - 1; k++)
		for (let j = 0; j < ny - 1; j++)
			for (let i = 0; i < nx - 1; i++) {
				if (!crossed(at(i, j, k))) continue;
				const sum: [number, number, number] = [0, 0, 0];
				let hits = 0;
				for (const [a, b] of EDGES) {
					const va = value(at(i + a[0], j + a[1], k + a[2]));
					const vb = value(at(i + b[0], j + b[1], k + b[2]));
					if (va < 0 === vb < 0) continue;
					const t = va / (va - vb);
					for (const axis of AXES) sum[axis] += a[axis] + (b[axis] - a[axis]) * t;
					hits++;
				}
				cell[at(i, j, k)] = positions.length / 3;
				const grid = [i, j, k] as const;
				for (const axis of AXES) positions.push(lo[axis] + (grid[axis] + sum[axis] / hits) * h);
			}

	const index: number[] = [];
	const step = [1, nx, nx * ny] as const;
	const cellAt = (n: number) => cell[n]!;
	for (let k = 1; k < nz - 1; k++)
		for (let j = 1; j < ny - 1; j++)
			for (let i = 1; i < nx - 1; i++) {
				const p = at(i, j, k);
				for (const axis of AXES) {
					const inside = value(p) < 0;
					if (inside === value(p + step[axis]) < 0) continue;
					const [b, c] = [step[(axis + 1) % 3]!, step[(axis + 2) % 3]!];
					const quad = [cellAt(p - b - c), cellAt(p - c), cellAt(p), cellAt(p - b)] as const;
					const [q0, q1, q2, q3] = inside ? quad : ([quad[3], quad[2], quad[1], quad[0]] as const);
					index.push(q0, q1, q2, q0, q2, q3);
				}
			}

	const normals = new Float32Array(positions.length);
	for (let n = 0; n < positions.length; n += 3)
		normals.set(normal(field, [positions[n]!, positions[n + 1]!, positions[n + 2]!], h / 4), n);
	return { positions: new Float32Array(positions), normals, index: new Uint32Array(index) };
}
