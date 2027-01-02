import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { EYE_LEVEL } from './ball.ts';
import type { Eye } from './eyes.ts';
import type { Levels } from './jaw.ts';
import { clamp, eased, mixed, shared, size, soft, surfaceDistance, type Field } from './maths.ts';

// the heights of the two ends and the peak of a brow on a standard head
export const STANDARD_BROW = { end: EYE_LEVEL / 4, peak: 0 };

// shortcut: the bone has one size on every head, set by eye on a prototype, in R; measure it when a source gives numbers
const BONE = {
	out: { start: 0.026, tail: 0.012 },
	// how far it runs out from the brow line and past both of its ends
	above: 0.16,
	below: 0.1,
	past: 0.15,
	// round to the side, this far in front of the ear-to-ear axis
	side: { full: 0.75, none: 0.45 },
	turn: 0.06
};

export type BrowLine = ReturnType<typeof browLineOf>;

export function browLineOf(shape: Shape, EYE: Eye, LEVELS: Levels) {
	const BROW_SHIFT = (-EYE_LEVEL / 2) * shape.browHeight;
	const BROW_END = BROW_SHIFT + STANDARD_BROW.end;
	const BROW_PEAK = BROW_SHIFT - (EYE_LEVEL / 4) * shape.browArch;
	const [INNER_X, OUTER_X] = [EYE.centre[0] - EYE.radius, EYE.centre[0] + EYE.radius];
	const TAIL_SHARE = (STANDARD_BROW.end - LEVELS.nose) / (EYE_LEVEL - LEVELS.nose);
	const BROW = {
		start: [INNER_X, BROW_END],
		peak: [EYE.centre[0] + EYE.radius / 2, BROW_PEAK],
		tail: [INNER_X + (OUTER_X - INNER_X) * TAIL_SHARE, BROW_END]
	} as const;
	const BROW_THICK = {
		start: 0.04 * (1 + shape.browThickness),
		tail: 0.02 * (1 + shape.browThickness)
	};
	// level past the two ends
	const archOver = (at: number, end: number, peak: number) => {
		const x = clamp(at, BROW.start[0], BROW.tail[0]);
		const [endX] = x < BROW.peak[0] ? BROW.start : BROW.tail;
		return peak + (end - peak) * ((x - BROW.peak[0]) / (endX - BROW.peak[0])) ** 2;
	};
	const browHeight = (x: number) => archOver(x, BROW_END, BROW_PEAK);
	// how far the hair reaches from the brow line, at this part of its length
	const browThick = (part: number) =>
		BROW_THICK.start + part * (BROW_THICK.tail - BROW_THICK.start);
	// The hollow and the lids stop at the brow: at its standard height until it is drawn, and from then on at the
	// lower one of that and the learner's brow.
	const standardBrow = (x: number) => archOver(x, STANDARD_BROW.end, STANDARD_BROW.peak);
	const lowerBrow = (x: number) => Math.min(standardBrow(x), browHeight(x));

	// how far the bone over the eye pushes the face out
	const browBone = ([side, y, z]: Vec3) => {
		if (z <= BONE.side.none) return 0;
		const x = Math.abs(side);
		const [start, tail] = [BROW.start[0], BROW.tail[0]];
		const at = clamp(x, start, tail);
		// the brow line stops at its ends, and the bone turns level softly there
		const level = shared(soft(x, tail, BONE.turn), start, BONE.turn);
		const over = y - browHeight(level);
		const off = size((x - at) / BONE.past, over / (over > 0 ? BONE.above : BONE.below), 0);
		if (off >= 1) return 0;
		const out = mixed(BONE.out.start, BONE.out.tail, eased((at - start) / (tail - start)));
		const round = eased((z - BONE.side.none) / (BONE.side.full - BONE.side.none));
		return out * (1 - off * off) ** 2 * round;
	};

	return { places: { BROW, browHeight, browThick }, standardBrow, lowerBrow, browBone };
}

export function browsOn(
	lidsField: Field,
	faceField: Field,
	{ places: { BROW, browHeight } }: BrowLine
) {
	const onFace = (x: number): Vec3 => {
		const y = browHeight(x);
		return [x, y, surfaceDistance(faceField, [x, y, 0], [0, 0, 1])];
	};
	const middle = mixed(BROW.start[0], BROW.tail[0], 0.5);
	return { forms: { brows: lidsField }, standsOut: [onFace(BROW.start[0]), onFace(middle)] };
}
