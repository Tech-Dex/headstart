import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { EYE_LEVEL } from './ball.ts';
import type { Eye } from './eyes.ts';
import type { Levels } from './jaw.ts';
import {
	clamp,
	dot,
	eased,
	mixed,
	plus,
	size,
	soft,
	surfaceDistance,
	type Field
} from './maths.ts';

// the heights of the two ends and the peak of a brow on a standard head
export const STANDARD_BROW = { end: EYE_LEVEL / 4, peak: 0 };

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
	// how far the ridge reaches from its middle, at this part of its length
	const browThick = (part: number) =>
		BROW_THICK.start + part * (BROW_THICK.tail - BROW_THICK.start);
	// The hollow and the lids stop at the brow: at its standard height until it is drawn, and from then on at the
	// lower one of that and the learner's brow.
	const standardBrow = (x: number) => archOver(x, STANDARD_BROW.end, STANDARD_BROW.peak);
	const lowerBrow = (x: number) => Math.min(standardBrow(x), browHeight(x));

	// PROTOTYPE: how far the skin stands out along the brow. B: a wide soft bone; C: a low pad as wide as the hair
	const pushed = ([side, y, z]: Vec3) => {
		if (z < 0.45 || shape.browForm < 2) return 0;
		const x = Math.abs(side);
		const at = clamp(x, BROW.start[0], BROW.tail[0]);
		const part = (at - BROW.start[0]) / (BROW.tail[0] - BROW.start[0]);
		const over = y - browHeight(at);
		const bone = shape.browForm === 2;
		const [high, wide] = bone
			? [mixed(0.026, 0.012, part), over > 0 ? 0.16 : 0.1]
			: [mixed(0.014, 0.008, part) * (1 + shape.browThickness), 1.35 * browThick(part)];
		const off = Math.min(1, size((x - at) / (bone ? 0.15 : wide), over / wide, 0));
		// runs out softly round the side, before the flat part by the ear
		return high * (1 - off * off) ** 2 * eased((z - 0.45) / 0.3);
	};

	return { places: { BROW, browHeight, browThick }, standardBrow, lowerBrow, pushed };
}

// round, because the mesh grid cannot follow a sharp edge
const JOIN = 0.026;
const BROW_PIECES = 6;

export function browsOn(
	lidsField: Field,
	faceField: Field,
	{ places: { BROW, browHeight, browThick }, pushed }: BrowLine,
	form = 0
) {
	const ridge = Array.from({ length: BROW_PIECES + 1 }, (_, i) => {
		const t = i / BROW_PIECES;
		const x = BROW.start[0] + t * (BROW.tail[0] - BROW.start[0]);
		const y = browHeight(x);
		const at: Vec3 = [x, y, surfaceDistance(faceField, [x, y, 0], [0, 0, 1])];
		return { at, thick: browThick(t) };
	});
	const ridgeMiddle = ridge[BROW_PIECES / 2]!.at;
	const ridgeReach = Math.max(
		...ridge.map(({ at, thick }) => size(...plus(at, ridgeMiddle, -1)) + thick)
	);

	// the field of the lids form with a ridge along each brow
	const browsField: Field = (p) => {
		// PROTOTYPE: no thin ridge; B has its bone in the face under the hollow already
		if (form > 0) return form === 3 ? lidsField(p) - pushed(p) : lidsField(p);
		const base = lidsField(p);
		const near: Vec3 = [Math.abs(p[0]), p[1], p[2]];
		if (size(...plus(near, ridgeMiddle, -1)) - ridgeReach > base + JOIN) return base;
		let least = Infinity;
		for (let i = 0; i < BROW_PIECES; i++) {
			const [a, b] = [ridge[i]!, ridge[i + 1]!];
			const along = plus(b.at, a.at, -1);
			const from = plus(near, a.at, -1);
			const t = clamp(dot(from, along) / dot(along, along), 0, 1);
			const thick = a.thick + t * (b.thick - a.thick);
			least = Math.min(least, size(...plus(from, along, -t)) - thick);
		}
		return soft(base, least, JOIN);
	};

	return { forms: { brows: browsField }, standsOut: [ridge[0]!.at, ridgeMiddle] };
}
