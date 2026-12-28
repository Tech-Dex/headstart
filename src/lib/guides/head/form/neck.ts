import { framesOf, isLinedUp, LINED_UP, PIVOT, type Bend } from '#lib/guides/head/bend.ts';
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
import { between, strandThrough, WIDEST_JOIN } from './strand.ts';
import { torsoAt } from './torso.ts';

// the width in R
export type NeckPose = Bend & { width: number; adamsApple?: boolean };
export const PLAIN_NECK: NeckPose = { width: 1.2, ...LINED_UP };

export type Bounds = readonly [Vec3, Vec3];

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

// The neck is laid out straight. Then the space round it turns and leans, each height by its own share: not at all at
// the base, wholly at the skull. A tube along a bent line instead has a fold on the inside of the bend.
const SKULL = -0.5;
// from 0 to 1, slow at both ends
const eased = (part: number) => {
	const t = clamp(part, 0, 1);
	return t * t * (3 - 2 * t);
};
function bentAbove(base: number, { turn, lean }: Bend) {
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

	// from the pit, except for the first, so that the torso only moves up and down with the pit
	const axis: readonly Vec3[] = [
		[0, -0.45, -0.12],
		[0, pitLevel + 1.1, BACK_AT_JAW],
		[0, pitLevel + 0.62, -0.23],
		[0, pitLevel + 0.1, -0.37]
	];
	const straight = strandThrough(
		axis,
		[atJaw - 0.05, atJaw, half, half].map((radius, i) => TUBE[i]! * radius)
	);

	const isStraight = isLinedUp({ turn, lean });
	const bends = bentAbove(pitLevel + 0.1, { turn, lean });
	const bentField =
		(field: Field): Field =>
		(p) => {
			if (isStraight) return field(p);
			const { place, y } = bends.straightened(p);
			return field(place) / bends.steepnessAt(y);
		};
	const tube = bentField(straight.field);
	const onStraightTube = (place: Vec3, out: number) => {
		const { at, radius } = straight.nearest(place);
		return between(at, place, (radius + out) / size(...plus(place, at, -1)));
	};

	const torso: Field = ([x, y, z]) => {
		const down = y - pitLevel;
		// its own neck is cut off along the tilted base of ours
		const above = 0.858 * (down - 0.12) + 0.515 * (z - PIT_FORWARD);
		// the grid of distances ends there, and its edge would show as a line across the nape
		const within = blended(down, GRID_TOP, 0.3);
		const cut = shared(torsoAt([x, within, z - PIT_FORWARD]), above, 0.35);
		return shared(cut, FLOOR - down, 0.08);
	};
	const plain: Field = (p) => blended(tube(p), torso(p), WIDEST_JOIN);
	const bed: Bed = {
		PIT,
		chin,
		corner,
		thick: width / PLAIN_NECK.width,
		turn,
		onTube: (place, out) => bends.bent(onStraightTube(bends.straightened(place).place, out)),
		bent: bends.bent
	};
	const straightBed: Bed = { ...bed, onTube: onStraightTube, bent: (place) => place };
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
	// over the shoulders it stays still with the torso
	const nape = trapeziusOn(straightBed);
	const bentNape = bentField(nape);
	const trapezius: Field = (p) => {
		const out = eased((Math.abs(p[0]) - 0.6) / 0.3) * eased((pitLevel + 0.9 - p[1]) / 0.3);
		if (isStraight || out === 1) return nape(p);
		return out === 0 ? bentNape(p) : (1 - out) * bentNape(p) + out * nape(p);
	};
	const withTrapezius = add(withEnd, trapezius, 0.25);
	// a side muscle comes near the throat when the head turns and leans to one side
	const near = 0.12 + Math.abs(turn * lean) / 30_000;
	const withColumn = add(withTrapezius, bentField(throatOn(straightBed)), near);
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
					clamp((place[2] - HOLLOW.from[1]) / 0.15, 0, 1) ** 2;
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
		// the same on both sides
		mirrored: isStraight,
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

export const neckOf = (shape: Shape, bend: Bend = LINED_UP) =>
	neckOn(headOf(shape), {
		...bend,
		width: PLAIN_NECK.width * (1 + shape.neckWidth),
		adamsApple: shape.adamsApple > 0
	});

// The skin of the neck and the torso together, for the pointer, in the frame of the head.
export function bodyFieldOf(shape: Shape, bend: Bend): Field {
	const { neck, torso } = neckOf(shape, bend).formsOf(FINISHED_NECK);
	const { toBody } = framesOf(bend);
	return (p) => {
		const place = toBody(p);
		return Math.min(neck(place), torso(place));
	};
}

// The head in this form with its neck and torso as one, in the frame of the body.
export function figureFieldOf(shape: Shape, bend: Bend, headForm: string): Field {
	const { neck, torso } = neckOf(shape, bend).formsOf(FINISHED_NECK);
	const head = headOf(shape).fieldOf(headForm);
	const { toHead } = framesOf(bend);
	return (p) => Math.min(head(toHead(p)), neck(p), torso(p));
}
