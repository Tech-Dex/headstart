// PROTOTYPE: hair as curves that start on the scalp, fall, and are pushed out of the head by its distance field
import type { Vec3 } from '#lib/guides/lesson.ts';
import { BROW, browHeight, fieldOf, normal, SLICE_OUT, surfaceDistance, type Field } from '../field.ts';
import { mesh } from '../mesher.ts';
import type { Look } from './looks.ts';

const head = fieldOf('ears-inside');
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const unit = (a: Vec3): Vec3 => {
	const l = Math.hypot(...a) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

// the edge of the hair: angle round the head from the front, height
export const EDGE: readonly (readonly [number, number])[] = [
	[0, 0.68],
	[0.35, 0.7],
	[0.62, 0.68],
	[0.85, 0.5],
	[1.05, 0.24],
	[1.2, 0.06],
	[1.33, -0.2],
	[1.5, -0.24],
	[1.58, 0.03],
	[1.98, 0.03],
	[2.12, -0.42],
	[2.4, -0.7],
	[Math.PI, -0.76]
];
export function edgeAt(x: number, z: number) {
	const a = Math.atan2(Math.abs(x), z);
	const i = Math.max(1, EDGE.findIndex(([at]) => at >= a));
	const [[a0, y0], [a1, y1]] = [EDGE[i - 1]!, EDGE[i]!];
	return mix(y0, y1, (a - a0) / (a1 - a0));
}

function random(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 2 ** 32;
	};
}

type Curve = { points: Vec3[]; out: Vec3[]; tone: number; wide: number };
type Flow = {
	lift: (root: Vec3, t: number) => number;
	start: (root: Vec3, n: Vec3) => Vec3;
	length: (root: Vec3) => number;
	gravity: number;
	// cut level here
	floor?: number;
	wide: number;
	curl?: number;
	to?: Vec3;
};

const down: Vec3 = [0, -1, 0];
const PART = 0.26;
const fall = (side: number, [x, y, z]: Vec3): Vec3 => {
	const top = step(0.35, 0.85, y);
	return unit([side * top * 1.1 + 0.15 * Math.sign(x), -0.35 - (1 - top), -1.3 * step(-0.3, 0.6, z)]);
};
const FLOWS: Record<string, Flow> = {
	Cropped: {
		lift: (r, t) => 0.012 + 0.07 * step(0.3, 0.95, r[1]) * Math.sin(Math.min(1, t * 1.4) * 1.9),
		start: ([x, y, z]) => (y > 0.55 ? unit([0.25 * x + 0.2, 0.15, 1]) : unit([0, -1, z > 0 ? -0.35 : 0])),
		length: ([, y]) => mix(0.11, 0.26, step(0.3, 0.8, y)),
		gravity: 0.05,
		wide: 0.04
	},
	'Side part': {
		lift: (r, t) => 0.014 + mix(0.02, 0.14, step(0.25, 0.8, r[1])) * Math.sin(Math.min(1, t * 1.15) * 2.4),
		start: ([x, y, z]) =>
			y > 0.5
				? unit([x > PART ? 1 : -1, 0.1, -0.35 - 0.3 * step(0.2, 0.7, z)])
				: unit([0, -1, z > -0.1 ? -0.5 : 0.1]),
		length: ([x, y]) => (y > 0.5 ? (x > PART ? 0.42 : 0.8) : 0.2),
		gravity: 0.1,
		floor: -0.8,
		wide: 0.055
	},
	'Chin length': {
		lift: (r, t) => 0.03 + 0.1 * Math.sin(Math.min(1, t * 2) * 1.57) * step(-0.8, 0.5, r[1]),
		start: (r) => fall(Math.sign(r[0] - PART) || 1, r),
		length: () => 2.8,
		gravity: 0.16,
		floor: -1.12,
		wide: 0.075
	},
	Long: {
		lift: (r, t) => 0.025 + 0.07 * Math.sin(Math.min(1, t * 2.5) * 1.57) * step(-0.8, 0.5, r[1]),
		start: (r) => fall(Math.sign(r[0]) || 1, r),
		length: () => 3.6,
		gravity: 0.16,
		floor: -1.58,
		wide: 0.075
	},
	Curls: {
		lift: () => 0,
		start: (_, n) => n,
		length: ([, y]) => mix(0.2, 0.42, step(-0.6, 0.6, y)),
		gravity: 0,
		wide: 0.045,
		curl: 0.045
	},
	'Tied back': {
		lift: (_, t) => 0.012 + 0.035 * Math.sin(t * 3.1),
		start: () => [0, 0, -1],
		length: () => 2.4,
		gravity: 0,
		wide: 0.06,
		to: [0, 0.3, -1.0]
	}
};

const PIECES = 14;

function scalp(count: number): Vec3[] {
	const roots: Vec3[] = [];
	const all = Math.round(count * 1.9);
	for (let i = 0; i < all; i++) {
		const y = 1 - (2 * (i + 0.5)) / all;
		const r = Math.sqrt(1 - y * y);
		const a = i * 2.399963;
		const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
		const k = Math.min(1, SLICE_OUT / Math.max(1e-6, Math.abs(x)));
		const p: Vec3 = [x * k, y * k, z * k];
		if (p[1] > edgeAt(p[0], p[2]) + 0.015) roots.push(p);
	}
	return roots;
}

function grow(style: string, count: number): Curve[] {
	const flow = FLOWS[style];
	if (!flow) return [];
	const next = random(7);
	const curves = scalp(count).map((root): Curve => {
		const n = normal(head, root);
		const jitter = () => (next() - 0.5) * 0.16;
		const tone = 0.78 + 0.44 * next();
		const wide = flow.wide * (0.75 + 0.5 * next());
		const long = flow.length(root) * (0.85 + 0.3 * next());
		const points: Vec3[] = [];
		const out: Vec3[] = [];
		if (flow.curl) {
			const [u, v] = [unit(cross(n, [0.3, 0.5, 0.8])), [0, 0, 0] as Vec3];
			const w = unit(cross(n, u));
			const phase = next() * 6.28;
			for (let i = 0; i <= PIECES; i++) {
				const t = i / PIECES;
				const turn = phase + t * long * 38;
				const r = flow.curl * Math.min(1, t * 4);
				const p = add(add(add(root, n, t * long - 0.01), u, r * Math.cos(turn)), w, r * Math.sin(turn));
				points.push(p);
				out.push(unit(add(n, add(add(v, u, Math.cos(turn)), w, Math.sin(turn)), 0.7)));
			}
			return { points, out, tone, wide };
		}
		let p = add(root, n, 0.005);
		let way = add(flow.start(root, n), [jitter(), jitter(), jitter()]);
		const size = long / PIECES;
		const spare = flow.lift(root, 0.5) * 0.5 * next();
		for (let i = 0; i <= PIECES; i++) {
			const t = i / PIECES;
			const off = head(p) < 0.4 ? normal(head, p) : unit([p[0], 0, p[2]]);
			const want = i === 0 ? 0.004 : flow.lift(root, t) + spare;
			const d = head(p);
			if (d < want) p = add(p, off, Math.min(want - d, 0.12));
			// hair lies on the head down to the ears, below them it hangs
			else if (!flow.to && d < 0.6) p = add(p, off, -(d - want) * 0.6 * step(-0.45, 0.1, p[1]));
			points.push(p);
			out.push(off);
			if (flow.to) {
				const gap = add(flow.to, p, -1);
				if (Math.hypot(...gap) < 0.06) break;
				way = gap;
			} else {
				way = add(way, down, flow.gravity * 2);
				const hang = 0.55 * step(0.1, -0.4, p[1]);
				way = [way[0] * (1 - hang) - 0.06 * hang * Math.sign(p[0]), way[1], way[2] * (1 - hang)];
			}
			way = unit(way);
			const into = dot(way, off);
			// slide over the head, never into it
			if (into < 0 && d < want + 0.05) way = unit(add(way, off, -into));
			const reach = flow.to ? Math.min(size, Math.hypot(...add(flow.to, p, -1))) : size;
			p = add(p, way, reach);
			if (flow.floor !== undefined && p[1] < flow.floor + 0.05 * (tone - 1)) break;
		}
		return { points, out, tone, wide };
	});
	if (style === 'Tied back') {
		const middle: Vec3 = [0, 0.32, -1.16];
		for (let k = 0; k < 34; k++) {
			const [a, tilt] = [next() * 6.28, (next() - 0.5) * 2.2];
			const points: Vec3[] = [];
			const out: Vec3[] = [];
			for (let i = 0; i <= PIECES; i++) {
				const turn = a + (i / PIECES) * 3.4;
				const o = unit([Math.cos(turn), Math.sin(turn), tilt * 0.6 + 0.35 * Math.sin(turn * 2 + a)]);
				points.push(add(middle, o, 0.2 + 0.02 * Math.sin(i)));
				out.push(o);
			}
			curves.push({ points, out, tone: 0.8 + 0.4 * next(), wide: 0.1 });
		}
	}
	return curves.filter(({ points }) => points.length > 2);
}

export type Built = {
	positions: Float32Array;
	normals: Float32Array;
	index?: Uint32Array;
	// across the lock, along it, its tone
	lock?: Float32Array;
	along?: Float32Array;
};

function locks(curves: Curve[], tip = 0.15): Built {
	const [positions, normals, lock, along, index]: number[][] = [[], [], [], [], []] as number[][];
	for (const { points, out, tone, wide } of curves) {
		const last = points.length - 1;
		const base = positions!.length / 3;
		points.forEach((p, i) => {
			const t = i / last;
			const way = unit(add(points[Math.min(last, i + 1)]!, points[Math.max(0, i - 1)]!, -1));
			const side = unit(cross(way, out[i]!));
			const up = unit(cross(side, way));
			const half = wide * (t < 0.15 ? mix(0.6, 1, t / 0.15) : mix(1, tip, step(0.55, 1, t)));
			for (const s of [-1, 0, 1]) {
				positions!.push(...add(add(p, side, s * half), up, s ? 0 : half * 0.3));
				normals!.push(...unit(add(up, side, s * 0.75)));
				lock!.push(s, t, tone);
				along!.push(...way);
			}
			if (i === 0) return;
			const [a, b] = [base + 3 * (i - 1), base + 3 * i];
			index!.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
		});
	}
	return {
		positions: new Float32Array(positions!),
		normals: new Float32Array(normals!),
		lock: new Float32Array(lock!),
		along: new Float32Array(along!),
		index: new Uint32Array(index!)
	};
}

function strokes(curves: Curve[]): Built {
	const [positions, tones]: number[][] = [[], []] as number[][];
	for (const { points, tone } of curves)
		points.slice(1).forEach((p, i) => {
			positions!.push(...points[i]!, ...p);
			tones!.push(tone, tone, tone, tone, tone, tone);
		});
	return { positions: new Float32Array(positions!), normals: new Float32Array(tones!) };
}

const H = 0.03;
// fat locks melted together on a grid, then meshed like the head
function solid(curves: Curve[], curly: boolean): Built {
	const reach = 0.16;
	const lo: Vec3 = [-1.38, -1.98, -1.62];
	const [nx, ny, nz] = [93, 114, 94];
	const grid = new Float32Array(nx * ny * nz).fill(reach);
	const at = (p: Vec3, axis: 0 | 1 | 2) => (p[axis] - lo[axis]) / H;
	for (const { points, wide } of curves)
		for (let i = 1; i < points.length; i++) {
			const [a, b] = [points[i - 1]!, points[i]!];
			const thick = Math.max(0.035, wide * (curly ? 1.1 : 0.95)) * mix(1, 0.6, i / points.length);
			const ab = add(b, a, -1);
			const len = dot(ab, ab) || 1;
			const range = ([0, 1, 2] as const).map((axis) => [
				Math.max(0, Math.ceil(Math.min(at(a, axis), at(b, axis)) - (reach + thick) / H)),
				Math.min([nx, ny, nz][axis]! - 1, Math.floor(Math.max(at(a, axis), at(b, axis)) + (reach + thick) / H))
			]);
			for (let k = range[2]![0]!; k <= range[2]![1]!; k++)
				for (let j = range[1]![0]!; j <= range[1]![1]!; j++)
					for (let n = range[0]![0]!; n <= range[0]![1]!; n++) {
						const [x, y, z] = [lo[0] + n * H - a[0], lo[1] + j * H - a[1], lo[2] + k * H - a[2]];
						const t = Math.min(1, Math.max(0, (x * ab[0] + y * ab[1] + z * ab[2]) / len));
						const [dx, dy, dz] = [x - t * ab[0], y - t * ab[1], z - t * ab[2]];
						const d = Math.sqrt(dx * dx + dy * dy + dz * dz) - thick;
						const m = n + nx * (j + ny * k);
						const old = grid[m]!;
						const soft = 0.02;
						if (d < old + soft)
							grid[m] = Math.min(d, old) - Math.max(0, soft - Math.abs(d - old)) ** 2 / (4 * soft);
					}
		}
	const field: Field = (p) => {
		const [x, y, z] = [at(p, 0), at(p, 1), at(p, 2)];
		const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
		if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return reach;
		let sum = 0;
		for (let c = 0; c < 8; c++) {
			const [a, b, d] = [c & 1, (c >> 1) & 1, (c >> 2) & 1];
			sum +=
				grid[i + a + nx * (j + b + ny * (k + d))]! *
				(a ? x - i : 1 - x + i) *
				(b ? y - j : 1 - y + j) *
				(d ? z - k : 1 - z + k);
		}
		return sum;
	};
	const hi: Vec3 = [lo[0] + (nx - 1) * H, lo[1] + (ny - 1) * H, lo[2] + (nz - 1) * H];
	return mesh(field, H, lo, hi, true);
}

const COUNT = { locks: 1100, solid: 260, strokes: 2600 };
const CURLS = { locks: 1500, solid: 420, strokes: 2200 };

export function hairOf({ style, way }: Pick<Look, 'style' | 'way'>): Built {
	const curly = style === 'Curls';
	const curves = grow(style, (curly ? CURLS : COUNT)[way]);
	if (way === 'locks') return locks(curves);
	return way === 'solid' ? solid(curves, curly) : strokes(curves);
}

const BROW_THICK = { start: 0.045, tail: 0.018 };
export function browHairs(count: number): Built {
	const next = random(3);
	const curves: Curve[] = [];
	for (let i = 0; i < count; i++) {
		const t = (i + next()) / count;
		const thick = mix(BROW_THICK.start, BROW_THICK.tail, t);
		const v = (next() - 0.5) * 1.7;
		const long = mix(0.075, 0.055, t);
		const lean = mix(1.25, 0.05, step(0, 0.35, t)) - v * 0.35;
		const x = mix(BROW.start[0], BROW.tail[0], t);
		const slope = (browHeight(x + 0.01) - browHeight(x - 0.01)) / 0.02;
		const way = unit([1, slope + Math.tan(Math.min(1.3, lean)), 0]);
		for (const side of [1, -1]) {
			const points = [0, 1, 2, 3].map((k): Vec3 => {
				const at = add([x, browHeight(x) + v * thick, 0], way, (long * k) / 3);
				const z = surfaceDistance(head, at, [0, 0, 1]);
				return [side * at[0], at[1], z + 0.004 + 0.003 * k];
			});
			curves.push({ points, out: points.map((p) => normal(head, p)), tone: 0.8 + 0.3 * next(), wide: 0.0055 });
		}
	}
	return locks(curves, 0.05);
}
