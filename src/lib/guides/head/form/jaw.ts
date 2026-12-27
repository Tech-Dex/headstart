import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { BALL_RADIUS, ballForms, SLICE_OUT, SLICE_RADIUS } from './ball.ts';
import { clamp, dot, plus, shared, size, type Field } from './maths.ts';

// The ball pulled out over the triangle from its middle to a and b: at t of the way out the ball
// has shrunk to 1 - t. The result is the least of |p - w| - (1 - t) over the points w of the triangle.
function pulled(a: Vec3, b: Vec3): Field {
	const [aa, ab, bb] = [dot(a, a), dot(a, b), dot(b, b)];
	const det = aa * bb - ab ** 2;
	const weights = (p: Vec3) => {
		const [pa, pb] = [dot(p, a), dot(p, b)];
		return [(pa * bb - pb * ab) / det, (pb * aa - pa * ab) / det] as const;
	};
	const out = plus([0, 0, 0], a, (bb - ab) / det);
	const slope = plus(out, b, (aa - ab) / det);
	const steep = 1 - dot(slope, slope);
	const cost = (p: Vec3, u: number, v: number) => {
		const w = plus(plus(p, a, -u), b, -v);
		return size(w[0], w[1], w[2]) + BALL_RADIUS * (u + v - 1);
	};
	const along = (p: Vec3, end: Vec3, length: number) => {
		const s = dot(p, end) / length;
		const h = Math.sqrt(Math.max(0, dot(p, p) - s ** 2));
		return clamp((s - h / Math.sqrt(length ** 2 - 1)) / length, 0, 1);
	};
	const [la, lb] = [Math.sqrt(aa), Math.sqrt(bb)];
	const side = plus(b, a, -1);
	const sideLength = dot(side, side);
	return (p) => {
		const k = clamp((dot(p, side) - dot(a, side)) / sideLength, 0, 1);
		let least = Math.min(
			cost(p, along(p, a, la), 0),
			cost(p, 0, along(p, b, lb)),
			cost(p, 1 - k, k)
		);
		if (steep > 0) {
			const [u, v] = weights(p);
			const off = plus(plus(p, a, -u), b, -v);
			const w = plus(p, off, -1);
			const [x, y] = weights(plus(w, slope, -size(...off) / Math.sqrt(steep)));
			if (x >= 0 && y >= 0 && x + y <= 1) least = Math.min(least, cost(p, x, y));
		}
		return least;
	};
}

const flip = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
const eased = (t: number) => t * t * (3 - 2 * t);

export type Jaw = ReturnType<typeof jawOf>;
export type Levels = Jaw['places']['LEVELS'];

export function jawOf(shape: Shape) {
	const LEVELS = {
		hairline: SLICE_RADIUS,
		nose: -SLICE_RADIUS,
		chin: -SLICE_RADIUS * (2 + shape.chinLength)
	};

	// the standard chin is as far forward as F; J and the ends of the chin are this Guide's choice
	const CHIN_FRONT = BALL_RADIUS + shape.chinForward;
	const STANDARD_CHIN_END: Vec3 = [
		(BALL_RADIUS / 4) * (1 + shape.chinWidth),
		LEVELS.chin,
		BALL_RADIUS
	];
	const JAW = {
		corner: [0.75 * SLICE_OUT * (1 + shape.jawWidth), 1.5 * LEVELS.nose, 0],
		chinEnd: [STANDARD_CHIN_END[0], STANDARD_CHIN_END[1], CHIN_FRONT]
	} as const satisfies Record<string, Vec3>;

	// the mouth is a third of the way from the nose base to the chin
	const MOUTH_LEVEL = LEVELS.nose + (LEVELS.chin - LEVELS.nose) / 3;
	const CHIN_RADIUS = SLICE_RADIUS / 4;

	const { corner } = JAW;
	// The height at which a change down the jaw is complete, this far forward: level with the jaw corners behind them,
	// and at the front with the middle of the round chin.
	const fullChange = (z: number) =>
		corner[1] + clamp(z / CHIN_FRONT, 0, 1) * (LEVELS.chin + CHIN_RADIUS - corner[1]);
	// How far the chin takes a place of the head along: not at all from the mouth up and behind the jaw corners,
	// all the way at the front of the round chin. Along the jaw line it grows evenly, so that line stays straight.
	const takenAlong = (y: number, z: number) => {
		if (!shape.chinForward || y >= MOUTH_LEVEL || z <= 0) return 0;
		const t = clamp((MOUTH_LEVEL - y) / (MOUTH_LEVEL - fullChange(z)), 0, 1);
		return shape.chinForward * (z / CHIN_FRONT) * eased(t);
	};
	// where a place of this head is on a head with the standard chin, and back
	const onStandard = ([x, y, z]: Vec3): Vec3 => [x, y, z - takenAlong(y, z)];
	const withChin = ([x, y, z]: Vec3): Vec3 => {
		let moved = z;
		// each round leaves at most a third of the error
		for (let i = 0; i < 20; i++) moved = z + takenAlong(y, moved);
		return [x, y, moved];
	};

	const chinFront = pulled(STANDARD_CHIN_END, flip(STANDARD_CHIN_END));
	const jawSide = pulled(STANDARD_CHIN_END, corner);
	const jawBack = pulled(corner, flip(corner));
	// the jaw form without its flat sides
	const jawBody: Field = ([side, ...place]) => {
		const p = onStandard([Math.abs(side), ...place]);
		const ball = ballForms.ball(p);
		// the skin leaves the ball where a mark of the jaw stands out past the plane that touches the ball there
		const onBall = Math.max(dot(p, STANDARD_CHIN_END), dot(p, corner)) <= BALL_RADIUS * size(...p);
		// shortcut: deeper than 0.2 R only the sign is right, work out the jaw there too when something reads a depth
		if (onBall || ball < -0.2) return ball;
		return Math.min(chinFront(p), jawSide(p), jawBack(p));
	};
	const outOfSlice = (p: Vec3) => Math.abs(p[0]) - SLICE_OUT;
	const jawField: Field = (p) => Math.max(jawBody(p), outOfSlice(p));

	// on Neutral from the height of the jaw corners down to the chin, touching the line down from F
	const CHIN_BALL = {
		centre: [0, LEVELS.chin + CHIN_RADIUS, BALL_RADIUS - CHIN_RADIUS],
		radius: CHIN_RADIUS
	} as const satisfies { centre: Vec3; radius: number };
	// The skin of the jaw again, but round balls this big instead of the sharp marks: one inside each jaw corner and
	// one on each side of the middle of the chin.
	const jawOverBalls = (chin: Vec3, jawCorner: Vec3, radius: number): Field => {
		const scale = BALL_RADIUS - radius;
		const small = ([x, y, z]: Vec3): Vec3 => [x / scale, y / scale, z / scale];
		const [a, b] = [small(chin), small(jawCorner)];
		const [front, side, back] = [pulled(a, flip(a)), pulled(a, b), pulled(b, flip(b))];
		return (p) => {
			const near = small(p);
			return scale * Math.min(front(near), side(near), back(near)) - radius;
		};
	};
	// the middle of a ball inside a mark at the side, which touches the mark
	const inside = ([x, y, z]: Vec3, radius: number): Vec3 => [x - 0.6 * radius, y + 0.8 * radius, z];
	const CHIN_SIDE = 0.09 + (BALL_RADIUS / 4) * shape.chinWidth;
	const roundChin: Vec3 = [CHIN_SIDE, CHIN_BALL.centre[1], CHIN_BALL.centre[2]];
	const roundCorner = inside(corner, CHIN_RADIUS);
	// the middles of the round jaw: along it the jaw line is straight out from here
	const JAW_ROUND = { chin: withChin(roundChin), corner: roundCorner };
	const roundSkin = jawOverBalls(roundChin, roundCorner, CHIN_RADIUS);
	// set by eye: a bigger ball stands out above the jaw corner, a smaller one leaves a crease
	const EDGE_RADIUS = 0.03;
	const [endX, endY, endZ] = STANDARD_CHIN_END;
	// the block without its sharp jaw line and its flat sides, which end above the mouth
	const bluntBlock = jawOverBalls(
		inside([endX, endY, endZ - EDGE_RADIUS], EDGE_RADIUS),
		inside(corner, EDGE_RADIUS),
		EDGE_RADIUS
	);

	// A block with a round chin and round jaw corners. From the mouth up it is still the block, because the face
	// rules end on it. From there it turns round little by little down to the middle of the chin ball; towards
	// the jaw corners its sharp edge is gone sooner.
	const roundJaw = (block: number, p: Vec3) => {
		const down = MOUTH_LEVEL - p[1];
		if (down <= 0) return block;
		const near = onStandard([Math.abs(p[0]), p[1], p[2]]);
		const blunt = eased(clamp(down / (MOUTH_LEVEL - fullChange(p[2])), 0, 1));
		const round = eased(clamp(down / (MOUTH_LEVEL - CHIN_BALL.centre[1]), 0, 1));
		const skin = roundSkin(near);
		if (round === 1) return skin;
		const blunted = block + blunt * (bluntBlock(near) - block);
		return blunted + round * (skin - blunted);
	};
	const jawShapeField: Field = (p) => roundJaw(jawField(p), p);

	// the field of the jaw shape form with a soft edge, this wide, all round the flat side
	const withSoftEdge =
		(wide: number): Field =>
		(p) =>
			roundJaw(shared(jawBody(p), outOfSlice(p), wide), p);

	return {
		places: { LEVELS, JAW, onStandard, withChin, MOUTH_LEVEL, JAW_ROUND },
		forms: { jaw: jawField, 'jaw-shape': jawShapeField },
		standsOut: [withChin(CHIN_BALL.centre)],
		withSoftEdge
	};
}
