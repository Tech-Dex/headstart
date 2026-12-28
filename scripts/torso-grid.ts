// Makes src/lib/guides/head/form/torso-grid.ts from the MakeHuman base mesh (CC0, github.com/makehumancommunity/makehuman).
// The folder holds makehuman/data/3dobjs/base.obj and the .target files named in TARGETS, from makehuman/data/targets/macrodetails.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bar, clamp, dot, plus, size } from '#lib/guides/head/form/maths.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { stop } from './settings.ts';

const OUT = 'src/lib/guides/head/form/torso-grid.ts';
// an average young man; the three others are the same for every man, each a third
const TARGETS: readonly (readonly [string, number])[] = [
	['universal-male-young-averagemuscle-averageweight', 1],
	['caucasian-male-young', 1 / 3],
	['african-male-young', 1 / 3],
	['asian-male-young', 1 / 3]
];
// in R, from the pit of the neck
const GRID = { step: 0.09, from: [-0.18, -1.953, -2.25], count: [32, 33, 39] } as const;
const ARM = { joint: [1.62, -0.323, -0.58] as Vec3, along: [0.76, -0.65, 0] as Vec3, down: 30 };
// the numbers are kept as whole ten-thousandths of R
const UNIT = 10_000;

const folder = process.argv[2] ?? stop('usage: node scripts/torso-grid.ts <folder>');
const linesOf = (file: string) => {
	try {
		return readFileSync(join(folder, file), 'utf8').split('\n');
	} catch {
		return stop(`torso-grid: no ${file} in ${folder}`);
	}
};

function readBody() {
	const places: Vec3[] = [];
	const triangles: Vec3[] = [];
	let group = '';
	for (const line of linesOf('base.obj')) {
		const [kind, ...rest] = line.trim().split(/\s+/);
		if (kind === 'v') places.push(rest.slice(0, 3).map(Number) as unknown as Vec3);
		else if (kind === 'g') group = rest[0]!;
		else if (kind === 'f' && group === 'body') {
			const corners = rest.map((corner) => parseInt(corner) - 1);
			for (let i = 1; i < corners.length - 1; i++)
				triangles.push([corners[0]!, corners[i]!, corners[i + 1]!]);
		}
	}
	for (const [name, share] of TARGETS)
		for (const line of linesOf(`${name}.target`)) {
			if (line.startsWith('#') || !line.trim()) continue;
			const [n, ...by] = line.trim().split(/\s+/).map(Number);
			places[n!] = plus(places[n!]!, by as unknown as Vec3, share);
		}
	return { places, triangles };
}

const body = readBody();
let { places, triangles } = body;
const used = [...new Set(triangles.flat())];

// from the size and the place of the MakeHuman head to ours, with the pit at [0, 0, 0]
function toOurHead() {
	const skin = used.map((n) => places[n]!);
	const top = Math.max(...skin.map(([, y]) => y));
	const middle = skin.filter(([x, y]) => Math.abs(x) < 0.05 && y > top - 3);
	const front = Math.max(...middle.map(([, , z]) => z));
	const chin = Math.min(...middle.filter(([, , z]) => z > front - 0.6).map(([, y]) => y));
	const ourChin = headOf(NEUTRAL).LEVELS.chin;
	const scale = (1 - ourChin) / (top - chin);
	const scaled = places.map(([x, y, z]): Vec3 => [
		x * scale,
		(y - chin) * scale + ourChin,
		z * scale
	]);
	// the pit is the furthest back place of the front of the neck
	const neck = used
		.map((n) => scaled[n]!)
		.filter(([x, y]) => Math.abs(x) < 0.04 && y < -1.4 && y > -2.9);
	const depths = neck.map(([, , z]) => z);
	const half = (Math.max(...depths) + Math.min(...depths)) / 2;
	const pit = neck
		.filter(([, y, z]) => z > half && y < -1.6)
		.reduce((best, place) => (place[2] < best[2] ? place : best));
	return scaled.map(([x, y, z]): Vec3 => [x, y - pit[1], z - pit[2]]);
}

const eased = (t: number) => t * t * (3 - 2 * t);

// the body stands with its arms out; turned down about the shoulder joint, more the further out
function armDown(place: Vec3): Vec3 {
	const side = Math.sign(place[0]);
	const [x, y, z]: Vec3 = [Math.abs(place[0]), place[1], place[2]];
	if (x <= 0.9) return place;
	const off = plus([x, y, z], ARM.joint, -1);
	const beyond = clamp((dot(off, ARM.along) + 0.35) / 0.8, 0, 1);
	const outside = clamp((x - 1.3 - 0.55 * Math.max(0, -0.653 - y)) / 0.55, 0, 1);
	const angle = (-ARM.down * Math.PI * eased(Math.min(beyond, outside))) / 180;
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return [
		side * (c * off[0] - s * off[1] + ARM.joint[0]),
		s * off[0] + c * off[1] + ARM.joint[1],
		z
	];
}

// every triangle cut in four, then evened out without getting smaller
function finer() {
	const middles = new Map<string, number>();
	const middle = (a: number, b: number) => {
		const key = a < b ? `${a} ${b}` : `${b} ${a}`;
		const known = middles.get(key);
		if (known !== undefined) return known;
		middles.set(key, places.length);
		places.push(plus(places[a]!, plus(places[b]!, places[a]!, -1), 0.5));
		return places.length - 1;
	};
	triangles = triangles.flatMap(([a, b, c]): Vec3[] => {
		const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
		return [
			[a, ab, ca],
			[ab, b, bc],
			[ca, bc, c],
			[ab, bc, ca]
		];
	});
	const beside = new Map<number, Set<number>>();
	for (const [a, b, c] of triangles)
		for (const [m, n] of [
			[a, b],
			[b, c],
			[c, a],
			[b, a],
			[c, b],
			[a, c]
		] as const)
			beside.set(m, (beside.get(m) ?? new Set()).add(n));
	const smoothing = [...Array.from({ length: 8 }, () => [0.6, -0.62]).flat(), 0.5, 0.5, 0.5];
	for (const share of smoothing)
		places = places.map((place, n) => {
			const near = beside.get(n);
			if (!near) return place;
			let mean: Vec3 = [0, 0, 0];
			for (const other of near) mean = plus(mean, places[other]!, 1 / near.size);
			return plus(place, plus(mean, place, -1), share);
		});
}

const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];

function toTriangle(p: Vec3, [a, b, c]: readonly Vec3[]) {
	const [ab, ac, off] = [plus(b!, a!, -1), plus(c!, a!, -1), plus(p, a!, -1)];
	const way = cross(ab, ac);
	const area = dot(way, way);
	const [v, w] = [dot(cross(off, ac), way) / area, dot(cross(ab, off), way) / area];
	if (v >= 0 && w >= 0 && v + w <= 1) return Math.abs(dot(off, way)) / Math.sqrt(area);
	return Math.min(bar(p, a!, b!, 0, 0), bar(p, b!, c!, 0, 0), bar(p, c!, a!, 0, 0));
}

// the distance to the skin at every place of the grid, below 0 inside
function distances() {
	const { step, from, count } = GRID;
	const [nx, ny, nz] = count;
	const near = triangles.filter((corners) => {
		const heights = corners.map((n) => places[n]![1]);
		return Math.max(...heights) > -2.8 && Math.min(...heights) < 1.5;
	});
	const corners = near.map((triangle) => triangle.map((n) => places[n]!));
	const at = new Map<number, number[]>();
	near.forEach((triangle, t) => triangle.forEach((n) => at.set(n, [...(at.get(n) ?? []), t])));
	const vertices = [...at.keys()];
	const made = new Float64Array(nx * ny * nz);
	for (let i = 0; i < nx; i++)
		for (let j = 0; j < ny; j++) {
			const [x, y] = [from[0] + i * step, from[1] + j * step];
			// the skin crossed on the way to the front, outwards or inwards; a little aside, so that no ray meets an edge
			const [rx, ry] = [x + 1.3e-5, y + 2.1e-5];
			const crossed = corners.flatMap(([a, b, c]) => {
				const turn = (m: Vec3, n: Vec3) => (m[0] - rx) * (n[1] - ry) - (m[1] - ry) * (n[0] - rx);
				const [u, v, w] = [turn(b!, c!), turn(c!, a!), turn(a!, b!)];
				const area = u + v + w;
				if (Math.min(u, v, w) < 0 && Math.max(u, v, w) > 0) return [];
				if (Math.abs(area) < 1e-12) return [];
				const z = (u * a![2] + v * b![2] + w * c![2]) / area;
				return [{ z, way: Math.sign(area) }];
			});
			for (let k = 0; k < nz; k++) {
				const p: Vec3 = [x, y, from[2] + k * step];
				let [least, nearest] = [Infinity, 0];
				for (const n of vertices) {
					const q = places[n]!;
					const far = size(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
					if (far < least) [least, nearest] = [far, n];
				}
				const far = Math.min(...at.get(nearest)!.map((t) => toTriangle(p, corners[t]!)));
				const inside = crossed.reduce((sum, { z, way }) => sum + (z > p[2] ? way : 0), 0) > 0;
				made[(i * ny + j) * nz + k] = inside ? -far : far;
			}
		}
	return made;
}

// evened out along each axis; the two columns left of the middle copy those right of it
function evened(values: Float64Array) {
	const [nx, ny, nz] = GRID.count;
	const index = (i: number, j: number, k: number) =>
		(clamp(i, 0, nx - 1) * ny + clamp(j, 0, ny - 1)) * nz + clamp(k, 0, nz - 1);
	for (let round = 0; round < 3; round++) {
		for (const [di, dj, dk] of [
			[1, 0, 0],
			[0, 1, 0],
			[0, 0, 1]
		] as const) {
			const before = values.slice();
			for (let i = 0; i < nx; i++)
				for (let j = 0; j < ny; j++)
					for (let k = 0; k < nz; k++)
						values[index(i, j, k)] =
							(before[index(i - di, j - dj, k - dk)]! +
								2 * before[index(i, j, k)]! +
								before[index(i + di, j + dj, k + dk)]!) /
							4;
		}
		for (let j = 0; j < ny; j++)
			for (let k = 0; k < nz; k++) {
				values[index(1, j, k)] = values[index(3, j, k)]!;
				values[index(0, j, k)] = values[index(4, j, k)]!;
			}
	}
	return values;
}

places = toOurHead().map(armDown);
finer();
const kept = Int16Array.from(evened(distances()), (far) =>
	Math.round(clamp(far * UNIT, -32_000, 32_000))
);
writeFileSync(
	OUT,
	`// Made by scripts/torso-grid.ts from the MakeHuman base mesh (CC0). Do not edit.
export const TORSO_GRID = {
	step: ${GRID.step},
	from: [${GRID.from.join(', ')}],
	count: [${GRID.count.join(', ')}],
	unit: ${UNIT}
} as const;
export const TORSO_DISTANCES =
	'${Buffer.from(kept.buffer).toString('base64')}';
`
);
console.log(OUT);
