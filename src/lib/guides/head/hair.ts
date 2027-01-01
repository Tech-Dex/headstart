import type { Vec3 } from '#lib/guides/lesson.ts';
import { framesOf, isLinedUp, LINED_UP, type Bend } from './bend.ts';
import { headOf } from './field.ts';
import { SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import {
	cross,
	dot,
	eased,
	mixed,
	normal,
	plus,
	size,
	unit,
	type Field
} from '#lib/guides/head/form/maths.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { hairlineAt, type Hairstyle } from './look.ts';
import { hairOnly, hairOnNeck, shapeKey, type Shape } from './shape.ts';

// A lock of hair, or one hair of a brow or a lid: the places along its middle, which way is out there, how light
// it is beside the others, and half its width.
export type LockOfHair = { points: Vec3[]; out: Vec3[]; tone: number; wide: number };

// All numbers of the styles are set by eye; docs/finished-look.md says what each one does.
type Style = {
	count: number;
	wide: number;
	// how long the lock of hair that starts here is
	length: (root: Vec3) => number;
	// how far off the skin it lies, at this part of its length
	lift: (root: Vec3, part: number) => number;
	// where it goes first
	start: (root: Vec3) => Vec3;
	gravity: number;
	// cut level, this far under the chin
	cut?: number;
	// drawn to this place, over the head
	to?: Vec3;
};

// beside the ear, hair stands out as far as the ear and `more`, and less the further it is from `middle`;
// hair nearer to the middle of the head than `from` stays
const LIFTED = { more: 0.09, middle: -0.15, falls: 1.6, from: 0.6 };
const PARTING = 0.26;
// how far forward hair that falls beside the face comes, at this height: from the temple to in front of the ear
const beside = (y: number) => mixed(0.12, 0.72, between(-0.3, 0.75, y));
const between = (from: number, to: number, x: number) => eased((x - from) / (to - from));

// down both sides of a parting
const parted = ([x, y, z]: Vec3, parting: number): Vec3 => {
	const top = between(0.35, 0.85, y);
	return [
		(x < parting ? -1 : 1) * 1.1 * top + 0.15 * Math.sign(x),
		top - 1.35,
		-1.3 * between(-0.3, 0.6, z)
	];
};
// the hair at the front edge lies closer, or the skin shows behind it
const fallen = (from: number, high: number, faster: number) => (root: Vec3, part: number) =>
	from +
	high *
		Math.sin((Math.min(1, part * faster) * Math.PI) / 2) *
		between(-0.8, 0.5, root[1]) *
		mixed(1, 0.3, between(0.45, 0.7, root[2]));

const FALLING: Partial<Record<Hairstyle, Style>> = {
	cropped: {
		count: 2600,
		wide: 0.022,
		length: ([, y]) => mixed(0.11, 0.26, between(0.3, 0.8, y)),
		lift: ([, y], part) =>
			0.012 + 0.07 * between(0.3, 0.95, y) * Math.sin(Math.min(1, part * 1.4) * 1.9),
		start: ([x, y, z]) => (y > 0.55 ? [0.25 * x + 0.2, 0.15, 1] : [0, -1, z > 0 ? -0.35 : 0]),
		gravity: 0.1
	},
	'side-part': {
		count: 1100,
		wide: 0.055,
		length: ([x, y]) => (y > 0.5 ? (x > PARTING ? 0.42 : 0.8) : 0.2),
		lift: ([, y], part) =>
			0.014 + mixed(0.02, 0.14, between(0.25, 0.8, y)) * Math.sin(Math.min(1, part * 1.15) * 2.4),
		start: ([x, y, z]) =>
			y > 0.5
				? [x > PARTING ? 1 : -1, 0.1, -0.35 - 0.3 * between(0.2, 0.7, z)]
				: [0, -1, z > -0.1 ? -0.5 : 0.1],
		gravity: 0.2
	},
	'chin-length': {
		count: 1500,
		wide: 0.075,
		length: () => 2.8,
		lift: fallen(0.03, 0.1, 2),
		start: (root) => parted(root, PARTING),
		gravity: 0.32,
		cut: 0
	},
	long: {
		count: 1500,
		wide: 0.075,
		length: () => 3.6,
		lift: fallen(0.025, 0.07, 2.5),
		start: (root) => parted(root, 0),
		gravity: 0.32,
		cut: 0.28
	},
	'tied-back': {
		count: 1100,
		wide: 0.06,
		length: () => 2.4,
		lift: (_, part) => 0.012 + 0.035 * Math.sin(part * Math.PI),
		start: () => [0, 0, -1],
		gravity: 0,
		to: [0, 0.3, -1]
	}
};
// the bun where tied hair ends: locks of hair wound round a ball
export const BUN = { count: 34, middle: [0, 0.32, -1.16] as Vec3, round: 0.2, wide: 0.1 };
const CURLS = {
	count: 1500,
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
// tied hair from in front of the ear goes over the top of the ear, which is at 0, and not through it
const OVER_EAR = { high: 0.1, from: 0.07, back: -0.12 };
// a last piece shorter than this would turn its end aside
const NEAR_CUT = 0.02;
const PIECES = 14;
// How much faster than a place moves its distance to the body can change, and how much further off than the other one
// a skin must be to play no part close by.
// shortcut: checked and not proven, raise them when a new part of the neck makes its field steeper
const STEEPEST = 1.5;
const APART = 0.2;
// how far a curl stays from an ear
const CLEAR = 0.02;

// how wide a lock of hair is at its end: a cut one is blunt
export const tipOf = (style: Hairstyle) =>
	style === 'curls' ? 0.5 : FALLING[style]?.cut === undefined ? 0.15 : 0.7;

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

const gapOf = (a: Vec3, b: Vec3) => size(...plus(a, b, -1));
const lengthOf = ({ points }: Pick<LockOfHair, 'points'>) =>
	points.slice(1).reduce((sum, at, i) => sum + gapOf(at, points[i]!), 0);

// The same order gives the same hair, in the frame of the head. Without a bend the head stands alone. With
// `straight`, the hair of the lined-up figure, each lock of hair is as long as there.
function grownOn(
	style: Hairstyle,
	shape: Shape,
	bend?: Bend,
	straight?: readonly LockOfHair[]
): LockOfHair[] {
	const head = headOf(hairOnly(shape));
	const scalpSkin = head.fieldOf('ears-inside');
	const bodyField = bend && neckOf(hairOnNeck(shape), bend).whole;
	const { toHead, toBody } = framesOf(bend ?? LINED_UP);
	const bodySkin: Field = bodyField ? (p) => bodyField(toBody(p)) : () => Infinity;
	const skin: Field = bodyField ? (p) => Math.min(scalpSkin(p), bodySkin(p)) : scalpSkin;
	// where the body was last asked for, and how far it was
	let [bodyAt, bodyFar]: [Vec3, number] = [[0, 0, 0], bodyField ? -Infinity : Infinity];
	// How far the skin is, and the field that gives the way out of it. The body costs twice as much as the head, so it is
	// left out where it cannot be the nearer one.
	function skinAt(p: Vec3) {
		const headFar = scalpSkin(p);
		if (bodyFar - STEEPEST * gapOf(p, bodyAt) >= headFar + APART)
			return { far: headFar, nearest: scalpSkin };
		[bodyAt, bodyFar] = [p, bodySkin(p)];
		const nearest =
			bodyFar > headFar + APART ? scalpSkin : headFar > bodyFar + APART ? bodySkin : skin;
		return { far: Math.min(headFar, bodyFar), nearest };
	}
	// the neck and the torso cover some of the scalp; the way out of a crease takes more than one step
	const uncovered = (root: Vec3) => {
		let at = root;
		for (let i = 0; bodyField && i < 3; i++) {
			const inside = -skin(at);
			if (inside <= 0) break;
			at = plus(at, normal(skin, at), inside);
		}
		return at;
	};
	// hair hangs along the body
	const down = plus(toHead([0, -1, 0]), toHead([0, 0, 0]), -1);
	// 1 when the head leans or nods far: then long hair hangs along the body sooner, and below the ear nothing holds it
	const tilted = Math.min(1, gapOf(down, [0, -1, 0]) / 0.5);
	const next = seeded(7);

	// adds this place, or the end of the lock of hair if that comes first
	function addTo(points: Vec3[], at: Vec3, soFar: number, whole: number) {
		const last = points.at(-1);
		const step = last ? gapOf(at, last) : 0;
		const isEnd = soFar + step > whole - NEAR_CUT;
		points.push(last && isEnd ? plus(last, unit(plus(at, last, -1)), whole - soFar) : at);
		return { isEnd, soFar: soFar + step };
	}

	function falling(
		{ wide, length, lift, start, gravity, cut, to }: Style,
		root: Vec3,
		whole: number
	): LockOfHair {
		const jitter = () => (next() - 0.5) * 0.16;
		const tone = mixed(0.78, 1.22, next());
		const half = wide * mixed(0.75, 1.25, next());
		const piece = (length(root) * mixed(0.85, 1.15, next())) / PIECES;
		const [x, y, z] = unit(start(root));
		let way: Vec3 = [x + jitter(), y + jitter(), z + jitter()];
		const spare = lift(root, 0.5) * 0.5 * next();
		const points: Vec3[] = [];
		const out: Vec3[] = [];
		let at = uncovered(root);
		let soFar = 0;
		const chance = cut === undefined ? 0 : 0.02 * next();
		const level = cut === undefined || straight ? -Infinity : head.LEVELS.chin - cut - chance;
		// a cut one goes on until it is cut, and in another pose each one until it is long enough
		const most = cut === undefined && !straight ? PIECES : 3 * PIECES;
		for (let i = 0; i <= most; i++) {
			// beside the ear every cut lock of hair lies equally far out, or the furthest one hangs alone
			const own = cut === undefined ? spare : spare * between(0, 0.5, at[1]);
			const want = i === 0 ? 0.004 : lift(root, Math.min(1, i / PIECES)) + own;
			if (cut !== undefined && i > 0) {
				const [x, y, z] = at;
				const ear =
					head.EAR.corner[0] + LIFTED.more + want - LIFTED.falls * (z - LIFTED.middle) ** 2;
				const held = 1 - tilted * between(-0.3, -0.6, y);
				const aside =
					held *
					Math.max(0, ear - Math.abs(x)) *
					between(0.15, -0.1, y) *
					between(LIFTED.from - 0.1, LIFTED.from + 0.1, Math.abs(x));
				at = [x + Math.sign(x) * aside, y, z - 0.5 * held * Math.max(0, z - beside(y))];
			}
			const { far, nearest } = skinAt(at);
			const off = normal(nearest, at);
			// out of the skin at once, and back to it softly, down to the ears; below them it hangs
			if (far < want) {
				at = plus(at, off, Math.min(want - far, 0.12));
				if (far < 0) at = uncovered(at);
			} else if (!to) at = plus(at, off, (want - far) * 0.6 * between(-0.45, 0.1, at[1]));
			const end = addTo(points, at, soFar, whole);
			soFar = end.soFar;
			out.push(off);
			if (end.isEnd || at[1] <= level + NEAR_CUT) break;
			if (to) {
				const under = at[1] < OVER_EAR.from && at[2] > OVER_EAR.back;
				way = plus(under ? [at[0], OVER_EAR.high, OVER_EAR.back] : to, at, -1);
				if (!under && size(...way) < 0.06) {
					// what is left of it goes into the bun
					if (straight && whole > soFar) {
						points.push(plus(at, unit(plus(BUN.middle, at, -1)), whole - soFar));
						out.push(off);
					}
					break;
				}
				way = unit(way);
			} else {
				// on the head itself the parting holds it, or it falls over the face
				const sooner = cut === undefined ? 0 : 2 * tilted * between(0, -0.4, at[1]);
				way = unit(plus(way, down, gravity * (1 + sooner)));
			}
			if (cut !== undefined) {
				const hang = 0.55 * between(0.1, -0.4, at[1]);
				const [x, y, z] = way;
				const falls: Vec3 = [
					x * (1 - hang) - 0.06 * hang * Math.sign(at[0]),
					y * (1 - hang),
					z * (1 - hang)
				];
				way = unit(plus(falls, down, hang * dot(way, down)));
			}
			// over the head, never into it
			const into = dot(way, off);
			if (into < 0 && far < want + 0.05) way = unit(plus(way, off, -into));
			const left = at[1] + way[1] * piece < level ? (level - at[1]) / way[1] : piece;
			at = plus(at, way, to ? Math.min(left, size(...plus(to, at, -1))) : left);
		}
		return { points, out, tone, wide: half };
	}

	function wound(): LockOfHair {
		const [from, tilt] = [next() * 2 * Math.PI, (next() - 0.5) * 1.3];
		const out = Array.from({ length: PIECES + 1 }, (_, i): Vec3 => {
			const angle = from + (i / PIECES) * 3.4;
			return unit([Math.cos(angle), Math.sin(angle), tilt + 0.35 * Math.sin(2 * angle + from)]);
		});
		return {
			points: out.map((way) => plus(BUN.middle, way, BUN.round)),
			out,
			tone: mixed(0.8, 1.2, next()),
			wide: BUN.wide
		};
	}

	function curl(onHead: Vec3, whole: number): LockOfHair {
		const { wide, length, round, winding, droop, under } = CURLS;
		const root = uncovered(onHead);
		const up = normal(skin, root);
		const a = unit(cross(up, [0.3, 0.5, 0.8]));
		const across = unit(cross(up, a));
		const tone = mixed(0.78, 1.22, next());
		const half = wide * mixed(0.75, 1.25, next());
		const long = length(onHead) * mixed(0.85, 1.15, next());
		const phase = next() * 2 * Math.PI;
		const points: Vec3[] = [];
		const out: Vec3[] = [];
		let soFar = 0;
		for (let i = 0; i <= (straight ? 2 : 1) * PIECES; i++) {
			const part = i / PIECES;
			const angle = phase + part * long * winding;
			const aside = plus(plus([0, 0, 0], a, Math.cos(angle)), across, Math.sin(angle));
			const hung = plus(root, down, droop * part ** 2);
			const along = plus(hung, up, part * long - under);
			const at = plus(along, aside, round * Math.min(1, part * 4));
			// an ear can stand in its way
			const { far, nearest } = skinAt(at);
			const inside = Math.min(1, part * 4) * CLEAR - far;
			const clear = i > 0 && inside > 0 ? plus(at, normal(nearest, at), inside) : at;
			const end = addTo(points, clear, soFar, whole);
			soFar = end.soFar;
			out.push(unit(plus(up, aside, 0.7)));
			if (end.isEnd) break;
		}
		return { points, out, tone, wide: half };
	}

	const wholeOf = (n: number) => (straight ? lengthOf(straight[n]!) : Infinity);
	if (style === 'curls') return scalp(CURLS.count).map((root, n) => curl(root, wholeOf(n)));
	const chosen = FALLING[style];
	if (!chosen) return [];
	const hairs = scalp(chosen.count).map((root, n) => falling(chosen, root, wholeOf(n)));
	return style === 'tied-back' ? [...hairs, ...Array.from({ length: BUN.count }, wound)] : hairs;
}

// that of the lined-up figure, kept because a drag asks for the same one in each pose
let lastStraight: { key: string; hairs: LockOfHair[] } | undefined;
function straightHair(style: Hairstyle, shape: Shape) {
	const key = `${style} ${shapeKey(hairOnNeck(shape))}`;
	if (lastStraight?.key !== key) lastStraight = { key, hairs: grownOn(style, shape, LINED_UP) };
	return lastStraight.hairs;
}

// The hair of this style on this head, in the frame of the head, with the neck and the torso when it has a bend
// against them. The same order gives the same hair.
export function hairOf(style: Hairstyle, shape: Shape, bend?: Bend): LockOfHair[] {
	const straight = bend ? straightHair(style, shape) : grownOn(style, shape);
	const hairs = !bend || isLinedUp(bend) ? straight : grownOn(style, shape, bend, straight);
	// a root at the place where the hair is tied has no lock of hair
	return hairs.filter((_, n) => straight[n]!.points.length > 2);
}
