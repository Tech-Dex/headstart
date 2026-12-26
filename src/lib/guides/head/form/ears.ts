import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { BALL_RADIUS, SLICE_OUT, SLICE_RADIUS } from './ball.ts';
import type { Jaw } from './jaw.ts';
import { bar, clamp, plus, shared, size, soft, type Field } from './maths.ts';

// an ear on each side, on the mouth
export function earsOn(mouthField: Field, shape: Shape, LEVELS: Jaw['places']['LEVELS']) {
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

	return {
		places: { EAR, EAR_TALL, EAR_ENDS, onEar, earEdge, EAR_INSIDE },
		forms: { ears: earsField, 'ears-inside': earsInsideField },
		standsOut: [onEar(EAR_WIDE - EAR.rim / 2, EAR_TOP, -EAR_THICK.rim / 2)]
	};
}
