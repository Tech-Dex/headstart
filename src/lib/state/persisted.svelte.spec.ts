import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { persisted } from './persisted.svelte.ts';

function memoryBackend() {
	const items = new Map<string, string>();
	const storage = {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value)
	};
	return { storage, target: new EventTarget(), items };
}

describe('persisted', () => {
	it('reads initial when nothing is stored', () => {
		const backend = memoryBackend();
		expect(persisted('site', 1, { zoom: 2 }, backend).value).toEqual({ zoom: 2 });
	});
});

describe('persisted round-trip', () => {
	it('reads back a saved value in a new instance', () => {
		const backend = memoryBackend();
		persisted('site', 1, 'light', backend).value = 'dark';
		expect(persisted('site', 1, 'light', backend).value).toBe('dark');
		expect(backend.items.get('headstart:v1:site')).toBe('"dark"');
	});
});

describe('persisted drops data it cannot use', () => {
	it('ignores a value stored under another version', () => {
		const backend = memoryBackend();
		persisted('site', 1, 'light', backend).value = 'dark';
		expect(persisted('site', 2, 'light', backend).value).toBe('light');
	});

	it('ignores data that does not parse', () => {
		const backend = memoryBackend();
		backend.items.set('headstart:v1:site', '{not json');
		expect(persisted('site', 1, 'light', backend).value).toBe('light');
	});
});

describe('persisted during prerender', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('reads initial and never writes when there is no window', () => {
		const backend = memoryBackend();
		backend.items.set('headstart:v1:site', '"dark"');
		vi.stubGlobal('localStorage', backend.storage);
		expect(globalThis.window).toBeUndefined();

		const theme = persisted('site', 1, 'light');
		expect(theme.value).toBe('light');
		theme.value = 'light';
		expect(theme.value).toBe('light');
		expect(backend.items.get('headstart:v1:site')).toBe('"dark"');
	});
});

describe('persisted across tabs', () => {
	function storageEvent(key: string) {
		return Object.assign(new Event('storage'), { key });
	}

	it('follows a storage event for its key and ignores other keys', () => {
		const backend = memoryBackend();
		const theme = persisted('site', 1, 'light', backend);
		const seen: string[] = [];
		const stop = $effect.root(() => {
			$effect(() => void seen.push(theme.value));
		});
		flushSync();

		backend.items.set('headstart:v1:site', '"dark"');
		backend.items.set('headstart:v1:other', '"x"');
		backend.target.dispatchEvent(storageEvent('headstart:v1:other'));
		flushSync();
		expect(seen).toEqual(['light']);

		backend.target.dispatchEvent(storageEvent('headstart:v1:site'));
		flushSync();
		expect(seen).toEqual(['light', 'dark']);
		stop();
	});
});

describe('persisted with storage blocked', () => {
	it('starts with the initial value and keeps a new one for the page', () => {
		const blocked = () => {
			throw new DOMException('blocked', 'SecurityError');
		};
		const storage = { getItem: blocked, setItem: blocked };
		const saved = persisted('head', 1, 'a', { storage, target: new EventTarget() });
		expect(saved.value).toBe('a');
		saved.value = 'b';
		expect(saved.value).toBe('b');
	});
});
