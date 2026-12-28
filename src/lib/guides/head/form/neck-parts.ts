import type { Vec3 } from '#lib/guides/lesson.ts';
import { clamp, normal, plus, size, soft, surfaceDistance, type Field } from './maths.ts';
import { between, strandThrough } from './strand.ts';

// What the parts of the neck are laid on, in the frame of the body.
export type Bed = {
	PIT: Vec3;
	chin: number;
	corner: Vec3;
	// 1 on Neutral: a slim neck has slim muscles
	thick: number;
	turn: number;
	tube: ReturnType<typeof strandThrough>;
	// part of the way from the body to the head
	follow: (place: Vec3, share: number) => Vec3;
};

const SIDES = [1, -1] as const;
type Side = (typeof SIDES)[number];

// The two sides are joined with each other first, so that a straight neck is the same on both.
const pair = (made: (side: Side) => Field, wide: number): Field => {
	const [right, left] = SIDES.map(made) as [Field, Field];
	return (p) => soft(right(p), left(p), wide);
};

// moved straight away from the middle line, until it lies this far outside the plain tube
function onTube({ tube }: Bed, place: Vec3, out: number): Vec3 {
	const { at, radius } = tube.nearest(place);
	return between(at, place, (radius + out) / size(...plus(place, at, -1)));
}

// The bones and the lower ends of the muscles are placed from the pit, because the torso is the same for every head with the same neck width.
const fromPit = ({ PIT }: Bed, place: Vec3) => plus(PIT, place, 1);

// a shallow S from one eyeball apart at the pit to the shoulder point: forward near the pit, back near the shoulder
const COLLARBONE: readonly Vec3[] = [
	[0.27, -0.015, -0.07],
	[0.6, 0.02, -0.21],
	[1.05, 0.08, -0.43],
	[1.45, 0.045, -0.53],
	[1.75, -0.09, -0.62]
];

export function collarbonesOn(bed: Bed): Field {
	const places = COLLARBONE.map((place) => fromPit(bed, place));
	const { field } = strandThrough(places, [0.085, 0.072, 0.064, 0.06, 0.03]);
	return ([x, y, z]) => field([Math.abs(x), y, z]);
}

// how far the outside of the side muscle lies from the plain tube: at rest, and at a turn of 60° on each side
const AT_REST = -0.045;
const WORKING = 0.05;
const SLACK = -0.06;
// how much further out its second end lies, or the wide base of the neck would hide it
const SECOND_OUT = 0.045;

// The side muscle: its cord from behind the ear to the pit with the broad sheet at the skull, and its second end.
// The one away from the face stands out, the other sinks in.
export function sideMuscleOn(bed: Bed) {
	const { follow, thick, turn } = bed;
	const sideOf = (side: Side) => {
		const pull = clamp((-side * turn) / 60, -1, 1);
		const out = AT_REST + (pull > 0 ? pull * (WORKING - AT_REST) : -pull * (SLACK - AT_REST));
		const skull = follow([side * 0.6, -0.5, -0.2], 1);
		const breast = fromPit(bed, [side * 0.17, 0, -0.07]);
		const laid = (from: Vec3, to: Vec3, t: number, radius: number) =>
			onTube(bed, between(from, to, t), out - radius);
		const strand = (places: readonly Vec3[], radii: readonly number[]) =>
			strandThrough(
				places,
				radii.map((radius) => radius * thick)
			).field;
		const cord = [0.07, 0.1, 0.12, 0.11, 0.085].map((radius, i) =>
			laid(skull, breast, i / 5, radius * thick)
		);
		// where the sheet runs into the cord and the second end leaves it
		const joint = cord[2]!;
		const back = follow([side * 0.46, -0.5, -0.5], 1);
		const sheet = [0, 0.5, 1].map((t) => laid(back, joint, t, 0.075 * thick));
		// a wider neck covers more of the collarbone, so the end moves out with it
		const collar = fromPit(bed, [side * 0.52, 0.05, -0.175 + 0.4 * (thick - 1)]);
		const second = [0, 1 / 3, 2 / 3].map((t) => laid(joint, collar, t, 0.07 * thick - SECOND_OUT));
		const strands = [
			strand([...cord, breast], [0.07, 0.1, 0.12, 0.11, 0.085, 0.06]),
			strand(sheet, [0.05, 0.075, 0.09]),
			strand([...second, collar], [0.09, 0.075, 0.06, 0.05])
		] as const;
		return {
			first: ((p) => soft(strands[0](p), strands[1](p), 0.22)) as Field,
			second: strands[2]
		};
	};
	const made = { 1: sideOf(1), [-1]: sideOf(-1) } as Record<Side, ReturnType<typeof sideOf>>;
	return {
		first: pair((side) => made[side].first, 0.05),
		second: pair((side) => made[side].second, 0.05)
	};
}

// from the base of the skull, down the nape and out to the outer third of the collarbone
export function trapeziusOn(bed: Bed): Field {
	const { follow, thick } = bed;
	return pair((side) => {
		const places: Vec3[] = [
			follow([side * 0.17, -0.72, -0.57], 1),
			follow([side * 0.27, -1.15, -0.52], 0.55),
			fromPit(bed, [side * 0.5, 0.48, -0.8]),
			fromPit(bed, [side * 0.9, 0.17, -0.72]),
			fromPit(bed, [side * 1.35, 0.02, -0.6])
		];
		return strandThrough(
			places,
			[0.09, 0.13, 0.18, 0.19, 0.14].map((radius) => radius * thick)
		).field;
	}, 0.2);
}

// from the corner under the chin down to the pit
export function throatOn(bed: Bed): Field {
	const { chin, follow } = bed;
	const places = [
		follow([0, chin + 0.05, 0.27], 0.9),
		onTube(bed, follow([0, chin - 0.35, 0.36], 0.55), -0.12),
		fromPit(bed, [0, 0.12, -0.12])
	];
	return strandThrough(places, [0.13, 0.14, 0.1]).field;
}

// A small, soft bump on the throat, steepest at the top: from here to here below the chin, how far under the skin,
// and how thick on the way. Its middle line is straight, because a bent one leaves a corner on the skin.
const APPLE = { down: [0.18, 0.56], under: 0.09, radii: [0.04, 0.108, 0.112, 0.09, 0.05] } as const;

export function adamsAppleOn({ chin, follow }: Bed, skin: Field): Field {
	const [top, bottom] = APPLE.down.map((down): Vec3 => {
		const inside = follow([0, chin - down, 0], 0.55);
		const forward = plus(follow([0, chin - down, 1], 0.55), inside, -1);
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
export function veinOn(bed: Bed, skin: Field): Field {
	const { corner, follow } = bed;
	const under = (place: Vec3) => {
		let at = place;
		for (let step = 0; step < 6; step++) at = plus(at, normal(skin, at), -(skin(at) + VEIN.under));
		return at;
	};
	return pair((side) => {
		const from = follow([side * (corner[0] + 0.05), corner[1] - 0.12, 0], 1);
		const to = fromPit(bed, [side * 0.8, 0.14, -0.2]);
		const places = Array.from({ length: VEIN.places }, (_, i) =>
			under(between(from, to, i / (VEIN.places - 1)))
		);
		// it fades at both ends
		const radii = places.map((_, i) => (i % (VEIN.places - 1) ? VEIN.radius : 0));
		return strandThrough(places, radii).field;
	}, 0.05);
}
