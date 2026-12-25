import type { Vec3, View } from '#lib/guides/lesson.ts';
import { NEUTRAL, type Shape } from './shape.ts';

export const BALL_RADIUS = 1;
export const SLICE_OUT = 0.75 * BALL_RADIUS;
export const SLICE_RADIUS = Math.sqrt(BALL_RADIUS ** 2 - SLICE_OUT ** 2);
// the hairline and the nose base cut the ball in circles this wide; the chin copies them
export const LEVEL_RADIUS = Math.sqrt(BALL_RADIUS ** 2 - SLICE_RADIUS ** 2);
// halfway from the top of the ball to the chin of Neutral
export const EYE_LEVEL = (BALL_RADIUS - 2 * SLICE_RADIUS) / 2;
// the heights of the two ends and the peak of a brow on a standard head
export const STANDARD_BROW = { end: EYE_LEVEL / 4, peak: 0 };
// the head that every feature is built on and every line of the face is laid on
export const FACE_FORM = 'cheekbone';

const ring = (at: (angle: number) => Vec3): Vec3[] =>
	Array.from({ length: 97 }, (_, i) => at((i / 96) * 2 * Math.PI));
export const browCircle = () =>
	ring((a) => [BALL_RADIUS * Math.sin(a), 0, BALL_RADIUS * Math.cos(a)]);
export const middleCircle = () =>
	ring((a) => [0, BALL_RADIUS * Math.sin(a), BALL_RADIUS * Math.cos(a)]);
export const sliceCircle = (side: 1 | -1) =>
	ring((a) => [side * SLICE_OUT, SLICE_RADIUS * Math.sin(a), SLICE_RADIUS * Math.cos(a)]);
export const levelCircle = (y: number) =>
	ring((a) => [LEVEL_RADIUS * Math.sin(a), y, LEVEL_RADIUS * Math.cos(a)]);

export type Field = (p: Vec3) => number;

// Math.hypot is several times slower, and the mesher calls this for every sample
const size = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);

const ballField: Field = ([x, y, z]) => size(x, y, z) - BALL_RADIUS;
const slicedField: Field = (p) => Math.max(ballField(p), Math.abs(p[0]) - SLICE_OUT);

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (a: Vec3, b: Vec3, k: number): Vec3 => [
	a[0] + k * b[0],
	a[1] + k * b[1],
	a[2] + k * b[2]
];
const clamp = (t: number, low: number, high: number) => Math.min(high, Math.max(low, t));

// joins two parts with a soft crease, this wide; `|| 1` because a join can end in a point, 0 wide
const soft = (a: number, b: number, wide: number) =>
	Math.min(a, b) - Math.max(0, wide - Math.abs(a - b)) ** 2 / (4 * wide || 1);
// what two parts share, with a round edge this wide
const shared = (a: number, b: number, wide: number) => -soft(-a, -b, wide);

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
const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const bar = (p: Vec3, from: Vec3, to: Vec3, start: number, end: number) => {
	const along = plus(to, from, -1);
	const off = plus(p, from, -1);
	const t = clamp(dot(off, along) / dot(along, along), 0, 1);
	return size(...plus(off, along, -t)) - start - t * (end - start);
};
const eased = (t: number) => t * t * (3 - 2 * t);
const hill = (t: number) => (Math.abs(t) >= 1 ? 0 : (1 - t * t) ** 2);

// Two marks, each a quarter of the upper half of the line through S from the top edge of the flat side: one down
// on that line, one over the ball towards its top. The edge is soft between them.
const SOFT_MARK = SLICE_RADIUS / 4;
const softTurn = Math.acos(SLICE_OUT / BALL_RADIUS) + SOFT_MARK / BALL_RADIUS;
export const SOFT_SIDE = {
	edge: [SLICE_OUT, SLICE_RADIUS, 0],
	flat: [SLICE_OUT, SLICE_RADIUS - SOFT_MARK, 0],
	ball: [BALL_RADIUS * Math.cos(softTurn), BALL_RADIUS * Math.sin(softTurn), 0]
} as const satisfies Record<string, Vec3>;

// so near to the skin a field is almost straight, and the line between two values finds it in a few steps
const HALVINGS = 6;
const GUESSES = 8;
const EXACT = 1e-9;

// shortcut: assumes `from` is inside the form and the ray leaves it once within `far`; from the middle of the head or straight forward to the face this holds for every form so far; upgrade to sphere tracing for a ray that crosses a hollow.
export function surfaceDistance(field: Field, from: Vec3, direction: Vec3, far = 2.5) {
	const length = Math.hypot(...direction);
	const at = (t: number): Vec3 => [
		from[0] + (direction[0] * t) / length,
		from[1] + (direction[1] * t) / length,
		from[2] + (direction[2] * t) / length
	];
	let [inside, outside] = [0, far];
	let [under, over] = [0, 0];
	let stayed = 0;
	for (let i = 0; outside - inside > EXACT; i++) {
		const straight = under && over && i >= HALVINGS && i < HALVINGS + GUESSES;
		const t = straight ? under / (under - over) : 0.5;
		const next = inside + t * (outside - inside);
		const value = field(at(next));
		if (straight && Math.abs(value) < EXACT) return next;
		// an end that stays twice counts half, or the other one would creep
		if (value < 0) {
			[inside, under] = [next, value];
			if (stayed === 1) over /= 2;
			stayed = 1;
		} else {
			[outside, over] = [next, value];
			if (stayed === -1) under /= 2;
			stayed = -1;
		}
	}
	return (inside + outside) / 2;
}

export function normal(field: Field, [x, y, z]: Vec3, e = 0.005): Vec3 {
	const g: Vec3 = [
		field([x + e, y, z]) - field([x - e, y, z]),
		field([x, y + e, z]) - field([x, y - e, z]),
		field([x, y, z + e]) - field([x, y, z - e])
	];
	const length = Math.hypot(...g) || 1;
	return [g[0] / length, g[1] / length, g[2] / length];
}

type Axis = 0 | 1 | 2;

// shortcut: climbs from one place, so a part that is not in `parts` can be missed; add a place for each new part that can stand out furthest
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

export type Head = ReturnType<typeof buildHead>;

// neutralMouth is the half width of the mouth on Neutral; only Neutral itself measures it
function buildHead(shape: Shape, neutralMouth?: number) {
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

	// The corners are at a quarter and three quarters of the way out, the pupil halfway between them.
	// The eyeball fits between the corners, three quarters of R in front of the middle of the head.
	const EYE = {
		centre: [(SLICE_OUT / 2) * (1 + shape.eyeSpacing), EYE_LEVEL, 0.75 * BALL_RADIUS],
		radius: SLICE_OUT / 4
	} as const satisfies { centre: Vec3; radius: number };

	const BROW_SHIFT = (-EYE_LEVEL / 2) * shape.browHeight;
	const BROW_END = BROW_SHIFT + STANDARD_BROW.end;
	const BROW_PEAK = BROW_SHIFT - (EYE_LEVEL / 4) * shape.browArch;
	const [INNER_X, OUTER_X] = [EYE.centre[0] - EYE.radius, EYE.centre[0] + EYE.radius];
	const TAIL_SHARE = (STANDARD_BROW.end - LEVELS.nose) / (EYE_LEVEL - LEVELS.nose);
	const BROW = {
		start: [INNER_X, BROW_END],
		peak: [EYE.centre[0] + EYE.radius / 2, BROW_PEAK],
		tail: [INNER_X + (OUTER_X - INNER_X) * TAIL_SHARE, BROW_END]
	} as const;
	// level past the two ends
	const archOver = (at: number, end: number, peak: number) => {
		const x = clamp(at, BROW.start[0], BROW.tail[0]);
		const [endX] = x < BROW.peak[0] ? BROW.start : BROW.tail;
		return peak + (end - peak) * ((x - BROW.peak[0]) / (endX - BROW.peak[0])) ** 2;
	};
	const browHeight = (x: number) => archOver(x, BROW_END, BROW_PEAK);

	// the mouth is a third of the way from the nose base to the chin
	const MOUTH_LEVEL = LEVELS.nose + (LEVELS.chin - LEVELS.nose) / 3;
	const CHIN_RADIUS = SLICE_RADIUS / 4;

	const { corner } = JAW;
	// How far the chin takes a place of the head along: not at all from the mouth up and behind the jaw corners,
	// all the way at the front of the round chin. Along the jaw line it grows evenly, so that line stays straight.
	const takenAlong = (y: number, z: number) => {
		if (!shape.chinForward || y >= MOUTH_LEVEL || z <= 0) return 0;
		const out = z / CHIN_FRONT;
		const full = corner[1] + out * (LEVELS.chin + CHIN_RADIUS - corner[1]);
		const t = clamp((MOUTH_LEVEL - y) / (MOUTH_LEVEL - full), 0, 1);
		return shape.chinForward * out * eased(t);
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
		const ball = ballField(p);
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
	// The skin of the jaw again, but round balls as big as the chin ball instead of the sharp marks: one
	// inside each jaw corner and one on each side of the middle of the chin.
	const rounded = (a: Vec3, b: Vec3): Field => {
		const scale = BALL_RADIUS - CHIN_RADIUS;
		const small = ([x, y, z]: Vec3): Vec3 => [x / scale, y / scale, z / scale];
		const skin = pulled(small(a), small(b));
		return (p) => scale * skin(small(p)) - CHIN_RADIUS;
	};
	const CHIN_SIDE = 0.09 + (BALL_RADIUS / 4) * shape.chinWidth;
	const roundChin: Vec3 = [CHIN_SIDE, CHIN_BALL.centre[1], CHIN_BALL.centre[2]];
	const roundCorner: Vec3 = [corner[0] - 0.6 * CHIN_RADIUS, corner[1] + 0.8 * CHIN_RADIUS, 0];
	// the middles of the round jaw: along it the jaw line is straight out from here
	const JAW_ROUND = { chin: withChin(roundChin), corner: roundCorner };
	const roundFront = rounded(roundChin, flip(roundChin));
	const roundSide = rounded(roundChin, roundCorner);
	const roundBack = rounded(roundCorner, flip(roundCorner));

	// A block with a round chin and round jaw corners. From the mouth up it is still the block,
	// because the face rules end on it; from there it turns round little by little down to the middle of the chin ball.
	const roundJaw = (block: number, p: Vec3) => {
		const t = clamp((MOUTH_LEVEL - p[1]) / (MOUTH_LEVEL - CHIN_BALL.centre[1]), 0, 1);
		if (t === 0) return block;
		const near = onStandard([Math.abs(p[0]), p[1], p[2]]);
		const round = Math.min(roundFront(near), roundSide(near), roundBack(near));
		return block + eased(t) * (round - block);
	};
	const jawShapeField: Field = (p) => roundJaw(jawField(p), p);

	// matched by hand to SOFT_MARK, which no setting moves, so that the edge is soft from mark to mark
	const SOFT_WIDE = 0.112;

	// the field of the jaw shape form with a soft edge all round the flat side
	const softSideField: Field = (p) => roundJaw(shared(jawBody(p), outOfSlice(p), SOFT_WIDE), p);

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
	const cheekboneField: Field = (p) => softSideField(p) - CHEEK_OUT * cheekShare(p);

	const faceField = cheekboneField;

	const HOLLOW_HALF = 0.375 * SLICE_OUT * (1 + shape.hollowSize);
	// four marks on the edge of the hollow, seen straight from the front, and how far back it is cut
	const HOLLOW = {
		inner: EYE.centre[0] - HOLLOW_HALF,
		outer: EYE.centre[0] + HOLLOW_HALF,
		top: EYE_LEVEL / 4,
		bottom: EYE_LEVEL / 4 + 1.75 * EYE_LEVEL * (1 + shape.hollowSize),
		back: EYE.centre[2]
	};
	const HOLLOW_MIDDLE = (HOLLOW.top + HOLLOW.bottom) / 2;
	const HOLLOW_TALL = (HOLLOW.top - HOLLOW.bottom) / 2;
	// the side marks are at the height of the eyes, a little above the widest place
	const HOLLOW_WIDE = HOLLOW_HALF / Math.sqrt(1 - ((EYE_LEVEL - HOLLOW_MIDDLE) / HOLLOW_TALL) ** 2);
	const hollowEdge = (turn: number) =>
		[
			EYE.centre[0] + HOLLOW_WIDE * Math.cos(turn),
			HOLLOW_MIDDLE + HOLLOW_TALL * Math.sin(turn)
		] as const;
	// The hollow and the lids stop at the brow: at its standard height until it is drawn, and from then on at the
	// lower one of that and the learner's brow.
	type Limit = (x: number) => number;
	const standardBrow: Limit = (x) => archOver(x, STANDARD_BROW.end, STANDARD_BROW.peak);
	const lowerBrow: Limit = (x) => Math.min(standardBrow(x), browHeight(x));
	// The mesh grid cannot follow a sharp edge, so the rim of the hollow and every join in it are round, this wide.
	// shortcut: a few tiny triangles still fold over at the front corners of the lids, too small to see at 3x zoom; give the mesher a finer grid there when learners can zoom in further
	const RIM = 0.05;
	const JOIN = { hollow: 0.04, lids: 0.02, lidEdge: 0.012, brow: 0.026 };

	// the skin of the face form with a hollow on each side
	const hollowUnder =
		(limit: Limit): Field =>
		([side, y, z]) => {
			const x = Math.abs(side);
			const oval =
				size((x - EYE.centre[0]) / HOLLOW_WIDE, (y - HOLLOW_MIDDLE) / HOLLOW_TALL, 0) - 1;
			const cut = shared(oval * HOLLOW_TALL, HOLLOW.back - z, JOIN.hollow);
			const head = faceField([x, y, z]);
			if (cut + head >= RIM) return head;
			const hollow = shared(cut, y - limit(x), JOIN.hollow);
			return shared(head, -hollow, RIM);
		};
	const eyeball = ([side, y, z]: Vec3) =>
		size(...plus([Math.abs(side), y, z], EYE.centre, -1)) - EYE.radius;
	// the eye corners are marks on the form, so the joins with the eyeball end in a point there
	const joinAt = ([side, y, z]: Vec3, wide: number) => {
		const [x, up, out] = plus([Math.abs(side), y, z], EYE.centre, -1);
		return Math.min(wide, size(Math.abs(x) - EYE.radius, up, out) / 2);
	};

	// the field of the face form with an eyeball in a hollow on each side
	const standardHollow = hollowUnder(standardBrow);
	const eyesField: Field = (p) => soft(standardHollow(p), eyeball(p), joinAt(p, JOIN.hollow));

	const LID_THICK = EYE.radius / 4;
	// a low brow holds the upper lid down: its front edge stays this far under the middle of the brow
	const UNDER_BROW = 0.01;
	const LID_ROOM = Math.min(
		...Array.from({ length: 63 }, (_, i) => {
			// from corner to corner, without the corners, where the lid does not rise
			const across = (i - 31) / 32;
			const x = EYE.centre[0] + (EYE.radius + LID_THICK) * across;
			const grown = (EYE.radius + LID_THICK) / EYE.radius;
			return (browHeight(x) - UNDER_BROW - EYE_LEVEL) / (grown * (1 - across ** 2));
		})
	);
	// how high the upper lid and how low the lower lid is open, and how much bigger than the eyeball the lids are
	const LID = {
		up: Math.min((-EYE_LEVEL / 2) * (1 + shape.eyeOpening), LID_ROOM),
		down: (-EYE_LEVEL / 4) * (1 + shape.eyeOpening),
		thick: LID_THICK
	};
	// at least the slope of the lid edges, so that the opening stays a distance
	const LID_SLOPE = 2;

	// the field of the eyes form with lids: a bigger ball round each eyeball, cut open from its middle outwards between the lid edges
	const lidsUnder = (limit: Limit, tuck: number): Field => {
		const hollowField = hollowUnder(limit);
		return (p) => {
			const ball = eyeball(p);
			const x = Math.abs(p[0]) - EYE.centre[0];
			const y = p[1] - EYE.centre[1];
			// the lids go in under the brow, this far above its middle
			const shell = Math.max(ball - LID.thick, p[1] - limit(Math.abs(p[0])) - tuck);
			// the same direction, on the eyeball
			const onBall = EYE.radius / Math.max(ball + EYE.radius, EYE.radius / 2);
			const bend = 1 - ((x * onBall) / EYE.radius) ** 2;
			const thin = joinAt(p, JOIN.lids);
			const [above, below] = [LID.up * bend - y * onBall, y * onBall + LID.down * bend];
			// the join covers a strip of the eyeball, so there the lids open further by as much and keep their heights
			const open =
				soft(above / LID_SLOPE, below / LID_SLOPE, thin) +
				(thin / 5) * clamp(1 - (2 * ball) / LID.thick, 0, 1);
			const lid = shared(shell, open, JOIN.lidEdge);
			// narrow at the edge of the lids, so that the skin does not cover the eye
			const wide = Math.min(JOIN.hollow, JOIN.lids / 2 + 2 * Math.max(0, -open));
			return soft(hollowField(p), soft(ball, lid, thin), joinAt(p, wide));
		};
	};
	const TUCK = 0.02;
	// before the brow is drawn the top of the hollow stays at its mark
	const lidsField = lidsUnder(standardBrow, TUCK);
	// a thin brow covers less
	const lidsUnderBrow = lidsUnder(lowerBrow, TUCK * Math.min(1, 1 + 2 * shape.browThickness));

	const BROW_THICK = {
		start: 0.04 * (1 + shape.browThickness),
		tail: 0.02 * (1 + shape.browThickness)
	};
	const BROW_PIECES = 6;
	const ridge = Array.from({ length: BROW_PIECES + 1 }, (_, i) => {
		const t = i / BROW_PIECES;
		const x = BROW.start[0] + t * (BROW.tail[0] - BROW.start[0]);
		const y = browHeight(x);
		const at: Vec3 = [x, y, surfaceDistance(faceField, [x, y, 0], [0, 0, 1])];
		return { at, thick: BROW_THICK.start + t * (BROW_THICK.tail - BROW_THICK.start) };
	});
	const ridgeMiddle = ridge[BROW_PIECES / 2]!.at;
	const ridgeReach = Math.max(
		...ridge.map(({ at, thick }) => size(...plus(at, ridgeMiddle, -1)) + thick)
	);

	// the field of the lids form with a ridge along each brow
	const browsField: Field = (p) => {
		const base = lidsUnderBrow(p);
		const near: Vec3 = [Math.abs(p[0]), p[1], p[2]];
		if (size(...plus(near, ridgeMiddle, -1)) - ridgeReach > base + JOIN.brow) return base;
		let least = Infinity;
		for (let i = 0; i < BROW_PIECES; i++) {
			const [a, b] = [ridge[i]!, ridge[i + 1]!];
			const along = plus(b.at, a.at, -1);
			const from = plus(near, a.at, -1);
			const t = clamp(dot(from, along) / dot(along, along), 0, 1);
			const thick = a.thick + t * (b.thick - a.thick);
			least = Math.min(least, size(...plus(from, along, -t)) - thick);
		}
		return soft(base, least, JOIN.brow);
	};

	const WING_X = (SLICE_OUT / 4) * (1 + shape.noseWidth);
	const NOSE_OUT = 0.25 * BALL_RADIUS * (1 + shape.noseOut);
	const TILT = (shape.noseTip * Math.PI) / 180;
	const [TILT_COS, TILT_SIN] = [Math.cos(TILT), Math.sin(TILT)];
	// a way up and out, turned with the tip of the nose
	const turnedWithTip = (up: number, out: number) =>
		[up * TILT_COS + out * TILT_SIN, out * TILT_COS - up * TILT_SIN] as const;
	const tilted = (up: number, out: number): Vec3 => {
		const [y, z] = turnedWithTip(up, out);
		return [0, LEVELS.nose + y, BALL_RADIUS + z];
	};
	const wingZ = surfaceDistance(faceField, [WING_X, LEVELS.nose, 0], [0, 0, 1]);
	const NOSE = {
		root: [0, EYE_LEVEL, BALL_RADIUS],
		base: [0, LEVELS.nose, BALL_RADIUS],
		tip: tilted(0, NOSE_OUT),
		wing: [WING_X, LEVELS.nose, wingZ]
	} as const satisfies Record<string, Vec3>;
	// square to the side plane of the nose, away from the middle plane
	const noseSide = cross(plus(NOSE.tip, NOSE.root, -1), plus(NOSE.wing, NOSE.root, -1));
	const noseSideLength = size(...noseSide);
	// inside the head, in front of the eye corners
	const NOSE_BACK = 0.76 * BALL_RADIUS;

	// how far below the underside of the nose; behind the face the underside is level
	const noseUnder = ([, y, z]: Vec3) =>
		(LEVELS.nose - y) * TILT_COS + Math.max(0, z - BALL_RADIUS) * TILT_SIN;

	// the field of the brows form with the wedge of the nose
	const noseField: Field = (p) => {
		const from = plus([Math.abs(p[0]), p[1], p[2]], NOSE.root, -1);
		const wedge = Math.max(dot(from, noseSide) / noseSideLength, noseUnder(p), NOSE_BACK - p[2]);
		return Math.min(browsField(p), wedge);
	};

	// one ball between the base and the tip of the nose, and one half as big in each wing
	const TIP_RADIUS = NOSE_OUT / 2;
	const WING_RADIUS = TIP_RADIUS / 2;
	const NOSE_BALLS = {
		tip: { centre: tilted(TIP_RADIUS, TIP_RADIUS), radius: TIP_RADIUS },
		wing: {
			centre: [WING_X - WING_RADIUS, LEVELS.nose + WING_RADIUS, wingZ + WING_RADIUS],
			radius: WING_RADIUS
		}
	} as const satisfies Record<string, { centre: Vec3; radius: number }>;

	const SOFT = { face: 0.08, balls: 0.05 };
	const BRIDGE = { root: 0.055, tip: 0.085 };
	const BRIDGE_TOP: Vec3 = [0, EYE_LEVEL, BALL_RADIUS - BRIDGE.root];
	const SHAPE_SIDE = 0.6 * WING_X;
	// the wedge ends under the centre of the ball, so that its corner stays inside the round tip
	const shapeSide = cross(
		plus(tilted(0, TIP_RADIUS), NOSE.root, -1),
		plus([SHAPE_SIDE, LEVELS.nose, wingZ], NOSE.root, -1)
	);
	const shapeSideLength = size(...shapeSide);
	const SHAPE_MIDDLE: Vec3 = [0, (EYE_LEVEL + LEVELS.nose) / 2, 1.03 * BALL_RADIUS];
	// from there to the furthest place of the rounded nose, with room for its soft join with the face
	const SHAPE_REACH =
		Math.max(
			...[
				{ centre: BRIDGE_TOP, radius: BRIDGE.root },
				{ centre: NOSE.tip, radius: 0 },
				...Object.values(NOSE_BALLS)
			].map(({ centre, radius }) => size(...plus(centre, SHAPE_MIDDLE, -1)) + radius)
		) +
		Math.abs(shape.noseBridge) +
		SOFT.face;
	// a place on the underside, this far out to the side and in front of the wings, on a nose of the standard size
	const onUnderside = (side: number, out: number): Vec3 => {
		const [, y, z] = tilted(0, (wingZ + out - BALL_RADIUS) * (1 + shape.noseOut));
		return [side * (1 + shape.noseWidth), y, z];
	};
	const NOSTRIL = {
		back: onUnderside(0.1, 0.09),
		front: onUnderside(0.05, 0.17),
		radius: 0.028
	} as const;

	// the field of the brows form with a rounded nose, still without nostrils
	const noseBodyField: Field = (p) => {
		const base = browsField(p);
		const near: [number, number, number] = [Math.abs(p[0]), p[1], p[2]];
		if (size(...plus(near, SHAPE_MIDDLE, -1)) - SHAPE_REACH > base + SOFT.face) return base;
		if (shape.noseBridge) {
			const t = clamp((p[1] - EYE_LEVEL) / (NOSE_BALLS.tip.centre[1] - EYE_LEVEL), 0, 1);
			// squared, so that the bend runs out softly at the root and at the tip
			near[2] -= shape.noseBridge * (4 * t * (1 - t)) ** 2;
		}
		const wedge = Math.max(
			dot(plus(near, NOSE.root, -1), shapeSide) / shapeSideLength,
			noseUnder(p) + SOFT.balls / 2,
			NOSE_BACK - p[2],
			// the brow line; without a top the soft join would run up the forehead
			p[1]
		);
		const { tip, wing } = NOSE_BALLS;
		const bridge = bar(near, BRIDGE_TOP, tip.centre, BRIDGE.root, BRIDGE.tip);
		const body = soft(
			soft(wedge, bridge, SOFT.balls),
			size(...plus(near, tip.centre, -1)) - tip.radius,
			SOFT.balls
		);
		const nose = soft(body, size(...plus(near, wing.centre, -1)) - wing.radius, SOFT.balls);
		return soft(base, nose, SOFT.face);
	};

	const noseShapeField: Field = (p) => {
		const near: Vec3 = [Math.abs(p[0]), p[1], p[2]];
		const { back, front, radius } = NOSTRIL;
		return Math.max(noseBodyField(p), -bar(near, back, front, radius, radius));
	};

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

	// The ear is a plate with its front edge on the up-down line through S. Its back edge stands out
	// from the flat side, on Neutral half of the way to E.
	const EAR_WIDE = size((BALL_RADIUS - SLICE_OUT) / 2, 0, SLICE_RADIUS / 2);
	const EAR_OUT = ((BALL_RADIUS - SLICE_OUT) / 2) * (1 + shape.earsOut);
	// an ear that stands out more turns about its front edge, so it stays as wide
	const EAR_BACK: Vec3 = [SLICE_OUT + EAR_OUT, 0, -Math.sqrt(EAR_WIDE ** 2 - EAR_OUT ** 2)];
	// the top stays at the brow line and the lobe moves
	const EAR_TALL = -LEVELS.nose * (1 + shape.earLength);
	const EAR_TOP = EAR_WIDE / 2;
	const EAR_LOBE = EAR_TOP / 2;
	const EAR = { corner: EAR_BACK, rim: 0.05 };
	// The ear is a thin sheet that stands free of the head, from the rim in to its root near the front edge.
	// It is thicker only behind the deep bowl, so that the bowl has a floor.
	const EAR_THICK = { rim: 0.045, sheet: 0.055, lobe: 0.033, bowl: 0.1 };
	const EAR_GAP_SOFT = 0.02;
	const EAR_BOWL = 0.022;
	// shortcut: a few tiny triangles still fold over in the narrow grooves inside the ear, too small to see at 3x zoom; give the mesher a finer grid there when learners can zoom in further
	const EAR_SOFT = 0.03;
	const EAR_ROUND = 0.015;
	const [earX, earZ] = [EAR_OUT / EAR_WIDE, EAR_BACK[2] / EAR_WIDE];
	// on the plate: back from its front edge, down from its top, out from its outer face
	const onEar = (back: number, down: number, out: number): Vec3 => [
		SLICE_OUT + back * earX - out * earZ,
		-down,
		back * earZ + out * earX
	];
	// the middles of the round top and of the round lobe, on the plate
	const EAR_ENDS = {
		top: [EAR_TOP, EAR_TOP, 0],
		lobe: [EAR_LOBE, EAR_TALL - EAR_LOBE, 0]
	} as const satisfies Record<string, Vec3>;
	// the edge of the ear on the plate: round at the top, half as wide at the lobe
	const earEdge: Field = ([back, down]) =>
		bar([back, down, 0], EAR_ENDS.top, EAR_ENDS.lobe, EAR_TOP, EAR_LOBE);
	// Places on the plate, back from its front edge and down from its top. The marks of the ear are sixths of its height.
	const EAR_SIXTH = EAR_TALL / 6;
	type EarBar = { from: readonly [number, number]; to: readonly [number, number]; thick: number };
	const ridgeFork = [0.225, 2 * EAR_SIXTH] as const;
	const EAR_INSIDE = {
		stem: { from: [0.14, 4 * EAR_SIXTH], to: ridgeFork, thick: 0.027 },
		upper: { from: ridgeFork, to: [0.17, 0.095], thick: 0.027 },
		lower: { from: ridgeFork, to: [0.08, 0.17], thick: 0.02 },
		root: { from: [0.03, 2.4 * EAR_SIXTH], to: [0.12, 2.9 * EAR_SIXTH], thick: 0.02 },
		flap: { from: [0.02, 3 * EAR_SIXTH + 0.035], to: [0.035, 3.6 * EAR_SIXTH], thick: 0.035 },
		knob: { from: [0.14, 4 * EAR_SIXTH], to: [0.125, 4.1 * EAR_SIXTH], thick: 0.033 }
	} as const satisfies Record<string, EarBar>;
	const EAR_HOLLOW = { centre: [0.09, 3.15 * EAR_SIXTH], wide: 0.065, tall: 0.12 } as const;
	const HOLLOW_DEEP = 0.075;
	const LOBE_TOP = 4.1 * EAR_SIXTH;

	// the edge of the deep bowl, an oval on the plate
	const earBowl: Field = ([back, down]) => {
		const { centre, wide, tall } = EAR_HOLLOW;
		return (size((back - centre[0]) / wide, (down - centre[1]) / tall, 0) - 1) * wide;
	};
	const earThick = (at: Vec3, edge: number) => {
		const { rim, sheet, lobe, bowl } = EAR_THICK;
		const inside = rim + (sheet - rim) * clamp(-edge / EAR.rim, 0, 1);
		const above = inside + (bowl - inside) * clamp((0.02 - earBowl(at)) / 0.03, 0, 1);
		return above + (lobe - above) * clamp((at[1] / EAR_TALL - 0.6) / 0.2, 0, 1);
	};
	const EAR_MIDDLE = onEar(EAR_TOP, EAR_TALL / 2, -EAR_THICK.rim / 2);
	const EAR_REACH = EAR_TALL / 2 + EAR_LOBE;

	// the deep bowl, down from the outer face of the ear
	const earBowlCut: Field = (at) => shared(earBowl(at), -at[2] - HOLLOW_DEEP, EAR_SOFT);

	// the field of the mouth form with an ear on each side; inside gets the place on the plate and its distance
	// to the edge, and cutHead gets the head there, so that the ear can be hollow below the flat side
	const withEars =
		(
			inside: (plate: number, edge: number, at: Vec3) => number,
			cutHead: (head: number, at: Vec3) => number = (head) => head
		): Field =>
		(p) => {
			const base = mouthField(p);
			const near: Vec3 = [Math.abs(p[0]), p[1], p[2]];
			if (size(...plus(near, EAR_MIDDLE, -1)) - EAR_REACH > base + EAR_SOFT) return base;
			const x = near[0] - SLICE_OUT;
			const at: Vec3 = [x * earX + p[2] * earZ, -p[1], x * -earZ + p[2] * earX];
			const edge = earEdge(at);
			const side = edge + EAR_ROUND;
			const thick = earThick(at, edge);
			const face = Math.max(at[2], -at[2] - thick) + EAR_ROUND;
			const plate =
				size(Math.max(side, 0), Math.max(face, 0), 0) +
				Math.min(0, Math.max(side, face)) -
				EAR_ROUND;
			// a wide join would fill the gap, so it is wide only where the ear meets the head
			const gap = at[0] * earX - thick;
			const join = EAR_SOFT + (EAR_GAP_SOFT - EAR_SOFT) * clamp(gap / 0.03, 0, 1);
			return soft(cutHead(base, at), inside(plate, edge, at), join);
		};
	// the hollow inside the rim, down to the lobe
	const earDish = (edge: number, [, down, out]: Vec3) =>
		shared(shared(edge + EAR.rim, down - LOBE_TOP, EAR_SOFT), -out - EAR_BOWL, EAR_SOFT);
	const earsField = withEars((plate, edge, at) => shared(plate, -earDish(edge, at), EAR_SOFT));

	const earsInsideField = withEars(
		(plate, edge, at) => {
			const cut = soft(earDish(edge, at), earBowlCut(at), EAR_SOFT);
			let ear = shared(plate, -cut, EAR_SOFT);
			for (const { from, to, thick } of Object.values(EAR_INSIDE)) {
				const part = (place: Vec3) => bar(place, [...from, -thick], [...to, -thick], thick, thick);
				// straight down, or there would be air under a part that crosses the bowl; it stops inside the ear,
				// so that the join does not push the back out
				const foot =
					at[2] < -thick ? Math.max(part([at[0], at[1], -thick]), plate + EAR_ROUND) : Infinity;
				ear = soft(ear, Math.min(part(at), foot), EAR_SOFT);
			}
			return ear;
		},
		(head, at) => shared(head, -earBowlCut(at), EAR_SOFT)
	);

	const FIELDS: Readonly<Record<string, Field>> = {
		// no form is drawn yet, but the lines already follow the ball
		none: ballField,
		ball: ballField,
		sliced: slicedField,
		jaw: jawField,
		'jaw-shape': jawShapeField,
		'soft-side': softSideField,
		cheekbone: cheekboneField,
		eyes: eyesField,
		lids: lidsField,
		brows: browsField,
		nose: noseField,
		'nose-shape': noseShapeField,
		'mouth-bend': mouthBendField,
		mouth: mouthField,
		ears: earsField,
		'ears-inside': earsInsideField
	};

	// a place inside each part that can stand out furthest; a form without the part does not hold its place
	const parts: readonly Vec3[] = [
		withChin(CHIN_BALL.centre),
		// the ridge back from K stands out to the side the most
		[CHEEK_K[0], CHEEK_K[1], CHEEK_K[2] / 2],
		// its low end beside the nose stands out to the front the most
		[STANDARD_CHIN_END[0] / 2, 1.5 * CHEEK_LEVEL, CHEEK_K[2]],
		ridge[0]!.at,
		ridgeMiddle,
		NOSE_BALLS.tip.centre,
		onEar(EAR_WIDE - EAR.rim / 2, EAR_TOP, -EAR_THICK.rim / 2)
	];
	const reachOf = (form: string, axis: Axis, side: 1 | -1) =>
		// both sides of the head are the same
		furthest(fieldOf(form), parts, axis, axis === 0 ? 1 : side);

	function fieldOf(form: string): Field {
		const field = FIELDS[form];
		if (!field) throw new Error(`no form "${form}"`);
		return field;
	}

	return {
		LEVELS,
		JAW,
		onStandard,
		withChin,
		EYE,
		BROW,
		browHeight,
		MOUTH_LEVEL,
		JAW_ROUND,
		CHEEK_K,
		HOLLOW,
		hollowEdge,
		LID,
		NOSE,
		NOSE_BALLS,
		NOSTRIL,
		noseBodyField,
		turnedWithTip,
		MOUTH,
		lipEdges,
		EAR,
		EAR_TALL,
		EAR_ENDS,
		onEar,
		earEdge,
		EAR_INSIDE,
		fieldOf,
		reachOf
	};
}

const NEUTRAL_HEAD = buildHead(NEUTRAL);
const heads = new WeakMap<Shape, Head>();
// the fields, the named places and the reach of every form, for a head of this shape
export function headOf(shape: Shape): Head {
	if (Object.values(shape).every((change) => change === 0)) return NEUTRAL_HEAD;
	const head = heads.get(shape) ?? buildHead(shape, NEUTRAL_HEAD.MOUTH.half);
	heads.set(shape, head);
	return head;
}

export const headIn = ({ values }: Pick<View, 'values'>) => headOf(values as Shape);
