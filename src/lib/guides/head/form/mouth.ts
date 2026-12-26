import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { BALL_RADIUS } from './ball.ts';
import type { Jaw } from './jaw.ts';
import { plus, size, soft, surfaceDistance, type Field } from './maths.ts';

// The bend of the teeth and the lips, on the nose.
// neutralMouth is the half width of the mouth on Neutral; only Neutral itself measures it
export function mouthOn(
	noseShapeField: Field,
	faceField: Field,
	shape: Shape,
	{ places: { LEVELS, MOUTH_LEVEL, onStandard } }: Jaw,
	neutralMouth?: number
) {
	// each lip is half as high as the way from the nose base to the mouth
	const LIP = (LEVELS.nose - LEVELS.chin) / 6;
	const MOUTH_SHARE = 0.45;
	// a wider jaw or a longer chin leaves the mouth its width
	const MOUTH_HALF =
		(1 + shape.mouthWidth) *
		(neutralMouth ??
			MOUTH_SHARE * surfaceDistance(faceField, [0, MOUTH_LEVEL, 0], [BALL_RADIUS, 0, 0]));
	const MOUTH = {
		percent: 100 * MOUTH_SHARE,
		half: MOUTH_HALF,
		corner: [
			MOUTH_HALF,
			MOUTH_LEVEL,
			surfaceDistance(faceField, [MOUTH_HALF, MOUTH_LEVEL, 0], [0, 0, 1])
		],
		// on Neutral a third as far forward as the nose
		front: [0, MOUTH_LEVEL, BALL_RADIUS * (1 + (0.25 / 3) * (1 + shape.mouthForward))],
		lip: LIP,
		// how high the upper lip and how low the lower lip reaches, from the line of the mouth
		lips: { upper: LIP * (1 + shape.upperLip), lower: LIP * (1 + shape.lowerLip) }
	} as const satisfies {
		percent: number;
		half: number;
		corner: Vec3;
		front: Vec3;
		lip: number;
		lips: { upper: number; lower: number };
	};
	// from the nose base down to as far below the mouth
	const BEND_TALL = 2 * LIP;
	const BEND_DEEP = MOUTH.front[2] - MOUTH.corner[2];
	const BEND_SOFT = 0.035;

	// the field of the nose form with the bend of the teeth: half an egg from corner to corner through the front of the mouth
	const mouthBendField: Field = (p) => {
		const base = noseShapeField(p);
		// below the mouth it goes back with the chin, or it ends in a ledge; a chin further forward keeps the fold above it
		const at = shape.chinForward < 0 ? onStandard(p) : p;
		const [x, y, z] = plus(at, [0, MOUTH_LEVEL, MOUTH.corner[2]], -1);
		const egg = (size(x / MOUTH_HALF, y / BEND_TALL, z / BEND_DEEP) - 1) * BEND_DEEP;
		return soft(base, egg, BEND_SOFT);
	};

	const LIP_PEAK = MOUTH_HALF / 4;
	const LIP_DIP = 0.8;
	// how high the upper lip and how low the lower lip reaches, this far out from the middle
	function lipEdges(x: number) {
		const out = Math.abs(x);
		const t = out / LIP_PEAK;
		const u = (out - LIP_PEAK) / (MOUTH_HALF - LIP_PEAK);
		return {
			upper:
				MOUTH.lips.upper *
				(t < 1 ? LIP_DIP + (1 - LIP_DIP) * t ** 2 * (2 - t ** 2) : 1 - 2.2 * u ** 2 + 1.2 * u ** 3),
			lower: MOUTH.lips.lower * (1 - (out / MOUTH_HALF) ** 2)
		};
	}
	// how far forward the bend stands, this far out from the middle, with no corner between two places
	const BEND_PLACES = 24;
	const bendFronts = Array.from({ length: BEND_PLACES + 2 }, (_, i) =>
		surfaceDistance(
			mouthBendField,
			[(Math.min(i, BEND_PLACES) / BEND_PLACES) * MOUTH_HALF, MOUTH_LEVEL, 0],
			[0, 0, 1]
		)
	);
	const bendFront = (out: number) => {
		const at = (out / MOUTH_HALF) * BEND_PLACES;
		const near = Math.round(at);
		const t = at - near;
		const [a, b, c] = [bendFronts[Math.abs(near - 1)]!, bendFronts[near]!, bendFronts[near + 1]!];
		return (a * (0.5 - t) ** 2 + c * (0.5 + t) ** 2) / 2 + b * (0.75 - t * t);
	};
	// How deep the middle of a lip is in the bend, as a share of half its height, so that both run out into the corner.
	// Lips of the same height: the upper one stands a little in front.
	const LIP_SUNK = { upper: 0.27, lower: 0.63 };
	// the ends go a little deeper, or they would stand out at the corners as a beak
	const LIP_END = 0.025;
	const LIPS_MIDDLE = MOUTH.front;
	const LIPS_REACH = MOUTH_HALF + Math.max(LIP, MOUTH.lips.upper, MOUTH.lips.lower);
	const LIP_SOFT = 0.02;
	const LIP_FOLD = 0.025;

	// the field of the mouth bend with two lips, each a round roll that gets thinner towards the corners
	const mouthField: Field = (p) => {
		const base = mouthBendField(p);
		const side = Math.abs(p[0]);
		if (size(...plus([side, p[1], p[2]], LIPS_MIDDLE, -1)) - LIPS_REACH > base + LIP_SOFT)
			return base;
		const out = Math.min(side, MOUTH_HALF);
		const { upper, lower } = lipEdges(out);
		const front = bendFront(out) - LIP_END * (out / MOUTH_HALF) ** 8;
		const roll = (half: number, up: 1 | -1, sunk: number) =>
			size(side - out, p[1] - MOUTH_LEVEL - up * half, p[2] - front + sunk * half) - half;
		const lips = soft(
			roll(upper / 2, 1, LIP_SUNK.upper),
			roll(lower / 2, -1, LIP_SUNK.lower),
			LIP_FOLD
		);
		return soft(base, lips, LIP_SOFT);
	};

	return {
		places: { MOUTH, lipEdges },
		forms: { 'mouth-bend': mouthBendField, mouth: mouthField }
	};
}
