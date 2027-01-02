import type { Vec3 } from '#lib/guides/lesson.ts';
import { headOf, type Head } from './field.ts';
import { LIFT } from '#lib/guides/head/form/ball.ts';
import { onLid } from '#lib/guides/head/form/eyes.ts';
import {
	clamp,
	eased,
	mixed,
	normal,
	plus,
	surfaceDistance,
	unit
} from '#lib/guides/head/form/maths.ts';
import { seeded, type LockOfHair } from './hair.ts';
import { browsAndEyesOnly, type Shape } from './shape.ts';

// All numbers are set by eye, see docs/finished-look.md.

const onBothSides = (hairs: readonly LockOfHair[]): LockOfHair[] => [
	...hairs,
	...hairs.map((hair): LockOfHair => {
		const mirrored = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
		return { ...hair, points: hair.points.map(mirrored), out: hair.out.map(mirrored) };
	})
];

const BROW = {
	hairs: 70,
	// PROTOTYPE, A to C
	more: 130,
	thin: 0.0042,
	// how far the ends of the top hairs stand out from the skin
	high: { start: 0.02, tail: 0.01 },
	pieces: 3,
	wide: 0.0055,
	long: { start: 0.075, tail: 0.055 },
	// how much of the thickness of the brow the hairs fill
	fill: 0.9
};

// PROTOTYPE: how far the hair of the brow reaches down from its middle line: never nearer to the edge of the lid than this
const CLEAR_OF_LID = 0.022;
export function browDown({ EYE, LID, BROW: ends, browHeight, browThick }: Head, x: number) {
	const at = clamp(x, ends.start[0], ends.tail[0]);
	const thick = browThick((at - ends.start[0]) / (ends.tail[0] - ends.start[0]));
	const grown = (EYE.radius + LID.thick) / EYE.radius;
	const across = clamp((x - EYE.centre[0]) / (EYE.radius * grown), -1, 1);
	const lid = EYE.centre[1] + grown * LID.up * (1 - across ** 2);
	return clamp(browHeight(at) - lid - CLEAR_OF_LID, -0.3 * thick, thick);
}

export function browHairsOf(shape: Shape): LockOfHair[] {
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
	const proto = shape.browForm > 0;
	const count = proto ? BROW.more : BROW.hairs;
	return onBothSides(
		Array.from({ length: count }, (_, i): LockOfHair => {
			const part = (i + next()) / count;
			const layer = next();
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
				const low = proto ? -Math.min(thick, browDown(head, at)) : -thick;
				// the hairs that the lid leaves no room for move up, so the brow gets narrower and not thinner
				const over = clamp(mixed(low, thick, (across + 1) / 2) + gone * up, low, thick) * BROW.fill;
				const place: Vec3 = [at, browHeight(at) + over, 0];
				const out = surfaceDistance(skin, place, [0, 0, 1]);
				if (proto) {
					// PROTOTYPE: the hairs are the volume: highest in the middle of the brow, lowest at its edges and roots
					const dome = Math.sqrt(Math.max(0, 1 - (over / (thick || 1)) ** 2));
					const high =
						mixed(BROW.high.start, BROW.high.tail, part) *
						(1 + shape.browThickness) *
						(shape.browForm === 3 ? 0.5 : 1);
					const on: Vec3 = [place[0], place[1], out];
					return plus(on, normal(skin, on), 0.003 + high * layer * dome * eased((k + 0.6) / 2.2));
				}
				return [place[0], place[1], out + LIFT + 0.001 * k];
			});
			return {
				points,
				out: points.map((p) => normal(skin, p)),
				tone: mixed(0.8, 1.1, next()),
				wide: proto ? BROW.thin : BROW.wide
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

export function lashesOf(shape: Shape): LockOfHair[] {
	const head = headOf(browsAndEyesOnly(shape));
	const { EYE, LID, BROW: ends, browHeight } = head;
	// PROTOTYPE: the lower edge of the hair
	const underBrow = (x: number) =>
		browHeight(clamp(x, ends.start[0], ends.tail[0])) - browDown(head, x);
	const skin = head.fieldOf('ears-inside');
	const next = seeded(5);
	// a few times, because the skin is round there
	function outOfSkin(p: Vec3, by: number) {
		let at = p;
		for (let i = 0; i < 4 && skin(at) < by; i++) at = plus(at, normal(skin, at), by - skin(at));
		return at;
	}
	const onEdge = (rise: number, { hairs, long, curl }: Lid) =>
		Array.from({ length: hairs }, (_, i): LockOfHair => {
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
			const grown = (curl: number, size: number) => {
				const points: Vec3[] = [root];
				for (let k = 1; k <= LASH.pieces; k++) {
					const gone = k / LASH.pieces;
					const turned = unit(plus(way, [0, Math.sign(rise), 0], curl * gone));
					points.push(outOfSkin(plus(points[k - 1]!, turned, size / LASH.pieces), LASH.clear));
				}
				return points;
			};
			let points = grown(curl, size);
			// PROTOTYPE: a lash curls up only as far as the hair of the brow leaves room
			if (shape.browForm > 0 && rise > 0)
				for (
					let less = curl;
					less > -0.6 && points.some(([x, y]) => y > underBrow(x) - 0.004);
					less -= 0.1
				)
					points = grown(less, size * mixed(0.5, 1, (less + 0.6) / (curl + 0.6)));
			// flat to the viewer, or they would show their edge
			return { points, out: points.map((): Vec3 => [0, 0, 1]), tone: 1, wide: LASH.wide };
		});
	return onBothSides([...onEdge(LID.up, LASHES.upper), ...onEdge(-LID.down, LASHES.lower)]);
}
