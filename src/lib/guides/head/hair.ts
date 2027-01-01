import type { Vec3 } from '#lib/guides/lesson.ts';
import { headOf } from './field.ts';
import { SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { cross, dot, eased, normal, plus, unit } from '#lib/guides/head/form/maths.ts';
import { hairlineAt, type Hairstyle } from './look.ts';
import { hairOnly, type Shape } from './shape.ts';

// A lock of hair, or one hair of a brow or a lid: the places along its middle, which way is out there, how light
// it is beside the others, and half its width.
export type Lock = { points: Vec3[]; out: Vec3[]; tone: number; wide: number };

// All numbers of the styles are set by eye; docs/finished-look.md says what each one does.
type Style = {
	locks: number;
	wide: number;
	// how long the lock that starts here is
	length: (root: Vec3) => number;
	// how far off the skin it lies, at this part of its length
	lift: (root: Vec3, part: number) => number;
	// where it goes first
	start: (root: Vec3) => Vec3;
	gravity: number;
};

const PARTING = 0.26;
const between = (from: number, to: number, x: number) => eased((x - from) / (to - from));
const mixed = (a: number, b: number, part: number) => a + (b - a) * part;

const FALLING: Partial<Record<Hairstyle, Style>> = {
	cropped: {
		locks: 1100,
		wide: 0.04,
		length: ([, y]) => mixed(0.11, 0.26, between(0.3, 0.8, y)),
		lift: ([, y], part) =>
			0.012 + 0.07 * between(0.3, 0.95, y) * Math.sin(Math.min(1, part * 1.4) * 1.9),
		start: ([x, y, z]) => (y > 0.55 ? [0.25 * x + 0.2, 0.15, 1] : [0, -1, z > 0 ? -0.35 : 0]),
		gravity: 0.1
	},
	'side-part': {
		locks: 1100,
		wide: 0.055,
		length: ([x, y]) => (y > 0.5 ? (x > PARTING ? 0.42 : 0.8) : 0.2),
		lift: ([, y], part) =>
			0.014 + mixed(0.02, 0.14, between(0.25, 0.8, y)) * Math.sin(Math.min(1, part * 1.15) * 2.4),
		start: ([x, y, z]) =>
			y > 0.5
				? [x > PARTING ? 1 : -1, 0.1, -0.35 - 0.3 * between(0.2, 0.7, z)]
				: [0, -1, z > -0.1 ? -0.5 : 0.1],
		gravity: 0.2
	}
};
const CURLS = {
	locks: 1500,
	wide: 0.045,
	length: ([, y]: Vec3) => mixed(0.2, 0.42, between(-0.6, 0.6, y)),
	round: 0.045,
	// radians for each R along the curl
	winding: 38,
	// how far its end hangs down
	droop: 0.22,
	// its root starts under the skin
	under: 0.003
};
const PIECES = 14;
// how far a curl stays from an ear
const CLEAR = 0.02;

// the same numbers from 0 to 1 every time
export function seeded(seed: number) {
	let state = seed;
	return () => {
		state = (state * 1664525 + 1013904223) >>> 0;
		return state / 2 ** 32;
	};
}

// evenly over the part of the head that has hair
function scalp(count: number): Vec3[] {
	const all = Math.round(count * 1.9);
	const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
	return Array.from({ length: all }, (_, i): Vec3 => {
		const y = 1 - (2 * (i + 0.5)) / all;
		const round = Math.sqrt(1 - y * y);
		const [x, z] = [round * Math.cos(i * GOLDEN_ANGLE), round * Math.sin(i * GOLDEN_ANGLE)];
		const k = Math.min(1, SLICE_OUT / Math.abs(x));
		return [x * k, y * k, z * k];
	}).filter((root) => root[1] > hairlineAt(root) + 0.015);
}

// The hair of this style on this head. The same order gives the same hair.
export function locksOf(style: Hairstyle, shape: Shape): Lock[] {
	const skin = headOf(hairOnly(shape)).fieldOf('ears-inside');
	const next = seeded(7);

	function falling({ wide, length, lift, start, gravity }: Style, root: Vec3): Lock {
		const jitter = () => (next() - 0.5) * 0.16;
		const tone = mixed(0.78, 1.22, next());
		const half = wide * mixed(0.75, 1.25, next());
		const piece = (length(root) * mixed(0.85, 1.15, next())) / PIECES;
		const [x, y, z] = unit(start(root));
		let way: Vec3 = [x + jitter(), y + jitter(), z + jitter()];
		const spare = lift(root, 0.5) * 0.5 * next();
		const points: Vec3[] = [];
		const out: Vec3[] = [];
		let at = root;
		for (let i = 0; i <= PIECES; i++) {
			const want = i === 0 ? 0.004 : lift(root, i / PIECES) + spare;
			const off = normal(skin, at);
			const far = skin(at);
			// out of the skin at once, and back to it softly, down to the ears; below them it hangs
			if (far < want) at = plus(at, off, Math.min(want - far, 0.12));
			else at = plus(at, off, (want - far) * 0.6 * between(-0.45, 0.1, at[1]));
			points.push(at);
			out.push(off);
			way = unit(plus(way, [0, -1, 0], gravity));
			// over the head, never into it
			const into = dot(way, off);
			if (into < 0 && far < want + 0.05) way = unit(plus(way, off, -into));
			at = plus(at, way, piece);
		}
		return { points, out, tone, wide: half };
	}

	function curl(root: Vec3): Lock {
		const { wide, length, round, winding, droop, under } = CURLS;
		const up = normal(skin, root);
		const a = unit(cross(up, [0.3, 0.5, 0.8]));
		const across = unit(cross(up, a));
		const tone = mixed(0.78, 1.22, next());
		const half = wide * mixed(0.75, 1.25, next());
		const long = length(root) * mixed(0.85, 1.15, next());
		const phase = next() * 2 * Math.PI;
		const points: Vec3[] = [];
		const out: Vec3[] = [];
		for (let i = 0; i <= PIECES; i++) {
			const part = i / PIECES;
			const angle = phase + part * long * winding;
			const aside = plus(plus([0, 0, 0], a, Math.cos(angle)), across, Math.sin(angle));
			const hung: Vec3 = [root[0], root[1] - droop * part ** 2, root[2]];
			const along = plus(hung, up, part * long - under);
			const at = plus(along, aside, round * Math.min(1, part * 4));
			// an ear can stand in its way
			const inside = Math.min(1, part * 4) * CLEAR - skin(at);
			points.push(i > 0 && inside > 0 ? plus(at, normal(skin, at), inside) : at);
			out.push(unit(plus(up, aside, 0.7)));
		}
		return { points, out, tone, wide: half };
	}

	if (style === 'curls') return scalp(CURLS.locks).map(curl);
	const fallen = FALLING[style];
	return fallen ? scalp(fallen.locks).map((root) => falling(fallen, root)) : [];
}
