import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Field } from '#lib/guides/head/form/maths.ts';

export type Mesh = { positions: Float32Array; normals: Float32Array; index: Uint32Array };

const AXES = [0, 1, 2] as const;
const corner = (c: number): Vec3 => [c & 1, (c >> 1) & 1, (c >> 2) & 1];
const EDGES = [1, 2, 4].flatMap((bit) =>
	[0, 1, 2, 3, 4, 5, 6, 7]
		.filter((c) => !(c & bit))
		.map((c): [Vec3, Vec3] => [corner(c), corner(c | bit)])
);

// A field never changes faster than the distance walked, so one sample in the middle of a block
// tells when the surface cannot reach it. A block that it can reach is asked again in halves.
const BLOCK = 4;
const HALF = BLOCK / 2;

// A mirrored form is the same on both sides of x = 0, so only one half is sampled.
// Between the two distances from the middle in fine, the layers from side to side lie half as far apart.
export function mesh(
	field: Field,
	h: number,
	from: Vec3,
	hi: Vec3,
	fine: readonly [number, number] = [0, 0],
	mirrored = true
): Mesh {
	const out = [0];
	const wide = Math.max(hi[0], -from[0]);
	for (let x = 0; x < wide; out.push(x)) x += x >= fine[0] && x < fine[1] ? h / 2 : h;
	const half = out.length - 1;
	const across = (i: number) => (i < half ? -out[half - i]! : out[i - half]!);
	const lo = [from[1], from[2]] as const;
	const nx = 2 * half + 1;
	const last = mirrored ? half : nx - 1;
	const [ny, nz] = ([1, 2] as const).map((axis) => Math.ceil((hi[axis] - from[axis]) / h) + 1) as [
		number,
		number
	];
	const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
	const v = new Float32Array(nx * ny * nz);
	const sample = (x: number, j: number, k: number) => field([x, lo[0] + j * h, lo[1] + k * h]);
	const [middle, halfMiddle] = [(BLOCK - 1) / 2, (HALF - 1) / 2];
	const [reach, halfReach] = [middle, halfMiddle].map((to) => (to * Math.sqrt(3) + 1) * h) as [
		number,
		number
	];
	// gives every place of a block this value, or samples each one
	const fill = (bi: number, bj: number, bk: number, block: number, value?: number) => {
		for (let k = bk; k < Math.min(bk + block, nz); k++)
			for (let j = bj; j < Math.min(bj + block, ny); j++)
				for (let i = bi; i <= Math.min(bi + block - 1, last); i++) {
					const sampled = value ?? sample(across(i), j, k);
					v[at(i, j, k)] = sampled;
					if (mirrored) v[at(nx - 1 - i, j, k)] = sampled;
				}
	};
	for (let bk = 0; bk < nz; bk += BLOCK)
		for (let bj = 0; bj < ny; bj += BLOCK)
			for (let bi = 0; bi <= last; bi += BLOCK) {
				const x = (across(bi) + across(Math.min(bi + BLOCK - 1, nx - 1))) / 2;
				const mid = sample(x, bj + middle, bk + middle);
				if (Math.abs(mid) > reach) {
					fill(bi, bj, bk, BLOCK, mid);
					continue;
				}
				for (let k = bk; k < Math.min(bk + BLOCK, nz); k += HALF)
					for (let j = bj; j < Math.min(bj + BLOCK, ny); j += HALF)
						for (let i = bi; i <= Math.min(bi + BLOCK - 1, last); i += HALF) {
							const x = (across(i) + across(Math.min(i + HALF - 1, nx - 1))) / 2;
							const near = sample(x, j + halfMiddle, k + halfMiddle);
							fill(i, j, k, HALF, Math.abs(near) > halfReach ? near : undefined);
						}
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
				positions.push(
					across(i) + (sum[0] / hits) * (across(i + 1) - across(i)),
					lo[0] + (j + sum[1] / hits) * h,
					lo[1] + (k + sum[2] / hits) * h
				);
			}

	const quads: number[] = [];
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
					if (inside) quads.push(...quad);
					else quads.push(quad[3], quad[2], quad[1], quad[0]);
				}
			}

	const twin: number[] = [];
	if (mirrored)
		for (let k = 0; k < nz - 1; k++)
			for (let j = 0; j < ny - 1; j++)
				for (let i = 0; i < nx - 1; i++) {
					const n = cellAt(at(i, j, k));
					if (n >= 0) twin[n] = cellAt(at(nx - 2 - i, j, k));
				}
	return smooth(field, h, positions, quads, twin);
}

// an edge is split when its ends face this much apart (the cosine) or more
const BEND = 0.97;
const PASSES = 2;

// Lays every vertex on the surface, and halves the edges where the surface bends. A split edge is split
// for both of its triangles, so the mesh stays closed.
// shortcut: at a sharp crease a few tiny triangles fold over, which shows from about 3x zoom; give creases their own vertices when learners need to look closer
function smooth(
	field: Field,
	h: number,
	positions: number[],
	quads: number[],
	twin: number[]
): Mesh {
	const normals: number[] = [];
	const e = h / 8;
	const settle = (n: number) => {
		const other = twin[n];
		if (other !== undefined && normals[3 * other] !== undefined) {
			for (const list of [positions, normals]) {
				list[3 * n] = -list[3 * other]!;
				list[3 * n + 1] = list[3 * other + 1]!;
				list[3 * n + 2] = list[3 * other + 2]!;
			}
			return;
		}
		const [x, y, z] = [positions[3 * n]!, positions[3 * n + 1]!, positions[3 * n + 2]!];
		// four corners of a tetrahedron give the slope and the value with four samples
		const a = field([x + e, y - e, z - e]);
		const b = field([x - e, y - e, z + e]);
		const c = field([x - e, y + e, z - e]);
		const d = field([x + e, y + e, z + e]);
		const [gx, gy, gz] = [a - b - c + d, c + d - a - b, b + d - a - c];
		const length = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
		const slope = length / (4 * e);
		const off = clamp((a + b + c + d) / 4 / Math.max(slope, 0.5), h / 2);
		positions[3 * n] = x - (off * gx) / length;
		positions[3 * n + 1] = y - (off * gy) / length;
		positions[3 * n + 2] = z - (off * gz) / length;
		normals[3 * n] = gx / length;
		normals[3 * n + 1] = gy / length;
		normals[3 * n + 2] = gz / length;
	};
	for (let n = 0; n < positions.length / 3; n++) settle(n);

	const facing = (a: number, b: number) =>
		normals[3 * a]! * normals[3 * b]! +
		normals[3 * a + 1]! * normals[3 * b + 1]! +
		normals[3 * a + 2]! * normals[3 * b + 2]!;
	// cut each quad along the bend, not across it
	let triangles: number[] = [];
	for (let q = 0; q < quads.length; q += 4) {
		const [a, b, c, d] = [quads[q]!, quads[q + 1]!, quads[q + 2]!, quads[q + 3]!];
		if (facing(a, c) >= facing(b, d)) triangles.push(a, b, c, a, c, d);
		else triangles.push(a, b, d, b, c, d);
	}
	for (let pass = 0; pass < PASSES; pass++) {
		const before = positions.length / 3;
		const middles = new Map<number, number>();
		const key = (a: number, b: number) => Math.min(a, b) * before + Math.max(a, b);
		const middle = (a: number, b: number) => {
			if (facing(a, b) > BEND) return undefined;
			const known = middles.get(key(a, b));
			if (known !== undefined) return known;
			const made = positions.length / 3;
			for (let axis = 0; axis < 3; axis++)
				positions.push((positions[3 * a + axis]! + positions[3 * b + axis]!) / 2);
			const [ta, tb] = [twin[a], twin[b]];
			const other = ta === undefined || tb === undefined ? undefined : middles.get(key(ta, tb));
			if (other !== undefined) {
				twin[made] = other;
				twin[other] = made;
			}
			middles.set(key(a, b), made);
			settle(made);
			return made;
		};
		const next: number[] = [];
		for (let t = 0; t < triangles.length; t += 3) {
			const [a, b, c] = [triangles[t]!, triangles[t + 1]!, triangles[t + 2]!];
			const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
			const ring = [a, ab, b, bc, c, ca].filter((n) => n !== undefined);
			if (ring.length === 3) next.push(a, b, c);
			else if (ab !== undefined && bc !== undefined && ca !== undefined)
				next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
			else {
				// start at a new vertex, so that no piece is flat
				const first = ring.findIndex((n) => n >= before);
				for (let i = 1; i < ring.length - 1; i++)
					next.push(
						ring[first]!,
						ring[(first + i) % ring.length]!,
						ring[(first + i + 1) % ring.length]!
					);
			}
		}
		triangles = next;
	}
	return {
		positions: new Float32Array(positions),
		normals: new Float32Array(normals),
		index: new Uint32Array(triangles)
	};
}

const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));
