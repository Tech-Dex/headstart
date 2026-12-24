import { headOf, type Head } from '#lib/guides/head/field.ts';
import type { Mesh } from '#lib/guides/head/mesher.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { ballsOf, ellipsesOf } from '#lib/guides/head/projection.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import type { Line, Vec3 } from '#lib/guides/lesson.ts';

export const neutral = headOf(NEUTRAL);
export const { fieldOf } = neutral;
export const BALLS = ballsOf(neutral);
export const ELLIPSE_AXES = ellipsesOf(neutral);

export const { lessons } = resolveHead(NEUTRAL);
export const lessonOf = (id: string) => lessons.find((l) => l.id === id)!;
export const lesson = lessonOf('construction');
export const line = (id: string) => lesson.lines.find((l) => l.id === id)!;
export const point = (id: string) => lesson.points.find((p) => p.id === id)!.at;
export const step = (slug: string) => lesson.steps.find((s) => s.slug === slug)!;

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const degrees = (u: Vec3, v: Vec3) =>
	(Math.acos(Math.min(1, Math.abs(dot(u, v)) / Math.hypot(...u) / Math.hypot(...v))) * 180) /
	Math.PI;
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
	a[0] + t * (b[0] - a[0]),
	a[1] + t * (b[1] - a[1]),
	a[2] + t * (b[2] - a[2])
];
export const ends = (l: Line): Vec3 => sub(l.points!.at(-1)!, l.points![0]!);

export function distanceToPolyline(p: Vec3, points: readonly Vec3[]) {
	return Math.min(
		...points.slice(1).map((b, i) => {
			const a = points[i]!;
			const ab = sub(b, a);
			const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)));
			return Math.hypot(...sub(p, [a[0] + t * ab[0], a[1] + t * ab[1], a[2] + t * ab[2]]));
		})
	);
}

export const tickHeight = (id: string) => point(id)[1];

export const close = (a: Vec3, b: Vec3, reach = 1e-6) => Math.hypot(...sub(a, b)) < reach;
export const both = (id: string) => [[id, 1] as const, [`far-${id}`, -1] as const];

// how many edges of a mesh have an open side
export function openEdges({ positions, index }: Mesh) {
	const uses = new Map<number, number>();
	for (let t = 0; t < index.length; t += 3)
		for (const [a, b] of [
			[0, 1],
			[1, 2],
			[2, 0]
		] as const) {
			const [m, n] = [index[t + a]!, index[t + b]!];
			const key = Math.min(m, n) * positions.length + Math.max(m, n);
			uses.set(key, (uses.get(key) ?? 0) + 1);
		}
	return [...uses.values()].filter((n) => n % 2).length;
}

// the share of the triangles round the eyes that face against the surface: they show as teeth
export function foldedAtEyes({ positions, normals, index }: Mesh, { EYE }: Head) {
	const at = (list: Float32Array, n: number): Vec3 => [
		list[3 * n]!,
		list[3 * n + 1]!,
		list[3 * n + 2]!
	];
	let [folded, all] = [0, 0];
	for (let t = 0; t < index.length; t += 3) {
		const corners = [index[t]!, index[t + 1]!, index[t + 2]!];
		const [a, b, c] = corners.map((n) => at(positions, n)) as [Vec3, Vec3, Vec3];
		if (Math.hypot(...sub([Math.abs(a[0]), a[1], a[2]], EYE.centre)) > 2 * EYE.radius) continue;
		const [u, v] = [sub(b, a), sub(c, a)];
		const facing: Vec3 = [
			u[1] * v[2] - u[2] * v[1],
			u[2] * v[0] - u[0] * v[2],
			u[0] * v[1] - u[1] * v[0]
		];
		all++;
		if (corners.some((n) => dot(at(normals, n), facing) < 0)) folded++;
	}
	return folded / all;
}
