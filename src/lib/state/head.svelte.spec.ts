import { describe, expect, it } from 'vitest';
import { HeadSettings } from './head.svelte.ts';

function memoryBackend() {
	const items = new Map<string, string>();
	const storage = {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value)
	};
	return { storage, target: new EventTarget(), items };
}

describe('HeadSettings defaults', () => {
	it('give a three-quarter view with a mild lens', () => {
		const settings = new HeadSettings(memoryBackend());
		expect(Math.abs(settings.pose.yaw)).toBeGreaterThanOrEqual(25);
		expect(Math.abs(settings.pose.yaw)).toBeLessThanOrEqual(50);
		expect(settings.pose.roll).toBe(0);
		const camera = settings.camera;
		expect(camera.kind).toBe('perspective');
		const fov = camera.kind === 'perspective' ? camera.fov : 0;
		expect(fov).toBeGreaterThan(10);
		expect(fov).toBeLessThan(45);
		expect(settings.zoom).toBe(1);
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
