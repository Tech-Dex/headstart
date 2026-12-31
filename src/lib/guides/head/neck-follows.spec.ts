import { describe, expect, it } from 'vitest';
import { framesOf, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { GRID, neckMesh } from '#lib/guides/head/form-mesh.ts';
import { size } from '#lib/guides/head/form/maths.ts';
import { rebent, straightenedNeck } from '#lib/guides/head/form/neck-bend.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { FINISHED_NECK } from '#lib/guides/head/form/neck-forms.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { FURTHEST, sub } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const built = (bend: Bend) => {
	const made = neckOf(NEUTRAL, bend);
	return {
		mesh: neckMesh(made, GRID.rough),
		pitLevel: made.places.PIT[1],
		awayFromHead: made.awayFromHead
	};
};
type Built = ReturnType<typeof built>;
const vectors = (list: Float32Array) =>
	Array.from({ length: list.length / 3 }, (_, i): Vec3 => [
		list[3 * i]!,
		list[3 * i + 1]!,
		list[3 * i + 2]!
	]);
const furthest = (a: Float32Array, b: Float32Array) => {
	const other = vectors(b);
	return Math.max(...vectors(a).map((p, i) => size(...sub(p, other[i]!))));
};
const bentTo = ({ mesh, pitLevel, awayFromHead }: Built, from: Bend, to: Bend) => {
	const into = {
		positions: new Float32Array(mesh.positions),
		normals: new Float32Array(mesh.normals)
	};
	rebent(straightenedNeck(mesh, pitLevel, from, awayFromHead), to, into);
	return into;
};

const POSES = [['straight', LINED_UP] as const, ...FURTHEST];

describe('the last built neck bent to another pose', () => {
	it.each(POSES)('is unchanged at its own pose: %s', (_, bend) => {
		const neck = built(bend);
		// so little that it still takes the whole way through the straight neck
		const same = bentTo(neck, bend, { ...bend, turn: bend.turn + 1e-6 });
		expect(furthest(same.positions, neck.mesh.positions)).toBeLessThan(1e-3);
		expect(furthest(same.normals, neck.mesh.normals)).toBeLessThan(0.01);
	});

	it.each(FURTHEST)('goes with the head at the top and stays with the body below: %s', (_, to) => {
		const neck = built(LINED_UP);
		const { toBody } = framesOf(to);
		const { positions } = bentTo(neck, LINED_UP, to);
		const before = vectors(neck.mesh.positions);
		const after = vectors(positions);
		const off = (goal: (p: Vec3) => Vec3, holds: (p: Vec3) => boolean) => {
			const there = before.map((p, i) => [p, after[i]!] as const).filter(([p]) => holds(p));
			expect(there.length).toBeGreaterThan(50);
			return Math.max(...there.map(([p, at]) => size(...sub(goal(p), at))));
		};
		expect(off(toBody, ([, y]) => y > -0.5)).toBeLessThan(1e-5);
		expect(
			off(
				(p) => p,
				([, y]) => y < neck.pitLevel + 0.1
			)
		).toBeLessThan(1e-5);
	});

	it.each(FURTHEST)('lies near the neck built for a pose a little further on: %s', (_, to) => {
		const from = { turn: 0.75 * to.turn, lean: 0.75 * to.lean, nod: 0.75 * to.nod };
		const { positions, normals } = bentTo(built(from), from, to);
		const made = neckOf(NEUTRAL, to);
		const { neck } = made.formsOf(FINISHED_NECK);
		const off = vectors(positions)
			.filter(made.ownSkin.neck)
			.filter((p) => made.awayFromHead(p) > 0)
			.map((p) => Math.abs(neck(p)));
		expect(Math.max(...off)).toBeLessThan(0.065);
		for (const n of vectors(normals)) expect(size(...n)).toBeCloseTo(1, 5);
	});

	it.each(FURTHEST)('has normals that face the way its triangles do: %s', (_, to) => {
		const neck = built(LINED_UP);
		const { mesh } = neck;
		const { positions, normals } = bentTo(neck, LINED_UP, to);
		const facing = (at: Float32Array, out: Float32Array) => {
			const [p, n] = [vectors(at), vectors(out)];
			let [well, all] = [0, 0];
			for (let t = 0; t < mesh.index.length; t += 3) {
				const [a, b, c] = [0, 1, 2].map((k) => mesh.index[t + k]!) as [number, number, number];
				const [u, v] = [sub(p[b]!, p[a]!), sub(p[c]!, p[a]!)];
				const face: Vec3 = [
					u[1] * v[2] - u[2] * v[1],
					u[2] * v[0] - u[0] * v[2],
					u[0] * v[1] - u[1] * v[0]
				];
				const [x, y, z] = n[a]!;
				all++;
				if (x * face[0] + y * face[1] + z * face[2] > 0.95 * size(...face)) well++;
			}
			return well / all;
		};
		expect(facing(positions, normals)).toBeGreaterThan(facing(mesh.positions, mesh.normals) - 0.03);
	});
});
