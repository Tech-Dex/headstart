import type { Vec3 } from '#lib/guides/lesson.ts';
import { clamp, cross, plus, size, unit, type Field } from './maths.ts';

export const between = (a: Vec3, b: Vec3, t: number) => plus(a, plus(b, a, -1), t);

// straight pieces from one place to the next, to find about where on the curve the nearest place is
const PIECES = 4;
// how wide the widest join is that a strand takes part in
export const WIDEST_JOIN = 0.5;
// shortcut: further away than the widest join the distance is only a lower bound, raise WIDEST_JOIN when a join gets wider

// A round strand along a smooth curve through these places. The distance is to the curve itself and not to straight
// pieces of it, so the skin has no rings.
export type Strand = ReturnType<typeof strandThrough>;
export function strandThrough(places: readonly Vec3[], radii: readonly number[]) {
	const last = places.length - 1;
	// the four numbers of the curve on each axis and of its radius, for each stretch between two places
	const stretches = places.slice(1).map((_, i) => {
		const numbers = (at: (n: number) => number) => {
			const [a, b, c, d] = [at(Math.max(i - 1, 0)), at(i), at(i + 1), at(Math.min(i + 2, last))];
			return [
				b,
				(c - a) / 2,
				(2 * a - 5 * b + 4 * c - d) / 2,
				(3 * b - a - 3 * c + d) / 2
			] as const;
		};
		const [x, y, z] = ([0, 1, 2] as const).map((k) => numbers((n) => places[n]![k]));
		return { axes: [x!, y!, z!] as const, thick: numbers((n) => radii[n]!) };
	});
	type Numbers = (typeof stretches)[number]['thick'];
	const valueOf = (n: Numbers, t: number) => n[0] + t * (n[1] + t * (n[2] + t * n[3]));
	const slopeOf = (n: Numbers, t: number) => n[1] + t * (2 * n[2] + t * 3 * n[3]);
	const bendOf = (n: Numbers, t: number) => 2 * n[2] + t * 6 * n[3];
	const stretchAt = (along: number) => {
		const i = Math.min(Math.floor(along), last - 1);
		return { axes: stretches[i]!.axes, thick: stretches[i]!.thick, t: along - i };
	};
	const on = (along: number): Vec3 => {
		const { axes, t } = stretchAt(along);
		return [valueOf(axes[0], t), valueOf(axes[1], t), valueOf(axes[2], t)];
	};

	const nodes = Array.from({ length: last * PIECES + 1 }, (_, n) => on(n / PIECES));
	const bars = nodes.slice(1).map((to, i) => {
		const from = nodes[i]!;
		const way = plus(to, from, -1);
		return { from, way, long: way[0] ** 2 + way[1] ** 2 + way[2] ** 2 };
	});
	const middle = between(nodes[0]!, nodes.at(-1)!, 0.5);
	const thickest = Math.max(...radii);
	const round = Math.max(...nodes.map((node) => size(...plus(node, middle, -1)))) + thickest;

	const [low, high] = [Math.min, Math.max].map((end) =>
		([0, 1, 2] as const).map((k) => end(...nodes.map((node) => node[k])))
	) as [number[], number[]];
	const beyond = (at: number, from: number, to: number) => Math.max(from - at, 0, at - to);

	// about where on the curve the nearest place is, and how far it is
	const guess = ([x, y, z]: Vec3) => {
		let [least, along] = [Infinity, 0];
		for (let i = 0; i < bars.length; i++) {
			const { from, way, long } = bars[i]!;
			const [px, py, pz] = [x - from[0], y - from[1], z - from[2]];
			const t = clamp((px * way[0] + py * way[1] + pz * way[2]) / long, 0, 1);
			const off = (px - t * way[0]) ** 2 + (py - t * way[1]) ** 2 + (pz - t * way[2]) ** 2;
			if (off < least) [least, along] = [off, (i + t) / PIECES];
		}
		return { along, far: Math.sqrt(least) };
	};
	const refined = (p: Vec3, start: number) => {
		let along = start;
		for (let step = 0; step < 2; step++) {
			const { axes, t } = stretchAt(along);
			let [past, long, bend] = [0, 0, 0];
			for (const k of [0, 1, 2] as const) {
				const way = slopeOf(axes[k], t);
				const off = p[k] - valueOf(axes[k], t);
				past += off * way;
				long += way * way;
				bend += off * bendOf(axes[k], t);
			}
			along = clamp(along + past / Math.max(long - bend, long / 3), 0, last);
		}
		const { thick, t } = stretchAt(along);
		return { at: on(along), radius: valueOf(thick, t) };
	};
	const field: Field = (p, enough = Infinity) => {
		const off = size(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]) - round;
		if (off > WIDEST_JOIN || off > enough) return off;
		const outOfBox = size(
			beyond(p[0], low[0]!, high[0]!),
			beyond(p[1], low[1]!, high[1]!),
			beyond(p[2], low[2]!, high[2]!)
		);
		if (outOfBox - thickest > enough) return outOfBox - thickest;
		const { along, far } = guess(p);
		if (far - thickest > WIDEST_JOIN) return far - thickest;
		const { at, radius } = refined(p, along);
		return size(p[0] - at[0], p[1] - at[1], p[2] - at[2]) - radius;
	};
	const radiusAt = (along: number) => {
		const { thick, t } = stretchAt(along);
		return valueOf(thick, t);
	};
	return { on, last, radiusAt, field, nearest: (p: Vec3) => refined(p, guess(p).along) };
}

// how many places a ring has; its last one is its first one again
export const RING = 33;
export function ringRound(middle: Vec3, right: Vec3, up: Vec3): Vec3[] {
	return Array.from({ length: RING }, (_, i) => {
		const turn = (2 * Math.PI * (i % (RING - 1))) / (RING - 1);
		return plus(plus(middle, up, -Math.cos(turn)), right, Math.sin(turn));
	});
}
const PER_PLACE = 8;
const CAP = 5;
const NONE: Vec3 = [0, 0, 0];

const wayOn = ({ on, last }: Strand, along: number) =>
	unit(plus(on(Math.min(along + 0.02, last)), on(Math.max(along - 0.02, 0)), -1));
function ringSquare(strand: Strand, along: number, middle: Vec3, radius: number) {
	// the axis that the whole strand runs along least, so that no ring is twisted against the next one
	const whole = plus(strand.on(strand.last), strand.on(0), -1).map(Math.abs);
	const least = whole.indexOf(Math.min(...whole));
	const way = wayOn(strand, along);
	const right = unit(cross(way, [Number(least === 0), Number(least === 1), Number(least === 2)]));
	return ringRound(middle, plus(NONE, right, radius), plus(NONE, cross(right, way), radius));
}
// round the strand and square to it, this far off it
export const ringOn = (strand: Strand, along: number, off = 0) =>
	ringSquare(strand, along, strand.on(along), strand.radiusAt(along) + off);
// The strand as rings from here to here, with two round ends, one ring after the other. From one place to the same
// place it is a ball.
export function roundOf(strand: Strand, from = 0, to = strand.last): Vec3[] {
	const steps = Math.max(1, Math.ceil((to - from) * PER_PLACE));
	const capAt = (along: number, side: 1 | -1) =>
		Array.from({ length: CAP }, (_, i) => {
			const round = ((i + 1) / CAP) * (Math.PI / 2);
			const radius = strand.radiusAt(along);
			const middle = plus(strand.on(along), wayOn(strand, along), side * radius * Math.sin(round));
			return ringSquare(strand, along, middle, radius * Math.cos(round));
		});
	return [
		...capAt(from, -1).reverse(),
		...Array.from({ length: steps + 1 }, (_, i) =>
			ringOn(strand, from + ((to - from) * i) / steps)
		),
		...capAt(to, 1)
	].flat();
}
