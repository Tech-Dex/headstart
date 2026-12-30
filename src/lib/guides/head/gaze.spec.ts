import { describe, expect, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import {
	aimed,
	atViewer,
	describeGaze,
	pupilsAt,
	showsGaze,
	STRAIGHT,
	withinReach,
	type Gaze
} from '#lib/guides/head/gaze.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { project, type Camera, type Pose } from '#lib/guides/head/projection.ts';
import { degrees, lessons, neutral, point, sub } from '#lib/guides/head/spec-helpers.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const size = { width: 800, height: 600 };
const flat: Camera = { kind: 'orthographic' };
const mild: Camera = { kind: 'perspective', fov: 28 };
const strong: Camera = { kind: 'perspective', fov: 50 };
const BALL = 0.1875;
const [eyeX, eyeY, eyeZ] = neutral.EYE.centre;
const nearEye: Vec3 = [eyeX, eyeY, eyeZ];
const farEye: Vec3 = [-eyeX, eyeY, eyeZ];

describe('the pupils', () => {
	it('stand where the Lesson marks them while the eyes look straight ahead', () => {
		const pupils = pupilsAt(neutral, STRAIGHT);
		expect(pupils.pupil).toEqual(point('pupil'));
		expect(pupils['far-pupil']).toEqual(point('far-pupil'));
	});

	it.each<[string, Gaze, Vec3]>([
		['right', { right: 30, up: 0 }, [0.09375, 0, 0.16238]],
		['left', { right: -30, up: 0 }, [-0.09375, 0, 0.16238]],
		['up', { right: 0, up: 30 }, [0, 0.09375, 0.16238]],
		['down', { right: 0, up: -30 }, [0, -0.09375, 0.16238]]
	])('move %s together', (_, gaze, moved) => {
		const pupils = pupilsAt(neutral, gaze);
		for (const [at, eye] of [
			[pupils.pupil, nearEye],
			[pupils['far-pupil'], farEye]
		] as const)
			sub(at, eye).forEach((value, axis) => expect(value).toBeCloseTo(moved[axis]!, 4));
	});

	it('stay on the eyeballs, both turned by the same angle', () => {
		for (const gaze of [
			{ right: 12, up: 5 },
			{ right: -18, up: 24 },
			{ right: 3, up: -29 }
		]) {
			const pupils = pupilsAt(neutral, gaze);
			const [near, far] = [sub(pupils.pupil, nearEye), sub(pupils['far-pupil'], farEye)];
			for (const out of [near, far]) {
				expect(Math.hypot(...out)).toBeCloseTo(BALL, 9);
				expect(degrees(out, [0, 0, 1])).toBeCloseTo(Math.hypot(gaze.right, gaze.up), 6);
			}
			expect(degrees(near, far)).toBeCloseTo(0, 4);
		}
	});

	it('follow the eyes of the learner’s shape', () => {
		const wide = headOf({ ...NEUTRAL, eyeSpacing: 0.1 });
		expect(pupilsAt(wide, { right: 0, up: 10 }).pupil[0]).toBeCloseTo(0.4125, 6);
	});
});

describe('the reach of the gaze', () => {
	it('ends 30° from straight ahead in every direction, and keeps the direction', () => {
		expect(withinReach({ right: 12, up: -5 })).toEqual({ right: 12, up: -5 });
		expect(withinReach({ right: 90, up: 0 })).toEqual({ right: 30, up: 0 });
		const corner = withinReach({ right: -40, up: 30 });
		expect(corner.right).toBeCloseTo(-24, 9);
		expect(corner.up).toBeCloseTo(18, 9);
	});
});

describe('the words for the gaze', () => {
	it.each<[Gaze, string]>([
		[{ right: 0, up: 0 }, 'straight ahead'],
		[{ right: 12, up: 5 }, 'right 12°, up 5°'],
		[{ right: -30, up: 0 }, 'left 30°'],
		[{ right: 0.3, up: -7.6 }, 'down 8°']
	])('%o is %s', (gaze, words) => expect(describeGaze(gaze)).toBe(words));
});

describe('the aim at the viewer', () => {
	const look = (pose: Partial<Pose>, camera: Camera = flat) =>
		atViewer(neutral, { yaw: 0, up: 0, roll: 0, ...pose }, camera, size);

	it('is straight ahead for a head that faces the viewer in the flat view', () => {
		expect(look({}).right).toBeCloseTo(0, 9);
		expect(look({}).up).toBeCloseTo(0, 9);
	});

	it('goes against the turn of the head', () => {
		expect(look({ yaw: 20 }).right).toBeCloseTo(-20, 6);
		expect(look({ yaw: 20 }).up).toBeCloseTo(0, 6);
		expect(look({ up: 15 }).right).toBeCloseTo(0, 6);
		expect(look({ up: 15 }).up).toBeCloseTo(-15, 6);
	});

	it('does not change when the head only rolls', () => {
		const rolled = look({ yaw: 20, up: 10, roll: 40 });
		const upright = look({ yaw: 20, up: 10 });
		expect(rolled.right).toBeCloseTo(upright.right, 6);
		expect(rolled.up).toBeCloseTo(upright.up, 6);
	});

	it.each([
		['flat', flat],
		['mild', mild],
		['strong', strong]
	])('points from between the eyes along the line of sight, %s', (_, camera) => {
		for (const pose of [
			{ yaw: 0, up: 0, roll: 0 },
			{ yaw: -18, up: 12, roll: 25 },
			{ yaw: 14, up: -9, roll: -50 }
		]) {
			const gaze = atViewer(neutral, pose, camera, size);
			expect(Math.hypot(gaze.right, gaze.up)).toBeLessThan(29);
			const out = sub(pupilsAt(neutral, gaze).pupil, nearEye);
			const middle: Vec3 = [0, eyeY, eyeZ];
			const further: Vec3 = [out[0], eyeY + out[1], eyeZ + out[2]];
			const [a, b] = [middle, further].map((at) => project(at, pose, camera, size, 1));
			expect(b![0]).toBeCloseTo(a![0], 6);
			expect(b![1]).toBeCloseTo(a![1], 6);
		}
	});

	it('looks up into a lens, because the eyes are below its middle', () => {
		expect(look({}, strong).up).toBeGreaterThan(2);
	});

	it('stops at 30° when the head turns further, also from behind', () => {
		expect(look({ yaw: 70 }).right).toBeCloseTo(-30, 6);
		expect(look({ up: -80 }).up).toBeCloseTo(30, 6);
		for (const yaw of [120, 180, -180]) {
			const { right, up } = look({ yaw }, strong);
			expect(Math.hypot(right, up)).toBeCloseTo(30, 6);
		}
	});
});

describe('the view with aimed eyes', () => {
	const { free } = resolveHead(NEUTRAL);
	const places = (gaze: Gaze, view = free) =>
		Object.fromEntries(aimed(view, gaze).points.map(({ id, at }) => [id, at]));

	it('is the same view while the eyes look straight ahead', () => {
		expect(places(STRAIGHT)).toEqual(Object.fromEntries(free.points.map((p) => [p.id, p.at])));
	});

	it('moves the two pupils and no other mark', () => {
		const gaze = { right: 20, up: 0 };
		expect(places(gaze)).toEqual({ ...places(STRAIGHT), ...pupilsAt(neutral, gaze) });
	});

	it('leaves out a pupil that a lid covers', () => {
		expect(places({ right: 0, up: -30 })).not.toHaveProperty('pupil');
		expect(places({ right: 0, up: -30 })).not.toHaveProperty('far-pupil');
		const wideOpen = resolveHead({ ...NEUTRAL, eyeOpening: 0.25 }).free;
		expect(places({ right: 0, up: 15 }, wideOpen)).toHaveProperty('pupil');
	});

	it('shows in the Free view, on every Step of the Neck Lesson and on the last one of the others only', () => {
		expect(showsGaze(undefined, undefined)).toBe(true);
		for (const lesson of lessons)
			expect(lesson.steps.map((step) => showsGaze(step, lesson))).toEqual(
				lesson.steps.map((_, i) => lesson.id === 'neck' || i === lesson.steps.length - 1)
			);
	});
});
