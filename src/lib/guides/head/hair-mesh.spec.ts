import { expect, it } from 'vitest';
import { cross, dot } from '#lib/guides/head/form/maths.ts';
import { hairMesh } from '#lib/guides/head/hair-mesh.ts';
import { sub } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

it('a lock of hair is a strip as wide as the lock, which faces out and ends in a tip', () => {
	const points = [0, 1, 2, 3, 4].map((y): Vec3 => [0, -y, 0]);
	const out = points.map((): Vec3 => [0, 0, 1]);
	const made = hairMesh([{ points, out, tone: 0.9, wide: 0.1 }], 0.2);
	const at = (n: number): Vec3 => [
		made.positions[3 * n]!,
		made.positions[3 * n + 1]!,
		made.positions[3 * n + 2]!
	];
	const widths = points.map((_, i) => Math.abs(at(3 * i)[0] - at(3 * i + 2)[0]));
	expect(Math.max(...widths)).toBeCloseTo(0.2, 5);
	expect(widths.at(-1)).toBeCloseTo(0.04, 5);
	expect(made.index).toHaveLength(4 * 4 * 3);
	for (let t = 0; t < made.index.length; t += 3) {
		const [a, b, c] = [...made.index.subarray(t, t + 3)].map(at) as [Vec3, Vec3, Vec3];
		expect(dot(cross(sub(b, a), sub(c, a)), [0, 0, 1])).toBeGreaterThan(0);
	}
	expect(made.strand[2]).toBeCloseTo(0.9, 5);
});
