import { describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { NEUTRAL, type ShapePart } from '#lib/guides/head/shape.ts';
import { HeadSettings, type Tab } from './head.svelte.ts';

function memoryBackend() {
	const items = new Map<string, string>();
	const storage = {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value)
	};
	return { storage, target: new EventTarget(), items };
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
		expect(settings.canTurn && settings.canTip).toBe(true);
		settings.headLocked = true;
		expect(settings.canTurn || settings.canTip).toBe(false);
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

describe('HeadSettings layers', () => {
	it('keeps layer overrides, chord display and the box for the next visit', () => {
		const backend = memoryBackend();
		const settings = new HeadSettings(backend);
		expect(settings.layers).toEqual({});
		expect(settings.chords).toBe('wrap');
		expect(settings.box).toBe(false);
		settings.setLayer('chord', false, true);
		settings.setLayer('middle-plane', true, false);
		settings.chords = 'straight';
		settings.box = true;

		const later = new HeadSettings(backend);
		expect(later.layers).toEqual({ chord: false, 'middle-plane': true });
		expect(later.chords).toBe('straight');
		expect(later.box).toBe(true);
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
