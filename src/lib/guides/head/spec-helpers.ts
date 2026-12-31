import { framesOf, type Bend } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { dot, plus, size, type Field } from '#lib/guides/head/form/maths.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { crossLines } from '#lib/guides/head/form/skin-lines.ts';
import { mesh, type Mesh } from '#lib/guides/head/mesher.ts';
import { HEAD_MODEL, resolveHead } from '#lib/guides/head/model.ts';
import { ballsOf, ellipsesOf } from '#lib/guides/head/projection.ts';
import { NEUTRAL, SHAPE_SETTINGS, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import { settingCases, type Line, type SpaceLine, type Vec3 } from '#lib/guides/lesson.ts';

export const neutral = headOf(NEUTRAL);
export const { fieldOf } = neutral;
export const BALLS = ballsOf(neutral);
export const ELLIPSE_AXES = ellipsesOf(neutral);

export const { lessons } = resolveHead(NEUTRAL);
export const lessonOf = (id: string) => lessons.find((l) => l.id === id)!;
export const lesson = lessonOf('construction');
export const line = (id: string) => lesson.lines.find((l) => l.id === id)!;
export const point = (id: string) => lesson.points.find((p) => p.id === id)!.at;
export const step = (slug: string) => lesson.steps.find((s) => s.slug === slug)!;

export const head = (change: Partial<Shape>) => headOf({ ...NEUTRAL, ...change });
export const HIGH: Shape = {
	chinLength: 0.1,
	chinWidth: 0.2,
	chinForward: 0.1,
	jawWidth: 0.1,
	cheekbones: 1,
	cheeks: 0.18,
	eyeOpening: 0.25,
	hollowSize: 0.1,
	eyeSpacing: 0.1,
	browHeight: 0.5,
	browArch: 1,
	browThickness: 0.5,
	noseWidth: 0.15,
	noseOut: 0.15,
	noseTip: 15,
	noseBridge: 0.04,
	mouthWidth: 0.15,
	upperLip: 0.25,
	lowerLip: 0.25,
	mouthForward: 0.25,
	earLength: 0.15,
	earsOut: 0.5,
	neckWidth: 0.15,
	adamsApple: 0
};
export const LOW = {
	...Object.fromEntries(Object.entries(HIGH).map(([name, most]) => [name, 0 - most])),
	cheeks: -0.14
} as Shape;
// the hollowest and the fullest
export const CHEEK_ENDS = [LOW.cheeks, HIGH.cheeks] as const;

// the furthest a head turns, leans and nods against the body; a turn above 0 brings the face to the right, a lean above 0
// the top of the head to the left, a nod above 0 the face up
export const FURTHEST = [
	['60° turn', { turn: 60, lean: 0, nod: 0 }],
	['30° lean', { turn: 0, lean: 30, nod: 0 }],
	['turn and lean to the same side', { turn: 60, lean: -30, nod: 0 }],
	['turn and lean to opposite sides', { turn: 60, lean: 30, nod: 0 }],
	['nod down', { turn: 0, lean: 0, nod: -45 }],
	['tip back', { turn: 0, lean: 0, nod: 45 }],
	['nod down and turn', { turn: 60, lean: 0, nod: -20 }],
	['tip back and turn', { turn: 60, lean: 0, nod: 20 }],
	['nod down and lean', { turn: 0, lean: 30, nod: -15 }],
	['tip back and lean', { turn: 0, lean: 30, nod: 15 }],
	['nod down, turn and lean to the same side', { turn: 60, lean: -30, nod: -10 }],
	['nod down, turn and lean to opposite sides', { turn: 60, lean: 30, nod: -10 }],
	['tip back, turn and lean to the same side', { turn: 60, lean: -30, nod: 10 }],
	['tip back, turn and lean to opposite sides', { turn: 60, lean: 30, nod: 10 }]
] as const;
const BENT_SHAPES = [
	...STARTING_POINTS.map(({ id, shape }) => [id, shape] as const),
	['low', LOW],
	['high', HIGH]
] as const;
export const BENT_NECKS = BENT_SHAPES.flatMap(([name, shape]) =>
	FURTHEST.map(([pose, bend]) => [`${name}, ${pose}`, shape, bend] as const)
);

export const bentNecksOf = (name: string) =>
	BENT_NECKS.filter(([each]) => each.startsWith(`${name}, `));

export const LEARNER_SHAPES = settingCases({ ...HEAD_MODEL, settings: SHAPE_SETTINGS }).map(
	(values) => [JSON.stringify(values), values] as const
);

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const degrees = (u: Vec3, v: Vec3) =>
	(Math.acos(Math.min(1, Math.abs(dot(u, v)) / Math.hypot(...u) / Math.hypot(...v))) * 180) /
	Math.PI;
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
	a[0] + t * (b[0] - a[0]),
	a[1] + t * (b[1] - a[1]),
	a[2] + t * (b[2] - a[2])
];
export const ends = (l: Line): Vec3 => sub(l.points!.at(-1)!, l.points![0]!);

export function distanceToPolyline(p: Vec3, points: readonly Vec3[]) {
	return Math.min(
		...points.slice(1).map((b, i) => {
			const a = points[i]!;
			const ab = sub(b, a);
			const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)));
			return Math.hypot(...sub(p, [a[0] + t * ab[0], a[1] + t * ab[1], a[2] + t * ab[2]]));
		})
	);
}

export const tickHeight = (id: string) => point(id)[1];

export const close = (a: Vec3, b: Vec3, reach = 1e-6) => Math.hypot(...sub(a, b)) < reach;
export const both = (id: string) => [[id, 1] as const, [`far-${id}`, -1] as const];

// a ball with a smaller one on its left side only, and the sharp crease where they meet
export const BIG = 0.8;
export const LUMP = { centre: [-0.7, 0.2, 0.1] as Vec3, radius: 0.4 };
export const lopsided: Field = ([x, y, z]) =>
	Math.min(size(x, y, z) - BIG, size(...sub([x, y, z], LUMP.centre)) - LUMP.radius);
export const lopsidedMesh = (h: number) =>
	mesh(lopsided, h, [-1.3, -1, -1], [1, 1, 1], [0, 0], false);

// how many edges of a mesh have an open side
export function openEdges({ positions, index }: Mesh) {
	const uses = new Map<number, number>();
	for (let t = 0; t < index.length; t += 3)
		for (const [a, b] of [
			[0, 1],
			[1, 2],
			[2, 0]
		] as const) {
			const [m, n] = [index[t + a]!, index[t + b]!];
			const key = Math.min(m, n) * positions.length + Math.max(m, n);
			uses.set(key, (uses.get(key) ?? 0) + 1);
		}
	return [...uses.values()].filter((n) => n % 2).length;
}

const at = (list: Float32Array, n: number): Vec3 => [
	list[3 * n]!,
	list[3 * n + 1]!,
	list[3 * n + 2]!
];

// the share of the triangles round this place that face against the surface: they show as teeth
export function foldedNear({ positions, normals, index }: Mesh, place: Vec3, reach: number) {
	let [folded, all] = [0, 0];
	for (let t = 0; t < index.length; t += 3) {
		const corners = [index[t]!, index[t + 1]!, index[t + 2]!];
		const [a, b, c] = corners.map((n) => at(positions, n)) as [Vec3, Vec3, Vec3];
		if (Math.hypot(...sub([Math.abs(a[0]), a[1], a[2]], place)) > reach) continue;
		const [u, v] = [sub(b, a), sub(c, a)];
		const facing: Vec3 = [
			u[1] * v[2] - u[2] * v[1],
			u[2] * v[0] - u[0] * v[2],
			u[0] * v[1] - u[1] * v[0]
		];
		all++;
		if (corners.some((n) => dot(at(normals, n), facing) < 0)) folded++;
	}
	return folded / all;
}

// the length over which a corner turns; a round edge of 0.01 R turns 11° over it
const CORNER_WIDE = 0.002;

type SkinPlace = { p: Vec3; out: Vec3 };
function onSkin(field: Field, [x, y, z]: Vec3): SkinPlace {
	const e = CORNER_WIDE / 8;
	// four corners of a tetrahedron give the way out and the value with four samples
	const a = field([x + e, y - e, z - e]);
	const b = field([x - e, y - e, z + e]);
	const c = field([x - e, y + e, z - e]);
	const d = field([x + e, y + e, z + e]);
	const way: Vec3 = [a - b - c + d, c + d - a - b, b + d - a - c];
	const length = size(...way) || 1;
	const out: Vec3 = [way[0] / length, way[1] / length, way[2] / length];
	return { p: plus([x, y, z], out, -(a + b + c + d) / 4), out };
}

// The places where the skin turns at least this many degrees within CORNER_WIDE. It halves each edge of the mesh
// towards its faster turn: a round edge loses its turn on the way and a corner keeps it.
// Of a mirrored form it looks at the right half only.
// shortcut: an edge whose two ends face nearly the same way is not halved, so a crease thinner than the mesh grid can be missed; use a finer grid when a fault gets through
export function cornersOf(
	field: Field,
	{ positions, normals, index }: Mesh,
	least: number,
	mirrored = true
) {
	const placeOf = (n: number): SkinPlace => ({ p: at(positions, n), out: at(normals, n) });
	const between = (a: Vec3, b: Vec3) => size(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
	const degreesOf = (chord: number) => (2 * Math.asin(Math.min(1, chord / 2)) * 180) / Math.PI;
	const turnOf = (a: SkinPlace, b: SkinPlace) => degreesOf(between(a.out, b.out));

	const corners: { at: Vec3; turn: number }[] = [];
	const add = (p: Vec3, turn: number) => {
		if (turn >= least) corners.push({ at: p, turn });
	};
	for (let t = 0; t < index.length; t += 3)
		for (const side of [0, 1, 2]) {
			const [m, n] = [index[t + side]!, index[t + ((side + 1) % 3)]!];
			// the triangle on the other side has the same edge
			if (m > n) continue;
			let [a, b] = [placeOf(m), placeOf(n)];
			const [ax, bx] = [a.p[0], b.p[0]];
			if (ax * bx <= 0) {
				const [, y, z] = mix(a.p, b.p, ax === bx ? 0 : ax / (ax - bx));
				const [right, left] = [1, -1].map((way) =>
					onSkin(field, onSkin(field, [(way * CORNER_WIDE) / 2, y, z]).p)
				) as [SkinPlace, SkinPlace];
				add(right.p, turnOf(right, left));
			}
			if (mirrored && (ax < 0 || bx < 0)) continue;
			let turn = turnOf(a, b);
			for (let i = 0; i < 8 && turn >= least && between(a.p, b.p) > CORNER_WIDE; i++) {
				const middle = onSkin(field, mix(a.p, b.p, 0.5));
				const [before, after] = [turnOf(a, middle), turnOf(middle, b)];
				if (before > after) b = middle;
				else a = middle;
				turn = Math.max(before, after);
			}
			if (turn >= least && between(a.p, b.p) <= CORNER_WIDE)
				add(a.p, turnOf(onSkin(field, a.p), onSkin(field, b.p)));
		}
	return corners;
}

export const bothOf = (ids: readonly string[]) => ids.flatMap((id) => [id, `far-${id}`]);
const MUSCLE = bothOf(['side-muscle-front', 'side-muscle-back']);
const SECOND_END = bothOf([...['side-muscle-end-front', 'side-muscle-end-back']]);
export const BONE_LINES = bothOf(['collarbone', 'bone-part-1', 'bone-part-2', 'bone-part-3']);
export const MUSCLE_LINES = [
	...MUSCLE,
	...SECOND_END,
	...bothOf(['trapezius-front', 'trapezius-top-edge', 'trapezius-spine'])
];

const VEIN_LINES = bothOf(['vein']);
export const BONE_CONTOURS = bothOf(crossLines('bone'));
export const END_CONTOURS = bothOf(crossLines('ends'));
export const VEIN_CONTOURS = bothOf(crossLines('vein'));
// the jaw can cover their upper ends
export const FROM_HEAD = [
	...MUSCLE_LINES,
	'throat-front',
	'neck-front-line',
	...VEIN_LINES,
	...VEIN_CONTOURS
];

// the lines on the skin of the neck, by the form that they lie on
export const SKIN_LINES = [
	['tube', ['neck-side-line', 'far-neck-side-line', 'neck-front-line']],
	['collarbones', [...BONE_LINES, ...BONE_CONTOURS]],
	['side-muscle', MUSCLE],
	['side-muscle-end', [...MUSCLE, ...SECOND_END, ...END_CONTOURS]],
	['trapezius', MUSCLE_LINES],
	['throat', [...MUSCLE_LINES, 'throat-front']],
	['vein', [...MUSCLE_LINES, 'throat-front', ...VEIN_LINES, ...VEIN_CONTOURS]]
] as const satisfies readonly (readonly [NeckForm, readonly string[]])[];
// The skin turns sharply from the neck to the jaw. A line of a muscle cuts that crease this far from the head.
export const CREASE = 0.12;
// In the frame of the body, on this form. With `built` they lie as on the neck of that pose, bent to this one.
export function skinLinesOf(
	ids: readonly string[],
	shape: Shape,
	bend: Bend,
	form: NeckForm = 'tube',
	built?: Bend
) {
	const { lines } = HEAD_MODEL.resolve({ ...shape, ...bend }).lessons.at(-1)!;
	const { toBody } = framesOf(bend);
	return ids.map((id) => {
		const own = lines.find((line) => line.id === id) as SpaceLine;
		const line = (own.onBody?.(form) ?? own) as SpaceLine;
		const points: readonly Vec3[] = (built && line.followed?.(built)) ?? line.points;
		return [id, points.map((p) => toBody(p))] as const;
	});
}
