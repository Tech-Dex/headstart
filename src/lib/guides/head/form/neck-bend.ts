import { framesOf, PIVOT, type Bend } from '#lib/guides/head/bend.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Mesh } from '#lib/guides/head/mesher.ts';
import { clamp, plus } from './maths.ts';

// The neck is laid out straight. Then the space round it turns and leans, each height by its own share: not at all at
// the base, wholly at the skull. A tube along a bent line instead has a fold on the inside of the bend.
const SKULL = -0.5;
// from 0 to 1, slow at both ends
const eased = (part: number) => {
	const t = clamp(part, 0, 1);
	return t * t * (3 - 2 * t);
};
export function bentAbove(pitLevel: number, { turn, lean }: Bend) {
	const base = pitLevel + 0.1;
	const partOf = (y: number) => clamp((y - base) / (SKULL - base), 0, 1);
	const slopeOf = (t: number) => 6 * t * (1 - t);
	const framesAt = (y: number) => {
		const share = eased(partOf(y));
		return framesOf({ turn: share * turn, lean: share * lean });
	};
	const long = SKULL - base;
	const leant = (lean * Math.PI) / 180;
	const turned = (turn * Math.PI) / 180;
	// the height that a place has on the straight neck
	const heightOf = ([x, y]: Vec3) => {
		const [right, up] = [x - PIVOT[0], y - PIVOT[1]];
		let at = y;
		for (let step = 0; lean !== 0 && step < 5; step++) {
			const t = partOf(at);
			const [c, s] = [Math.cos(eased(t) * leant), Math.sin(eased(t) * leant)];
			const off = at - PIVOT[1] - (c * up - s * right);
			at -= off / Math.max(0.3, 1 + ((slopeOf(t) * leant) / long) * (s * up + c * right));
		}
		return at;
	};
	return {
		bent: (p: Vec3) => framesAt(p[1]).toBody(p),
		straightened: (p: Vec3) => {
			const y = heightOf(p);
			return { place: framesAt(y).toHead(p), y };
		},
		// about how much faster than the distance a field can change where the space is bent
		steepnessAt: (y: number) =>
			1 + (slopeOf(partOf(y)) * (0.6 * Math.abs(leant) + 0.15 * Math.abs(turned))) / long
	};
}

// 1 where the trapezius lies over the shoulder and stays still with the torso
export const shoulderShare = ([x, y]: Vec3, pitLevel: number) =>
	eased((Math.abs(x) - 0.6) / 0.3) * eased((pitLevel + 0.9 - y) / 0.3);

export type Skin = Pick<Mesh, 'positions' | 'normals'>;
// A built neck laid out straight: `moves` is 0 where a place stays with the torso, `held` is 1 where it stays on the head.
export type Straightened = {
	from: Bend;
	pitLevel: number;
	skin: Skin;
	straight: Float32Array;
	upright: Float32Array;
	moves: Float32Array;
	held: Float32Array;
};

// The skin this near to the head goes along with it, or the jaw would leave its join with the neck behind.
const HELD_WITHIN = 0.3;

const radiansOf = ({ turn, lean }: Bend) =>
	[(turn * Math.PI) / 180, (lean * Math.PI) / 180] as const;

// how each height turns and leans, and how fast that changes on the way up
function anglesAbove(pitLevel: number, bend: Bend) {
	const base = pitLevel + 0.1;
	const long = SKULL - base;
	const [turn, lean] = radiansOf(bend);
	return (y: number) => {
		const t = clamp((y - base) / long, 0, 1);
		const share = eased(t);
		const faster = (6 * t * (1 - t)) / long;
		return {
			c: Math.cos(share * turn),
			s: Math.sin(share * turn),
			d: Math.cos(share * lean),
			t: Math.sin(share * lean),
			turning: faster * turn,
			leaning: faster * lean
		};
	};
}

// `awayFromHead` is the distance to the skin of the head, in the frame of the body.
export function straightenedNeck(
	{ positions, normals }: Skin,
	pitLevel: number,
	from: Bend,
	awayFromHead: (p: Vec3) => number
): Straightened {
	const count = positions.length / 3;
	const straight = new Float32Array(positions.length);
	const upright = new Float32Array(positions.length);
	const [moves, held] = [new Float32Array(count), new Float32Array(count)];
	const { straightened } = bentAbove(pitLevel, from);
	const anglesAt = anglesAbove(pitLevel, from);
	for (let i = 0, n = 0; i < count; i++, n += 3) {
		const p: Vec3 = [positions[n]!, positions[n + 1]!, positions[n + 2]!];
		moves[i] = 1 - shoulderShare(p, pitLevel);
		held[i] = 1 - eased(awayFromHead(p) / HELD_WITHIN);
		const { place, y } = straightened(p);
		straight.set(place, n);
		const { c, s, d, t, turning, leaning } = anglesAt(y);
		const [x, up, z] = plus(p, PIVOT, -1);
		const xr = d * x + t * up;
		const [nx, ny, nz] = [normals[n]!, normals[n + 1]!, normals[n + 2]!];
		const along =
			nx * (turning * d * z - leaning * up) +
			ny * (turning * t * z + leaning * x) -
			nz * turning * xr;
		const nr = d * nx + t * ny;
		upright.set([c * nr - s * nz, d * ny - t * nx + along, s * nr + c * nz], n);
	}
	return { from, pitLevel, skin: { positions, normals }, straight, upright, moves, held };
}

// The heights between the base and the skull at which the turn and the lean are worked out; between two of them the
// neck is a straight mix, which is 0.0001 off at most.
const LEVELS = 256;
const PER_LEVEL = 6;

// Bends a neck that was built for one pose to another one, by the same rule and without the mesher. The muscles only
// go along with the space: they do not start to work or rest.
// shortcut: far from the pose it was built for, the skin over a shoulder can fold a little until the rough neck comes; bend from a nearer neck when that shows
export function rebent(
	{ from, pitLevel, skin: { positions, normals }, straight, upright, moves, held }: Straightened,
	to: Bend,
	into: Skin
) {
	if (to.turn === from.turn && to.lean === from.lean) {
		into.positions.set(positions);
		into.normals.set(normals);
		return;
	}
	const base = pitLevel + 0.1;
	const long = SKULL - base;
	const anglesAt = anglesAbove(pitLevel, to);
	const levels = new Float64Array((LEVELS + 2) * PER_LEVEL);
	for (let i = 0; i < LEVELS + 2; i++) {
		const { c, s, d, t, turning, leaning } = anglesAt(base + (long * i) / LEVELS);
		levels.set([c, s, d, t, turning, leaning], i * PER_LEVEL);
	}
	// one matrix for all that stays on the head
	const [before, after] = [framesOf(from), framesOf(to)];
	const carried = (p: Vec3) => after.toBody(before.toHead(p));
	const [m0, m1, m2] = carried([0, 0, 0]);
	const [ax, ay, az] = plus(carried([1, 0, 0]), [m0, m1, m2], -1);
	const [bx, by, bz] = plus(carried([0, 1, 0]), [m0, m1, m2], -1);
	const [cx, cy, cz] = plus(carried([0, 0, 1]), [m0, m1, m2], -1);
	const [px, py, pz] = PIVOT;
	const { positions: places, normals: ways } = into;
	for (let i = 0, n = 0; i < moves.length; i++, n += 3) {
		const [p0, p1, p2] = [positions[n]!, positions[n + 1]!, positions[n + 2]!];
		const [n0, n1, n2] = [normals[n]!, normals[n + 1]!, normals[n + 2]!];
		const onHead = held[i]!;
		const part = (1 - onHead) * moves[i]!;
		const rest = 1 - onHead - part;
		let x = rest * p0 + onHead * (m0 + p0 * ax + p1 * bx + p2 * cx);
		let y = rest * p1 + onHead * (m1 + p0 * ay + p1 * by + p2 * cy);
		let z = rest * p2 + onHead * (m2 + p0 * az + p1 * bz + p2 * cz);
		let nx = rest * n0 + onHead * (n0 * ax + n1 * bx + n2 * cx);
		let ny = rest * n1 + onHead * (n0 * ay + n1 * by + n2 * cy);
		let nz = rest * n2 + onHead * (n0 * az + n1 * bz + n2 * cz);
		if (part > 0) {
			const height = straight[n + 1]!;
			const level = Math.min(1, Math.max(0, (height - base) / long)) * LEVELS;
			const row = Math.floor(level);
			const off = level - row;
			const k = row * PER_LEVEL;
			const c = levels[k]! + off * (levels[k + 6]! - levels[k]!);
			const s = levels[k + 1]! + off * (levels[k + 7]! - levels[k + 1]!);
			const d = levels[k + 2]! + off * (levels[k + 8]! - levels[k + 2]!);
			const t = levels[k + 3]! + off * (levels[k + 9]! - levels[k + 3]!);
			const turning = levels[k + 4]! + off * (levels[k + 10]! - levels[k + 4]!);
			const leaning = levels[k + 5]! + off * (levels[k + 11]! - levels[k + 5]!);
			const x0 = straight[n]! - px;
			const y0 = height - py;
			const z0 = straight[n + 2]! - pz;
			const xr = c * x0 + s * z0;
			const zr = c * z0 - s * x0;
			const xl = d * xr - t * y0;
			const yl = t * xr + d * y0;
			// how the place moves when it lies a little higher, apart from the turn itself
			const wx = turning * d * zr - leaning * yl;
			const wy = turning * t * zr + leaning * xl;
			const wz = -turning * xr;
			const up = upright[n + 1]!;
			const wayR = c * upright[n]! + s * upright[n + 2]!;
			const wayZ = c * upright[n + 2]! - s * upright[n]!;
			const wayX = d * wayR - t * up;
			const wayY = t * wayR + d * up;
			const steep = (wx * wayX + wy * wayY + wz * wayZ) / Math.max(0.3, 1 - t * wx + d * wy);
			const ox = wayX + t * steep;
			const oy = wayY - d * steep;
			const size = part / (Math.sqrt(ox * ox + oy * oy + wayZ * wayZ) || 1);
			x += part * (xl + px);
			y += part * (yl + py);
			z += part * (zr + pz);
			nx += size * ox;
			ny += size * oy;
			nz += size * wayZ;
		}
		const whole = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
		places[n] = x;
		places[n + 1] = y;
		places[n + 2] = z;
		ways[n] = nx / whole;
		ways[n + 1] = ny / whole;
		ways[n + 2] = nz / whole;
	}
}
