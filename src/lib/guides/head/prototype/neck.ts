// PROTOTYPE, never merged: neck and small torso on the real head. Ticket "Neck on the real form".
import type { Vec3 } from '#lib/guides/lesson.ts';
import { torsoAt } from './torso.ts';
import { headOf, type Field, type Shape } from '../field.ts';

export const NECK = {
	// how far in front of the ear-to-ear axis the pit sits, in R
	pit: 0.3,
	// in R
	width: 1.2,
	// 0 is a plain tube, 1 the drawn strength, 2 twice that
	muscles: 1,
	bones: 1,
	throat: 0,
	vein: 1,
	// the head against the body, in degrees
	turn: 0,
	lean: 0
};
export type Neck = typeof NECK;
export const LIMITS = { turn: 60, lean: 30 };
// the head turns and leans about this place inside the neck
export const PIVOT: Vec3 = [0, -1.25, -0.2];

const ROOM = { out: 1.05, down: 0.2 };
const rad = (d: number) => (d * Math.PI) / 180;
const size = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);
const clamp = (t: number, low: number, high: number) => Math.min(high, Math.max(low, t));
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
	a[0] + t * (b[0] - a[0]),
	a[1] + t * (b[1] - a[1]),
	a[2] + t * (b[2] - a[2])
];
const soft = (a: number, b: number, wide: number) => {
	const near = wide - Math.abs(a - b);
	return near <= 0 ? Math.min(a, b) : Math.min(a, b) - (near * near) / (4 * wide);
};

// from the head's frame to the body's: turn first, then lean to the body's shoulder
export function toBody([x, y, z]: Vec3, turn: number, lean: number): Vec3 {
	const [c, s, d, t] = [
		Math.cos(rad(turn)),
		Math.sin(rad(turn)),
		Math.cos(rad(lean)),
		Math.sin(rad(lean))
	];
	const [px, py, pz] = [x - PIVOT[0], y - PIVOT[1], z - PIVOT[2]];
	const [ax, az] = [c * px + s * pz, -s * px + c * pz];
	return [d * ax - t * py + PIVOT[0], t * ax + d * py + PIVOT[1], az + PIVOT[2]];
}
export function toHead([x, y, z]: Vec3, turn: number, lean: number): Vec3 {
	const [c, s, d, t] = [
		Math.cos(rad(turn)),
		Math.sin(rad(turn)),
		Math.cos(rad(lean)),
		Math.sin(rad(lean))
	];
	const [px, py, pz] = [x - PIVOT[0], y - PIVOT[1], z - PIVOT[2]];
	const [ax, ay] = [d * px + t * py, -t * px + d * py];
	return [c * ax - s * pz + PIVOT[0], ay + PIVOT[1], s * ax + c * pz + PIVOT[2]];
}

type Bar = readonly [Vec3, Vec3, number, number];
const bar = (p: Vec3, [a, b, from, to]: Bar) => {
	const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
	const [vx, vy, vz] = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
	const t = clamp((vx * ux + vy * uy + vz * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
	return size(vx - t * ux, vy - t * uy, vz - t * uz) - from - t * (to - from);
};
const chain = (points: readonly Vec3[], thick: readonly number[]): Bar[] =>
	points.slice(1).map((p, i) => [points[i]!, p, thick[i]!, thick[i + 1]!] as const);
// a ball round a group of bars, to skip the whole group at once
function group(bars: readonly Bar[], wide: number): Field {
	const ends = bars.flatMap(([a, b, r, s]): [Vec3, number][] => [
		[a, r],
		[b, s]
	]);
	const middle = mix(ends[0]![0], ends.at(-1)![0], 0.5);
	const reach = Math.max(
		...ends.map(([p, r]) => size(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]) + r)
	);
	return (p) => {
		const far = size(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]) - reach;
		if (far > wide) return far;
		let least = Infinity;
		for (const one of bars) least = Math.min(least, bar(p, one));
		return least;
	};
}
// a smooth curve through the points, so that a bent tube has no crease on its inner side
function curve(points: readonly Vec3[], thick: readonly number[], pieces: number) {
	const at = (i: number) => points[clamp(i, 0, points.length - 1)]!;
	const [way, wide]: [Vec3[], number[]] = [[points[0]!], [thick[0]!]];
	for (let i = 1; i < points.length; i++)
		for (let j = 1; j <= pieces; j++) {
			const t = j / pieces;
			const [a, b, c, d] = [at(i - 2), at(i - 1), at(i), at(i + 1)];
			way.push(
				[0, 1, 2].map((k) => {
					const [w, x, y, z] = [a[k]!, b[k]!, c[k]!, d[k]!];
					return (
						0.5 *
						(2 * x +
							(y - w) * t +
							(2 * w - 5 * x + 4 * y - z) * t * t +
							(3 * x - w - 3 * y + z) * t ** 3)
					);
				}) as unknown as Vec3
			);
			wide.push(thick[i - 1]! + t * (thick[i]! - thick[i - 1]!));
		}
	return chain(way, wide);
}

export function neckOf(shape: Partial<Shape>, options: Partial<Neck>) {
	const o = { ...NECK, ...options };
	const head = headOf(shape);
	const chin = head.LEVELS.chin;
	const pitY = chin - (1 - chin) / 3;
	const pit: Vec3 = [0, pitY, o.pit];
	// the muscles add the rest of the width
	const radius = o.width / 2 - 0.075 - 0.35 * Math.max(0, 1.27 - o.width);
	// a slim neck has slim muscles too: 1 for Man
	const slim = clamp((o.width / 1.27) ** 2.5, 0.6, 1.2);
	const shift = o.pit - 0.3;
	// the pit and the knob are the front and the back of the tube's tilted base
	const knob: Vec3 = [0, chin - 0.1, o.pit - 1.1];
	const face = head.fieldOf(head.FACE_FORM);

	// part of the way from the body to the head, in the body's frame
	const follow = (p: Vec3, share: number) => toBody(p, share * o.turn, share * o.lean);

	const axis = [
		follow([0, -0.45, -0.06], 1),
		follow([0, -1.0, -0.1], 0.75),
		follow([0, -1.45, shift / 2 - 0.13], 0.35),
		[0, pitY + 0.1, shift - 0.22] as Vec3
	];
	const tube = group(curve(axis, [radius - 0.05, radius, radius, radius + 0.03], 3), 0.45);
	// the nearest place on the middle line of the tube
	const onAxis = (p: Vec3) => {
		let [least, best] = [Infinity, axis[0]!];
		for (let i = 1; i < axis.length; i++) {
			const [a, b] = [axis[i - 1]!, axis[i]!];
			const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
			const t = clamp(
				((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1] + (p[2] - a[2]) * u[2]) /
					(u[0] ** 2 + u[1] ** 2 + u[2] ** 2),
				0,
				1
			);
			const at = mix(a, b, t);
			const far = size(p[0] - at[0], p[1] - at[1], p[2] - at[2]);
			if (far < least) [least, best] = [far, at];
		}
		return { at: best, far: least };
	};
	// moved straight out until it is at least this far from the middle line
	const wrapped = (p: Vec3, least: number): Vec3 => {
		const { at, far } = onAxis(p);
		return far >= least ? p : mix(at, p, least / Math.max(far, 1e-6));
	};

	// the body: a real torso, cut at the nipple line and, for our own neck, along the tilted base
	const floor = pitY - 1.55;
	const back = shift - 0.32;
	const skinOfTorso: Field = (q) => torsoAt(q[0], q[1] - pitY - 2.097, q[2] - shift);
	const bare: Field = (q) => {
		const above = 0.858 * (q[1] - pitY - 0.12) + 0.515 * (q[2] - o.pit);
		return -soft(-skinOfTorso(q), -above, 0.12);
	};
	const topOf = (x: number, z: number) => {
		let y = pitY - 0.6;
		while (y < pitY + 0.6 && bare([x, y, z]) < 0) y += 0.01;
		return y;
	};
	const frontOf = (x: number, y: number) => {
		let z = back;
		while (z < 1 && bare([x, y, z]) < 0) z += 0.01;
		return z;
	};
	// on the front of the torso, sunk a little
	const collar = [0.2, 0.6, 1.05, 1.5, 1.85].map((x, i): Vec3 => {
		const y = Math.min(pitY + [-0.03, 0.01, 0.05, 0.08, 0.05][i]!, topOf(x, back) - 0.08);
		return [x, y, frontOf(x, y) - [0.055, 0.055, 0.055, 0.065, 0.13][i]!];
	});
	const bone = 0.05 + 0.035 * o.bones;
	const collars = group(
		curve(collar, [bone, bone * 0.85, bone * 0.75, bone * 0.75, bone * 0.7], 2),
		0.5
	);
	const torso: Field = (q) => {
		const near: Vec3 = [Math.abs(q[0]), q[1], q[2]];
		let d = bare(q);
		if (o.bones > 0) d = soft(d, collars(near), 0.1);
		return -soft(-d, q[1] - floor, 0.08);
	};

	// The muscles. The one away from the face stands out, the other sinks in.
	const sides = [1, -1].map((side) => {
		const pull = clamp((-side * o.turn) / 60, -1, 1);
		// hardly seen while the head looks ahead
		const out = o.muscles * (pull > 0 ? 0.15 + 1.65 * pull : 0.15 * (1 + pull));
		const skull = follow([side * 0.6, -0.45, -0.24], 1);
		const breast: Vec3 = [side * 0.1, pitY - 0.02, frontOf(0.1, pitY - 0.02) - 0.05];
		const thick = [0.07, 0.1, 0.12, 0.11, 0.09, 0.055].map((r) => r * slim);
		const at = (t: number, end: Vec3, r: number) =>
			wrapped(mix(skull, end, t), radius - r + 0.045 * slim * out);
		const cord = thick.map((r, i) => at(i / 5, breast, r));
		cord[5] = breast;
		const middle = cord[2]!;
		// broad and thin where it starts on the skull, behind the ear
		const behind = [0, 0.5, 1].map((t) =>
			wrapped(
				mix(follow([side * 0.5, -0.42, -0.42], 1), middle, t),
				radius - 0.07 * slim + 0.03 * slim * out
			)
		);
		const outer: Vec3 = [side * 0.5, pitY, frontOf(0.5, pitY) - 0.12];
		const flat = [0, 1 / 3, 2 / 3, 1].map((t) =>
			wrapped(mix(middle, outer, t), radius - 0.08 + 0.02 * out)
		);
		flat[3] = outer;
		const table = [
			follow([side * 0.17, -0.6, -0.58], 1),
			follow([side * 0.27 * slim, -1.15, -0.48], 0.55),
			[side * 0.55, pitY + 0.4, shift - 0.6] as Vec3,
			[side * 1.3, topOf(1.3, back - 0.1) - 0.16, back - 0.1] as Vec3
		];
		const strands = [
			group(chain(cord, thick), 0.4),
			group(chain(flat, [0.09, 0.075, 0.06, 0.04]), 0.4),
			group(chain(behind, [0.05, 0.075, 0.09]), 0.4)
		] as const;
		return {
			cord,
			// one sheet, not three cords
			muscle: (q: Vec3) => soft(soft(strands[0](q), strands[2](q), 0.22), strands[1](q), 0.08),
			table: group(curve(table, [0.12 * slim, 0.19 * slim, 0.22 * slim, 0.14], 5), 0.4)
		};
	});

	// the throat: the hyoid corner, the Adam's apple and the windpipe down to the pit
	const hyoid = follow([0, chin - 0.08, 0.36], 0.9);
	const bump = (down: number, share: number, r: number) =>
		wrapped(follow([0, chin - down, 0.36], share), radius - r + 0.04 * o.throat);
	const pipe = group(chain([bump(0.24, 0.65, 0.09), bump(0.34, 0.55, 0.08)], [0.09, 0.08]), 0.2);

	const withoutVein: Field = (q) => {
		let d = soft(tube(q), torso(q), 0.3);
		if (o.muscles > 0) {
			for (const { table } of sides) d = soft(d, table(q), 0.25);
			for (const { muscle } of sides) d = soft(d, muscle(q), 0.16);
		}
		if (o.throat > 0) d = soft(d, pipe(q), 0.08);
		if (o.bones > 0) {
			const dent = size(q[0], q[1] - pitY - 0.09, q[2] - o.pit - 0.12) - 0.1;
			d = -soft(-d, dent, 0.12);
		}
		return d;
	};

	// the vein lies on the skin: from the jaw corner over the side muscle to behind its second end
	const skin = (p: Vec3): Vec3 => {
		const { at, far } = onAxis(p);
		const way: Vec3 = [(p[0] - at[0]) / far, (p[1] - at[1]) / far, (p[2] - at[2]) / far];
		let [inside, outside] = [0, 1.6];
		for (let i = 0; i < 24; i++) {
			const t = (inside + outside) / 2;
			const d = withoutVein([at[0] + t * way[0], at[1] + t * way[1], at[2] + t * way[2]]);
			if (d < 0) inside = t;
			else outside = t;
		}
		// under the skin, so that only a low ridge shows
		inside -= 0.02;
		return [at[0] + inside * way[0], at[1] + inside * way[1], at[2] + inside * way[2]];
	};
	const veins =
		o.vein > 0
			? [1, -1].map((side) => {
					const from = follow([side * 0.62, head.JAW.corner[1] - 0.06, 0.02], 1);
					const to: Vec3 = [side * 0.82, pitY + 0.16, o.pit - 0.2];
					const points = Array.from({ length: 9 }, (_, i) => skin(mix(from, to, i / 8)));
					return group(chain(points, Array(9).fill(0.009 * o.vein) as number[]), 0.1);
				})
			: [];
	const body: Field = (q) => {
		let d = withoutVein(q);
		for (const vein of veins) if (d < 0.1) d = soft(d, vein(q), 0.05);
		return d;
	};

	const JOIN = 0.14;
	// In the body's frame. Where neck and head meet, the skin is soft and runs just under the head's own mesh.
	const field: Field = (q) => {
		const d = body(q);
		if (d > JOIN || q[1] < chin - 0.6) return d;
		const near = face(toHead(q, o.turn, o.lean));
		const under = 0.004 * clamp(1 - (near - d) / JOIN, 0, 1);
		return Math.max(soft(d, near, JOIN) + under, d - JOIN + 0.01);
	};
	// 1 where the skin belongs to the head, 0 where it belongs to the body
	const share = (q: Vec3) => {
		const toTorso = Math.max(0, torso(q));
		const p = toHead(q, o.turn, o.lean);
		// the jaw's own field jumps further out, which would tear the skin
		const jaw = bar(p, [[0, -0.5, 0.1], [0, chin + 0.42, 0.55], 0.6, 0.4]);
		const toFace = Math.max(0, soft(size(p[0], p[1], p[2]) - 1, jaw, 0.3));
		return toTorso + toFace === 0 ? 1 : toTorso / (toTorso + toFace);
	};
	return {
		field,
		body,
		torso,
		face,
		share,
		symmetric: o.turn === 0 && o.lean === 0,
		whole: [
			[-2.55, floor - 0.1, back - 1.4],
			[2.55, 0.45, back + 1.3]
		] as [Vec3, Vec3],
		// only this part changes with a pose
		box: [
			[-ROOM.out, pitY - ROOM.down, -1.7],
			[ROOM.out, 0, 0.95]
		] as [Vec3, Vec3],
		// everything else, reaching a little into the box
		rest: ((q) => {
			const LAP = 0.07;
			const out = Math.max(Math.abs(q[0]) - ROOM.out, pitY - ROOM.down - q[1]);
			// its cut edge lies under the skin of the neck
			return Math.max(body(q) + 0.004 * clamp((-2 * out) / LAP, 0, 1), -out - LAP);
		}) as Field,
		restBox: [
			[-2.55, floor - 0.1, back - 1.4],
			[2.55, pitY + 0.6, back + 1.3]
		] as [Vec3, Vec3],
		marks: { pit, knob, shoulder: [2, pitY, back + 0.1] as Vec3, hyoid }
	};
}
