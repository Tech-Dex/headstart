import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { BALL_RADIUS, SLICE_OUT, SLICE_RADIUS } from './ball.ts';
import type { Jaw } from './jaw.ts';
import { clamp, dot, eased, plus, size, surfaceDistance, type Field } from './maths.ts';

// Two marks, each a quarter of the upper half of the line through S from the top edge of the flat side: one down
// on that line, one over the ball towards its top. The edge is soft between them.
const SOFT_MARK = SLICE_RADIUS / 4;
const softTurn = Math.acos(SLICE_OUT / BALL_RADIUS) + SOFT_MARK / BALL_RADIUS;
export const SOFT_SIDE = {
	edge: [SLICE_OUT, SLICE_RADIUS, 0],
	flat: [SLICE_OUT, SLICE_RADIUS - SOFT_MARK, 0],
	ball: [BALL_RADIUS * Math.cos(softTurn), BALL_RADIUS * Math.sin(softTurn), 0]
} as const satisfies Record<string, Vec3>;

// matched by hand to SOFT_MARK, which no setting moves, so that the edge is soft from mark to mark
const SOFT_WIDE = 0.112;

// The soft cheek: a wide hill or hollow round the line between these two places, from under the cheekbone down and
// forward to beside the corner of the mouth.
// shortcut: set by eye, and the back end runs over the chewing muscle, take it from a source when one gives its places
const SOFT_CHEEK: Record<'hollow' | 'full', { from: Vec3; to: Vec3; reach: number }> = {
	hollow: { from: [0.68, -0.64, 0.42], to: [0.54, -0.84, 0.7], reach: 0.38 },
	full: { from: [0.64, -0.7, 0.48], to: [0.54, -0.78, 0.7], reach: 0.44 }
};

const hill = (t: number) => (Math.abs(t) >= 1 ? 0 : (1 - t * t) ** 2);

// it starts this far out and this far forward
const BESIDE_MOUTH = 0.33;
const BEFORE_EAR = 0.08;
// how far the skin moves out here, in R
function softCheekOf({ cheeks }: Shape) {
	const { from, to, reach } = SOFT_CHEEK[cheeks < 0 ? 'hollow' : 'full'];
	const way = plus(to, from, -1);
	return ([side, y, z]: Vec3) => {
		if (cheeks === 0 || Math.abs(side) <= BESIDE_MOUTH || z <= BEFORE_EAR) return 0;
		const off = plus([Math.abs(side), y, z], from, -1);
		const t = clamp(dot(off, way) / dot(way, way), 0, 1);
		const near = Math.max(0, 1 - (size(...plus(off, way, -t)) / reach) ** 2) ** 3;
		const besideMouth = eased((Math.abs(side) - BESIDE_MOUTH) / 0.25);
		const beforeEar = eased((z - BEFORE_EAR) / 0.25);
		return cheeks * near * besideMouth * beforeEar;
	};
}

// the soft side, the cheekbone and the soft cheek, on the jaw
export function softSideOf(shape: Shape, { places: { LEVELS, JAW }, withSoftEdge }: Jaw) {
	const softSideField = withSoftEdge(SOFT_WIDE);

	const CHEEK_LEVEL = LEVELS.nose / 2;
	const CHEEK_SIDE = SOFT_SIDE.ball[0];
	const CHEEK_OUT = 0.05 * (1 + shape.cheekbones);
	// K before the skin grows: on the outer edge of the soft side, halfway from the brow line to the nose base
	const CHEEK_K: Vec3 = [
		CHEEK_SIDE,
		CHEEK_LEVEL,
		surfaceDistance(softSideField, [CHEEK_SIDE, CHEEK_LEVEL, 0], [0, 0, 1])
	];
	const K_TURN = Math.atan2(CHEEK_K[0], CHEEK_K[2]);
	const RISE = 0.22;
	const FALL = CHEEK_LEVEL - LEVELS.nose;
	// Towards the nose the hill sinks a little and towards the ear it gets lower and narrower, so its two ends
	// run out into the skin.
	// shortcut: the shape between the three marks is set by eye, take it from a source when one gives it
	const EAR_SHARE = 0.4;
	const EAR_NARROW = 0.4;
	const NOSE_SINK = 0.12;
	// the share of CHEEK_OUT by which the skin stands out here: all of it at K, none at the nose and the lower mark
	const cheekShare = ([side, y, z]: Vec3) => {
		if (y > CHEEK_LEVEL + RISE || y < CHEEK_LEVEL - NOSE_SINK - FALL) return 0;
		// 0 at K, 1 straight out to the side
		const back = (Math.atan2(Math.abs(side), z) - K_TURN) / (Math.PI / 2 - K_TURN);
		const toEar = clamp(back, 0, 1);
		const down = y - (CHEEK_LEVEL + NOSE_SINK * Math.min(0, back));
		const upright = hill(down / ((down > 0 ? RISE : FALL) * (1 - EAR_NARROW * toEar)));
		if (back < 0) return upright * hill(back / 0.75);
		if (back > 1) return upright * EAR_SHARE * hill((back - 1) / 0.5);
		return upright * (1 - (1 - EAR_SHARE) * toEar * toEar * (3 - 2 * toEar));
	};
	const boneField: Field = (p) => softSideField(p) - CHEEK_OUT * cheekShare(p);
	const softCheek = softCheekOf(shape);
	const cheekboneField: Field = shape.cheeks === 0 ? boneField : (p) => boneField(p) - softCheek(p);

	return {
		places: { CHEEK_K },
		softCheek,
		// no Step shows 'cheekbone-alone': the head as it is with Cheeks at 0, for the marks of the bone
		forms: {
			'soft-side': softSideField,
			'cheekbone-alone': boneField,
			cheekbone: cheekboneField
		},
		standsOut: [
			// the ridge back from K stands out to the side the most
			[CHEEK_K[0], CHEEK_K[1], CHEEK_K[2] / 2],
			// its low end beside the nose stands out to the front the most
			[JAW.chinEnd[0] / 2, 1.5 * CHEEK_LEVEL, CHEEK_K[2]],
			// a full cheek can stand out to the side more than the bone
			...(shape.cheeks > 0 ? [SOFT_CHEEK.full.from] : [])
		] satisfies Vec3[]
	};
}
