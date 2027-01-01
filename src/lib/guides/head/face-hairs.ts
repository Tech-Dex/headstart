import type { Vec3 } from '#lib/guides/lesson.ts';
import { headOf } from './field.ts';
import { LIFT } from '#lib/guides/head/form/ball.ts';
import { onLid } from '#lib/guides/head/form/eyes.ts';
import { clamp, eased, normal, plus, surfaceDistance, unit } from '#lib/guides/head/form/maths.ts';
import { seeded, type Lock } from './hair.ts';
import { browsAndEyesOnly, type Shape } from './shape.ts';

// All numbers are set by eye, see docs/finished-look.md.
const mixed = (a: number, b: number, part: number) => a + (b - a) * part;

const onBothSides = (hairs: readonly Lock[]): Lock[] => [
	...hairs,
	...hairs.map((hair): Lock => {
		const mirrored = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
		return { ...hair, points: hair.points.map(mirrored), out: hair.out.map(mirrored) };
	})
];

const BROW = {
	hairs: 70,
	pieces: 3,
	wide: 0.0055,
	long: { start: 0.075, tail: 0.055 },
	// how much of the thickness of the brow the hairs fill
	fill: 0.9
};

export function browHairsOf(shape: Shape): Lock[] {
	const head = headOf(browsAndEyesOnly(shape));
	const { BROW: ends, browHeight, browThick } = head;
	const skin = head.fieldOf('ears-inside');
	const next = seeded(3);
	const [start, tail] = [ends.start[0], ends.tail[0]];
	// the ridge is round at both ends, and the hairs go round with it
	const [from, to] = [start - 0.7 * browThick(0), tail + 0.7 * browThick(1)];
	const roomAt = (x: number) => {
		const beyond = Math.max(0, start - x, x - tail);
		const thick = browThick(clamp((x - start) / (tail - start), 0, 1));
		return Math.sqrt(Math.max(0, thick ** 2 - beyond ** 2));
	};
	return onBothSides(
		Array.from({ length: BROW.hairs }, (_, i): Lock => {
			const part = (i + next()) / BROW.hairs;
			const long = mixed(BROW.long.start, BROW.long.tail, part);
			const across = next() * 2 - 1;
			// near the nose the hairs stand up, and further out they lie along the brow
			const steep = mixed(1.25, 0.05, eased(part / 0.35)) - across * 0.3;
			const [along, up] = [Math.cos(steep), Math.sin(steep)];
			const x = mixed(from, to, part);
			const points = Array.from({ length: BROW.pieces + 1 }, (_, k): Vec3 => {
				const gone = (long * k) / BROW.pieces;
				const at = Math.min(x + gone * along, to);
				const thick = roomAt(at);
				const over = clamp(across * thick + gone * up, -thick, thick) * BROW.fill;
				const place: Vec3 = [at, browHeight(at) + over, 0];
				const out = surfaceDistance(skin, place, [0, 0, 1]);
				return [place[0], place[1], out + LIFT + 0.001 * k];
			});
			return {
				points,
				out: points.map((p) => normal(skin, p)),
				tone: mixed(0.8, 1.1, next()),
				wide: BROW.wide
			};
		})
	);
}

type Lid = { hairs: number; long: readonly [number, number]; curl: number };
const LASHES: Record<'upper' | 'lower', Lid> = {
	upper: { hairs: 40, long: [0.045, 0.085], curl: 1 },
	lower: { hairs: 20, long: [0.028, 0.045], curl: 0.6 }
};
const LASH = {
	pieces: 5,
	wide: 0.0024,
	// how near the corners they begin and end, from -1 to 1
	inner: -0.8,
	outer: 0.94,
	clear: 0.003
};

const UNDER_FOLD = unit([0, -1, 1]);

export function lashesOf(shape: Shape): Lock[] {
	const head = headOf(browsAndEyesOnly(shape));
	const { EYE, LID } = head;
	const skin = head.fieldOf('ears-inside');
	const next = seeded(5);
	// a few times, because the skin is round there
	function outOfSkin(p: Vec3, by: number) {
		let at = p;
		for (let i = 0; i < 4 && skin(at) < by; i++) at = plus(at, normal(skin, at), by - skin(at));
		return at;
	}
	const onEdge = (rise: number, { hairs, long, curl }: Lid) =>
		Array.from({ length: hairs }, (_, i): Lock => {
			const part = (i + 0.5 + (next() - 0.5) * 0.7) / hairs;
			const across = mixed(LASH.inner, LASH.outer, part);
			const edge = onLid(EYE, rise, LID.thick + LIFT, across);
			const from = unit(plus(edge, EYE.centre, -1));
			// the fold under a low brow can cover the edge, so the lash comes out just under the fold
			const root =
				skin(edge) < 0
					? plus(edge, UNDER_FOLD, surfaceDistance(skin, edge, UNDER_FOLD, 0.1))
					: edge;
			// they fan out to both corners
			const way = unit([from[0] + 0.35 * across, from[1], from[2]]);
			const size = mixed(...long, eased(part)) * mixed(0.85, 1.1, next());
			const points: Vec3[] = [root];
			for (let k = 1; k <= LASH.pieces; k++) {
				const gone = k / LASH.pieces;
				const turned = unit(plus(way, [0, Math.sign(rise), 0], curl * gone));
				points.push(outOfSkin(plus(points[k - 1]!, turned, size / LASH.pieces), LASH.clear));
			}
			// flat to the viewer, or they would show their edge
			return { points, out: points.map((): Vec3 => [0, 0, 1]), tone: 1, wide: LASH.wide };
		});
	return onBothSides([...onEdge(LID.up, LASHES.upper), ...onEdge(-LID.down, LASHES.lower)]);
}
