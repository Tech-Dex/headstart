import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { BALL_RADIUS, EYE_LEVEL, SLICE_OUT } from './ball.ts';
import type { BrowLine } from './brows.ts';
import { clamp, mixed, plus, shared, size, soft, surfaceDistance, type Field } from './maths.ts';

// The mesh grid cannot follow a sharp edge, so the rim of the hollow and every join in it are round, this wide.
// shortcut: a few tiny triangles still fold over at the front corners of the lids, too small to see at 3x zoom; give the mesher a finer grid there when learners can zoom in further
const RIM = 0.05;
const JOIN = { hollow: 0.04, lids: 0.02, lidEdge: 0.012 };

type Limit = (x: number) => number;

export type Eye = ReturnType<typeof eyeOf>;

export function eyeOf(shape: Shape) {
	// The corners are at a quarter and three quarters of the way out, the pupil halfway between them.
	// The eyeball fits between the corners, three quarters of R in front of the middle of the head.
	return {
		centre: [(SLICE_OUT / 2) * (1 + shape.eyeSpacing), EYE_LEVEL, 0.75 * BALL_RADIUS],
		radius: SLICE_OUT / 4
	} as const satisfies { centre: Vec3; radius: number };
}

// A place on the edge of a lid that rises this far over the eyeball, moved this far out from the middle of the ball:
// from -1 at the inner corner to 1 at the outer one.
export function onLid({ centre, radius }: Eye, rise: number, out: number, across: number): Vec3 {
	const grown = (radius + out) / radius;
	const [x, y] = [radius * across, rise * (1 - across ** 2)];
	const z = Math.sqrt(Math.max(0, radius ** 2 - x ** 2 - y ** 2));
	return [centre[0] + grown * x, centre[1] + grown * y, centre[2] + grown * z];
}

// a hollow with an eyeball and lids on each side of the face, and the same under the bone of the brow
export function eyesOn(
	faceField: Field,
	shape: Shape,
	EYE: Eye,
	{ places: { BROW, browHeight }, standardBrow, lowerBrow, bonePush }: BrowLine
) {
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

	// the skin of the face form with a hollow on each side
	const hollowUnder =
		(limit: Limit, face: Field): Field =>
		([side, y, z]) => {
			const x = Math.abs(side);
			const oval =
				size((x - EYE.centre[0]) / HOLLOW_WIDE, (y - HOLLOW_MIDDLE) / HOLLOW_TALL, 0) - 1;
			const cut = shared(oval * HOLLOW_TALL, HOLLOW.back - z, JOIN.hollow);
			const head = face([x, y, z]);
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
	const standardHollow = hollowUnder(standardBrow, faceField);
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
	const TUCK = 0.02;
	// at least the slope of the lid edges, so that the opening stays a distance
	const LID_SLOPE = 2;

	// the field of the eyes form with lids: a bigger ball round each eyeball, cut open from its middle outwards between the lid edges
	const lidsUnder = (limit: Limit, face: Field): Field => {
		const hollowField = hollowUnder(limit, face);
		return (p) => {
			const ball = eyeball(p);
			const x = Math.abs(p[0]) - EYE.centre[0];
			const y = p[1] - EYE.centre[1];
			// the lids go in under the brow, this far above its middle
			const shell = Math.max(ball - LID.thick, p[1] - limit(Math.abs(p[0])) - TUCK);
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
	// before the brow is drawn the top of the hollow stays at its mark
	const lidsField = lidsUnder(standardBrow, faceField);
	// the bone pushes the face out before the hollow is cut, so this form is made here and not on the lids
	const browsField = lidsUnder(lowerBrow, (p) => faceField(p) - bonePush(p));
	const onFace = (x: number): Vec3 => {
		const y = browHeight(x);
		return [x, y, surfaceDistance(faceField, [x, y, 0], [0, 0, 1])];
	};

	return {
		places: { HOLLOW, hollowEdge, LID },
		forms: { eyes: eyesField, lids: lidsField, brows: browsField },
		standsOut: [BROW.start[0], mixed(BROW.start[0], BROW.tail[0], 0.5)].map(onFace)
	};
}
