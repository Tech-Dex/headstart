import { describe, expect, it } from 'vitest';
import type { Head } from './field.ts';
import { formMesh, GRID, neckMesh, torsoMesh } from './form-mesh.ts';
import { neckOn, PLAIN_NECK } from './form/neck.ts';
import { framesOf, LINED_UP, type Bend } from './bend.ts';
import { framed, MAX_SHIFT, type OnBody } from './framing.ts';
import {
	rotated,
	screen,
	slideOf,
	type Camera,
	type Pose,
	type Shift,
	type StageSize
} from './projection.ts';
import { FURTHEST, HIGH, head, LOW, neutral } from './spec-helpers.ts';
import { hairMesh } from './hair-mesh.ts';
import { hairOf, tipOf } from './hair.ts';
import { HAIRSTYLES, NO_HAIR, type Hairstyle } from './look.ts';
import { NEUTRAL } from './shape.ts';
import type { Mesh } from './mesher.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const flat: Camera = { kind: 'orthographic' };
const lens = (fov: number): Camera => ({ kind: 'perspective', fov });
// about those of the page at 1280x800 and 390x844
const WIDE = { width: 930, height: 500 };
const SQUARE = { width: 356, height: 356 };
const none = { right: 0, up: 0 };

const POSES: Pose[] = [-180, -145, -90, -45, 0, 35, 90, 135].flatMap((yaw) =>
	[-90, -45, -12, 0, 30, 45, 60, 90].flatMap((up) =>
		[-90, -30, 0, 45].map((roll) => ({ yaw, up, roll }))
	)
);
const lined = (made: Head): OnBody => ({ head: made, bend: LINED_UP });
const bentTo = (bend: Bend): OnBody => ({ head: neutral, bend });
const STRAIGHT = lined(neutral);
const figureOf = ({ head: made, bend }: OnBody): Vec3[] => {
	const neck = neckOn(made, { ...PLAIN_NECK, ...bend });
	const some = ({ positions }: Mesh) =>
		Array.from({ length: Math.floor(positions.length / 9) }, (_, i): Vec3 => [
			positions[9 * i]!,
			positions[9 * i + 1]!,
			positions[9 * i + 2]!
		]);
	const ofBody = [neckMesh(neck, GRID.rough), torsoMesh(neck)].flatMap(some);
	return [...some(formMesh(made, 'ears', GRID.rough)), ...ofBody.map(framesOf(bend).toHead)];
};
const FIGURE = figureOf(STRAIGHT);
const STYLES = HAIRSTYLES.map(({ id }) => id).filter((id) => id !== NO_HAIR);
const hairPoints = (style: Hairstyle): Vec3[] => {
	const { positions } = hairMesh(hairOf(style, NEUTRAL), tipOf(style));
	return Array.from({ length: Math.floor(positions.length / 12) }, (_, i): Vec3 => [
		positions[12 * i]!,
		positions[12 * i + 1]!,
		positions[12 * i + 2]!
	]);
};

type Seeing = { pose: Pose; camera: Camera; size: StageSize; zoom?: number; shift?: Shift };
function placeOn(made: OnBody, { pose, camera, size, zoom = 1, shift = none }: Seeing) {
	const picture = framed(made, pose, camera, size, zoom, shift);
	const [right, down] = slideOf(picture.shift, camera, size, picture.zoom);
	// project() finds the turn again for each of the thousands of points
	const [a, b, c] = (
		[
			[1, 0, 0],
			[0, 1, 0],
			[0, 0, 1]
		] as Vec3[]
	).map((axis) => rotated(axis, pose)) as [Vec3, Vec3, Vec3];
	const turned = ([x, y, z]: Vec3): Vec3 => [
		x * a[0] + y * b[0] + z * c[0],
		x * a[1] + y * b[1] + z * c[1],
		x * a[2] + y * b[2] + z * c[2]
	];
	return (point: Vec3) => {
		const [x, y] = screen(turned(point), camera, size, picture.zoom);
		return [x + right, y + down] as const;
	};
}
function edgesOf(points: readonly Vec3[], made: OnBody, seeing: Seeing) {
	const place = placeOn(made, seeing);
	let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
	for (const point of points) {
		const [x, y] = place(point);
		[left, right] = [Math.min(left, x), Math.max(right, x)];
		[top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
	}
	return { left, top, right, bottom };
}
const offStage = (points: readonly Vec3[], made: OnBody, seeing: Seeing) => {
	const { left, top, right, bottom } = edgesOf(points, made, seeing);
	const { width, height } = seeing.size;
	return Math.max(-left, -top, right - width, bottom - height);
};

describe('the picture with the neck on, at 100% zoom', () => {
	it.each([
		['Neutral', STRAIGHT, FIGURE],
		['smallest face', lined(head(LOW)), figureOf(lined(head(LOW)))],
		['largest face', lined(head(HIGH)), figureOf(lined(head(HIGH)))]
	] as const)('fits the whole figure in every pose, Flat and Mild: %s', (_, made, points) => {
		for (const size of [WIDE, SQUARE])
			for (const camera of [flat, lens(15), lens(28)])
				for (const pose of POSES)
					expect(
						offStage(points, made, { pose, camera, size }),
						JSON.stringify([pose, camera, size])
					).toBeLessThan(0);
	});

	it.each(FURTHEST)('fits it when the head turns and leans, Flat and Mild: %s', (_, bend) => {
		const made = bentTo(bend);
		const points = figureOf(made);
		for (const size of [WIDE, SQUARE])
			for (const camera of [flat, lens(28)])
				for (const pose of POSES)
					expect(
						offStage(points, made, { pose, camera, size }),
						JSON.stringify([pose, camera, size])
					).toBeLessThan(0);
	});

	it('fits it with the Strong lens in every pose that keeps the body clear of the eye', () => {
		for (const size of [WIDE, SQUARE])
			for (const yaw of [-180, -145, -90, -45, 0, 35, 90, 135])
				for (const up of [-90, -45, -12, 0])
					for (const roll of [-90, -30, 0, 45]) {
						const pose = { yaw, up, roll };
						expect(
							offStage(FIGURE, STRAIGHT, { pose, camera: lens(50), size }),
							JSON.stringify([pose, size])
						).toBeLessThan(0);
					}
	});

	it.each(STYLES)('has room for the hair, Flat and Mild: %s', (style) => {
		const points = hairPoints(style);
		for (const size of [WIDE, SQUARE])
			for (const camera of [flat, lens(28)])
				for (const pose of POSES)
					expect(
						offStage(points, STRAIGHT, { pose, camera, size }),
						JSON.stringify([pose, camera, size])
					).toBeLessThan(0);
	});

	it.each(FURTHEST)('has room for it when the head turns and leans: %s', (_, bend) => {
		const points = hairPoints('curls');
		for (const camera of [flat, lens(28)])
			for (const pose of POSES)
				expect(
					offStage(points, bentTo(bend), { pose, camera, size: WIDE }),
					JSON.stringify([pose, camera])
				).toBeLessThan(0);
	});

	it('puts the middle of the figure in the middle of the Stage', () => {
		for (const camera of [flat, lens(28)])
			for (const pose of POSES) {
				const { left, top, right, bottom } = edgesOf(FIGURE, STRAIGHT, {
					pose,
					camera,
					size: SQUARE
				});
				const name = JSON.stringify([pose, camera]);
				expect(Math.abs((left + right) / 2 - 178), name).toBeLessThan(0.05 * 356);
				expect(Math.abs((top + bottom) / 2 - 178), name).toBeLessThan(0.05 * 356);
			}
	});

	it('fills the Stage with hair in the flat view, and a turn hardly changes the size', () => {
		const sizes = POSES.map((pose) => framed(STRAIGHT, pose, flat, WIDE, 1, none).zoom);
		expect(Math.min(...sizes)).toBeGreaterThan(0.78 * Math.max(...sizes));
		const { top, bottom } = edgesOf([...FIGURE, ...hairPoints('curls')], STRAIGHT, {
			pose: { yaw: 35, up: -12, roll: 0 },
			camera: flat,
			size: WIDE
		});
		expect(bottom - top).toBeGreaterThan(0.94 * WIDE.height);
	});

	it('stays in sight when a lens brings the eye into the body', () => {
		for (const up of [45, 70, 90]) {
			const { zoom, shift } = framed(STRAIGHT, { yaw: 0, up, roll: 0 }, lens(60), WIDE, 1, none);
			expect(zoom).toBeGreaterThan(0.1);
			expect(Math.hypot(shift.right, shift.up)).toBeLessThan(20);
		}
	});
});

it('leaves the picture of the head alone as it is', () => {
	const shift = { right: 0.4, up: -0.7 };
	for (const camera of [flat, lens(50)])
		expect(framed(undefined, POSES[5]!, camera, WIDE, 1.7, shift)).toMatchObject({
			zoom: 1.7,
			shift
		});
});

describe('Move view with the neck on', () => {
	const { PIT, SHOULDER } = neckOn(neutral, PLAIN_NECK).places;
	const [x, y, z] = SHOULDER;

	it.each([['straight', LINED_UP], ...FURTHEST] as const)(
		'reaches the pit and both shoulder points at every zoom: %s',
		(_, bend) => {
			const made = bentTo(bend);
			const spots = ([PIT, SHOULDER, [-x, y, z]] as Vec3[]).map(framesOf(bend).toHead);
			for (const size of [WIDE, SQUARE])
				for (const camera of [flat, lens(28)])
					for (const pose of POSES)
						for (const zoom of [0.6, 1, 2, 3])
							for (const spot of spots) {
								const seeing = { pose, camera, size, zoom };
								const [sx, sy] = placeOn(made, seeing)(spot);
								const { pixelsPerShift } = framed(made, pose, camera, size, zoom, none);
								const to = {
									right: (size.width / 2 - sx) / pixelsPerShift,
									up: (sy - size.height / 2) / pixelsPerShift
								};
								const part = Math.min(1, MAX_SHIFT.figure / Math.hypot(to.right, to.up));
								const shift = { right: part * to.right, up: part * to.up };
								expect(
									offStage([spot], made, { ...seeing, shift }),
									JSON.stringify([seeing, spot])
								).toBeLessThan(-5);
							}
		}
	);

	it('leaves a part of the figure on the Stage at 100% however far it is moved', () => {
		const least: number[] = [];
		for (const size of [WIDE, SQUARE])
			for (const camera of [flat, lens(28), lens(50)])
				for (const pose of [
					{ yaw: 0, up: 0, roll: 0 },
					{ yaw: 90, up: 0, roll: 0 },
					{ yaw: 0, up: -90, roll: 0 },
					{ yaw: 35, up: -12, roll: 0 }
				])
					for (let turn = 0; turn < 16; turn++) {
						const angle = (turn * Math.PI) / 8;
						const shift = {
							right: MAX_SHIFT.figure * Math.cos(angle),
							up: MAX_SHIFT.figure * Math.sin(angle)
						};
						const place = placeOn(STRAIGHT, { pose, camera, size, shift });
						const xs = FIGURE.map(place)
							.filter(([x, y]) => x > 0 && x < size.width && y > 0 && y < size.height)
							.map(([x]) => x);
						least.push(Math.max(...xs) - Math.min(...xs));
					}
		expect(Math.min(...least)).toBeGreaterThan(20);
	});

	it('moves the picture by the given pixels, at every size the frame gives it', () => {
		const pose = { yaw: 90, up: 0, roll: 0 };
		const seeing = { pose, camera: lens(50), size: WIDE, zoom: 2 };
		const { pixelsPerShift } = framed(STRAIGHT, pose, lens(50), WIDE, 2, none);
		const [before] = placeOn(STRAIGHT, seeing)(PIT);
		const [after] = placeOn(STRAIGHT, { ...seeing, shift: { right: 30 / pixelsPerShift, up: 0 } })(
			PIT
		);
		expect(after - before).toBeCloseTo(30, 6);
	});
});
