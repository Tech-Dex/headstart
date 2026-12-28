import type { Bend } from '#lib/guides/head/bend.ts';
import { headOf, type Head } from '#lib/guides/head/field.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { BALL_RADIUS, pitLevelUnder, SLICE_OUT } from './ball.ts';
import { clamp, plus, shared, size, soft, type Field } from './maths.ts';
import {
	adamsAppleOn,
	collarbonesOn,
	sideMuscleOn,
	throatOn,
	trapeziusOn,
	veinOn,
	type Bed
} from './neck-parts.ts';
import { strandThrough, WIDEST_JOIN } from './strand.ts';
import { torsoAt } from './torso.ts';

// the width in R
export type NeckPose = Bend & { width: number; adamsApple?: boolean };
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

// one form per Step that adds to the figure, in the order of the Lesson
export const NECK_FORMS = [
	'torso',
	'tube',
	'collarbones',
	'side-muscle',
	'side-muscle-end',
	'trapezius',
	'throat',
	'vein'
] as const;
export type NeckForm = (typeof NECK_FORMS)[number];
export const FINISHED_NECK: NeckForm = 'vein';

// how much of the body belongs to the mesh of the neck, from the pit: this far to each side, and this far down
const OWN = { out: 1.19, down: 0.5 };
// Two meshes overlap by this much, and each one sinks under the other towards its own end, so no edge shows.
const LAP = 0.28;
const SINK = 0.003;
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
const GRID_TOP = 0.75;
const PIT_FORWARD = 0.3;
// how far behind the ear-to-ear axis the middle of the neck is, under the jaw
const BACK_AT_JAW = -0.16;
// the muscles fill the tube out to the width of the neck, so it is thinner itself
const TUBE = [0.91, 0.91, 0.92, 0.99] as const;
const STANDARD_CORNER = 0.75 * SLICE_OUT;

export type Neck = ReturnType<typeof neckOn>;

// like soft(), but the skin also starts to bend slowly, so light shows no line where the join begins
const blended = (a: number, b: number, wide: number) =>
	Math.min(a, b) - Math.max(0, wide - Math.abs(a - b)) ** 3 / (6 * wide ** 2);

// The neck and the torso under this head, in the frame of the body.
export function neckOn(head: Head, { width, turn, lean, adamsApple = false }: NeckPose) {
	const { toBody, toHead } = framesOf({ turn, lean });
	const {
		LEVELS: { chin },
		JAW: { corner }
	} = head;
	const pitLevel = pitLevelUnder(chin);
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
		follow([0, -0.45, -0.12], 1),
		follow([0, pitLevel + 1.1, BACK_AT_JAW], 0.75),
		follow([0, pitLevel + 0.62, -0.23], 0.35),
		[0, pitLevel + 0.1, -0.37]
	];
	const tube = strandThrough(
		axis,
		[atJaw - 0.05, atJaw, half, half].map((radius, i) => TUBE[i]! * radius)
	);

	const torso: Field = ([x, y, z]) => {
		const down = y - pitLevel;
		// its own neck is cut off along the tilted base of ours
		const above = 0.858 * (down - 0.12) + 0.515 * (z - PIT_FORWARD);
		// the grid of distances ends there, and its edge would show as a line across the nape
		const within = blended(down, GRID_TOP, 0.3);
		const cut = shared(torsoAt([x, within, z - PIT_FORWARD]), above, 0.35);
		return shared(cut, FLOOR - down, 0.08);
	};
	const plain: Field = (p) => blended(tube.field(p), torso(p), WIDEST_JOIN);
	const bed: Bed = {
		PIT,
		chin,
		corner,
		thick: width / PLAIN_NECK.width,
		turn,
		tube,
		follow
	};
	// each part goes on the form before it
	const add =
		(before: Field, part: Field, wide: number): Field =>
		(p) =>
			soft(before(p), part(p), wide);
	const hollow: Field = ([x, y, z]) => size(x, y - PIT[1] - 0.09, z - PIT[2] - 0.12) - 0.1;
	const withBones = add(plain, collarbonesOn(bed), 0.1);
	const withPit: Field = (p) => shared(withBones(p), -hollow(p), 0.12);
	const muscle = sideMuscleOn(bed);
	const withMuscle = add(withPit, muscle.first, 0.16);
	const withEnd = add(withMuscle, muscle.second, 0.08);
	const withTrapezius = add(withEnd, trapeziusOn(bed), 0.25);
	const withColumn = add(withTrapezius, throatOn(bed), 0.12);
	const withThroat = adamsApple ? add(withColumn, adamsAppleOn(bed, withColumn), 0.1) : withColumn;
	const grown: Record<NeckForm, Field> = {
		torso,
		tube: plain,
		collarbones: withPit,
		'side-muscle': withMuscle,
		'side-muscle-end': withEnd,
		trapezius: withTrapezius,
		throat: withThroat,
		vein: add(withThroat, veinOn(bed, withThroat), 0.05)
	};

	// the skin where it runs from the body into the head
	const face = head.fieldOf('cheekbone');
	const joinedTo =
		(body: Field): Field =>
		(p) => {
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
	const formsOf = (form: NeckForm): Record<'neck' | 'torso', Field> => {
		const body = grown[form];
		const joined = form === 'torso' ? body : joinedTo(body);
		return {
			neck: (p) => {
				const out = outOf(p);
				return Math.max(joined(p) + sunk(out / LAP + 1), out);
			},
			torso: (p) => {
				const out = outOf(p);
				return Math.max(body(p) + sunk(-out / LAP), -out - LAP);
			}
		};
	};

	return {
		// where each mesh gives the skin of the figure; they change over halfway along the overlap
		ownSkin: {
			neck: (p) => outOf(p) <= -LAP / 2,
			torso: (p) => outOf(p) >= -LAP / 2
		} satisfies Record<string, (p: Vec3) => boolean>,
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
		formsOf,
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

// shortcut: the straight pose only, take the bend when the page can turn the body
export const neckOf = (shape: Shape) =>
	neckOn(headOf(shape), {
		...PLAIN_NECK,
		width: PLAIN_NECK.width * (1 + shape.neckWidth),
		adamsApple: shape.adamsApple > 0
	});

// The skin of the neck and the torso together, for the pointer, in the frame of the head.
export function bodyFieldOf(shape: Shape): Field {
	const { neck, torso } = neckOf(shape).formsOf(FINISHED_NECK);
	return (p) => Math.min(neck(p), torso(p));
}
