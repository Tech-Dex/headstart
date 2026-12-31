import { framesOf, nodPivot, PIVOT, sameBend, type Bend } from '#lib/guides/head/bend.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import type { NeckShape } from '#lib/guides/head/shape.ts';
import type { Mesh } from '#lib/guides/head/mesher.ts';
import { neckWidthBy } from './ball.ts';
import { clamp, plus } from './maths.ts';

// the width in R
export type NeckPose = Bend & { width: number; adamsApple?: boolean };
export const neckPoseOf = ({ neckWidth, adamsApple }: NeckShape, bend: Bend): NeckPose => ({
	...bend,
	width: neckWidthBy(neckWidth),
	adamsApple: adamsApple > 0
});

// The neck is laid out straight. Then the space round it nods, turns and leans, each height by its own share: not at all at
// the base, wholly at the skull. A tube along a bent line instead has a fold on the inside of the bend.
const SKULL = -0.5;
// from 0 to 1, slow at both ends
export const eased = (part: number) => {
	const t = clamp(part, 0, 1);
	return t * t * (3 - 2 * t);
};
const radians = (angle: number) => (angle * Math.PI) / 180;

// from this height to the skull: the share of a bend at each height, and how fast it grows there
function growingFrom(base: number) {
	const long = SKULL - base;
	const partOf = (y: number) => clamp((y - base) / long, 0, 1);
	return {
		shareAt: (y: number) => eased(partOf(y)),
		fasterAt: (y: number) => {
			const t = partOf(y);
			return (6 * t * (1 - t)) / long;
		}
	};
}
// The neck turns and leans from its base at the front, just above the pit. It nods from higher up, near the knob, or
// the back of the neck would leave the knob.
const BASE = 0.1;
const NOD_BASE = 0.4;

export function bentAbove(pitLevel: number, bend: Bend) {
	const turns = growingFrom(pitLevel + BASE);
	const nods = growingFrom(pitLevel + NOD_BASE);
	const framesAt = (y: number) => {
		const share = turns.shareAt(y);
		return framesOf({
			turn: share * bend.turn,
			lean: share * bend.lean,
			nod: nods.shareAt(y) * bend.nod
		});
	};
	const [turned, leant, nodded] = [bend.turn, bend.lean, bend.nod].map(radians) as [
		number,
		number,
		number
	];
	const [, nodUp, nodForward] = nodPivot(nodded);
	// the height that a place has on the straight neck
	const heightOf = ([x, y, z]: Vec3) => {
		const [right, up, forward] = [x - PIVOT[0], y - PIVOT[1], z - PIVOT[2]];
		let at = y;
		for (let step = 0; (leant !== 0 || nodded !== 0) && step < 5; step++) {
			const share = turns.shareAt(at);
			const [d, t] = [Math.cos(share * leant), Math.sin(share * leant)];
			const upright = d * right + t * up;
			let height = d * up - t * right;
			const faster = turns.fasterAt(at);
			let slower = -upright * leant * faster;
			if (nodded !== 0) {
				const [c, s] = [Math.cos(share * turned), Math.sin(share * turned)];
				const nod = nods.shareAt(at) * nodded;
				const [n, m] = [Math.cos(nod), Math.sin(nod)];
				const [above, before] = [height - nodUp, s * upright + c * forward - nodForward];
				const sideways = (c * upright - s * forward) * turned + s * height * leant;
				slower =
					n * slower -
					m * sideways * faster -
					(m * above + n * before) * nodded * nods.fasterAt(at);
				height = nodUp + n * above - m * before;
			}
			const off = at - PIVOT[1] - height;
			at -= off / Math.max(0.3, 1 - slower);
			// the last correction makes it far more exact than this
			if (nodded !== 0 && Math.abs(off) < 1e-5) break;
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
			1 +
			turns.fasterAt(y) * (0.6 * Math.abs(leant) + 0.15 * Math.abs(turned)) +
			nods.fasterAt(y) * 0.6 * Math.abs(nodded),
		framesAt
	};
}

// 1 where the trapezius lies over the shoulder and stays still with the torso
export const shoulderShare = ([x, y]: Vec3, pitLevel: number) =>
	eased((Math.abs(x) - 0.6) / 0.3) * eased((pitLevel + 0.9 - y) / 0.3);

export type Skin = Pick<Mesh, 'positions' | 'normals'>;
// A built neck laid out straight: `moves` is 0 where a place stays with the torso, `onHead` is 1 where it stays on the head.
export type Straightened = {
	from: Bend;
	pitLevel: number;
	skin: Skin;
	straight: Float32Array;
	upright: Float32Array;
	moves: Float32Array;
	onHead: Float32Array;
};

// The skin this near to the head goes along with it, or the jaw would leave its join with the neck behind.
const HELD_WITHIN = 0.3;

// How a move of the space takes a place along: where the three axes go, and then the middle.
const PER_MOVE = 12;
function moveOf(move: (p: Vec3) => Vec3) {
	const middle = move([0, 0, 0]);
	const along = (way: Vec3) => plus(move(way), middle, -1);
	return [...along([1, 0, 0]), ...along([0, 1, 0]), ...along([0, 0, 1]), ...middle];
}

// The heights between the base and the skull at which a bend is worked out: how it moves a place there, and then how
// much that changes for a place that lies a little higher. From the nearest of them it is 0.00001 off at most.
const LEVELS = 256;
const PER_LEVEL = 2 * PER_MOVE;
const LITTLE = 1e-4;
type Levels = {
	rows: Float64Array;
	rowOf: (height: number) => number;
	past: (height: number) => number;
};
let lastLevels: { pitLevel: number; bend: Bend; levels: Levels } | undefined;
function levelsOf(pitLevel: number, bend: Bend): Levels {
	// the mesh and every line on it ask for the same ones
	if (lastLevels?.pitLevel === pitLevel && sameBend(lastLevels.bend, bend))
		return lastLevels.levels;
	const base = pitLevel + BASE;
	const long = SKULL - base;
	const rows = new Float64Array((LEVELS + 1) * PER_LEVEL);
	const { framesAt } = bentAbove(pitLevel, bend);
	const moveAt = (height: number) => moveOf(framesAt(height).toBody);
	for (let i = 0; i <= LEVELS; i++) {
		const height = base + (long * i) / LEVELS;
		rows.set(moveAt(height), i * PER_LEVEL);
		// below the first one and above the last one nothing changes any more
		if (i === 0 || i === LEVELS) continue;
		const [less, more] = [moveAt(height - LITTLE), moveAt(height + LITTLE)];
		rows.set(
			more.map((each, k) => (each - less[k]!) / (2 * LITTLE)),
			i * PER_LEVEL + PER_MOVE
		);
	}
	const levelOf = (height: number) =>
		Math.round(Math.min(1, Math.max(0, (height - base) / long)) * LEVELS);
	const levels = {
		rows,
		rowOf: (height: number) => levelOf(height) * PER_LEVEL,
		past: (height: number) => height - base - (long * levelOf(height)) / LEVELS
	};
	lastLevels = { pitLevel, bend, levels };
	return levels;
}

// `awayFromHead` is the distance to the skin of the head, in the frame of the body; `rests` is 1 where the neck stays with it.
export function straightenedNeck(
	{ positions, normals }: Skin,
	pitLevel: number,
	from: Bend,
	awayFromHead: (p: Vec3) => number,
	rests = (p: Vec3) => shoulderShare(p, pitLevel)
): Straightened {
	const count = positions.length / 3;
	const straight = new Float32Array(positions.length);
	const upright = new Float32Array(positions.length);
	const [moves, onHead] = [new Float32Array(count), new Float32Array(count)];
	const { straightened } = bentAbove(pitLevel, from);
	const { rows, rowOf } = levelsOf(pitLevel, from);
	for (let i = 0, n = 0; i < count; i++, n += 3) {
		const p: Vec3 = [positions[n]!, positions[n + 1]!, positions[n + 2]!];
		moves[i] = 1 - rests(p);
		onHead[i] = 1 - eased(awayFromHead(p) / HELD_WITHIN);
		const { place, y } = straightened(p);
		straight.set(place, n);
		const k = rowOf(y);
		const [nx, ny, nz] = [normals[n]!, normals[n + 1]!, normals[n + 2]!];
		const onto = (column: number) =>
			nx * rows[column]! + ny * rows[column + 1]! + nz * rows[column + 2]!;
		let along = onto(k + PER_MOVE + 9);
		for (let axis = 0; axis < 3; axis++) along += place[axis]! * onto(k + PER_MOVE + 3 * axis);
		upright.set([onto(k), onto(k + 3) + along, onto(k + 6)], n);
	}
	return { from, pitLevel, skin: { positions, normals }, straight, upright, moves, onHead };
}

// The same for places on the skin, without a mesh: what a bend does not change, worked out once. The numbers of each
// place: 0 to 2 the place itself, 3 how far it stays on the head, 4 how far it stays with the body, 5 to 7 the place on
// the straight neck, 8 to 10 the place in the frame of the head.
const PER_PLACE = 11;
export function laidStraight(
	places: readonly Vec3[],
	pitLevel: number,
	from: Bend,
	awayFromHead: (p: Vec3) => number
): Float64Array {
	const { straightened } = bentAbove(pitLevel, from);
	const { toHead } = framesOf(from);
	const laid = new Float64Array(places.length * PER_PLACE);
	for (const [i, place] of places.entries()) {
		const stuck = 1 - eased(awayFromHead(place) / HELD_WITHIN);
		const rests = shoulderShare(place, pitLevel);
		const straight = straightened(place).place;
		laid.set([...place, stuck, rests, ...straight, ...toHead(place)], i * PER_PLACE);
	}
	return laid;
}

// where those places go on the neck that is bent to this pose
export function following(laid: Float64Array, pitLevel: number, to: Bend): Vec3[] {
	const { rows, rowOf, past } = levelsOf(pitLevel, to);
	const places: Vec3[] = [];
	for (let n = 0; n < laid.length; n += PER_PLACE) {
		const [stuck, rests] = [laid[n + 3]!, laid[n + 4]!];
		// Moves a place as at this height and adds this part of it. bentAbove() does the same with arrays, which is slow
		// for the rings of a round form.
		let [x, y, z] = [0, 0, 0];
		const add = (from: number, k: number, part: number) => {
			const [x0, y0, z0] = [laid[from]!, laid[from + 1]!, laid[from + 2]!];
			x += part * (x0 * rows[k]! + y0 * rows[k + 3]! + z0 * rows[k + 6]! + rows[k + 9]!);
			y += part * (x0 * rows[k + 1]! + y0 * rows[k + 4]! + z0 * rows[k + 7]! + rows[k + 10]!);
			z += part * (x0 * rows[k + 2]! + y0 * rows[k + 5]! + z0 * rows[k + 8]! + rows[k + 11]!);
		};
		const [onHead, onNeck, onBody] = [stuck, (1 - stuck) * (1 - rests), (1 - stuck) * rests];
		if (onHead > 0) add(n + 8, LEVELS * PER_LEVEL, onHead);
		if (onNeck > 0) {
			const k = rowOf(laid[n + 6]!);
			add(n + 5, k, onNeck);
			add(n + 5, k + PER_MOVE, onNeck * past(laid[n + 6]!));
		}
		places.push([x + onBody * laid[n]!, y + onBody * laid[n + 1]!, z + onBody * laid[n + 2]!]);
	}
	return places;
}

// Bends a neck that was built for one pose to another one, by the same rule and without the mesher.
// shortcut: the muscles only go along with the space and do not start to work or rest, and far from the pose it was built for, the skin over a shoulder can fold a little until the rough neck comes; build the rough neck faster when that shows
export function rebent(
	{ from, pitLevel, skin: { positions, normals }, straight, upright, moves, onHead }: Straightened,
	to: Bend,
	into: Skin
) {
	if (sameBend(to, from)) {
		into.positions.set(positions);
		into.normals.set(normals);
		return;
	}
	const { rows, rowOf, past } = levelsOf(pitLevel, to);
	// one move for all that stays on the head
	const [before, after] = [framesOf(from), framesOf(to)];
	const [ax, ay, az, bx, by, bz, cx, cy, cz, m0, m1, m2] = moveOf((p) =>
		after.toBody(before.toHead(p))
	) as [
		number,
		number,
		number,
		number,
		number,
		number,
		number,
		number,
		number,
		number,
		number,
		number
	];
	const { positions: places, normals: ways } = into;
	for (let i = 0, n = 0; i < moves.length; i++, n += 3) {
		const [p0, p1, p2] = [positions[n]!, positions[n + 1]!, positions[n + 2]!];
		const [n0, n1, n2] = [normals[n]!, normals[n + 1]!, normals[n + 2]!];
		const stuck = onHead[i]!;
		const part = (1 - stuck) * moves[i]!;
		const rest = 1 - stuck - part;
		let x = rest * p0 + stuck * (m0 + p0 * ax + p1 * bx + p2 * cx);
		let y = rest * p1 + stuck * (m1 + p0 * ay + p1 * by + p2 * cy);
		let z = rest * p2 + stuck * (m2 + p0 * az + p1 * bz + p2 * cz);
		let nx = rest * n0 + stuck * (n0 * ax + n1 * bx + n2 * cx);
		let ny = rest * n1 + stuck * (n0 * ay + n1 * by + n2 * cy);
		let nz = rest * n2 + stuck * (n0 * az + n1 * bz + n2 * cz);
		if (part > 0) {
			const [q0, q1, q2] = [straight[n]!, straight[n + 1]!, straight[n + 2]!];
			const k = rowOf(q1);
			const w = k + PER_MOVE;
			const [u0, u1, u2] = [upright[n]!, upright[n + 1]!, upright[n + 2]!];
			// how the place moves when it lies a little higher, apart from the height itself
			const wx = q0 * rows[w]! + q1 * rows[w + 3]! + q2 * rows[w + 6]! + rows[w + 9]!;
			const wy = q0 * rows[w + 1]! + q1 * rows[w + 4]! + q2 * rows[w + 7]! + rows[w + 10]!;
			const wz = q0 * rows[w + 2]! + q1 * rows[w + 5]! + q2 * rows[w + 8]! + rows[w + 11]!;
			const [upX, upY, upZ] = [rows[k + 3]!, rows[k + 4]!, rows[k + 5]!];
			const wayX = u0 * rows[k]! + u1 * upX + u2 * rows[k + 6]!;
			const wayY = u0 * rows[k + 1]! + u1 * upY + u2 * rows[k + 7]!;
			const wayZ = u0 * rows[k + 2]! + u1 * upZ + u2 * rows[k + 8]!;
			const steep =
				(wx * wayX + wy * wayY + wz * wayZ) / Math.max(0.3, 1 + wx * upX + wy * upY + wz * upZ);
			const [ox, oy, oz] = [wayX - upX * steep, wayY - upY * steep, wayZ - upZ * steep];
			const long = part / (Math.sqrt(ox * ox + oy * oy + oz * oz) || 1);
			const off = past(q1);
			x += part * (q0 * rows[k]! + q1 * upX + q2 * rows[k + 6]! + rows[k + 9]! + off * wx);
			y += part * (q0 * rows[k + 1]! + q1 * upY + q2 * rows[k + 7]! + rows[k + 10]! + off * wy);
			z += part * (q0 * rows[k + 2]! + q1 * upZ + q2 * rows[k + 8]! + rows[k + 11]! + off * wz);
			nx += long * ox;
			ny += long * oy;
			nz += long * oz;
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
