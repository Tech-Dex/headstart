import type { Bend } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { BALL_RADIUS, SLICE_OUT } from './ball.ts';
import { clamp, plus, shared, size, type Field } from './maths.ts';
import { torsoAt } from './torso.ts';

// the width in R
export type NeckPose = Bend & { width: number };
export const PLAIN_NECK: NeckPose = { width: 1.2, turn: 0, lean: 0 };

export type Bounds = readonly [Vec3, Vec3];

// the head turns and leans about this place inside the neck
export const PIVOT: Vec3 = [0, -1.25, -0.2];

const rad = (degrees: number) => (degrees * Math.PI) / 180;

// From the frame of the head to that of the body and back, as bend.ts turns and leans. The mesher calls this for
// every sample, so the angles are worked out once.
export function framesOf({ turn, lean }: Bend) {
	const [c, s] = [Math.cos(rad(turn)), Math.sin(rad(turn))];
	const [d, t] = [Math.cos(rad(lean)), Math.sin(rad(lean))];
	return {
		toBody: (p: Vec3): Vec3 => {
			const [x, y, z] = plus(p, PIVOT, -1);
			const turned = c * x + s * z;
			return plus([d * turned - t * y, t * turned + d * y, c * z - s * x], PIVOT, 1);
		},
		toHead: (p: Vec3): Vec3 => {
			const [x, y, z] = plus(p, PIVOT, -1);
			const upright = d * x + t * y;
			return plus([c * upright - s * z, d * y - t * x, s * upright + c * z], PIVOT, 1);
		}
	};
}

type Bar = { from: Vec3; along: Vec3; long: number; start: number; grows: number };

// a round tube along a smooth curve through these places, so that a bent one has no crease on its inner side
function tubeThrough(places: readonly Vec3[], radii: readonly number[], pieces: number): Field {
	const at = (i: number) => places[clamp(i, 0, places.length - 1)]!;
	const curve = (i: number, t: number) =>
		([0, 1, 2] as const).map((k) => {
			const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
			const bends = (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3;
			return b + ((c - a) * t + bends) / 2;
		}) as unknown as Vec3;
	const bars = places.slice(1).flatMap((_, i) =>
		Array.from({ length: pieces }, (_, j): Bar => {
			const [t, next] = [j / pieces, (j + 1) / pieces];
			const radius = (part: number) =>
				radii[i]! + part * part * (3 - 2 * part) * (radii[i + 1]! - radii[i]!);
			const from = curve(i, t);
			const along = plus(curve(i, next), from, -1);
			const long = along[0] ** 2 + along[1] ** 2 + along[2] ** 2;
			return { from, along, long, start: radius(t), grows: radius(next) - radius(t) };
		})
	);
	return ([x, y, z]) => {
		let least = Infinity;
		for (const { from, along, long, start, grows } of bars) {
			const [px, py, pz] = [x - from[0], y - from[1], z - from[2]];
			const t = clamp((px * along[0] + py * along[1] + pz * along[2]) / long, 0, 1);
			const far = size(px - t * along[0], py - t * along[1], pz - t * along[2]);
			least = Math.min(least, far - start - t * grows);
		}
		return least;
	};
}

// how much of the body belongs to the mesh of the neck, from the pit: this far to each side, and this far down
const OWN = { out: 1.05, down: 0.2 };
// Two meshes overlap by this much, and each one sinks under the other towards its own end, so no edge shows.
const LAP = 0.14;
const SINK = 0.001;
// the edge itself goes deeper, because a mesh is not exact on an edge
const DEEP = 0.015;
const JOIN = 0.2;
// Past the join the neck sinks ever deeper into the head until it closes there. A sharp rim just under the cheek
// would come through it, because the mesh is not exact on an edge.
const STEEP = 10;
// The ear makes a hollow in the cheek beside it, down to the neck inside, so there the neck sinks further.
const HOLLOW = { deep: 0.09, from: [-0.55, -0.35] } as const;
const CLOSED = JOIN + Math.sqrt(BALL_RADIUS / STEEP);
// from 0 where a mesh begins to go under the other one, to 1 at its edge
const sunk = (part: number) => SINK * clamp(part, 0, 1) + DEEP * clamp(4 * part - 3, 0, 1);

const FLOOR = -1.55;
const PIT_FORWARD = 0.3;
// how far behind the ear-to-ear axis the middle of the neck is, under the jaw
const BACK_AT_JAW = -0.1;
const STANDARD_CORNER = 0.75 * SLICE_OUT;

export type Neck = ReturnType<typeof neckOn>;

// like soft(), but the skin also starts to bend slowly, so light shows no line where the join begins
const blended = (a: number, b: number, wide: number) =>
	Math.min(a, b) - Math.max(0, wide - Math.abs(a - b)) ** 3 / (6 * wide ** 2);

// The neck and the torso under this head, in the frame of the body.
export function neckOn(head: Head, { width, turn, lean }: NeckPose) {
	const { toBody, toHead } = framesOf({ turn, lean });
	const {
		LEVELS: { chin },
		JAW: { corner }
	} = head;
	const pitLevel = chin - (BALL_RADIUS - chin) / 3;
	const PIT: Vec3 = [0, pitLevel, PIT_FORWARD];
	const KNOB: Vec3 = [0, chin - 0.1, PIT_FORWARD - 1.1];
	const half = width / 2;
	// a neck side starts as far from the jaw corner as on a standard jaw
	const atJaw = half + corner[0] - STANDARD_CORNER;

	// part of the way from the body to the head
	const follow = (place: Vec3, share: number) =>
		framesOf({ turn: share * turn, lean: share * lean }).toBody(place);
	// from the pit, except for the first, so that the torso only moves up and down with the pit
	const axis: readonly Vec3[] = [
		follow([0, -0.45, -0.06], 1),
		follow([0, pitLevel + 1.1, BACK_AT_JAW], 0.75),
		follow([0, pitLevel + 0.62, -0.17], 0.35),
		[0, pitLevel + 0.1, -0.36]
	];
	const tube = tubeThrough(axis, [atJaw - 0.05, atJaw, half, half], 16);

	const torso: Field = ([x, y, z]) => {
		const down = y - pitLevel;
		// its own neck is cut off along the tilted base of ours
		const above = 0.858 * (down - 0.12) + 0.515 * (z - PIT_FORWARD);
		const cut = shared(torsoAt([x, down, z - PIT_FORWARD]), above, 0.35);
		return shared(cut, FLOOR - down, 0.08);
	};
	const body: Field = (p) => blended(tube(p), torso(p), 0.5);

	// the skin where it runs from the body into the head
	const face = head.fieldOf('cheekbone');
	const joined: Field = (p) => {
		const own = body(p);
		if (p[1] < chin - 0.6) return own;
		if (own > CLOSED + 0.05) return own - CLOSED;
		const place = toHead(p);
		const near = face(place);
		const past = Math.max(0, own - JOIN);
		const under =
			SINK * clamp(1 - (near - own) / JOIN, 0, 1) +
			STEEP * past ** 2 +
			HOLLOW.deep *
				clamp((place[1] - HOLLOW.from[0]) / 0.08, 0, 1) ** 2 *
				clamp((place[2] - HOLLOW.from[1]) / 0.15, 0, 1);
		// never more than the way to the skin, or the mesher skips it
		return (blended(own, near, JOIN) + under) / (1 + 2 * STEEP * past);
	};
	// how far a place lies outside the part of the neck
	const outOf = ([x, y]: Vec3) => Math.max(Math.abs(x) - OWN.out, pitLevel - OWN.down - y);
	const neck: Field = (p) => {
		const out = outOf(p);
		return Math.max(joined(p) + sunk(out / LAP + 1), out);
	};
	const torsoPart: Field = (p) => {
		const out = outOf(p);
		return Math.max(body(p) + sunk(-out / LAP), -out - LAP);
	};

	return {
		places: {
			PIT,
			KNOB,
			// the right one; the line to the left one runs through the pit
			SHOULDER: [2, pitLevel, PIT_FORWARD] as Vec3,
			// where the right side of the neck starts behind the jaw corner, and where it meets the base
			NECK_SIDE: {
				jaw: toBody([atJaw, corner[1], BACK_AT_JAW]),
				base: [half, (PIT[1] + KNOB[1]) / 2, (PIT[2] + KNOB[2]) / 2] as Vec3
			}
		},
		forms: { neck, torso: torsoPart },
		bounds: {
			neck: [
				[-OWN.out, pitLevel - OWN.down, -1.7],
				[OWN.out, 0.7, 0.95]
			],
			torso: [
				[-2.55, pitLevel + FLOOR, -1.72],
				[2.55, pitLevel + 0.6, 0.98]
			]
		} satisfies Record<string, Bounds>
	};
}
