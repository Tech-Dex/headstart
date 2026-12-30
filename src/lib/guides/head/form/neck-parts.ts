import { BEND_LIMITS } from '#lib/guides/head/bend.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import {
	clamp,
	cross,
	normal,
	plus,
	shared,
	size,
	soft,
	surfaceDistance,
	unit,
	type Field
} from './maths.ts';
import { between, strandThrough, type Strand } from './strand.ts';

// What the parts of the neck are laid on, in the frame of the body.
export type Bed = {
	PIT: Vec3;
	chin: number;
	corner: Vec3;
	// 1 on Neutral: a slim neck has slim muscles
	thick: number;
	turn: number;
	// a place moved straight away from the middle line, until it lies this far outside the plain tube
	onTube: (place: Vec3, out: number) => Vec3;
	// where a place on the straight neck goes when the head turns and leans
	bent: (place: Vec3) => Vec3;
};

const SIDES = [1, -1] as const;
export type Side = (typeof SIDES)[number];

// The two sides are joined with each other first, so that a straight neck is the same on both.
const pair = (made: (side: Side) => Field, wide: number): Field => {
	const [right, left] = SIDES.map(made) as [Field, Field];
	return (p, enough = Infinity) => {
		const first = right(p, enough + wide);
		return soft(first, left(p, Math.min(first, enough) + wide), wide);
	};
};

// The bones and the lower ends of the muscles are placed from the pit, because the torso is the same for every head with the same neck width.
const fromPit = ({ PIT }: Bed, place: Vec3) => plus(PIT, place, 1);

// a shallow S from one eyeball apart at the pit to the shoulder point: forward near the pit, back near the shoulder
const COLLARBONE = strandThrough(
	[
		[0.27, -0.006, -0.058],
		[0.6, 0.042, -0.183],
		[1.05, 0.092, -0.414],
		[1.45, 0.076, -0.491],
		[1.75, -0.077, -0.604]
	],
	[0.08, 0.07, 0.064, 0.06, 0.035]
);
// the middle of the right bone, from the pit: `along` is 0 at its inner end and 4 on top of the shoulder
export const collarboneAt = COLLARBONE.on;

const ROUND = 32;
// closed: its last place is its first one again
function ringRound(middle: Vec3, way: Vec3, radius: number): Vec3[] {
	const front = unit(cross(way, [0, 1, 0]));
	const up = cross(front, way);
	return Array.from({ length: ROUND + 1 }, (_, i) => {
		const turn = (2 * Math.PI * (i % ROUND)) / ROUND;
		return plus(plus(middle, up, -radius * Math.cos(turn)), front, radius * Math.sin(turn));
	});
}
const collarboneWay = (along: number) => {
	const [from, to] = [Math.max(along - 0.02, 0), Math.min(along + 0.02, COLLARBONE.last)];
	return unit(plus(COLLARBONE.on(to), COLLARBONE.on(from), -1));
};
// round the bone and square to it, this far off it
export const collarboneRing = (along: number, off = 0) =>
	ringRound(COLLARBONE.on(along), collarboneWay(along), COLLARBONE.radiusAt(along) + off);
const PER_PLACE = 8;
const CAP = 5;
// the whole bone as rings from end to end, with its two round ends
export function collarboneRings(): Vec3[][] {
	const { last, on, radiusAt } = COLLARBONE;
	const capAt = (along: number, side: 1 | -1) =>
		Array.from({ length: CAP }, (_, i) => {
			const round = ((i + 1) / CAP) * (Math.PI / 2);
			const [way, radius] = [collarboneWay(along), radiusAt(along)];
			const middle = plus(on(along), way, side * radius * Math.sin(round));
			return ringRound(middle, way, radius * Math.cos(round));
		});
	return [
		...capAt(0, -1).reverse(),
		...Array.from({ length: last * PER_PLACE + 1 }, (_, i) => collarboneRing(i / PER_PLACE)),
		...capAt(last, 1)
	];
}

// Both bones and the hollow between them, on the tube with the torso.
export function collarbonesOn(before: Field, pit: Vec3): Field {
	const wide = 0.07;
	return (p) => {
		const [x, y, z] = plus(p, pit, -1);
		const own = before(p);
		const bones = COLLARBONE.field([Math.abs(x), y, z], own + wide);
		const hollow = size(x, y - 0.09, z - 0.12) - 0.1;
		return shared(soft(own, bones, wide), -hollow, 0.12);
	};
}

// how far the outside of the side muscle lies from the plain tube: at rest, and at the furthest turn on each side
const AT_REST = -0.045;
const WORKING = 0.14;
const SLACK = -0.06;
// The slack one is at its full depth from this part of its length on. The working one rises between these two.
const SLACK_FROM = 0.4;
const RISE = [0.3, 0.8] as const;
// The sheet, the cord and the second end meet under the jaw corner. On the working side they lie deeper there, or
// they make a lump on the outline, and the second end stays under the cord.
const JOINT = { at: 0.35, wide: 0.45, deeper: 0.04 } as const;
const SECOND_DEEPER = 0.03;
// The second end is flat: broad and deep, so that only a low part of it comes out. How far out it lies on the way down.
const SECOND = { radii: [0.09, 0.11, 0.13, 0.13], out: [0.06, 0.036, 0.016] } as const;

// The side muscle: its cord from behind the ear to the pit with the broad sheet at the skull, and its second end.
// The one away from the face stands out, the other sinks in.
export function sideMuscleOn(bed: Bed) {
	const { bent, onTube, thick, turn } = bed;
	const sideOf = (side: Side) => {
		const pull = clamp((-side * turn) / BEND_LIMITS.turn, -1, 1);
		const [works, rests] = [Math.max(0, pull), Math.max(0, -pull)];
		const outAt = (t: number) =>
			AT_REST +
			rests * (SLACK - AT_REST) * Math.min(1, t / SLACK_FROM) +
			works * (WORKING - AT_REST) * clamp((t - RISE[0]) / (RISE[1] - RISE[0]), 0, 1) -
			works * JOINT.deeper * Math.max(0, 1 - Math.abs(t - JOINT.at) / JOINT.wide);
		const skull: Vec3 = [side * 0.6, -0.5, -0.2];
		const breast = fromPit(bed, [side * 0.17, 0, -0.07]);
		const laid = (place: Vec3, t: number, radius: number) => onTube(place, outAt(t) - radius);
		const strand = (places: readonly Vec3[], radii: readonly number[]) =>
			strandThrough(
				places,
				radii.map((radius) => radius * thick)
			);
		// The working muscle runs straight from the skull to the pit. The slack one goes round the neck with the skin: a
		// straight way would lead through the middle of the neck.
		const wayDown = (t: number) =>
			between(between(bent(skull), breast, t), bent(between(skull, breast, t)), rests);
		const cord = [0.07, 0.1, 0.12, 0.11, 0.085].map((radius, i) =>
			laid(wayDown(i / 5), i / 5, radius * thick)
		);
		// where the sheet runs into the cord and the second end leaves it
		const joint = cord[2]!;
		const back = bent([side * 0.46, -0.5, -0.5]);
		const sheet = [0, 0.5, 1].map((t) =>
			laid(between(back, joint, t), t * SLACK_FROM, 0.075 * thick)
		);
		// a wider neck covers more of the collarbone, so the end moves out with it
		const collar = fromPit(bed, [side * 0.52, 0.03, -0.28 + 0.1 * (thick - 1)]);
		const second = [0, 1 / 3, 2 / 3].map((t, i) =>
			onTube(
				between(joint, collar, t),
				AT_REST +
					rests * (SLACK - AT_REST) -
					works * (JOINT.deeper * (1 - t) + SECOND_DEEPER) -
					SECOND.radii[i]! * thick +
					SECOND.out[i]!
			)
		);
		const strands = [
			strand([...cord, breast], [0.07, 0.1, 0.12, 0.11, 0.085, 0.06]),
			strand(sheet, [0.05, 0.075, 0.09]),
			strand([...second, collar], SECOND.radii)
		] as const;
		return {
			first: ((p, enough = Infinity) => {
				const cord = strands[0].field(p, enough + 0.22);
				return soft(cord, strands[1].field(p, Math.min(cord, enough) + 0.22), 0.22);
			}) as Field,
			second: strands[2].field,
			strands
		};
	};
	const made = { 1: sideOf(1), [-1]: sideOf(-1) } as Record<Side, ReturnType<typeof sideOf>>;
	return {
		first: pair((side) => made[side].first, 0.05),
		second: pair((side) => made[side].second, 0.05),
		// the cord, the sheet and the second end of each side
		strandsOf: (side: Side) => made[side].strands
	};
}

// On the straight neck, from the base of the skull, down the nape and out to the outer third of the collarbone.
export function trapeziusOn(bed: Bed) {
	const { thick } = bed;
	const strandOf = (side: Side) => {
		const places: Vec3[] = [
			[side * 0.17, -0.72, -0.57],
			[side * 0.27, -1.15, -0.52],
			fromPit(bed, [side * 0.5, 0.48, -0.8]),
			fromPit(bed, [side * 0.9, 0.17, -0.72]),
			fromPit(bed, [side * 1.35, 0.02, -0.6])
		];
		return strandThrough(
			places,
			[0.09, 0.13, 0.18, 0.19, 0.14].map((radius) => radius * thick)
		);
	};
	return { field: pair((side) => strandOf(side).field, 0.2), strandOf };
}

// On the straight neck, from the corner under the chin down to the pit.
export function throatOn(bed: Bed): Field {
	const { chin, onTube } = bed;
	const places: Vec3[] = [
		[0, chin + 0.05, 0.27],
		onTube([0, chin - 0.35, 0.36], -0.12),
		fromPit(bed, [0, 0.12, -0.12])
	];
	return strandThrough(places, [0.13, 0.14, 0.1]).field;
}

// A small, soft bump on the throat, steepest at the top: from here to here below the chin, where it stands out most, how far under the skin,
// and how thick on the way. Its middle line is straight, because a bent one leaves a corner on the skin.
export const APPLE = {
	down: [0.18, 0.56],
	most: 0.34,
	under: 0.09,
	radii: [0.04, 0.108, 0.112, 0.09, 0.05]
} as const;

export function adamsAppleOn({ chin, bent }: Bed, skin: Field): Field {
	const [top, bottom] = APPLE.down.map((down): Vec3 => {
		const inside = bent([0, chin - down, 0]);
		const forward = plus(bent([0, chin - down, 1]), inside, -1);
		return plus(inside, forward, surfaceDistance(skin, inside, forward, 1.5) - APPLE.under);
	}) as [Vec3, Vec3];
	const last = APPLE.radii.length - 1;
	return strandThrough(
		APPLE.radii.map((_, i) => between(top, bottom, i / last)),
		APPLE.radii
	).field;
}

// its places on the skin, how far under it, and how thick; the join lifts it to a low ridge
const VEIN = { places: 7, under: 0.037, radius: 0.03 };

// The vein lies on the skin made so far: from the jaw corner across the side muscle to behind its second end.
export function veinOn(bed: Bed, skin: Field) {
	const { corner, bent } = bed;
	const under = (place: Vec3) => {
		let at = place;
		for (let step = 0; step < 6; step++) at = plus(at, normal(skin, at), -(skin(at) + VEIN.under));
		return at;
	};
	const strandOf = (side: Side) => {
		const from = bent([side * (corner[0] + 0.05), corner[1] - 0.12, 0]);
		const to = fromPit(bed, [side * 0.8, 0.18, -0.22]);
		const places = Array.from({ length: VEIN.places }, (_, i) =>
			under(between(from, to, i / (VEIN.places - 1)))
		);
		// it fades at both ends
		const radii = places.map((_, i) => (i % (VEIN.places - 1) ? VEIN.radius : 0));
		return strandThrough(places, radii);
	};
	const strands = { 1: strandOf(1), [-1]: strandOf(-1) } as Record<Side, Strand>;
	return { field: pair((side) => strands[side].field, 0.05), strands };
}
