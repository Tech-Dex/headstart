import { framesOf, isLinedUp } from '#lib/guides/head/bend.ts';
import type { Head } from '#lib/guides/head/field.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { BALL_RADIUS, knobUnder, neckSideUnder, pitUnder, SLICE_OUT } from './ball.ts';
import { clamp, dot, eased, plus, shared, size, surfaceDistance, type Field } from './maths.ts';
import { bentAbove, type NeckPose } from './neck-bend.ts';
import { between, strandThrough } from './strand.ts';

// What the neck is without the torso, so that the lines on it need no grid of distances.

const JOIN = 0.2;
// how far one skin sinks under another one that it meets
export const SINK = 0.003;
// the steps to the skin where a nod folds it, because it is less even there
export const NOD_STEPS = 20;
const UNDER_JAW = 0.1;
// Past the join the neck sinks ever deeper into the head until it closes there. A sharp rim just under the cheek
// would come through it, because the mesh is not exact on an edge.
const STEEP = 10;
// The ear makes a hollow in the cheek beside it, down to the neck inside, so there the neck sinks further.
const HOLLOW = { deep: 0.09, from: [-0.55, -0.35] } as const;
const CLOSED = JOIN + Math.sqrt(BALL_RADIUS / STEEP);

const TOP: Vec3 = [0, -0.45, -0.12];
// how far behind the ear-to-ear axis the middle of the neck is, under the jaw
export const BACK_AT_JAW = -0.16;
// the muscles fill the tube out to the width of the neck, so it is thinner itself
const TUBE = [0.91, 0.91, 0.92, 0.99] as const;
const STANDARD_CORNER = 0.75 * SLICE_OUT;
// the tube that stands alone is cut off at the base with this round an edge
const EDGE = 0.03;
// from the cut up to here a tube that is bent on the Stage stays more and more with the body
const RESTS_BELOW = 0.2;

// like soft(), but the skin also starts to bend slowly, so light shows no line where the join begins
export const blended = (a: number, b: number, wide: number) =>
	Math.min(a, b) - Math.max(0, wide - Math.abs(a - b)) ** 3 / (6 * wide ** 2);

export type Tube = ReturnType<typeof tubeOn>;
// In the frame of the body.
export function tubeOn(head: Head, pose: NeckPose) {
	const { width } = pose;
	const { toBody, toHead } = framesOf(pose);
	const {
		LEVELS: { chin },
		JAW: { corner }
	} = head;
	const PIT = pitUnder(chin);
	const pitLevel = PIT[1];
	const half = width / 2;
	// a neck side starts as far from the jaw corner as on a standard jaw
	const atJaw = half + corner[0] - STANDARD_CORNER;

	// from the pit, except for the first, so that the torso only moves up and down with the pit
	const underJaw: Vec3 = [0, pitLevel + 1.1, BACK_AT_JAW];
	const straight = strandThrough(
		[TOP, underJaw, [0, pitLevel + 0.62, -0.23], [0, pitLevel + 0.1, -0.37]],
		[atJaw - 0.05, atJaw, half, half].map((radius, i) => TUBE[i]! * radius)
	);

	const isStraight = isLinedUp(pose);
	const bends = bentAbove(pitLevel, pose);
	// several parts ask for the same place one after the other
	let [asked, answer]: [Vec3?, ReturnType<typeof bends.straightened>?] = [];
	const straightenedOnce = (p: Vec3) => {
		if (p !== asked) [asked, answer] = [p, bends.straightened(p)];
		return answer!;
	};
	const bentField =
		(field: Field): Field =>
		(p, enough = Infinity) => {
			if (isStraight) return field(p, enough);
			const { place, y } = straightenedOnce(p);
			const steepness = bends.steepnessAt(y);
			return field(place, enough * steepness) / steepness;
		};

	// The tube that stands alone goes through all four marks of the base. The pit and the knob keep their distance for
	// every neck width, so it is as deep as they ask and as wide as the neck.
	const [, ...middle] = neckSideUnder(chin, width);
	const base: Vec3 = [0, ...middle];
	const down = plus(base, underJaw, -1);
	const toPit = plus(PIT, base, -1);
	const deep = size(...plus(toPit, down, -dot(toPit, down) / dot(down, down)));
	const flat = deep / half;
	const squeezed = ([x, y, z]: Vec3): Vec3 => [flat * x, y, z];
	const upright = strandThrough(
		[TOP, underJaw, base, plus(base, down, 0.6)],
		[TUBE[0] * (atJaw - 0.05) * flat, TUBE[1] * atJaw * flat, deep, deep]
	);
	const slower = Math.max(1, flat);
	const alone = bentField(
		(p, enough = Infinity) => upright.field(squeezed(p), enough * slower) / slower
	);
	const [, rise, back] = plus(knobUnder(chin), PIT, -1);
	const overBase = ([, y, z]: Vec3) =>
		((y - base[1]) * -back + (z - base[2]) * rise) / Math.hypot(rise, back);

	// the skin where it runs from the body into the head
	const face = head.fieldOf('cheekbone');
	const bone = head.fieldOf('cheekbone-alone');
	// a nod brings the chin down to the chest
	const lowest = pose.nod === 0 ? chin : Math.min(chin, toBody([0, chin, head.JAW.chinEnd[2]])[1]);
	let [facing, faced]: [Vec3?, number?] = [];
	const faceAt = (p: Vec3) => {
		if (p !== facing) [facing, faced] = [p, face(toHead(p))];
		return faced!;
	};
	const joinedTo =
		(body: Field): Field =>
		(p) => {
			const own = body(p);
			if (p[1] < lowest - 0.6) return own;
			if (own > CLOSED + 0.05) return own - CLOSED;
			const place = toHead(p);
			const near = faceAt(p);
			const past = Math.max(0, own - JOIN);
			// the neck ends inside the head, so a hollow cheek must not come down to that end
			// shortcut: the join with a wide neck on a wide jaw still fills the lowest part of the hollow by about 0.01 R, narrow JOIN there when it shows
			const cheekIn = face === bone || own < JOIN / 2 ? 0 : Math.max(0, near - bone(place));
			const under =
				cheekIn * clamp(2 * (own / JOIN) - 1, 0, 1) +
				SINK * clamp(1 - (near - own) / JOIN, 0, 1) +
				STEEP * past ** 2 +
				HOLLOW.deep *
					clamp((place[1] - HOLLOW.from[0]) / 0.08, 0, 1) ** 2 *
					clamp((place[2] - HOLLOW.from[1]) / 0.15, 0, 1) ** 2;
			// never more than the way to the skin, or the mesher skips it
			return (blended(own, near, JOIN) + under) / (1 + 2 * STEEP * past);
		};

	// the place on the skin of the straight tube that stands alone, straight out from its middle line
	const onAlone = (place: Vec3) => {
		const { at, radius } = upright.nearest(squeezed(place));
		const [x, y, z] = plus(squeezed(place), at, -1);
		const long = radius / size(x, y, z);
		return { at, skin: plus(at, [x / flat, y, z], long) };
	};

	const frontAt = (level: number): Vec3 => {
		const middle: Vec3 = [0, level, BACK_AT_JAW];
		const out = surfaceDistance((p) => upright.field(squeezed(p)), middle, [0, 0, 1], 1);
		return plus(middle, [0, 0, 1], out);
	};

	return {
		toBody,
		toHead,
		PIT,
		chin,
		corner,
		atJaw,
		isStraight,
		bends,
		bentField,
		straight,
		tube: bentField(straight.field),
		alone: ((p) => shared(alone(p), -overBase(p), EDGE)) as Field,
		// 1 where that tube stays with the body while the Stage bends it, so that its cut does not leave the oval
		aloneRests: (p: Vec3) => 1 - eased(overBase(p) / RESTS_BELOW),
		joinedTo,
		// the distance to the skin of the head
		faceAt,
		// on the straight neck: the front at the height of the chin, and behind the jaw corner where that tube comes out of the head
		tops: {
			front: frontAt(chin),
			side: onAlone([1, corner[1], BACK_AT_JAW]).skin,
			back: onAlone([0, corner[1], -2]).skin
		},
		// A line on that tube from a place that goes with the head to one of the body, both on the skin and in the frame of the head.
		ruled: (top: Vec3, foot: Vec3, pieces: number, lift: number): Vec3[] => {
			const [from, to] = [toBody(top), foot].map((end) => bends.straightened(end).place) as [
				Vec3,
				Vec3
			];
			const skin = joinedTo(alone);
			const steps = pose.nod === 0 ? 5 : NOD_STEPS;
			return Array.from({ length: pieces + 1 }, (_, i) => {
				const { at, skin: out } = onAlone(between(from, to, i / pieces));
				const [inside, outside] = [bends.bent(at), bends.bent(out)];
				const way = plus(outside, inside, -1);
				const long = size(...way);
				let place = outside;
				for (let step = 0; step < steps; step++) {
					const off = skin(place);
					if (pose.nod !== 0 && Math.abs(off) < 1e-5) break;
					place = plus(place, way, -off / long);
				}
				// In a nod down the jaw comes to lie over the front, and the way out would end on the chin. There the line runs
				// on inside the jaw.
				const risen = dot(plus(place, outside, -1), way) / long;
				if (pose.nod < 0 && risen > UNDER_JAW)
					place = plus(outside, way, UNDER_JAW ** 2 / risen / long);
				return toHead(plus(place, way, lift / long));
			});
		}
	};
}
