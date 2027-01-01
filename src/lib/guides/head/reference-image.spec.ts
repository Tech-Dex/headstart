import { describe, expect, it } from 'vitest';
import { framed } from './framing.ts';
import { project, slideOf, type Camera, type Pose, type StageSize } from './projection.ts';
import { imageOnStage, keptOnBall, type ImagePlace } from './reference-image.ts';
import { neutral } from './spec-helpers.ts';
import type { Bend } from './bend.ts';

const flat: Camera = { kind: 'orthographic' };
const LENSES: Camera[] = [flat, { kind: 'perspective', fov: 25 }, { kind: 'perspective', fov: 50 }];
const none = { right: 0, up: 0 };
const START: ImagePlace = { right: 0, up: 0, size: 100 };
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
		const at = imageOnStage(UPRIGHT, START, flat, WIDE, 1, none);
		expect(at.height).toBeCloseTo(500);
		expect(at.width).toBeCloseTo(375);
		expect(at.left).toBeCloseTo(277.5);
		expect(at.top).toBeCloseTo(0);
	});

	it('makes the longer side of a wide or a very long image as long as the shorter side of the Stage', () => {
		const wide = imageOnStage({ width: 4000, height: 3000 }, START, flat, WIDE, 1, none);
		expect([wide.width, wide.height]).toEqual([expect.closeTo(500), expect.closeTo(375)]);
		const long = imageOnStage({ width: 5000, height: 100 }, START, flat, WIDE, 1, none);
		expect([long.width, long.height]).toEqual([expect.closeTo(500), expect.closeTo(10)]);
		const tall = imageOnStage({ width: 100, height: 5000 }, START, flat, STAGES[2]!, 1, none);
		expect([tall.width, tall.height]).toEqual([expect.closeTo(6), expect.closeTo(300)]);
	});
});

describe('imageOnStage with the head', () => {
	it('stays still for every lens', () => {
		for (const size of STAGES) {
			const inFlat = imageOnStage(UPRIGHT, START, flat, size, 1.4, none);
			for (const camera of LENSES)
				expect(imageOnStage(UPRIGHT, START, camera, size, 1.4, none)).toEqual(inFlat);
		}
	});

	it('grows with the zoom about the middle of the ball', () => {
		const [once, twice] = [1, 2].map((zoom) =>
			imageOnStage(UPRIGHT, START, flat, WIDE, zoom, none)
		);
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
				expect(middleOf(imageOnStage(UPRIGHT, START, camera, size, 1.5, shift))).toEqual([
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
		const alone = imageOnStage(UPRIGHT, START, flat, WIDE, 1, none);
		for (const bend of bends)
			for (const pose of TURNED)
				for (const camera of LENSES) {
					const { zoom, shift } = framed({ head: neutral, bend }, pose, camera, WIDE, 1, none);
					expect(zoom).toBeLessThan(0.8);
					const at = imageOnStage(UPRIGHT, START, camera, WIDE, zoom, shift);
					expect(at.width / alone.width).toBeCloseTo(zoom);
					const [x, y] = project([0, 0, 0], pose, camera, WIDE, zoom);
					const [right, down] = slideOf(shift, camera, WIDE, zoom);
					expect(middleOf(at)).toEqual([expect.closeTo(x + right), expect.closeTo(y + down)]);
					// R is 148.148 px on this Stage at 100% zoom
					const place = { right: 0.5, up: -0.25, size: 200 };
					const moved = imageOnStage(UPRIGHT, place, camera, WIDE, zoom, shift);
					expect(moved.width / alone.width).toBeCloseTo(2 * zoom);
					expect(middleOf(moved)).toEqual([
						expect.closeTo(x + right + 74.074 * zoom, 1),
						expect.closeTo(y + down + 37.037 * zoom, 1)
					]);
				}
	});
});

describe('imageOnStage of a moved and sized image', () => {
	// R on this Stage: half of the shorter side is 1.35 R, and the drawing fills 0.8 of it
	const BALL = (0.8 * 250) / 1.35;

	it('lies one R to the right and half an R up, in the flat view', () => {
		const at = imageOnStage(UPRIGHT, { right: 1, up: 0.5, size: 100 }, flat, WIDE, 1, none);
		expect(middleOf(at)).toEqual([expect.closeTo(465 + BALL), expect.closeTo(250 - BALL / 2)]);
		expect([at.width, at.height]).toEqual([expect.closeTo(375), expect.closeTo(500)]);
	});

	it('is sized about its middle and keeps its proportions', () => {
		const sized = (size: number) =>
			imageOnStage(UPRIGHT, { right: 1, up: 0.5, size }, flat, WIDE, 1, none);
		for (const size of [20, 400]) {
			expect(middleOf(sized(size))).toEqual(
				middleOf(sized(100)).map((each) => expect.closeTo(each) as number)
			);
			expect(sized(size).height).toBeCloseTo(5 * size);
			expect(sized(size).width).toBeCloseTo(3.75 * size);
		}
	});

	it('stays still for every lens and keeps its place against the ball in a zoomed and moved picture', () => {
		const place = { right: -0.7, up: 0.4, size: 150 };
		for (const size of STAGES) {
			const still = imageOnStage(UPRIGHT, place, flat, size, 1, none);
			for (const camera of LENSES) {
				expect(imageOnStage(UPRIGHT, place, camera, size, 1, none)).toEqual(still);
				const shift = { right: 0.5, up: -0.3 };
				const at = imageOnStage(UPRIGHT, place, camera, size, 2, shift);
				const ball = imageOnStage(UPRIGHT, START, camera, size, 2, shift);
				const [x, y] = middleOf(at);
				const [ballX, ballY] = middleOf(ball);
				const [stillX, stillY] = middleOf(still);
				expect(x! - ballX!).toBeCloseTo(2 * (stillX! - size.width / 2));
				expect(y! - ballY!).toBeCloseTo(2 * (stillY! - size.height / 2));
			}
		}
	});
});

describe('keptOnBall', () => {
	// at 100% the longer side is 2 * 1.35 / 0.8 R
	const LONGER = 3.375;

	it('leaves an image that covers a part of the ball where it is', () => {
		const place = { right: 1.5, up: -2, size: 100 };
		expect(keptOnBall(place, UPRIGHT)).toEqual(place);
	});

	it.each([
		['upright', UPRIGHT, LONGER * 0.75, LONGER],
		['wide', { width: 4000, height: 3000 }, LONGER, LONGER * 0.75],
		['very long', { width: 5000, height: 100 }, LONGER, LONGER / 50]
	])('stops an %s image with its edge on the ball', (_, image, width, height) => {
		const right = keptOnBall({ right: 50, up: 0, size: 100 }, image);
		expect([right.right, right.up]).toEqual([expect.closeTo(1 + width / 2), 0]);
		const down = keptOnBall({ right: 0, up: -50, size: 100 }, image);
		expect([down.right, down.up]).toEqual([0, expect.closeTo(-1 - height / 2)]);
	});

	it('stops a corner on the ball', () => {
		const { right, up } = keptOnBall({ right: 50, up: 50, size: 200 }, UPRIGHT);
		expect(Math.hypot(right - 0.75 * LONGER, up - LONGER)).toBeCloseTo(1);
	});

	it('brings an image that got smaller back to the ball', () => {
		const place = keptOnBall({ right: 3, up: 0, size: 20 }, { width: 100, height: 100 });
		expect(place.right).toBeCloseTo(1 + LONGER / 10);
		expect(place.size).toBe(20);
	});
});
