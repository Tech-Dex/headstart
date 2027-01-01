import type { Vec3 } from '#lib/guides/lesson.ts';

// A form that joins others may answer with any number from `enough` on when it is at least that far away.
export type Field = (p: Vec3, enough?: number) => number;

// Math.hypot is several times slower, and the mesher calls this for every sample
export const size = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const plus = (a: Vec3, b: Vec3, k: number): Vec3 => [
	a[0] + k * b[0],
	a[1] + k * b[1],
	a[2] + k * b[2]
];
export const unit = (way: Vec3): Vec3 => {
	const long = size(...way) || 1;
	return [way[0] / long, way[1] / long, way[2] / long];
};
export const clamp = (t: number, low: number, high: number) => Math.min(high, Math.max(low, t));

export const mixed = (a: number, b: number, part: number) => a + (b - a) * part;

// from 0 to 1, slow at both ends
export const eased = (part: number) => {
	const t = clamp(part, 0, 1);
	return t * t * (3 - 2 * t);
};

// joins two parts with a soft crease, this wide; `|| 1` because a join can end in a point, 0 wide
export const soft = (a: number, b: number, wide: number) =>
	Math.min(a, b) - Math.max(0, wide - Math.abs(a - b)) ** 2 / (4 * wide || 1);
// what two parts share, with a round edge this wide
export const shared = (a: number, b: number, wide: number) => -soft(-a, -b, wide);

export const bar = (p: Vec3, from: Vec3, to: Vec3, start: number, end: number) => {
	const along = plus(to, from, -1);
	const off = plus(p, from, -1);
	const t = clamp(dot(off, along) / dot(along, along), 0, 1);
	return size(...plus(off, along, -t)) - start - t * (end - start);
};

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

export const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
