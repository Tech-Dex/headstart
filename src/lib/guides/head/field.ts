import type { Vec3, View } from '#lib/guides/lesson.ts';
import { ballForms } from '#lib/guides/head/form/ball.ts';
import { browLineOf, browsOn } from '#lib/guides/head/form/brows.ts';
import { earsOn } from '#lib/guides/head/form/ears.ts';
import { eyeOf, eyesOn } from '#lib/guides/head/form/eyes.ts';
import { jawOf } from '#lib/guides/head/form/jaw.ts';
import { plus, surfaceDistance, type Field } from '#lib/guides/head/form/maths.ts';
import { mouthOn } from '#lib/guides/head/form/mouth.ts';
import { noseOn } from '#lib/guides/head/form/nose.ts';
import { softSideOf } from '#lib/guides/head/form/soft-side.ts';
import { headOnly, NEUTRAL, type Shape } from './shape.ts';

// the head that every feature is built on and every line of the face is laid on
export const FACE_FORM = 'cheekbone';

type Axis = 0 | 1 | 2;

// shortcut: climbs from one place, so a part that is not in `parts` can be missed; a new part that can stand out furthest gives its place in its `standsOut`
// How far a form reaches along an axis: out to the skin from the part that reaches furthest, then sideways over
// the skin for as long as that leads further out.
function furthest(field: Field, parts: readonly Vec3[], axis: Axis, side: 1 | -1) {
	const direction: Vec3 = [axis === 0 ? side : 0, axis === 1 ? side : 0, axis === 2 ? side : 0];
	const sideways = ([0, 1, 2] as const).filter((other) => other !== axis);
	const outFrom = (p: Vec3) => plus(p, direction, surfaceDistance(field, p, direction));
	let best = outFrom([0, 0, 0]);
	for (const part of parts) {
		const level: [number, number, number] = [...part];
		level[axis] = side * Math.max(side * part[axis], side * best[axis]);
		if (field(part) < 0 && field(level) < 0) best = outFrom(level);
	}
	for (let step = 0.05; step > 1e-3; step /= 2) {
		for (let moved = true; moved;) {
			moved = false;
			for (const other of sideways)
				for (const way of [step, -step]) {
					const next: [number, number, number] = [...best];
					next[other] += way;
					next[axis] += side * 1e-6;
					if (field(next) >= 0) continue;
					best = outFrom(next);
					moved = true;
				}
		}
	}
	return side * best[axis];
}

type Part = {
	forms: Readonly<Record<string, Field>>;
	// a place inside each part that can stand out furthest; a form without the part does not hold its place
	standsOut: readonly Vec3[];
};

export type Head = ReturnType<typeof buildHead>;

// neutralMouth is the half width of the mouth on Neutral; only Neutral itself measures it
function buildHead(shape: Shape, neutralMouth?: number) {
	const jaw = jawOf(shape);
	const { LEVELS } = jaw.places;
	const softSide = softSideOf(shape, jaw);
	const face = softSide.forms[FACE_FORM];
	// the brow stands over the eye, and the eye is cut out up to the brow, so both give their places first
	const EYE = eyeOf(shape);
	const browLine = browLineOf(shape, EYE, LEVELS);
	const eyes = eyesOn(face, shape, EYE, browLine);
	const brows = browsOn(eyes.lidsUnderBrow, face, browLine, shape.browForm);
	const nose = noseOn(brows.forms.brows, face, shape, LEVELS);
	const mouth = mouthOn(nose.forms['nose-shape'], face, shape, jaw, neutralMouth);
	const ears = earsOn(mouth.forms.mouth, shape, LEVELS);

	const parts: readonly Part[] = [jaw, softSide, eyes, brows, nose, mouth, ears];
	const FIELDS: Readonly<Record<string, Field>> = Object.fromEntries(
		[ballForms, ...parts.map(({ forms }) => forms)].flatMap((forms) => Object.entries(forms))
	);
	const standsOut = parts.flatMap((part) => part.standsOut);
	const reachOf = (form: string, axis: Axis, side: 1 | -1) =>
		// both sides of the head are the same
		furthest(fieldOf(form), standsOut, axis, axis === 0 ? 1 : side);

	function fieldOf(form: string): Field {
		const field = FIELDS[form];
		if (!field) throw new Error(`no form "${form}"`);
		return field;
	}

	return {
		...jaw.places,
		...softSide.places,
		softCheek: softSide.softCheek,
		EYE,
		...browLine.places,
		...eyes.places,
		...nose.places,
		...mouth.places,
		...ears.places,
		fieldOf,
		reachOf
	};
}

const NEUTRAL_HEAD = buildHead(NEUTRAL);
const heads = new WeakMap<Shape, Head>();
// the fields, the named places and the reach of every form, for a head of this shape
export function headOf(shape: Shape): Head {
	if (Object.values(headOnly(shape)).every((change) => change === 0)) return NEUTRAL_HEAD;
	const head = heads.get(shape) ?? buildHead(shape, NEUTRAL_HEAD.MOUTH.half);
	heads.set(shape, head);
	return head;
}

export const headIn = ({ values }: Pick<View, 'values'>) => headOf(values as Shape);
