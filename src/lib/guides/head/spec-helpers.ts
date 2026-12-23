import { resolveHead } from '#lib/guides/head/model.ts';
import type { Line, Vec3 } from '#lib/guides/lesson.ts';

export const { lessons } = resolveHead();
export const lessonOf = (id: string) => lessons.find((l) => l.id === id)!;
export const lesson = lessonOf('construction');
export const line = (id: string) => lesson.lines.find((l) => l.id === id)!;
export const point = (id: string) => lesson.points.find((p) => p.id === id)!.at;
export const step = (slug: string) => lesson.steps.find((s) => s.slug === slug)!;

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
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
