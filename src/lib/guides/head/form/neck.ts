import { framesOf, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { headOf, type Head } from '#lib/guides/head/field.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { knobUnder, NECK_WIDTH, neckSideUnder, PIT_FORWARD, SHOULDER_OUT } from './ball.ts';
import { clamp, type Field } from './maths.ts';
import { neckPoseOf, type NeckPose } from './neck-bend.ts';
import { FINISHED_NECK, type NeckForm } from './neck-forms.ts';
import { FLOOR, grownOn } from './neck-grown.ts';
import { BACK_AT_JAW, JOIN, SINK, tubeOn } from './neck-tube.ts';
import { torsoAt } from './torso.ts';

export const PLAIN_NECK: NeckPose = { width: NECK_WIDTH, ...LINED_UP };

export type Bounds = readonly [Vec3, Vec3];

// a box round the end of the neck and its join with the jaw, in the frame of the head
const TOP_CORNERS = [-0.8, 0.8].flatMap((x) =>
	[-1.3, 0.4].flatMap((y) => [-1, 1].map((z): Vec3 => [x, y, z]))
);
// how much of the body belongs to the mesh of the neck, from the pit: this far to each side, and this far down
const OWN = { out: 1.19, down: 0.5 };
// Two meshes overlap by this much, and each one sinks under the other towards its own end, so no edge shows.
const LAP = 0.28;
// the edge itself goes deeper, because a mesh is not exact on an edge
const DEEP = 0.015;
// from 0 where a mesh begins to go under the other one, to 1 at its edge
const sunk = (part: number) => SINK * clamp(part, 0, 1) + DEEP * clamp(4 * part - 3, 0, 1);

export type Neck = ReturnType<typeof neckOn>;

// The neck and the torso under this head, in the frame of the body.
export function neckOn(head: Head, pose: NeckPose) {
	const { width } = pose;
	const tube = tubeOn(head, pose);
	const { toBody, PIT, chin, corner, atJaw, aloneRests, joinedTo, faceAt } = tube;
	const pitLevel = PIT[1];
	const { grown } = grownOn(tube, pose, torsoAt);

	// how far a place lies outside the part of the neck
	const outOf = ([x, y]: Vec3) => Math.max(Math.abs(x) - OWN.out, pitLevel - OWN.down - y);
	const formsOf = (form: NeckForm): Record<'neck' | 'torso', Field> => {
		const body = grown[form];
		const joined = joinedTo(body);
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

	// a nod takes the top of the neck, inside the head, out of the box round the straight neck
	const top = pose.nod === 0 ? [] : TOP_CORNERS.map(toBody);
	const reach = (axis: 0 | 1 | 2, end: 'min' | 'max', own: number) =>
		Math[end](own, ...top.map((place) => place[axis]));

	return {
		// the same on both sides
		mirrored: pose.turn === 0 && pose.lean === 0,
		// where each mesh gives the skin of the figure; they change over halfway along the overlap
		ownSkin: {
			neck: (p) => outOf(p) <= -LAP / 2,
			torso: (p) => outOf(p) >= -LAP / 2
		} satisfies Record<string, (p: Vec3) => boolean>,
		places: {
			PIT,
			KNOB: knobUnder(chin),
			// the right one; the line to the left one runs through the pit
			SHOULDER: [SHOULDER_OUT, pitLevel, PIT_FORWARD] as Vec3,
			// where the right side of the neck starts behind the jaw corner, and where it meets the base
			NECK_SIDE: {
				jaw: toBody([atJaw, corner[1], BACK_AT_JAW]),
				base: neckSideUnder(chin, width)
			}
		},
		formsOf,
		// The neck and the torso as one, for hair. Away from the skin the join with the head gives less than the distance,
		// and the neck alone does not.
		whole: ((p) => {
			const own = grown[FINISHED_NECK](p);
			return own < JOIN ? joinedTo(() => own)(p) : own;
		}) as Field,
		awayFromHead: faceAt,
		// for straightenedNeck(): the other forms rest where the trapezius lies over the shoulder
		restsOf: (form: NeckForm) => (form === 'tube' ? aloneRests : undefined),
		bounds: {
			neck: [
				[-OWN.out, pitLevel - OWN.down, reach(2, 'min', -1.7)],
				[OWN.out, reach(1, 'max', 0.7), reach(2, 'max', 0.95)]
			],
			torso: [
				[-2.55, pitLevel + FLOOR, -1.72],
				[2.55, pitLevel + 0.6, 0.98]
			]
		} satisfies Record<string, Bounds>
	};
}

export const neckOf = (shape: Shape, bend: Bend = LINED_UP) =>
	neckOn(headOf(shape), neckPoseOf(shape, bend));

// The skin of the neck and the torso together, for the pointer, in the frame of the head.
export function bodyFieldOf(shape: Shape, bend: Bend, form = FINISHED_NECK): Field {
	const { neck, torso } = neckOf(shape, bend).formsOf(form);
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
