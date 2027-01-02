import { resolveObjectURL } from 'node:buffer';
import { describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { NEUTRAL, STARTING_POINTS, type ShapePart } from '#lib/guides/head/shape.ts';
import { project, type Pose } from '#lib/guides/head/projection.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { MAX_SHIFT } from '#lib/guides/head/framing.ts';
import { HeadSettings, type Tab } from './head.svelte.ts';
import { ImageStore } from './image-store.svelte.ts';

function memoryBackend() {
	const items = new Map<string, string>();
	const storage = {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value)
	};
	return { storage, target: new EventTarget(), items };
}

function savedAs(values: object) {
	const backend = memoryBackend();
	backend.storage.setItem('headstart:v2:head', JSON.stringify(values));
	return backend;
}

describe('HeadSettings defaults', () => {
	it('give a three-quarter view with no lens', () => {
		const settings = new HeadSettings(memoryBackend());
		expect(Math.abs(settings.pose.yaw)).toBeGreaterThanOrEqual(25);
		expect(Math.abs(settings.pose.yaw)).toBeLessThanOrEqual(50);
		expect(settings.pose.roll).toBe(0);
		expect(settings.camera).toEqual({ kind: 'orthographic' });
		expect(settings.view.zoom).toBe(1);
	});
});

describe('HeadSettings rotate', () => {
	it('turns the head by the drag and keeps the pose for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		const { yaw, up } = settings.pose;
		settings.rotate(20, -5);
		expect(settings.pose).toEqual({ yaw: yaw + 20, up: up - 5, roll: 0 });
		expect(new HeadSettings(backend).pose).toEqual({ yaw: yaw + 20, up: up - 5, roll: 0 });
	});

	it('stops at straight up and straight down', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.rotate(0, 500);
		expect(settings.pose.up).toBe(90);
		settings.rotate(0, -500);
		expect(settings.pose.up).toBe(-90);
	});

	it('keeps yaw within one turn', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.rotate(-settings.pose.yaw + 170, 0);
		settings.rotate(20, 0);
		expect(settings.pose.yaw).toBe(-170);
	});
});

describe('HeadSettings view', () => {
	it('sets one value, keeps the others, and saves them', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		settings.adjust({ roll: 15 });
		settings.adjust({ zoom: 2 });
		expect(new HeadSettings(backend).view).toEqual({
			...new HeadSettings(memoryBackend()).view,
			roll: 15,
			zoom: 2
		});
	});

	it('switches to an orthographic camera at the flat end of the lens', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.adjust({ lens: 0 });
		expect(settings.camera).toEqual({ kind: 'orthographic' });
		settings.adjust({ lens: 1 });
		expect(settings.camera).toEqual({ kind: 'perspective', fov: 1 });
	});

	it('tells which values differ from their default and resets one or all', () => {
		const settings = new HeadSettings(memoryBackend());
		const start = settings.view;
		expect(settings.viewChanged).toBe(false);
		settings.adjust({ yaw: -90, lens: 50 });
		expect(settings.changed('yaw')).toBe(true);
		expect(settings.changed('zoom')).toBe(false);
		expect(settings.viewChanged).toBe(true);
		settings.reset('yaw');
		expect(settings.view).toEqual({ ...start, lens: 50 });
		settings.resetView();
		expect(settings.view).toEqual(start);
	});

	it('goes back to the stored view, also after a reload and a reset', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.stored).toBeNull();
		settings.adjust({ yaw: -60, lens: 28, zoom: 1.5 });
		settings.storeView();
		const liked = settings.view;
		settings.rotate(33, 10);
		settings.resetView();

		const later = new HeadSettings(backend);
		later.restoreView();
		expect(later.view).toEqual(liked);
		later.rotate(5, 0);
		later.restoreView();
		expect(later.view).toEqual(liked);
	});

	it('stays as it is when no view is stored', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.adjust({ yaw: 10 });
		settings.restoreView();
		expect(settings.view.yaw).toBe(10);
	});
});

describe('HeadSettings move', () => {
	it('moves the picture, never the head, the lens or the zoom, and keeps the place for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		settings.adjust({ yaw: -60, up: 20, roll: 15, lens: 28, zoom: 3 });
		const before = settings.view;
		settings.move(0.5, -0.25);
		settings.move(0.25, 0);
		expect(settings.shift).toEqual({ right: 0.75, up: -0.25 });
		expect(settings.view).toEqual({ ...before, shiftRight: 0.75, shiftUp: -0.25 });
		expect(new HeadSettings(backend).view).toEqual(settings.view);
	});

	it('stops before the head leaves the Stage, and comes back at once', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.move(50, 0);
		expect(settings.shift.right).toBeCloseTo(1.25);
		settings.move(-0.25, 0);
		expect(settings.shift.right).toBeCloseTo(1);
		settings.move(30, -40);
		expect(Math.hypot(settings.shift.right, settings.shift.up)).toBeCloseTo(1.25);
	});

	it('goes further while the whole figure is on the Stage', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.bodyShown = true;
		settings.move(0, 50);
		expect(settings.shift.up).toBeCloseTo(MAX_SHIFT.figure);
	});

	it('comes back in when the neck goes off, and is where the learner left it when the neck is on again', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		settings.bodyShown = true;
		settings.adjust({ zoom: 2 });
		settings.move(1.2, 1.6);
		const left = settings.shift;
		settings.bodyShown = false;
		expect(settings.shift.right).toBeCloseTo(0.75);
		expect(settings.shift.up).toBeCloseTo(1);
		expect(settings.view).toMatchObject({ zoom: 2, shiftRight: settings.shift.right });
		settings.bodyShown = true;
		expect(settings.shift).toEqual(left);

		settings.bodyShown = false;
		settings.move(-0.75, 0);
		expect(settings.shift.right).toBeCloseTo(0);
		expect(settings.shift.up).toBeCloseTo(1);
		expect(new HeadSettings(backend).view.zoom).toBe(2);
	});

	it('goes back to the middle with Reset view', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.move(0.5, 0.5);
		expect(settings.viewChanged).toBe(true);
		settings.resetView();
		expect(settings.shift).toEqual({ right: 0, up: 0 });
		expect(settings.viewChanged).toBe(false);
	});

	it('goes back to the middle alone with Centre', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.adjust({ yaw: -60, lens: 28, zoom: 3 });
		const before = settings.view;
		expect(settings.moved).toBe(false);
		settings.move(0, 0.5);
		expect(settings.moved).toBe(true);
		settings.centre();
		expect(settings.moved).toBe(false);
		expect(settings.view).toEqual(before);
	});

	it('is part of the stored view', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.move(0.5, -0.5);
		settings.storeView();
		settings.resetView();
		settings.restoreView();
		expect(settings.shift).toEqual({ right: 0.5, up: -0.5 });
	});

	it('is in the middle for a view and a stored view saved before it existed', () => {
		const backend = memoryBackend();
		const old = { yaw: 10, up: 0, roll: 0, lens: 28, zoom: 2 };
		const rest = { chords: 'wrap', box: false, layers: {} };
		backend.items.set('headstart:v2:head', JSON.stringify({ ...old, stored: old, ...rest }));
		const settings = new HeadSettings(backend);
		expect(settings.view).toEqual({ ...old, shiftRight: 0, shiftUp: 0 });
		settings.reset('yaw');
		settings.reset('up');
		settings.reset('lens');
		settings.reset('zoom');
		expect(settings.viewChanged).toBe(false);
		settings.move(0.5, 0.5);
		settings.restoreView();
		expect(settings.view).toEqual({ ...old, shiftRight: 0, shiftUp: 0 });
	});
});

describe('HeadSettings Lock head', () => {
	it('keeps the angle through sliders, their arrows, drags and keys, until it is unlocked', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.adjust({ yaw: -60, up: 20, roll: 15 });
		const pose = settings.pose;
		expect(settings.canTurn).toBe(true);
		settings.headLocked = true;
		expect(settings.canTurn).toBe(false);
		settings.adjust({ yaw: 5, up: 5, roll: 5 });
		settings.rotate(30, 10);
		settings.reset('yaw');
		settings.reset('up');
		settings.reset('roll');
		expect(settings.pose).toEqual(pose);
		settings.headLocked = false;
		settings.rotate(30, 10);
		expect(settings.pose).toEqual({ yaw: -30, up: 30, roll: 15 });
	});

	it('leaves lens, zoom and the place of the picture free', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.headLocked = true;
		settings.adjust({ lens: 28, zoom: 2 });
		settings.move(0.5, 0.25);
		expect(settings.view).toMatchObject({ lens: 28, zoom: 2, shiftRight: 0.5, shiftUp: 0.25 });
	});

	it('lets both resets set lens, zoom and place, and never the angle', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.adjust({ yaw: 80, up: 30, roll: 10, lens: 28, zoom: 2 });
		settings.move(0.5, 0.25);
		settings.storeView();
		settings.adjust({ yaw: -60, up: 20, roll: 15 });
		const pose = settings.pose;
		settings.headLocked = true;
		settings.resetView();
		expect(settings.view).toEqual({ ...pose, lens: 0, zoom: 1, shiftRight: 0, shiftUp: 0 });
		settings.restoreView();
		expect(settings.view).toEqual({ ...pose, lens: 28, zoom: 2, shiftRight: 0.5, shiftUp: 0.25 });
	});

	it('leaves nothing to reset when only the locked angle is changed', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.adjust({ yaw: -60 });
		expect(settings.canResetView).toBe(true);
		settings.headLocked = true;
		expect(settings.viewChanged).toBe(true);
		expect(settings.canResetView).toBe(false);
		settings.adjust({ zoom: 2 });
		expect(settings.canResetView).toBe(true);
	});

	it('is off at first, stays on for the next visit, and no reset switches it off', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.headLocked).toBe(false);
		settings.headLocked = true;
		settings.resetView();
		expect(new HeadSettings(backend).headLocked).toBe(true);
	});
});

// where the ends of the three axes land on the Stage: two poses that look the same give the same places
const AXES: Vec3[] = [
	[1, 0, 0],
	[0, 1, 0],
	[0, 0, 1]
];
const seen = (pose: Pose) =>
	AXES.flatMap((axis) => project(axis, pose, { kind: 'orthographic' }, { width: 2, height: 2 }, 1));
const apart = (a: Pose, b: Pose) =>
	Math.max(...seen(a).map((place, i) => Math.abs(place - seen(b)[i]!)));
const expectStill = (now: Pose, before: Pose) => expect(apart(now, before)).toBeLessThan(1e-9);

const withBody = (pose: Partial<Pose> = {}, backend = memoryBackend()) => {
	const settings = new HeadSettings(backend);
	settings.bodyShown = true;
	settings.adjust({ yaw: 0, up: 0, roll: 0, ...pose });
	return settings;
};
// the body moves under the still head
const bend = (settings: HeadSettings, turn: number, lean: number, nod = 0) => {
	settings.headLocked = true;
	settings.bendTo({ turn, lean, nod });
	settings.headLocked = false;
};
const expectBend = (
	{ bend: { turn, lean, nod } }: HeadSettings,
	wanted: [turn: number, lean: number, nod?: number]
) => {
	expect(turn).toBeCloseTo(wanted[0], 9);
	expect(lean).toBeCloseTo(wanted[1], 9);
	expect(nod).toBeCloseTo(wanted[2] ?? 0, 9);
};

describe('HeadSettings head and body', () => {
	it('starts lined up, with Both', () => {
		const settings = withBody({ yaw: 35, up: -12, roll: 8 });
		expect(settings.moves).toBe('both');
		expect(settings.bend).toEqual({ turn: 0, lean: 0, nod: 0 });
		expectStill(settings.body, settings.pose);
	});

	it('Yaw, Up and Roll, and a drag with Both, turn head and body as one about the axes of the body', () => {
		for (const [turn, lean, nod] of [
			[20, 10, -30],
			[0, 0, 45],
			[-60, 0, -20]
		] as const) {
			const settings = withBody();
			settings.bendTo({ turn, lean, nod });
			expect(settings.figure).toEqual({ yaw: 0, up: 0, roll: 0 });
			settings.rotate(30, 15);
			settings.adjust({ roll: 12 });
			expect(settings.figure).toEqual({ yaw: 30, up: 15, roll: 12 });
			expectStill(settings.body, { yaw: 30, up: 15, roll: 12 });
			expectBend(settings, [turn, lean, nod]);
			settings.adjust({ yaw: 0, up: 0, roll: 0 });
			const other = withBody();
			other.bendTo({ turn, lean, nod });
			expectStill(settings.pose, other.pose);
		}
	});

	it('keeps Yaw and Roll while the figure goes over straight up, and after a drag of the head', () => {
		const settings = withBody({ yaw: 35, roll: 20 });
		settings.bendTo({ nod: -30, turn: 10 });
		settings.adjust({ up: 90 });
		settings.moves = 'head';
		settings.rotate(5, 5);
		settings.adjust({ up: 0 });
		expect(settings.figure).toEqual({ yaw: 35, up: 0, roll: 20 });
	});

	it('Turn, Nod and Lean move the head over a still body, also when Body is chosen for a drag', () => {
		for (const move of ['both', 'head', 'body'] as const) {
			const settings = withBody({ yaw: 35, up: 10, roll: 5 });
			settings.moves = move;
			const { body } = settings;
			settings.bendTo({ turn: 20 });
			settings.bendTo({ nod: -30 });
			settings.bendTo({ lean: 10 });
			expectStill(settings.body, body);
			expect(apart(settings.pose, body)).toBeGreaterThan(0.1);
			expect(settings.bend).toEqual({ turn: 20, nod: -30, lean: 10 });
			expect(settings.bendChanged('nod')).toBe(true);
			for (const name of ['turn', 'nod', 'lean'] as const) settings.bendTo({ [name]: 0 });
			expectStill(settings.pose, body);
			expect(settings.bendChanged('nod')).toBe(false);
		}
	});

	it('nods the face down below 0 and up above it', () => {
		const settings = withBody();
		settings.bendTo({ nod: -30 });
		expectStill(settings.pose, { yaw: 0, up: -30, roll: 0 });
		settings.bendTo({ nod: 30 });
		expectStill(settings.pose, { yaw: 0, up: 30, roll: 0 });
	});

	it('Head turns the head and leaves the body still', () => {
		const settings = withBody({ yaw: 35 });
		settings.moves = 'head';
		const body = settings.body;
		settings.rotate(20, 0);
		expectStill(settings.pose, { yaw: 55, up: 0, roll: 0 });
		expectStill(settings.body, body);
		expectBend(settings, [20, 0]);
		settings.rotate(0, -25);
		expectStill(settings.body, body);
		expectBend(settings, [20, 0, -25]);
	});

	it('Body turns the body the way of the drag and leaves the head still', () => {
		const settings = withBody({ yaw: 35, up: 20, roll: 5 });
		settings.moves = 'body';
		const head = settings.pose;
		settings.rotate(20, 0);
		expect(settings.pose).toEqual(head);
		expectStill(settings.body, { yaw: 55, up: 20, roll: 5 });
		expectBend(settings, [-20, 0]);
		settings.rotate(0, 15);
		expect(settings.pose).toEqual(head);
		expectBend(settings, [-20, 0, -15]);
	});

	it.each([
		['the front', 0, { yaw: 0, up: 0, roll: 30 }],
		['the side', 90, { yaw: 90, up: -30, roll: 0 }],
		['the back', 180, { yaw: 180, up: 0, roll: -30 }]
	])('the head leans to the shoulder of the body, seen from %s', (_, yaw, head) => {
		const settings = withBody({ yaw });
		settings.bendTo({ lean: 30 });
		expectStill(settings.pose, head);
		expectStill(settings.body, { yaw, up: 0, roll: 0 });
	});
});

describe('HeadSettings in the Rail, with a body', () => {
	it('Turn, Nod and Lean go as far as the neck does, and Nod less far on a turned and leaned head', () => {
		const settings = withBody();
		const ends = () =>
			(['turn', 'nod', 'lean'] as const).map((name) => {
				const { min, max } = settings.bendRange(name);
				return [min, max];
			});
		expect(ends()).toEqual([
			[-60, 60],
			[-45, 45],
			[-30, 30]
		]);
		for (const [turn, lean, most] of [
			[30, 0, 38],
			[60, 0, 20],
			[-60, 0, 20],
			[0, 30, 15],
			[60, 30, 10],
			[60, -30, 10]
		] as const) {
			settings.bendTo({ turn, lean, nod: -45 });
			expect(ends()[1]).toEqual([-most, most]);
			expect(settings.bend.nod).toBe(-most);
		}
		settings.bendTo({ turn: 100, lean: -80, nod: 90 });
		expect(settings.bend).toEqual({ turn: 60, lean: -30, nod: 10 });
	});

	it('the Pose tab shows a dot for a changed body only while it is on the Stage', () => {
		const changes: ((settings: HeadSettings) => void)[] = [
			(settings) => bend(settings, 10, 0),
			(settings) => bend(settings, 0, 5),
			(settings) => (settings.moves = 'head'),
			(settings) => (settings.bodyLocked = true)
		];
		for (const change of changes) {
			const settings = new HeadSettings(memoryBackend());
			settings.bodyShown = true;
			expect(settings.poseChanged).toBe(false);
			change(settings);
			expect(settings.poseChanged).toBe(true);
			settings.bodyShown = false;
			expect(settings.poseChanged).toBe(false);
		}
	});

	it('the pose of the head leaves no dot on Yaw, Up and Roll', () => {
		const settings = withBody({ yaw: 35, up: -12 });
		settings.bendTo({ turn: 40, nod: -20, lean: 7 });
		expect(['yaw', 'up', 'roll'].filter((name) => settings.changed(name as 'yaw'))).toEqual([]);
		expect(settings.canResetView).toBe(false);
		expect(settings.poseChanged).toBe(true);
	});

	it('a turn of the whole figure does not announce a new turn or lean', () => {
		const settings = withBody();
		bend(settings, 20, 10);
		const { bend: before } = settings;
		settings.rotate(10, 5);
		expect(settings.bend).toBe(before);
	});
});

describe('HeadSettings limits between head and body', () => {
	it.each(['head', 'body'] as const)('at 60° of turn the %s pulls the other along', (move) => {
		const settings = withBody();
		settings.moves = move;
		const [moved, other] =
			move === 'head'
				? [() => settings.pose, () => settings.body]
				: [() => settings.body, () => settings.pose];
		settings.rotate(50, 0);
		expectStill(other(), { yaw: 0, up: 0, roll: 0 });
		settings.rotate(50, 0);
		expectStill(moved(), { yaw: 100, up: 0, roll: 0 });
		expectStill(other(), { yaw: 40, up: 0, roll: 0 });
		settings.rotate(-10, 0);
		expectStill(other(), { yaw: 40, up: 0, roll: 0 });
	});

	it.each([
		['head', 60, 15],
		['head', -60, -15],
		['body', 60, 15],
		['body', -60, -15]
	] as const)('at 45° of nod a drag of the %s by %i° pulls the other along', (move, by, pulled) => {
		const settings = withBody();
		settings.moves = move;
		settings.rotate(0, by);
		const [moved, other] =
			move === 'head' ? [settings.pose, settings.body] : [settings.body, settings.pose];
		expectStill(moved, { yaw: 0, up: by, roll: 0 });
		expectStill(other, { yaw: 0, up: pulled, roll: 0 });
	});

	it.each(['head', 'body'] as const)(
		'keeps the other part still when a sideways drag of the %s leaves less room for the nod',
		(move) => {
			const settings = withBody();
			settings.bendTo({ lean: 30, nod: -45 });
			settings.moves = move;
			const other = () => (move === 'head' ? settings.body : settings.pose);
			const before = other();
			settings.rotate(move === 'head' ? 60 : -60, 0);
			expectStill(other(), before);
			expectBend(settings, [60, 30, -10]);
		}
	);

	it('never pulls the other part over on its back', () => {
		for (const move of ['head', 'body'] as const)
			for (const way of [1, -1]) {
				const settings = withBody();
				settings.moves = move;
				for (let step = 0; step < 60; step++) settings.rotate(0, 5 * way);
				const other = move === 'head' ? settings.body : settings.pose;
				expect(Math.abs(other.up)).toBeLessThanOrEqual(90);
				expect(Math.abs(other.roll)).toBeLessThan(1);
				expect(Math.abs(settings.bend.nod)).toBeCloseTo(45, 9);
			}
	});

	it('stops at the limit when the other part is locked', () => {
		const head = withBody({ yaw: 35 });
		head.bodyLocked = true;
		const body = head.body;
		head.rotate(0, -100);
		expectStill(head.body, body);
		expectBend(head, [0, 0, -45]);
		head.rotate(100, 100);
		expectStill(head.body, body);
		expectBend(head, [60, 0, 20]);

		const settings = withBody({ yaw: 35 });
		settings.headLocked = true;
		const pose = settings.pose;
		settings.rotate(100, 100);
		expect(settings.pose).toEqual(pose);
		expectBend(settings, [-60, 0, -20]);
	});
});

describe('HeadSettings locks with a body', () => {
	it('one lock gives the drag and Turn, Nod and Lean to the free part, and holds the whole figure', () => {
		const settings = withBody();
		settings.headLocked = true;
		expect(settings.moves).toBe('body');
		expect([settings.canTurn, settings.figureHeld]).toEqual([true, true]);
		const { pose } = settings;
		settings.bendTo({ turn: 20, nod: -10 });
		settings.adjust({ yaw: 50, up: 30 });
		expect(settings.pose).toEqual(pose);
		expectBend(settings, [20, 0, -10]);
		settings.straighten();
		settings.headLocked = false;
		settings.bodyLocked = true;
		expect(settings.moves).toBe('head');
		expect([settings.canTurn, settings.figureHeld]).toEqual([true, true]);
		const body = settings.body;
		settings.rotate(10, 40);
		settings.adjust({ up: 30 });
		expectStill(settings.body, body);
		expectBend(settings, [10, 0, 40]);
	});

	it('both locks stop every angle, and no lens, zoom or place', () => {
		const settings = withBody({ yaw: 35 });
		bend(settings, 20, 10);
		settings.headLocked = settings.bodyLocked = true;
		const { pose, bend: held } = settings;
		expect([settings.canTurn, settings.figureHeld]).toEqual([false, true]);
		settings.rotate(10, 10);
		settings.bendTo({ nod: 10 });
		settings.adjust({ yaw: 1, up: 1, roll: 1, lens: 28, zoom: 2 });
		settings.resetView();
		expect(settings.pose).toEqual(pose);
		expect(settings.bend).toEqual(held);
		settings.move(0.5, 0);
		expect(settings.view).toMatchObject({ lens: 0, zoom: 1, shiftRight: 0.5 });
	});

	it.each(['headLocked', 'bodyLocked'] as const)(
		'%s keeps every angle through both resets',
		(lock) => {
			const settings = withBody({ yaw: 170 });
			settings.storeView();
			settings.adjust({ yaw: -90, up: 20, roll: 10, lens: 28 });
			settings.bendTo({ turn: 20, lean: 10, nod: -15 });
			settings[lock] = true;
			const { pose, bend: held } = settings;
			settings.resetView();
			expect(settings.view.lens).toBe(0);
			settings.restoreView();
			expect(settings.pose).toEqual(pose);
			expect(settings.bend).toEqual(held);
		}
	);

	it('a hidden body plays no part, and its lock does not act', () => {
		const settings = withBody({ yaw: 35 });
		bend(settings, 20, 10);
		settings.moves = 'head';
		settings.bodyLocked = true;
		const pose = settings.pose;
		settings.bodyShown = false;
		expect(settings.pose).toEqual(pose);
		expect(settings.moves).toBe('both');
		expect(settings.canTurn).toBe(true);
		settings.rotate(100, 10);
		expect(settings.pose).toEqual({ yaw: 135, up: 10, roll: 0 });
		settings.bodyShown = true;
		expect(settings.pose).toEqual({ yaw: 135, up: 10, roll: 0 });
		expect(settings.bend).toEqual({ turn: 20, lean: 10, nod: 0 });
	});
});

describe('HeadSettings resets with a body', () => {
	const DEFAULT = { yaw: 35, up: -12, roll: 0 };

	it('Reset view brings the figure back and keeps the pose of the head on the body', () => {
		for (const move of ['both', 'head', 'body'] as const) {
			const settings = withBody({ yaw: -50, up: 30 });
			settings.bendTo({ turn: 20, lean: 10, nod: -30 });
			settings.moves = move;
			settings.resetView();
			expect(settings.figure).toEqual(DEFAULT);
			expect(settings.bend).toEqual({ turn: 20, lean: 10, nod: -30 });
		}
	});

	it('Back to stored view brings the head and the body back as they were stored', () => {
		const backend = memoryBackend();
		const settings = withBody({ yaw: 10, up: 5 }, backend);
		bend(settings, 20, -10, -30);
		settings.storeView();
		const { pose, body } = settings;
		settings.adjust({ yaw: 150, up: -30 });
		bend(settings, -45, 0);
		const later = new HeadSettings(backend);
		later.bodyShown = true;
		later.restoreView();
		expect(later.pose).toEqual(pose);
		expectBend(later, [20, -10, -30]);
		expectStill(later.body, body);
	});

	it('Back to stored view turns the figure as one when the view was stored without a body', () => {
		const settings = withBody({ yaw: 10 });
		settings.bodyShown = false;
		settings.storeView();
		settings.bodyShown = true;
		settings.adjust({ yaw: 100 });
		bend(settings, 20, 10);
		settings.restoreView();
		expect(settings.figure).toEqual({ yaw: 10, up: 0, roll: 0 });
		expectBend(settings, [20, 10]);
	});

	it('Back to stored view takes a hidden body along', () => {
		const settings = withBody({ yaw: 10 });
		settings.storeView();
		bend(settings, 20, 10);
		settings.bodyShown = false;
		settings.adjust({ yaw: 100 });
		settings.restoreView();
		settings.bodyShown = true;
		expect(settings.pose).toEqual({ yaw: 10, up: 0, roll: 0 });
		expect(settings.bend).toEqual({ turn: 20, lean: 10, nod: 0 });
	});
});

describe('HeadSettings Straight', () => {
	it.each(['head', 'body'] as const)('with %s lines the body up under a still head', (move) => {
		const settings = withBody({ yaw: 35, up: -12, roll: 8 });
		bend(settings, 40, -20);
		settings.moves = move;
		const { pose } = settings;
		settings.straighten();
		expect(settings.pose).toEqual(pose);
		expect(settings.bend).toEqual({ turn: 0, lean: 0, nod: 0 });
		expectStill(settings.body, pose);
	});

	it('works on a locked head, and does nothing to a locked body', () => {
		const settings = withBody({ yaw: 35 });
		bend(settings, 20, 10);
		settings.headLocked = settings.bodyLocked = true;
		settings.straighten();
		expectBend(settings, [20, 10]);
		settings.bodyLocked = false;
		settings.straighten();
		expect(settings.bend).toEqual({ turn: 0, lean: 0, nod: 0 });
		expect(settings.pose).toEqual({ yaw: 35, up: 0, roll: 0 });
	});
});

describe('HeadSettings where the body faces', () => {
	it.each([
		['left', 45, -45],
		['right', -45, 45]
	] as const)(
		'%s turns the body 45° against the head and keeps its lean',
		(way, turn, yawOfBody) => {
			const settings = withBody({ yaw: 0 });
			settings.faceBody(way);
			expect(settings.bend).toEqual({ turn, lean: 0, nod: 0 });
			expect(settings.body.yaw).toBeCloseTo(yawOfBody, 9);
			expect(settings.bodyFaces).toBe(way);
			bend(settings, 20, 10);
			const { pose } = settings;
			settings.faceBody(way);
			expect(settings.pose).toEqual(pose);
			expectBend(settings, [turn, 10]);
			expect(settings.bodyFaces).toBe(way);
		}
	);

	it('straight sets the turn and the lean to zero', () => {
		const settings = withBody({ yaw: 35 });
		expect(settings.bodyFaces).toBe('straight');
		bend(settings, 45, 10);
		settings.faceBody('straight');
		expect(settings.bend).toEqual({ turn: 0, lean: 0, nod: 0 });
		expect(settings.pose).toEqual({ yaw: 35, up: 0, roll: 0 });
		expect(settings.bodyFaces).toBe('straight');
	});

	it.each([
		[20, 0, 0],
		[0, 10, 0],
		[0, 0, -10]
	])('is none of the three at turn %i, lean %i and nod %i', (turn, lean, nod) => {
		const settings = withBody();
		bend(settings, turn, lean, nod);
		expect(settings.bodyFaces).toBeUndefined();
	});

	it('does not change while the body is locked', () => {
		const settings = withBody();
		settings.faceBody('left');
		settings.bodyLocked = true;
		settings.faceBody('right');
		settings.faceBody('straight');
		expect(settings.bodyFaces).toBe('left');
	});
});

describe('HeadSettings stored body position', () => {
	it('brings the turn, lean and nod of the body back without moving the head', () => {
		const settings = withBody({ yaw: 35 });
		expect(settings.storedBody).toBeUndefined();
		settings.restoreBody();
		expect(settings.bend).toEqual({ turn: 0, lean: 0, nod: 0 });
		bend(settings, 40, -20, 15);
		settings.storeBody();
		settings.straighten();
		settings.adjust({ yaw: -100, up: 30, roll: 5 });
		settings.restoreBody();
		expect(settings.pose).toEqual({ yaw: -100, up: 30, roll: 5 });
		expectBend(settings, [40, -20, 15]);
	});

	it('does not move a locked body, which can still be stored', () => {
		const settings = withBody();
		bend(settings, 20, 10);
		settings.storeBody();
		bend(settings, -30, 0);
		settings.bodyLocked = true;
		settings.restoreBody();
		expectBend(settings, [-30, 0]);
		settings.storeBody();
		settings.bodyLocked = false;
		settings.straighten();
		settings.restoreBody();
		expectBend(settings, [-30, 0]);
	});

	it('is kept for the next visit, apart from the stored view', () => {
		const backend = memoryBackend();
		const settings = withBody({ yaw: 35 }, backend);
		settings.storeView();
		bend(settings, 40, -20);
		settings.storeBody();
		settings.straighten();
		const later = new HeadSettings(backend);
		later.bodyShown = true;
		expect(later.stored).toMatchObject({ yaw: 35, up: 0, roll: 0 });
		later.restoreBody();
		expectBend(later, [40, -20]);
		expect(later.pose).toEqual({ yaw: 35, up: 0, roll: 0 });
	});

	it('comes back within the limits from data that is out of them', () => {
		const settings = new HeadSettings(savedAs({ storedBody: { turn: 400, lean: 'far', nod: 0 } }));
		settings.bodyShown = true;
		settings.restoreBody();
		expect(settings.bend).toEqual({ turn: 60, lean: 0, nod: 0 });
	});

	it.each(['both', 'head', 'body'] as const)(
		'Reset view with %s leaves both stored positions, the shape and the locks alone',
		(move) => {
			const settings = withBody({ yaw: -50 });
			settings.reshape({ earLength: 0.05 });
			settings.storeView();
			bend(settings, 40, -20);
			settings.storeBody();
			settings.moves = move;
			const { stored, storedBody, shape } = settings;
			settings.resetView();
			expect(settings.stored).toEqual(stored);
			expect(settings.storedBody).toEqual(storedBody);
			expect(settings.shape).toEqual(shape);
			settings.headLocked = settings.bodyLocked = true;
			settings.resetView();
			expect([settings.headLocked, settings.bodyLocked]).toEqual([true, true]);
		}
	);
});

describe('HeadSettings near straight up and straight down', () => {
	it.each([90, 89.9999999, 89, 75, -75, -89, -89.9999999, -90])(
		'at %s° a lean, a turn and a nod of the head move it smoothly over a still body',
		(up) => {
			const settings = withBody({ yaw: 35, up, roll: 10 });
			const body = settings.body;
			for (const part of ['lean', 'turn', 'nod'] as const)
				for (let angle = 1; angle <= 15; angle++) {
					const before = settings.pose;
					settings.bendTo({ [part]: angle });
					// one degree moves the end of an axis by at most 0.0175 R, and R is under 0.6 here
					expect(apart(settings.pose, before)).toBeLessThan(0.0175);
					expect(apart(settings.pose, before)).toBeGreaterThan(0.001);
					expectStill(settings.body, body);
				}
			expectBend(settings, [15, 15, 15]);
		}
	);

	it('goes past straight up and comes back', () => {
		const settings = withBody({ up: 80 });
		const pose = settings.pose;
		settings.bendTo({ turn: 50, nod: 40, lean: 30 });
		settings.bendTo({ turn: 0, nod: 0, lean: 0 });
		expectStill(settings.pose, pose);
	});
});

describe('HeadSettings saved head and body', () => {
	it('keeps locks, Move, turn, lean and nod for the next visit', () => {
		const backend = memoryBackend();
		const settings = withBody({ yaw: 35 }, backend);
		settings.bendTo({ turn: 20, lean: -10, nod: -30 });
		settings.moves = 'head';
		settings.headLocked = settings.bodyLocked = true;
		const later = new HeadSettings(backend);
		later.bodyShown = true;
		expect([later.headLocked, later.bodyLocked]).toEqual([true, true]);
		expect(later.bend).toEqual({ turn: 20, lean: -10, nod: -30 });
		expect(later.figure).toEqual({ yaw: 35, up: 0, roll: 0 });
		later.headLocked = later.bodyLocked = false;
		expect(later.moves).toBe('head');
	});

	it('loads a view and a stored view saved before there was a body', () => {
		const backend = memoryBackend();
		const old = { yaw: 10, up: 5, roll: -20, lens: 28, zoom: 2 };
		const rest = { chords: 'wrap', box: false, layers: {} };
		backend.items.set('headstart:v2:head', JSON.stringify({ ...old, stored: old, ...rest }));
		const settings = new HeadSettings(backend);
		settings.bodyShown = true;
		expect(settings.view).toMatchObject(old);
		expect([settings.headLocked, settings.bodyLocked, settings.moves]).toEqual([
			false,
			false,
			'both'
		]);
		expect(settings.bend).toEqual({ turn: 0, lean: 0, nod: 0 });
		settings.resetView();
		settings.restoreView();
		expect(settings.view).toMatchObject(old);
	});

	it('loads a turn, a lean and stored positions saved before the head could nod', () => {
		const old = { yaw: 10, up: 5, roll: 0, turn: 20, lean: 10 };
		const settings = new HeadSettings(
			savedAs({ ...old, stored: old, storedBody: { turn: -20, lean: 5 } })
		);
		settings.bodyShown = true;
		expect(settings.pose).toEqual({ yaw: 10, up: 5, roll: 0 });
		expect(settings.bend).toEqual({ turn: 20, lean: 10, nod: 0 });
		settings.restoreBody();
		expect(settings.bend).toEqual({ turn: -20, lean: 5, nod: 0 });
		settings.restoreView();
		expect(settings.bend).toEqual({ turn: 20, lean: 10, nod: 0 });
	});

	it('brings a saved turn and lean back within the limits', () => {
		const backend = memoryBackend();
		withBody({}, backend);
		const [[key, text]] = [...backend.items] as [[string, string]];
		backend.items.set(key, JSON.stringify({ ...JSON.parse(text), turn: 400, lean: 'far' }));
		expect(new HeadSettings(backend).bend).toEqual({ turn: 60, lean: 0, nod: 0 });
	});
});

describe('HeadSettings drags', () => {
	it('turns the head at first, and again after a reload', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.drags).toBe('head');
		settings.drags = 'view';
		settings.move(0.5, 0);
		expect(new HeadSettings(backend).drags).toBe('head');
	});
});

describe('HeadSettings neck', () => {
	it('is off until the learner switches it on, and stays on for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.neck).toBe(false);
		const { pose } = settings;
		settings.neck = true;
		expect(settings.pose).toEqual(pose);
		expect(new HeadSettings(backend).neck).toBe(true);
	});

	it('the reset arrow of Lock releases only the locks that show', () => {
		const settings = withBody();
		settings.headLocked = settings.bodyLocked = true;
		settings.bodyShown = false;
		settings.releaseLocks();
		expect([settings.headLocked, settings.bodyLocked]).toEqual([false, true]);
		settings.bodyShown = true;
		settings.releaseLocks();
		expect(settings.bodyLocked).toBe(false);
	});

	it('releases Lock body when it goes off, and never moves the head', () => {
		const settings = withBody({ yaw: 35, up: 20, roll: 5 });
		settings.neck = true;
		bend(settings, 40, -20);
		settings.headLocked = settings.bodyLocked = true;
		const { pose, bend: held } = settings;
		settings.neck = false;
		expect([settings.headLocked, settings.bodyLocked]).toEqual([true, false]);
		settings.neck = true;
		expect(settings.bodyLocked).toBe(false);
		expect(settings.pose).toEqual(pose);
		expect(settings.bend).toEqual(held);
	});

	it('keeps a locked head still while the neck is on', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.neck = true;
		settings.headLocked = true;
		const { pose, bend } = settings;
		settings.rotate(30, 10);
		expect(settings.pose).toEqual(pose);
		expect(settings.bend).toEqual(bend);
	});
});

describe('HeadSettings hover', () => {
	it('is off until the learner switches it on, then stays on for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.hover).toBe(false);
		settings.hover = true;
		settings.resetView();
		expect(new HeadSettings(backend).hover).toBe(true);
	});

	it('is off, with the saved view kept, for settings saved before the switch existed', () => {
		const backend = memoryBackend();
		new HeadSettings(backend).adjust({ yaw: 10 });
		const [[key, saved]] = [...backend.items] as [[string, string]];
		const old = JSON.parse(saved) as Record<string, unknown>;
		delete old.hover;
		backend.items.set(key, JSON.stringify(old));
		const settings = new HeadSettings(backend);
		expect(settings.hover).toBe(false);
		expect(settings.view.yaw).toBe(10);
	});
});

describe('HeadSettings cone of vision', () => {
	it('is off until the learner switches it on, then stays on for the next visit and through Reset view', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.cone).toBe(false);
		settings.adjust({ lens: 50 });
		settings.cone = true;
		settings.resetView();
		expect(settings.camera).toEqual({ kind: 'orthographic' });
		expect(new HeadSettings(backend).cone).toBe(true);
	});

	it('is off, with the saved view kept, for settings saved before it existed', () => {
		const settings = new HeadSettings(savedAs({ yaw: 10, layers: {} }));
		expect(settings.cone).toBe(false);
		expect(settings.view.yaw).toBe(10);
	});

	it('sets the dot of the Pose tab, also in the flat view, until it is switched off', () => {
		const settings = new HeadSettings(memoryBackend());
		expect(settings.poseChanged).toBe(false);
		settings.cone = true;
		expect(settings.poseChanged).toBe(true);
		expect(settings.viewChanged).toBe(false);
		settings.cone = false;
		expect(settings.poseChanged).toBe(false);
	});
});

describe('HeadSettings Finished look', () => {
	it('is off with the Light skin, and keeps the switch and the tone for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.look).toBe(false);
		expect(settings.skin).toBe('light');
		settings.look = true;
		settings.skin = 'deep';

		const later = new HeadSettings(backend);
		expect(later.look).toBe(true);
		expect(later.skin).toBe('deep');
	});

	it('is off and Light, with the saved view kept, for settings saved before it existed', () => {
		const settings = new HeadSettings(savedAs({ yaw: 10, layers: {} }));
		expect(settings.look).toBe(false);
		expect(settings.skin).toBe('light');
		expect(settings.view.yaw).toBe(10);
	});

	it.each(['green', 'constructor', '', 3, null])('takes Light for the unknown tone %j', (skin) => {
		expect(new HeadSettings(savedAs({ look: true, skin })).skin).toBe('light');
	});

	it('has no hair and the colour Brown, and keeps both choices for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect([settings.hairstyle, settings.hairColour]).toEqual(['none', 'brown']);
		settings.hairstyle = 'side-part';
		settings.hairColour = 'grey';

		const later = new HeadSettings(backend);
		expect([later.hairstyle, later.hairColour]).toEqual(['side-part', 'grey']);
		expect(later.skin).toBe('light');
	});

	it.each(['mohawk', 'constructor', '', 3, null])(
		'takes None and Brown for the unknown hair %j',
		(hair) => {
			const settings = new HeadSettings(savedAs({ hairstyle: hair, hairColour: hair }));
			expect([settings.hairstyle, settings.hairColour]).toEqual(['none', 'brown']);
		}
	);

	it('shows, and so sets the dot of Layers, only where it can, and the choice stays', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.canLook = true;
		expect(settings.lookShown).toBe(false);
		settings.look = true;
		expect(settings.lookShown).toBe(true);
		settings.canLook = false;
		expect(settings.lookShown).toBe(false);
		expect(settings.look).toBe(true);
	});

	it('stays through Starting points, Undo, Reset sliders and Reset view', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.look = true;
		settings.skin = 'brown';
		settings.hairstyle = 'curls';
		settings.hairColour = 'red';
		settings.startFrom('man');
		settings.undoStart();
		settings.startFrom('woman');
		settings.reshape({ earLength: 0.1 });
		settings.resetSliders();
		settings.resetView();
		expect([settings.look, settings.skin]).toEqual([true, 'brown']);
		expect([settings.hairstyle, settings.hairColour]).toEqual(['curls', 'red']);
	});

	it('leaves the layers, the boxes, the face chords and the hover switch as they were', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.setLayer('chord', false, true);
		settings.chords = 'straight';
		settings.box = settings.torsoBox = settings.hover = true;
		const chosen = () => [
			settings.layers,
			settings.chords,
			[settings.box, settings.neckBox, settings.torsoBox, settings.hover]
		];
		const before = chosen();
		settings.canLook = settings.look = true;
		expect(chosen()).toEqual(before);
		settings.look = false;
		expect(chosen()).toEqual(before);
	});
});

describe('HeadSettings layers', () => {
	it('keeps layer overrides, chord display and the box for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.layers).toEqual({});
		expect(settings.chords).toBe('wrap');
		expect([settings.box, settings.neckBox, settings.torsoBox]).toEqual([false, false, false]);
		settings.setLayer('chord', false, true);
		settings.setLayer('middle-plane', true, false);
		settings.chords = 'straight';
		settings.box = true;

		const later = new HeadSettings(backend);
		expect(later.layers).toEqual({ chord: false, 'middle-plane': true });
		expect(later.chords).toBe('straight');
		expect([later.box, later.neckBox, later.torsoBox]).toEqual([true, false, false]);
		later.torsoBox = true;
		const last = new HeadSettings(backend);
		expect([last.box, last.neckBox, last.torsoBox]).toEqual([true, false, true]);
		last.resetBoxes();
		expect([last.box, last.neckBox, last.torsoBox]).toEqual([false, false, false]);
	});

	it('drops an override that says what the Step already does', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.setLayer('chord', false, true);
		expect(settings.layersChanged).toBe(true);
		settings.setLayer('chord', true, true);
		expect(settings.layers).toEqual({});
		expect(settings.layersChanged).toBe(false);
	});

	it('resets every override; Reset view leaves them alone', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.setLayer('chord', false, true);
		settings.resetView();
		expect(settings.layers).toEqual({ chord: false });
		settings.resetLayers();
		expect(settings.layers).toEqual({});
	});

	it('does not announce a layer, chord or box change when the head turns', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.setLayer('chord', false, true);
		let runs = 0;
		const stop = $effect.root(() => {
			$effect(() => {
				void [settings.layers, settings.chords, settings.box];
				runs++;
			});
		});
		flushSync();
		settings.rotate(10, 0);
		flushSync();
		expect(runs).toBe(1);
		settings.setLayer('brow-line', false, true);
		flushSync();
		expect(runs).toBe(2);
		settings.chords = 'straight';
		flushSync();
		expect(runs).toBe(3);
		settings.box = true;
		flushSync();
		expect(runs).toBe(4);
		stop();
	});
});

describe('HeadSettings shape', () => {
	const shapeOf = (saved: Record<string, unknown>) => {
		const backend = memoryBackend();
		new HeadSettings(backend).adjust({ yaw: 10 });
		const [[key, text]] = [...backend.items] as [[string, string]];
		backend.items.set(key, JSON.stringify({ ...JSON.parse(text), ...saved }));
		return new HeadSettings(backend);
	};

	it('is Neutral until a slider moves, then stays for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.shape).toEqual(NEUTRAL);
		expect(settings.shapeChanged).toBe(false);
		settings.reshape({ earLength: 0.07 });
		expect(settings.shape).toEqual({ ...NEUTRAL, earLength: 0.07 });
		expect(settings.shapeChanged).toBe(true);
		expect(new HeadSettings(backend).shape.earLength).toBe(0.07);
	});

	it('goes back to Neutral; Reset view leaves it alone', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.reshape({ earLength: -0.1 });
		settings.adjust({ yaw: 5 });
		settings.resetView();
		expect(settings.shape.earLength).toBe(-0.1);
		settings.resetShape('earLength');
		expect(settings.shape).toEqual(NEUTRAL);
		expect(settings.shapeChanged).toBe(false);
	});

	it('is Neutral on the Pose tab, with the view and the layers kept, for settings saved before it existed', () => {
		const settings = shapeOf({ yaw: -20, lens: 28, layers: { chord: false } });
		expect(settings.shape).toEqual(NEUTRAL);
		expect(settings.tab).toBe('pose');
		expect(settings.view).toMatchObject({ yaw: -20, lens: 28 });
		expect(settings.layers).toEqual({ chord: false });
	});

	it.each([
		['too high', 3, 0.15],
		['too low', -3, -0.15],
		['no number', 'long', 0],
		['empty', null, 0]
	])('brings a saved value back into its range: %s', (_, earLength, expected) => {
		expect(shapeOf({ shape: { earLength } }).shape).toEqual({ ...NEUTRAL, earLength: expected });
	});

	it('is Neutral when the saved shape is empty', () => {
		expect(shapeOf({ shape: null }).shape).toEqual(NEUTRAL);
	});

	it('does not announce a change of shape when the head turns', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.reshape({ earLength: 0.07 });
		const { shape } = settings;
		settings.rotate(10, 0);
		settings.tab = 'layers';
		expect(settings.shape).toBe(shape);
	});
});

describe('HeadSettings Starting point', () => {
	const visit = () => {
		const backend = memoryBackend();
		return { backend, settings: new HeadSettings(backend) };
	};

	it('is Neutral at first; another one replaces every slider value and stays for the next visit', () => {
		const { backend, settings } = visit();
		expect(settings.start.id).toBe('neutral');
		settings.reshape({ noseOut: 0.1, chinLength: -0.02 });
		settings.startFrom('man');
		expect(settings.start.id).toBe('man');
		expect(settings.shape).toMatchObject({ noseOut: 0, chinLength: 0.03, browThickness: 0.4 });
		const later = new HeadSettings(backend);
		expect(later.start.id).toBe('man');
		expect(later.shape).toEqual(settings.shape);
	});

	it('stays selected when a slider moves', () => {
		const { settings } = visit();
		settings.startFrom('woman');
		settings.reshape({ chinLength: 0.1 });
		expect(settings.start.id).toBe('woman');
	});

	it('is where the reset of one slider and of all sliders goes', () => {
		const { settings } = visit();
		settings.startFrom('man');
		settings.reshape({ chinLength: 0.1, jawWidth: 0 });
		settings.resetShape('chinLength');
		expect(settings.shape).toMatchObject({ chinLength: 0.03, jawWidth: 0 });
		settings.reshape({ earLength: 0.1 });
		settings.resetSliders();
		expect(settings.start.id).toBe('man');
		expect(settings.shape).toMatchObject({ chinLength: 0.03, jawWidth: 0.05, earLength: 0.03 });
		expect(settings.slidersChanged).toBe(false);
	});

	it('is what the dots of a slider and a part compare with; the dot of the tab compares with Neutral', () => {
		const { settings } = visit();
		const dots = () => [
			settings.sliderChanged('chinLength'),
			settings.partChanged('face'),
			settings.slidersChanged,
			settings.shapeChanged
		];
		expect(dots()).toEqual([false, false, false, false]);
		settings.startFrom('man');
		expect(dots()).toEqual([false, false, false, true]);
		settings.reshape({ chinLength: 0 });
		expect(dots()).toEqual([true, true, true, true]);
	});

	it('is Neutral, with the sliders kept, for settings saved without one or with an unknown one', () => {
		for (const start of [undefined, 'gone']) {
			const { backend, settings } = visit();
			settings.startFrom('man');
			const [[key, text]] = [...backend.items] as [[string, string]];
			backend.items.set(key, JSON.stringify({ ...JSON.parse(text), start }));
			const loaded = new HeadSettings(backend);
			expect(loaded.start.id).toBe('neutral');
			expect(loaded.shape.chinLength).toBe(0.03);
		}
	});

	it('is left alone by Reset view', () => {
		const { settings } = visit();
		settings.startFrom('man');
		settings.resetView();
		expect(settings.start.id).toBe('man');
	});
});

describe('HeadSettings neck width and Adam’s apple', () => {
	it.each(STARTING_POINTS)(
		'settings saved before there was a neck width take that of $label',
		({ id, shape }) => {
			const { neckWidth, adamsApple, ...old } = shape;
			const settings = new HeadSettings(savedAs({ start: id, shape: old }));
			settings.bodyShown = true;
			expect(settings.shape).toEqual({ ...old, neckWidth, adamsApple });
			expect(settings.sliderChanged('neckWidth')).toBe(false);
			expect(settings.partChanged('face')).toBe(false);
			expect(settings.slidersChanged).toBe(false);
		}
	);

	it.each(STARTING_POINTS)(
		'a shape of $label saved before Cheeks has them at 0',
		({ id, shape }) => {
			// JSON leaves an undefined value out
			const old = { ...shape, chinLength: 0.1, cheeks: undefined };
			const settings = new HeadSettings(savedAs({ start: id, shape: old }));
			expect(settings.shape).toEqual({ ...old, cheeks: 0 });
			expect(settings.sliderChanged('cheeks')).toBe(false);
		}
	);

	it('gives the Adam’s apple to Man only, and sliders leave it alone', () => {
		const settings = new HeadSettings(memoryBackend());
		expect(settings.shape.adamsApple).toBe(0);
		settings.startFrom('man');
		settings.reshape({ neckWidth: -0.15, chinLength: -0.1 });
		expect(settings.shape.adamsApple).toBe(1);
		settings.resetSliders();
		expect(settings.shape.adamsApple).toBe(1);
		settings.startFrom('woman');
		expect(settings.shape.adamsApple).toBe(0);
		settings.undoStart();
		expect(settings.shape.adamsApple).toBe(1);
	});

	it('offers the slider, and counts it as changed, only while the neck is on the Stage', () => {
		const settings = new HeadSettings(memoryBackend());
		settings.reshape({ neckWidth: 0.1 });
		const offered = () => settings.sliders.some(({ id }) => id === 'neckWidth');
		const changed = () => [
			settings.shapeChanged,
			settings.partChanged('face'),
			settings.slidersChanged
		];
		expect(offered()).toBe(false);
		expect(changed()).toEqual([false, false, false]);
		settings.bodyShown = true;
		expect(offered()).toBe(true);
		expect(changed()).toEqual([true, true, true]);
		settings.resetShape('neckWidth');
		expect(changed()).toEqual([false, false, false]);
	});
});

describe('HeadSettings Undo', () => {
	const changedStart = () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		settings.startFrom('woman');
		settings.reshape({ noseOut: 0.1 });
		const { shape } = settings;
		settings.startFrom('man');
		return { backend, settings, shape };
	};

	it('gives back the Starting point and the sliders from before the change', () => {
		const { settings, shape } = changedStart();
		expect(settings.canUndo).toBe(true);
		settings.undoStart();
		expect(settings.start.id).toBe('woman');
		expect(settings.shape).toEqual(shape);
		expect(settings.canUndo).toBe(false);
	});

	it('is there only after a change of Starting point', () => {
		const settings = new HeadSettings(memoryBackend());
		expect(settings.canUndo).toBe(false);
		settings.reshape({ noseOut: 0.1 });
		expect(settings.canUndo).toBe(false);
	});

	it.each([
		['a slider moves', (settings: HeadSettings) => settings.reshape({ noseOut: 0.1 })],
		['one slider is reset', (settings: HeadSettings) => settings.resetShape('noseOut')],
		['all sliders are reset', (settings: HeadSettings) => settings.resetSliders()]
	])('ends when %s', (_, change) => {
		const { settings } = changedStart();
		change(settings);
		expect(settings.canUndo).toBe(false);
		const { shape } = settings;
		settings.undoStart();
		expect(settings.shape).toEqual(shape);
	});

	it('stays while the learner turns the head or opens another part', () => {
		const { settings } = changedStart();
		settings.rotate(10, 0);
		settings.part = 'nose';
		expect(settings.canUndo).toBe(true);
	});

	it('is gone after a reload', () => {
		expect(new HeadSettings(changedStart().backend).canUndo).toBe(false);
	});
});

describe('HeadSettings Shape part', () => {
	it('is Face at first, then the one left open, also after a reload', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.part).toBe('face');
		settings.part = 'ears';
		settings.resetView();
		expect(new HeadSettings(backend).part).toBe('ears');
	});

	it('is Face when the saved part is unknown', () => {
		const backend = memoryBackend();
		new HeadSettings(backend).part = 'gone' as ShapePart;
		expect(new HeadSettings(backend).part).toBe('face');
	});

	it('is changed while one of its own sliders is moved', () => {
		const settings = new HeadSettings(memoryBackend());
		const changed = () => [settings.partChanged('face'), settings.partChanged('ears')];
		expect(changed()).toEqual([false, false]);
		settings.reshape({ earsOut: 0.2 });
		expect(changed()).toEqual([false, true]);
		settings.reshape({ chinLength: -0.05 });
		expect(changed()).toEqual([true, true]);
		settings.resetShape('earsOut');
		expect(changed()).toEqual([true, false]);
	});
});

describe('HeadSettings tab', () => {
	it('is the one left open, also after a reload', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.tab).toBe('pose');
		settings.tab = 'shape';
		settings.resetView();
		expect(new HeadSettings(backend).tab).toBe('shape');
	});

	it('is Pose when the saved tab is unknown', () => {
		const backend = memoryBackend();
		new HeadSettings(backend).tab = 'gone' as Tab;
		expect(new HeadSettings(backend).tab).toBe('pose');
	});
});

describe('HeadSettings gaze', () => {
	const visit = (saved?: object) => {
		const backend = memoryBackend();
		if (saved) {
			new HeadSettings(backend).adjust({ yaw: -60 });
			const [[key, value]] = [...backend.items] as [[string, string]];
			backend.items.set(key, JSON.stringify({ ...JSON.parse(value), ...saved }));
		}
		return { backend, settings: new HeadSettings(backend) };
	};

	it('is straight ahead until the learner aims it, then stays for the next visit', () => {
		const { backend, settings } = visit();
		expect(settings.gaze).toEqual({ right: 0, up: 0 });
		expect(settings.lookAtViewer).toBe(false);
		expect(settings.gazeChanged).toBe(false);
		settings.gaze = { right: 12, up: -5 };
		expect(settings.gazeChanged).toBe(true);
		expect(new HeadSettings(backend).gaze).toEqual({ right: 12, up: -5 });
	});

	it('looks at the viewer when ticked, also after a reload, and unticking brings the own aim back', () => {
		const { backend, settings } = visit();
		settings.gaze = { right: 12, up: -5 };
		settings.lookAtViewer = true;
		const later = new HeadSettings(backend);
		expect(later.lookAtViewer).toBe(true);
		expect(later.gazeChanged).toBe(true);
		later.lookAtViewer = false;
		expect(later.gaze).toEqual({ right: 12, up: -5 });
	});

	it('goes back to straight ahead with its own reset, the box too', () => {
		const { settings } = visit();
		settings.gaze = { right: 12, up: -5 };
		settings.lookAtViewer = true;
		settings.resetGaze();
		expect(settings.gazeChanged).toBe(false);
		expect(settings.gaze).toEqual({ right: 0, up: 0 });
		expect(settings.lookAtViewer).toBe(false);
	});

	it('is left alone by a Starting point, its Undo, the sliders and Reset view', () => {
		const { settings } = visit();
		settings.gaze = { right: 12, up: -5 };
		settings.lookAtViewer = true;
		settings.startFrom('man');
		settings.undoStart();
		settings.reshape({ eyeOpening: 0.1 });
		settings.resetShape('eyeOpening');
		settings.resetSliders();
		settings.resetView();
		expect(settings.gaze).toEqual({ right: 12, up: -5 });
		expect(settings.lookAtViewer).toBe(true);
	});

	it('shows the dot of the part Eyes, and is no change of the shape', () => {
		const { settings } = visit();
		settings.gaze = { right: 0, up: 8 };
		expect(settings.partChanged('eyes')).toBe(true);
		expect(settings.partChanged('face')).toBe(false);
		expect(settings.shapeChanged).toBe(false);
		expect(settings.slidersChanged).toBe(false);
		settings.resetGaze();
		settings.lookAtViewer = true;
		expect(settings.partChanged('eyes')).toBe(true);
	});

	it('is straight ahead, with the view kept, for settings saved before it existed', () => {
		const { settings } = visit({});
		expect(settings.view.yaw).toBe(-60);
		expect(settings.gaze).toEqual({ right: 0, up: 0 });
		expect(settings.lookAtViewer).toBe(false);
	});

	it('is brought back into its reach, and a value that is no number counts as straight ahead', () => {
		expect(visit({ gaze: { right: 90, up: 0 } }).settings.gaze).toEqual({ right: 30, up: 0 });
		expect(visit({ gaze: { right: 'far', up: 10 } }).settings.gaze).toEqual({ right: 0, up: 10 });
		expect(visit({ lookAtViewer: 'false' }).settings.lookAtViewer).toBe(false);
		expect(visit({ gaze: null }).settings.gaze).toEqual({ right: 0, up: 0 });
		const { settings } = visit();
		settings.gaze = { right: 0, up: -45 };
		expect(settings.gaze).toEqual({ right: 0, up: -30 });
	});
});

describe('HeadSettings Reference image', () => {
	const image = { url: 'blob:face', width: 300, height: 400 };
	const withImage = (backend = memoryBackend()) => {
		const settings = new HeadSettings(backend);
		settings.useImage(image);
		return settings;
	};

	it('shows none at the start, and the figure is solid', () => {
		const settings = new HeadSettings(memoryBackend());
		expect(settings.image).toBeUndefined();
		expect(settings.imageShown).toBe(false);
		expect(settings.figureStrength).toBe(1);
	});

	it('shows a chosen image at full strength behind a figure at 30%', () => {
		const settings = withImage();
		expect(settings.image).toEqual(image);
		expect(settings.imageShown).toBe(true);
		expect(settings.imageOpacity).toBe(100);
		expect(settings.seeThrough).toBe(70);
		expect(settings.figureStrength).toBeCloseTo(0.3);
	});

	it('makes the figure as see-through as the learner sets it', () => {
		const settings = withImage();
		settings.seeThrough = 100;
		expect(settings.figureStrength).toBe(0);
		settings.seeThrough = 0;
		expect(settings.figureStrength).toBe(1);
		expect(settings.imageShown).toBe(true);
	});

	it('hides the image at 0% and makes the figure solid, and keeps both for later', () => {
		const settings = withImage();
		settings.seeThrough = 40;
		settings.imageOpacity = 0;
		expect(settings.imageShown).toBe(false);
		expect(settings.figureStrength).toBe(1);
		expect(settings.image).toEqual(image);
		settings.imageOpacity = 1;
		expect(settings.imageShown).toBe(true);
		expect(settings.figureStrength).toBeCloseTo(0.6);
	});

	it('goes with its settings when it is removed', () => {
		const settings = withImage();
		settings.imageOpacity = 50;
		settings.seeThrough = 20;
		settings.removeImage();
		expect(settings.image).toBeUndefined();
		expect(settings.figureStrength).toBe(1);
		expect(settings.imageOpacity).toBe(100);
		expect(settings.seeThrough).toBe(70);
	});

	it('stays when a file cannot be used, and the next good one clears the message', () => {
		const settings = withImage();
		settings.refuseImage();
		expect(settings.imageRefused).toBe(true);
		expect(settings.image).toEqual(image);
		settings.useImage({ ...image, url: 'blob:other' });
		expect(settings.imageRefused).toBe(false);
		expect(settings.image?.url).toBe('blob:other');
		settings.refuseImage();
		settings.removeImage();
		expect(settings.imageRefused).toBe(false);
	});

	describe('chosen from a file', () => {
		const file = (name: string) => new File([], name);
		const made = (name: string) => ({ ...image, url: URL.createObjectURL(file(name)) });
		const isGone = (url: string) => resolveObjectURL(url) === undefined;

		it('shows it, or says that it cannot be shown and keeps the one before', async () => {
			const settings = new HeadSettings(memoryBackend());
			const first = made('first');
			await settings.chooseImage(file('first'), () => Promise.resolve(first));
			expect(settings.image).toEqual(first);
			await settings.chooseImage(file('bad'), () => Promise.resolve(undefined));
			expect(settings.image).toEqual(first);
			expect(settings.imageRefused).toBe(true);
		});

		it('takes the message away while the next file is read, so it is said again', async () => {
			const settings = new HeadSettings(memoryBackend());
			settings.refuseImage();
			const reading = settings.chooseImage(file('bad'), () => Promise.resolve(undefined));
			expect(settings.imageRefused).toBe(false);
			await reading;
			expect(settings.imageRefused).toBe(true);
		});

		it('keeps the last choice when an earlier file takes longer', async () => {
			const settings = new HeadSettings(memoryBackend());
			const [slow, quick] = [made('slow'), made('quick')];
			const late = Promise.withResolvers<typeof slow>();
			const first = settings.chooseImage(file('slow'), () => late.promise);
			await settings.chooseImage(file('quick'), () => Promise.resolve(quick));
			late.resolve(slow);
			await first;
			expect(settings.image).toEqual(quick);
			expect([slow, quick].map(({ url }) => isGone(url))).toEqual([true, false]);
		});

		it('stays away when it is removed while the file is read', async () => {
			const settings = withImage();
			const late = Promise.withResolvers<undefined>();
			const reading = settings.chooseImage(file('bad'), () => late.promise);
			settings.removeImage();
			late.resolve(undefined);
			await reading;
			expect(settings.image).toBeUndefined();
			expect(settings.imageRefused).toBe(false);
		});
	});

	describe('kept with the other settings', () => {
		const face = new File(['face'], 'face.png');
		const reads = (url: string) => () => Promise.resolve({ ...image, url });

		it('opens older settings with no image and everything else as it was', () => {
			const settings = new HeadSettings(savedAs({ yaw: 10, tab: 'layers' }));
			expect(settings.image).toBeUndefined();
			expect([settings.imageOpacity, settings.seeThrough]).toEqual([100, 70]);
			expect([settings.view.yaw, settings.tab]).toEqual([10, 'layers']);
		});

		it('keeps opacity and see-through after a reload', () => {
			const backend = memoryBackend();
			const settings = withImage(backend);
			settings.imageOpacity = 60;
			settings.seeThrough = 0;
			const again = new HeadSettings(backend);
			expect([again.imageOpacity, again.seeThrough]).toEqual([60, 0]);
		});

		it.each([
			[{ imageOpacity: 140, seeThrough: -5 }, [100, 0]],
			[{ imageOpacity: '60', seeThrough: null }, [100, 70]]
		])('brings %j to %j', (saved, expected) => {
			const settings = new HeadSettings(savedAs(saved));
			expect([settings.imageOpacity, settings.seeThrough]).toEqual(expected);
		});

		// Node has no IndexedDB, so here the browser does not store the file
		it('without a store lasts from one visit of the Guide to the next, and says so', async () => {
			const [backend, images] = [memoryBackend(), new ImageStore()];
			const settings = new HeadSettings(backend, images);
			expect(settings.imageNotStored).toBe(false);
			await settings.chooseImage(face, reads('blob:first'));
			expect(settings.imageNotStored).toBe(true);
			settings.imageOpacity = 60;

			const back = new HeadSettings(backend, images);
			await back.restoreImage(reads('blob:again'));
			expect(back.image?.url).toBe('blob:again');
			expect(back.imageOpacity).toBe(60);
			expect(back.imageNotStored).toBe(true);

			back.removeImage();
			expect(back.imageNotStored).toBe(false);
			const last = new HeadSettings(backend, images);
			await last.restoreImage(reads('blob:gone'));
			expect(last.image).toBeUndefined();
		});

		it('lasts as long when the settings cannot be saved either', async () => {
			const images = new ImageStore();
			await new HeadSettings(memoryBackend(), images).chooseImage(face, reads('blob:first'));
			const back = new HeadSettings(memoryBackend(), images);
			await back.restoreImage(reads('blob:again'));
			expect(back.image?.url).toBe('blob:again');
		});

		it('shows no image when its file is gone, and the next one starts with the defaults', async () => {
			const settings = new HeadSettings(savedAs({ image: true, imageOpacity: 0, seeThrough: 20 }));
			await settings.restoreImage(reads('blob:gone'));
			expect(settings.image).toBeUndefined();
			expect(settings.imageNotStored).toBe(false);
			await settings.chooseImage(face, reads('blob:next'));
			expect([settings.imageOpacity, settings.seeThrough]).toEqual([100, 70]);
		});

		it('keeps opacity and see-through when another image takes its place', async () => {
			const settings = withImage();
			settings.imageOpacity = 60;
			settings.seeThrough = 20;
			await settings.chooseImage(face, reads('blob:next'));
			expect(settings.image?.url).toBe('blob:next');
			expect([settings.imageOpacity, settings.seeThrough]).toEqual([60, 20]);
		});

		it('waits for the image before it when a file is chosen while that one is still read', async () => {
			const [backend, images] = [memoryBackend(), new ImageStore()];
			const first = new HeadSettings(backend, images);
			await first.chooseImage(face, reads('blob:first'));
			first.imageOpacity = 60;

			const back = new HeadSettings(backend, images);
			const late = Promise.withResolvers<typeof image>();
			const restoring = back.restoreImage(() => late.promise);
			const choosing = back.chooseImage(new File([], 'bad'), () => Promise.resolve(undefined));
			late.resolve(image);
			await Promise.all([restoring, choosing]);
			expect(back.image).toEqual(image);
			expect(back.imageRefused).toBe(true);
			expect(back.imageOpacity).toBe(60);
		});

		it('drops a file that is still read when the learner leaves the Guide', async () => {
			const [backend, images] = [memoryBackend(), new ImageStore()];
			const settings = new HeadSettings(backend, images);
			const late = Promise.withResolvers<typeof image>();
			const choosing = settings.chooseImage(face, () => late.promise);
			settings.leave();
			new HeadSettings(backend, images).skin = 'dark';
			const saved = backend.items.get('headstart:v2:head');
			late.resolve(image);
			await choosing;
			expect(settings.image).toBeUndefined();
			expect(images.hasUnstored).toBe(false);
			expect(backend.items.get('headstart:v2:head')).toBe(saved);
		});

		it('comes back as it was after a file that cannot be shown', async () => {
			const [backend, images] = [memoryBackend(), new ImageStore()];
			const settings = new HeadSettings(backend, images);
			await settings.chooseImage(face, reads('blob:first'));
			await settings.chooseImage(new File(['bad'], 'bad'), () => Promise.resolve(undefined));
			const names: string[] = [];
			await new HeadSettings(backend, images).restoreImage((file) => {
				names.push(file.name);
				return Promise.resolve(image);
			});
			expect(names).toEqual(['face.png']);
		});
	});

	describe('in the saved PNG', () => {
		it('is there by default, and not without an image or at 0%', () => {
			expect(new HeadSettings(memoryBackend()).imageInPng).toBe(false);
			const settings = withImage();
			expect([settings.includeImage, settings.imageInPng]).toEqual([true, true]);
			settings.imageOpacity = 0;
			expect([settings.includeImage, settings.imageInPng]).toEqual([true, false]);
		});

		it('is left out once the box is unticked, also after a reload and after Replace', () => {
			const backend = memoryBackend();
			const settings = withImage(backend);
			settings.includeImage = false;
			expect(settings.imageInPng).toBe(false);
			expect(settings.imageShown).toBe(true);
			settings.useImage({ ...image, url: 'blob:other' });
			expect(settings.includeImage).toBe(false);
			expect(new HeadSettings(backend).includeImage).toBe(false);
		});

		it('is there again with the next image after Remove', () => {
			const settings = withImage();
			settings.includeImage = false;
			settings.removeImage();
			settings.useImage(image);
			expect(settings.imageInPng).toBe(true);
		});

		it('is there for a saved value that is not usable', () => {
			expect(new HeadSettings(savedAs({ includeImage: 'no' })).includeImage).toBe(true);
		});
	});

	const placeOf = ({ imagePlace, imageFlipped }: HeadSettings) => ({ ...imagePlace, imageFlipped });
	const START = { right: 0, up: 0, size: 100, imageFlipped: false };

	describe('place, size and flip', () => {
		const moved = (backend = memoryBackend()) => {
			const settings = withImage(backend);
			settings.moveImage(0.5, -0.25);
			settings.imageSize = 150;
			settings.imageFlipped = true;
			return settings;
		};
		const MOVED = { right: 0.5, up: -0.25, size: 150, imageFlipped: true };

		it('starts on the middle of the ball at 100%, not flipped', () => {
			const settings = withImage();
			expect(placeOf(settings)).toEqual(START);
			expect(settings.imageCentred).toBe(true);
		});

		it('is kept after a reload', async () => {
			const [backend, images] = [memoryBackend(), new ImageStore()];
			const settings = new HeadSettings(backend, images);
			await settings.chooseImage(new File([], 'face'), () => Promise.resolve(image));
			settings.moveImage(0.5, -0.25);
			settings.imageSize = 150;
			settings.imageFlipped = true;
			const again = new HeadSettings(backend, images);
			await again.restoreImage(() => Promise.resolve(image));
			expect(placeOf(again)).toEqual(MOVED);
		});

		it('goes back to the start with another image, which keeps opacity and see-through', () => {
			const settings = moved();
			settings.imageOpacity = 60;
			settings.seeThrough = 20;
			settings.useImage({ ...image, url: 'blob:other' });
			expect(placeOf(settings)).toEqual(START);
			expect([settings.imageOpacity, settings.seeThrough]).toEqual([60, 20]);
		});

		it('goes back to the start when the image is removed', () => {
			const backend = memoryBackend();
			moved(backend).removeImage();
			expect(placeOf(new HeadSettings(backend))).toEqual(START);
		});

		it('is centred without a change of size or flip', () => {
			const settings = moved();
			expect(settings.imageCentred).toBe(false);
			settings.centreImage();
			expect(settings.imageCentred).toBe(true);
			expect(placeOf(settings)).toEqual({ ...MOVED, right: 0, up: 0 });
		});

		it('cannot be moved away from the ball, and comes back with the next move', () => {
			const settings = withImage();
			settings.moveImage(50, 0);
			const { right } = settings.imagePlace;
			expect(right).toBeGreaterThan(1);
			expect(right).toBeLessThan(3);
			settings.moveImage(-0.5, 0);
			expect(settings.imagePlace.right).toBeCloseTo(right - 0.5);
		});

		it('is sized from 20% to 400%, also in small steps of the wheel', () => {
			const settings = withImage();
			settings.sizeImageBy(1.1);
			expect(settings.imageSize).toBeCloseTo(110);
			settings.sizeImageBy(100);
			expect(settings.imageSize).toBe(400);
			settings.sizeImageBy(0.001);
			expect(settings.imageSize).toBe(20);
			for (let step = 0; step < 100; step++) settings.sizeImageBy(1.001);
			expect(settings.imageSize).toBeGreaterThan(21.9);
		});

		it('is the start for saved values that are not usable, and a size out of range is brought into it', () => {
			const broken = { imageRight: 'far', imageUp: null, imageSize: '150', imageFlipped: 1 };
			expect(placeOf(new HeadSettings(savedAs(broken)))).toEqual(START);
			expect(new HeadSettings(savedAs({ imageSize: 900 })).imageSize).toBe(400);
			expect(new HeadSettings(savedAs({ imageSize: 0 })).imageSize).toBe(20);
		});
	});

	describe('Move image', () => {
		const onReference = () => {
			const settings = new HeadSettings(memoryBackend());
			settings.tab = 'reference';
			settings.useImage(image);
			return settings;
		};

		it('is on after an image is chosen, and after it is replaced', () => {
			const settings = onReference();
			expect(settings.drags).toBe('image');
			settings.drags = 'head';
			settings.useImage({ ...image, url: 'blob:other' });
			expect(settings.drags).toBe('image');
		});

		it('is one choice with Move view', () => {
			const settings = onReference();
			settings.drags = 'view';
			expect(settings.drags).toBe('view');
			settings.drags = 'image';
			expect(settings.drags).toBe('image');
		});

		it('is off after a reload', async () => {
			const [backend, images] = [memoryBackend(), new ImageStore()];
			const settings = new HeadSettings(backend, images);
			settings.tab = 'reference';
			await settings.chooseImage(new File([], 'face'), () => Promise.resolve(image));
			expect(settings.drags).toBe('image');
			const again = new HeadSettings(backend, images);
			await again.restoreImage(() => Promise.resolve(image));
			expect(again.image).toEqual(image);
			expect(again.drags).toBe('head');
		});

		it('is off after Remove', () => {
			const settings = onReference();
			settings.removeImage();
			expect(settings.drags).toBe('head');
		});

		it('is off once the learner leaves the tab, also when they come back', () => {
			const settings = onReference();
			settings.tab = 'pose';
			expect(settings.drags).toBe('head');
			settings.tab = 'reference';
			expect(settings.drags).toBe('head');
		});

		it('stays off when the file is read after the learner left the tab', () => {
			const settings = new HeadSettings(memoryBackend());
			settings.useImage(image);
			expect(settings.drags).toBe('head');
			settings.tab = 'reference';
			expect(settings.drags).toBe('head');
		});

		it('is off at 0%, cannot be switched on there, and stays off when the image is back', () => {
			const settings = onReference();
			settings.imageOpacity = 0;
			expect(settings.drags).toBe('head');
			settings.drags = 'image';
			expect(settings.drags).toBe('head');
			settings.useImage({ ...image, url: 'blob:other' });
			expect(settings.drags).toBe('head');
			settings.imageOpacity = 50;
			expect(settings.drags).toBe('head');
		});

		it('leaves Move view on when the learner opens another tab or hides the image', () => {
			const settings = onReference();
			settings.drags = 'view';
			settings.imageOpacity = 0;
			settings.tab = 'pose';
			settings.removeImage();
			expect(settings.drags).toBe('view');
		});

		it('is off when another window of the browser opens another tab of the Rail', () => {
			const backend = memoryBackend();
			const settings = new HeadSettings(backend);
			settings.tab = 'reference';
			settings.useImage(image);
			const stop = $effect.root(() => {
				$effect(() => void settings.drags);
			});
			flushSync();
			new HeadSettings(backend).tab = 'pose';
			backend.target.dispatchEvent(
				Object.assign(new Event('storage'), { key: 'headstart:v2:head' })
			);
			expect(settings.tab).toBe('pose');
			expect(settings.drags).toBe('head');
			stop();
		});

		it('moves the image past both locks, and no part of the figure', () => {
			const settings = onReference();
			settings.bodyShown = true;
			settings.headLocked = settings.bodyLocked = true;
			const [view, bend] = [settings.view, settings.bend];
			settings.moveImage(0.3, 0.2);
			settings.sizeImageBy(1.5);
			expect(settings.drags).toBe('image');
			expect(placeOf(settings)).toEqual({ ...START, right: 0.3, up: 0.2, size: 150 });
			expect([settings.view, settings.bend]).toEqual([view, bend]);
		});
	});

	it('is left alone by every reset and stored position', () => {
		const settings = withImage();
		settings.moveImage(0.5, -0.25);
		settings.imageSize = 150;
		settings.imageFlipped = true;
		settings.bodyShown = true;
		settings.imageOpacity = 80;
		settings.seeThrough = 30;
		settings.storeView();
		settings.storeBody();
		settings.rotate(20, 10);
		settings.resetView();
		settings.restoreView();
		settings.straighten();
		settings.restoreBody();
		settings.startFrom('man');
		settings.undoStart();
		settings.resetSliders();
		settings.centre();
		expect(settings.image).toEqual(image);
		expect(placeOf(settings)).toEqual({ right: 0.5, up: -0.25, size: 150, imageFlipped: true });
		expect([settings.imageOpacity, settings.seeThrough]).toEqual([80, 30]);
	});

	it('does not mark the other tabs as changed', () => {
		const settings = withImage();
		expect(settings.poseChanged).toBe(false);
		expect(settings.shapeChanged).toBe(false);
	});

	it('has a tab that is remembered as the open one', () => {
		const backend = memoryBackend();
		new HeadSettings(backend).tab = 'reference';
		expect(new HeadSettings(backend).tab).toBe('reference');
	});
});
