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

// Bends a neck that was built for one pose to another one, by the same rule and without the mesher. The muscles only
// go along with the space: they do not start to work or rest.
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
	const anglesAt = anglesAbove(pitLevel, to);
	// one matrix for all that stays on the head
	const [before, after] = [framesOf(from), framesOf(to)];
	const carried = (p: Vec3) => after.toBody(before.toHead(p));
	const m0 = carried([0, 0, 0]);
	const [mx, my, mz] = (
		[
			[1, 0, 0],
			[0, 1, 0],
			[0, 0, 1]
		] as const
	).map((axis) => plus(carried([...axis]), m0, -1)) as [Vec3, Vec3, Vec3];
	const [px, py, pz] = PIVOT;
	for (let i = 0, n = 0; i < moves.length; i++, n += 3) {
		const [a, b, e] = [positions[n]!, positions[n + 1]!, positions[n + 2]!];
		const [f, g, h] = [normals[n]!, normals[n + 1]!, normals[n + 2]!];
		const { c, s, d, t, turning, leaning } = anglesAt(straight[n + 1]!);
		const [x0, y0, z0] = [straight[n]! - px, straight[n + 1]! - py, straight[n + 2]! - pz];
		const xr = c * x0 + s * z0;
		const z = c * z0 - s * x0;
		const [x, y] = [d * xr - t * y0, t * xr + d * y0];
		// how the place moves when it lies a little higher, apart from the turn itself
		const wx = turning * d * z - leaning * y;
		const wy = turning * t * z + leaning * x;
		const wz = -turning * xr;
		const nr = c * upright[n]! + s * upright[n + 2]!;
		const nz = c * upright[n + 2]! - s * upright[n]!;
		const up = upright[n + 1]!;
		const [nx, ny] = [d * nr - t * up, t * nr + d * up];
		const steep = (wx * nx + wy * ny + wz * nz) / Math.max(0.3, 1 - t * wx + d * wy);
		const [ox, oy] = [nx + t * steep, ny - d * steep];
		const long = Math.sqrt(ox * ox + oy * oy + nz * nz) || 1;

		const onHead = held[i]!;
		const part = (1 - onHead) * moves[i]!;
		const rest = 1 - onHead - part;
		into.positions[n] =
			part * (x + px) + rest * a + onHead * (m0[0] + a * mx[0] + b * my[0] + e * mz[0]);
		into.positions[n + 1] =
			part * (y + py) + rest * b + onHead * (m0[1] + a * mx[1] + b * my[1] + e * mz[1]);
		into.positions[n + 2] =
			part * (z + pz) + rest * e + onHead * (m0[2] + a * mx[2] + b * my[2] + e * mz[2]);
		const qx = (part * ox) / long + rest * f + onHead * (f * mx[0] + g * my[0] + h * mz[0]);
		const qy = (part * oy) / long + rest * g + onHead * (f * mx[1] + g * my[1] + h * mz[1]);
		const qz = (part * nz) / long + rest * h + onHead * (f * mx[2] + g * my[2] + h * mz[2]);
		const whole = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
		into.normals[n] = qx / whole;
		into.normals[n + 1] = qy / whole;
		into.normals[n + 2] = qz / whole;
	}
}
