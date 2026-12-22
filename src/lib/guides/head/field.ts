import type { Vec3 } from '#lib/guides/lesson.ts';

export const BALL_RADIUS = 1;
export const SLICE_OUT = 0.75 * BALL_RADIUS;
export const SLICE_RADIUS = Math.sqrt(BALL_RADIUS ** 2 - SLICE_OUT ** 2);
export const LEVELS = { hairline: SLICE_RADIUS, nose: -SLICE_RADIUS, chin: -2 * SLICE_RADIUS };
// the hairline and the nose base cut the ball in circles this wide; the chin copies them
export const LEVEL_RADIUS = Math.sqrt(BALL_RADIUS ** 2 - LEVELS.hairline ** 2);

// the chin is as far forward as F; J and the ends of the chin are this Guide's choice
export const JAW = {
	corner: [0.75 * SLICE_OUT, 1.5 * LEVELS.nose, 0],
	chinEnd: [BALL_RADIUS / 4, LEVELS.chin, BALL_RADIUS]
} as const satisfies Record<string, Vec3>;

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

const ballField: Field = ([x, y, z]) => Math.hypot(x, y, z) - BALL_RADIUS;
const slicedField: Field = (p) => Math.max(ballField(p), Math.abs(p[0]) - SLICE_OUT);

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (a: Vec3, b: Vec3, k: number): Vec3 => [
	a[0] + k * b[0],
	a[1] + k * b[1],
	a[2] + k * b[2]
];
const clamp = (t: number, low: number, high: number) => Math.min(high, Math.max(low, t));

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
		return Math.hypot(w[0], w[1], w[2]) + BALL_RADIUS * (u + v - 1);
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
			const [x, y] = weights(plus(w, slope, -Math.hypot(...off) / Math.sqrt(steep)));
			if (x >= 0 && y >= 0 && x + y <= 1) least = Math.min(least, cost(p, x, y));
		}
		return least;
	};
}

const { corner, chinEnd } = JAW;
const chinFront = pulled(chinEnd, [-chinEnd[0], chinEnd[1], chinEnd[2]]);
const jawSide = pulled(chinEnd, corner);
const jawBack = pulled(corner, [-corner[0], corner[1], corner[2]]);
const jawField: Field = ([side, y, z]) => {
	const p: Vec3 = [Math.abs(side), y, z];
	const flat = p[0] - SLICE_OUT;
	const ball = ballField(p);
	// shortcut: the jaw of today leaves the ball below 0.1 R, and deep inside only the sign counts; work the height out from JAW when a setting can change it
	if (y > 0.1 || ball < -0.2) return Math.max(ball, flat);
	return Math.max(Math.min(chinFront(p), jawSide(p), jawBack(p)), flat);
};

const FIELDS: Readonly<Record<string, Field>> = {
	// no form is drawn yet, but the lines already follow the ball
	none: ballField,
	ball: ballField,
	sliced: slicedField,
	jaw: jawField
};

// shortcut: a hand-kept place inside each form next to a part that reaches further than the head axes do; measure the form's bounds when a feature sticks out
const FAR_PARTS: Readonly<Record<string, readonly Vec3[]>> = {
	jaw: [[0, LEVELS.chin + 0.001, BALL_RADIUS - 0.001]]
};

export function reachOf(form: string, axis: 0 | 1 | 2, side: 1 | -1) {
	const direction: Vec3 = [axis === 0 ? side : 0, axis === 1 ? side : 0, axis === 2 ? side : 0];
	const from: readonly Vec3[] = [[0, 0, 0], ...(FAR_PARTS[form] ?? [])];
	return Math.max(
		...from.map((p) => side * p[axis] + surfaceDistance(fieldOf(form), p, direction))
	);
}

export function fieldOf(form: string): Field {
	const field = FIELDS[form];
	if (!field) throw new Error(`no form "${form}"`);
	return field;
}

// shortcut: assumes `from` is inside the form and the ray leaves it once within `far`; upgrade to sphere tracing when the form gets concave.
export function surfaceDistance(field: Field, from: Vec3, direction: Vec3, far = 10) {
	const length = Math.hypot(...direction);
	const at = (t: number): Vec3 => [
		from[0] + (direction[0] * t) / length,
		from[1] + (direction[1] * t) / length,
		from[2] + (direction[2] * t) / length
	];
	let [inside, outside] = [0, far];
	for (let i = 0; i < 50; i++) {
		const mid = (inside + outside) / 2;
		if (field(at(mid)) < 0) inside = mid;
		else outside = mid;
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
