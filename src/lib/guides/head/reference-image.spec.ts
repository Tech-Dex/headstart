import { describe, expect, it } from 'vitest';
import { framed } from './framing.ts';
import { project, slideOf, type Camera, type Pose, type StageSize } from './projection.ts';
import { imageOnStage } from './reference-image.ts';
import { neutral } from './spec-helpers.ts';
import type { Bend } from './bend.ts';

const flat: Camera = { kind: 'orthographic' };
const LENSES: Camera[] = [flat, { kind: 'perspective', fov: 25 }, { kind: 'perspective', fov: 50 }];
const none = { right: 0, up: 0 };
const WIDE = { width: 930, height: 500 };
const STAGES: StageSize[] = [WIDE, { width: 356, height: 356 }, { width: 300, height: 800 }];
const UPRIGHT = { width: 300, height: 400 };
const TURNED: Pose[] = [
	{ yaw: 35, up: -12, roll: 0 },
	{ yaw: -120, up: 40, roll: 20 }
];

const middleOf = ({ left, top, width, height }: ReturnType<typeof imageOnStage>) => [
	left + width / 2,
	top + height / 2
];

describe('imageOnStage at the start', () => {
	it('fills the height of a wide Stage with an upright image, in the middle', () => {
		const at = imageOnStage(UPRIGHT, flat, WIDE, 1, none);
		expect(at.height).toBeCloseTo(500);
		expect(at.width).toBeCloseTo(375);
		expect(at.left).toBeCloseTo(277.5);
		expect(at.top).toBeCloseTo(0);
	});

	it('makes the longer side of a wide or a very long image as long as the shorter side of the Stage', () => {
		const wide = imageOnStage({ width: 4000, height: 3000 }, flat, WIDE, 1, none);
		expect([wide.width, wide.height]).toEqual([expect.closeTo(500), expect.closeTo(375)]);
		const long = imageOnStage({ width: 5000, height: 100 }, flat, WIDE, 1, none);
		expect([long.width, long.height]).toEqual([expect.closeTo(500), expect.closeTo(10)]);
		const tall = imageOnStage({ width: 100, height: 5000 }, flat, STAGES[2]!, 1, none);
		expect([tall.width, tall.height]).toEqual([expect.closeTo(6), expect.closeTo(300)]);
	});
});

describe('imageOnStage with the head', () => {
	it('stays still for every lens', () => {
		for (const size of STAGES) {
			const inFlat = imageOnStage(UPRIGHT, flat, size, 1.4, none);
			for (const camera of LENSES)
				expect(imageOnStage(UPRIGHT, camera, size, 1.4, none)).toEqual(inFlat);
		}
	});

	it('grows with the zoom about the middle of the ball', () => {
		const [once, twice] = [1, 2].map((zoom) => imageOnStage(UPRIGHT, flat, WIDE, zoom, none));
		expect(twice!.width).toBeCloseTo(2 * once!.width);
		expect(middleOf(twice!)).toEqual([expect.closeTo(465), expect.closeTo(250)]);
	});

	it('keeps its middle on the middle of the ball in a moved picture, for every lens and Stage', () => {
		const shift = { right: 0.5, up: -0.3 };
		for (const size of STAGES)
			for (const camera of LENSES) {
				const [x, y] = project([0, 0, 0], TURNED[0]!, camera, size, 1.5);
				const [right, down] = slideOf(shift, camera, size, 1.5);
				expect(right).toBeGreaterThan(0);
				expect(down).toBeGreaterThan(0);
				expect(middleOf(imageOnStage(UPRIGHT, camera, size, 1.5, shift))).toEqual([
					expect.closeTo(x + right),
					expect.closeTo(y + down)
				]);
			}
	});

	it('stays with the head of a figure that is turned, leaned and nodded', () => {
		const bends: Bend[] = [
			{ turn: 0, lean: 0, nod: 0 },
			{ turn: 50, lean: 0, nod: 0 },
			{ turn: 0, lean: -25, nod: 0 },
			{ turn: 10, lean: 5, nod: -30 }
		];
		const alone = imageOnStage(UPRIGHT, flat, WIDE, 1, none);
		for (const bend of bends)
			for (const pose of TURNED)
				for (const camera of LENSES) {
					const { zoom, shift } = framed({ head: neutral, bend }, pose, camera, WIDE, 1, none);
					expect(zoom).toBeLessThan(0.8);
					const at = imageOnStage(UPRIGHT, camera, WIDE, zoom, shift);
					expect(at.width / alone.width).toBeCloseTo(zoom);
					const [x, y] = project([0, 0, 0], pose, camera, WIDE, zoom);
					const [right, down] = slideOf(shift, camera, WIDE, zoom);
					expect(middleOf(at)).toEqual([expect.closeTo(x + right), expect.closeTo(y + down)]);
				}
	});
});
