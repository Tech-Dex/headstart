import { describe, expect, it } from 'vitest';
import { resolveHead } from '#lib/guides/head/model.ts';
import { framesOf, LINED_UP } from '#lib/guides/head/bend.ts';
import { bodyFieldOf } from '#lib/guides/head/form/neck.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { COVERED_LABELS, exceptedAt, HIDDEN_LINES } from '#lib/guides/head/exceptions.ts';
import { hiddenLines, pick } from '#lib/guides/head/pick.ts';
import {
	facingSide,
	paperLines,
	placed,
	project,
	type Camera
} from '#lib/guides/head/projection.ts';
import { mix, sub } from '#lib/guides/head/spec-helpers.ts';
import { view, type Line, type Vec3 } from '#lib/guides/lesson.ts';
import { addressesOf } from '#lib/guides/route.ts';

const size = { width: 800, height: 600 };
const pose = { yaw: 35, up: -12, roll: 0 };
const flat: Camera = { kind: 'orthographic' };
const strong: Camera = { kind: 'perspective', fov: 50 };
const step = (slug: string) =>
	resolveHead(NEUTRAL)
		.lessons.find(({ id }) => id === 'construction')!
		.steps.find((s) => s.slug === slug)!;

const curve = (id: string, points: Vec3[]): Line => ({
	id,
	label: id,
	colour: '--line-ink',
	kind: 'curve',
	why: '',
	points
});
const across = (y: number, side: 1 | -1): Vec3[] =>
	Array.from({ length: 21 }, (_, i) => {
		const x = -0.5 + i / 20;
		return [x, y, side * Math.sqrt(1 - x ** 2 - y ** 2)];
	});
const seen = (lines: Line[]) =>
	view(Object.fromEntries(lines.map(({ id }) => [id, 'normal'])), 'ball', {
		values: NEUTRAL,
		lines,
		points: [],
		families: [],
		numbers: []
	});

it.each([
	['flat', flat],
	['strong', strong]
])('finds the outline of the ball at its edge only, %s', (_, camera) => {
	const { lines, families } = resolveHead(NEUTRAL).records;
	const sheet = view({ outline: 'bold', circle: 'faint' }, 'ball', {
		values: NEUTRAL,
		lines,
		points: [],
		families,
		numbers: []
	});
	const { centre, radius } = paperLines(pose, camera, size, 1).circle;
	for (const [out, found] of [
		[radius - 4, 'outline'],
		[radius + 4, 'outline'],
		[radius - 14, undefined],
		[radius + 14, undefined]
	] as const)
		expect(pick([centre[0] + out, centre[1]], sheet, pose, camera, size, 1)).toBe(found);
});

describe.each([
	['flat', flat],
	['strong', strong]
])('pick, %s', (_, camera) => {
	const at = (point: Vec3, turned = pose) => project(point, turned, camera, size, 1);
	const front = { yaw: 0, up: 0, roll: 0 };

	it('takes the line in front of the form over a nearer line behind it', () => {
		const lines = [curve('behind', across(0, -1)), curve('front', across(0.01, 1))];
		const [x, y] = at([0, 0, -1], front);
		expect(pick([x, y], seen(lines), front, camera, size, 1)).toBe('front');
		expect(pick([x, y], seen(lines.slice(0, 1)), front, camera, size, 1)).toBe('behind');
	});

	it('takes a Paper line over a line behind the form', () => {
		const level = resolveHead(NEUTRAL).records.lines.find(({ id }) => id === 'cross-level')!;
		const lines = [curve('behind', across(0, -1)), level];
		const [x, y] = at([0.3, 0, -0.9], front);
		expect(pick([x, y], seen(lines), front, camera, size, 1)).toBe('cross-level');
	});

	it('finds a line inside the form under a Paper line that covers it', () => {
		const point = at([0.5, 0, 0]);
		expect(pick(point, step('centre-line'), pose, camera, size, 1)).toBe('ear-to-ear-axis');
	});

	it.each([35, -35])('finds the chord on the side it is drawn at yaw %i', (yaw) => {
		const turned = { ...pose, yaw };
		const on = at([0.6 * facingSide(turned), 0, 0.5], turned);
		expect(pick(on, step('ear-to-ear-axis'), turned, camera, size, 1)).toBe('chord');
		const middle = at([0.6 * facingSide(turned), 0, 0], turned);
		expect(pick(middle, step('ear-to-ear-axis'), turned, camera, size, 1)).toBe('chord-middle');
	});

	it('takes a point over the lines that cross there', () => {
		const point = at([0, 0, 1]);
		expect(pick(point, step('centre-line'), pose, camera, size, 1)).toBe('face-point');
	});

	it('finds the circle and the cross on the paper', () => {
		const { circle, upright } = paperLines(pose, camera, size, 1);
		const [cx, cy] = circle.centre;
		const slant = circle.radius * Math.SQRT1_2;
		const found = (x: number, y: number, slug: string) =>
			pick([x, y], step(slug), pose, camera, size, 1);
		expect(found(cx + slant, cy + slant, 'centre-cross')).toBe('circle');
		expect(found(upright[1][0], cy - 0.5 * circle.radius, 'centre-cross')).toBe('cross-upright');
	});

	it.each([35, -60, 70, 150])('finds a tick and a gap beside the head at yaw %i', (yaw) => {
		const turned = { ...pose, yaw };
		const beside = (y: number, x: number) =>
			at(placed([x, y, 0], { beside: true }, turned), turned);
		const found = (p: readonly [number, number]) =>
			pick(p, step('levels'), turned, camera, size, 1);
		expect(found(beside(-0.661, 1.2))).toBe('tick-nose');
		expect(found(beside(-0.33, 1.26))).toBe('gap-nose');
	});

	it('sees a line on the flat side and not the ball that was cut away', () => {
		const near = facingSide(pose);
		expect(pick(at([near * 0.75, 0.4, 0]), step('side-slices'), pose, camera, size, 1)).toBe(
			near === 1 ? 'slice-up-down' : 'far-slice-up-down'
		);
	});

	it('finds nothing on empty paper, on the bare form or on a plane', () => {
		const empty = (x: number, y: number, slug: string) =>
			pick([x, y], step(slug), pose, camera, size, 1);
		expect(empty(5, 5, 'centre-line')).toBeUndefined();
		const [x, y] = at([-0.1, 0.6, Math.sqrt(0.63)]);
		expect(empty(x, y, 'ear-to-ear-axis')).toBeUndefined();
	});
});

it('finds h and the radius in three parts on the paper', () => {
	const { h, thirds } = paperLines(pose, flat, size, 1);
	const along = ([a, b]: NonNullable<typeof h>, t: number) =>
		[a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] as const;
	expect(pick(along(h!, 0.5), step('slice-short-axis'), pose, flat, size, 1)).toBe('h');
	expect(pick(along(thirds!, 0.8), step('slice-long-axis'), pose, flat, size, 1)).toBe(
		'radius-thirds'
	);
});

it('finds an end dot over the circle and the curve that cross there', () => {
	const [cx, cy] = [size.width / 2, size.height / 2];
	const { radius } = paperLines(pose, flat, size, 1).circle;
	expect(pick([cx - radius, cy], step('brow-line'), pose, flat, size, 1)).toBe('brow-ends');
});

it('prefers the new line where two Paper lines lie on each other', () => {
	const [cx, cy] = [size.width / 2, size.height / 2];
	expect(pick([cx - 150, cy], step('brow-line'), pose, flat, size, 1)).toBe('brow-major');
});

describe('hidden lines', () => {
	const { lessons } = resolveHead(NEUTRAL);
	const steps = lessons.flatMap(({ id, steps }) =>
		steps.map((step) => ({ address: `${id}/${step.slug}`, step }))
	);

	it.each(steps)('$address hides no bold line but its exceptions', ({ address, step }) => {
		expect(hiddenLines(step, pose, flat, size, 1).sort()).toEqual(
			exceptedAt(HIDDEN_LINES, address)
		);
	});

	it('names only real Steps in the exceptions', () => {
		const named = [...HIDDEN_LINES, ...COVERED_LABELS].flatMap(({ at }) => Object.keys(at));
		expect(addressesOf(lessons)).toEqual(expect.arrayContaining(named));
	});

	it('finds a bold line behind the form and not a normal one', () => {
		const lines = [curve('behind', across(0, -1)), curve('front', across(0.01, 1))];
		const bold = { ...seen(lines), show: { behind: 'bold', front: 'bold' } as const };
		expect(hiddenLines(bold, { yaw: 0, up: 0, roll: 0 }, flat, size, 1)).toEqual(['behind']);
		expect(hiddenLines(seen(lines), { yaw: 0, up: 0, roll: 0 }, flat, size, 1)).toEqual([]);
	});

	it('leaves out a line that has no length in this pose', () => {
		const at: Vec3 = [0, 0, -1];
		const bold = { ...seen([curve('arc', [at, at])]), show: { arc: 'bold' } as const };
		expect(hiddenLines(bold, { yaw: 0, up: 0, roll: 0 }, flat, size, 1)).toEqual([]);
	});
});

it('leaves out a line on the far side of the body, also while that is the near side of the head', () => {
	const pose = { yaw: 30, up: 0, roll: 0 };
	const ofBody = (id: string, side: 1 | -1) => {
		const { toHead } = framesOf({ turn: 60, lean: 0, nod: 0 });
		const [middle, out] = [toHead([0, 0, 0]), toHead([side, 0, 0])];
		const points = [toHead([side, 3, 0]), toHead([side, 3.4, 0])];
		return { ...curve(id, points), outward: sub(out, middle) };
	};
	const lines = [ofBody('right', 1), ofBody('left', -1)];
	const found = (nearOnly: readonly string[]) =>
		lines.map(({ points }) =>
			pick(
				project(mix(points![0]!, points![1]!, 0.5), pose, flat, size, 0.5),
				{ ...seen(lines), nearOnly },
				pose,
				flat,
				size,
				0.5
			)
		);
	expect(found([])).toEqual(['right', 'left']);
	// the head shows its left side at this yaw, and the body its right side
	expect(found(['right', 'left'])).toEqual(['right', undefined]);
});

describe.each([
	['flat', flat],
	['strong', strong]
])('with the neck on, %s', (_, camera) => {
	const body = bodyFieldOf(NEUTRAL, LINED_UP);
	const front = { yaw: 0, up: 0, roll: 0 };
	const zoom = 0.5;
	const across = (id: string, y: number, z: number) =>
		curve(id, [
			[-0.4, y, z],
			[0.4, y, z]
		]);

	it.each([
		['neck', -1.6],
		['torso', -2.9]
	])('a line behind the %s is hidden, and one in front of it is found first', (_, y) => {
		const lines = [across('behind', y, -1.6), across('front', y, 1.3)];
		const at = project([0, y, -1.6], front, camera, size, zoom);
		const sheet = { ...seen(lines), show: { behind: 'bold', front: 'bold' } as const };
		expect(hiddenLines(sheet, front, camera, size, zoom)).toEqual([]);
		expect(hiddenLines(sheet, front, camera, size, zoom, body)).toEqual(['behind']);

		// both on one place of the screen, and the one behind leads
		const under = curve(
			'front',
			[
				[-0.4, y, 1.3],
				[0.4, y, 1.3]
			].map(([x, y, z]) => {
				const deep = camera.kind === 'perspective' ? (3.194 - 1.3) / (3.194 + 1.6) : 1;
				return [x! * deep, y! * deep, z!] as const;
			})
		);
		const both = {
			...seen([lines[0]!, under]),
			show: { behind: 'bold', front: 'faint' } as const
		};
		expect(pick(at, both, front, camera, size, zoom)).toBe('behind');
		expect(pick(at, both, front, camera, size, zoom, body)).toBe('front');
	});

	it('finds the outline round the shoulder, and not where the neck meets the head', () => {
		const { lines, families } = resolveHead(NEUTRAL).records;
		const sheet = view({ outline: 'bold' }, 'ears', {
			values: NEUTRAL,
			lines,
			points: [],
			families,
			numbers: []
		});
		const found = (point: Vec3, body?: Parameters<typeof pick>[6]) =>
			pick(project(point, front, camera, size, zoom), sheet, front, camera, size, zoom, body);
		const underChin = Array.from({ length: 40 }, (_, i): Vec3 => [0, -1.1 - i / 100, 0.7]);
		const edge = underChin.filter((point) => found(point) === 'outline');
		expect(edge.length).toBeGreaterThan(3);
		expect(edge.filter((point) => found(point, body))).toEqual([]);
		const row = Array.from({ length: 40 }, (_, i): Vec3 => [1.5 + i / 20, -2.9, -0.35]);
		expect(row.some((point) => found(point))).toBe(false);
		expect(row.some((point) => found(point, body) === 'outline')).toBe(true);
	});
});
