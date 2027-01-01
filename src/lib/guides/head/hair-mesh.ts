import { cross, eased, plus, unit } from '#lib/guides/head/form/maths.ts';
import type { LockOfHair } from './hair.ts';
import type { Mesh } from './mesher.ts';

export type HairMesh = Mesh & {
	// for each place: how far across its lock of hair, from -1 to 1, how far along it, and the tone of that lock of hair
	strand: Float32Array;
	// which way the hair runs there
	along: Float32Array;
};

const ACROSS = [-1, 0, 1] as const;
// the middle of a strip stands out a little, and its sides turn away, so it takes the light as a round lock of hair
const ROUND = { high: 0.3, turned: 0.75 };

// One strip for each lock of hair, narrower at its root and as wide as `tip` of the rest at its end.
export function hairMesh(hairs: readonly LockOfHair[], tip: number): HairMesh {
	const places = hairs.reduce((sum, { points }) => sum + points.length, 0) * ACROSS.length;
	const [positions, normals, strand, along] = Array.from(
		{ length: 4 },
		() => new Float32Array(3 * places)
	) as [Float32Array, Float32Array, Float32Array, Float32Array];
	const index = new Uint32Array((places / ACROSS.length - hairs.length) * 12);
	let [n, corner] = [0, 0];
	for (const { points, out, tone, wide } of hairs) {
		const last = points.length - 1;
		for (const [i, p] of points.entries()) {
			const part = i / last;
			const way = unit(plus(points[Math.min(last, i + 1)]!, points[Math.max(0, i - 1)]!, -1));
			const side = unit(cross(way, out[i]!));
			const up = cross(side, way);
			const narrow =
				part < 0.15 ? 0.6 + (0.4 * part) / 0.15 : 1 + (tip - 1) * eased((part - 0.55) / 0.45);
			const half = wide * narrow;
			if (i > 0) {
				const [a, b] = [n - 3, n];
				index.set([a, a + 1, b, a + 1, b + 1, b], corner);
				index.set([a + 1, a + 2, b + 1, a + 2, b + 2, b + 1], corner + 6);
				corner += 12;
			}
			for (const across of ACROSS) {
				const place = plus(plus(p, side, across * half), up, across ? 0 : half * ROUND.high);
				positions.set(place, 3 * n);
				normals.set(unit(plus(up, side, across * ROUND.turned)), 3 * n);
				strand.set([across, part, tone], 3 * n);
				along.set(way, 3 * n);
				n++;
			}
		}
	}
	return { positions, normals, index, strand, along };
}
