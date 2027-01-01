import { on } from 'svelte/events';
import { createSubscriber } from 'svelte/reactivity';

export type Backend = {
	storage: Pick<Storage, 'getItem' | 'setItem'>;
	target: EventTarget;
};

class Persisted<T> {
	#value = $state() as T;
	#key: string;
	#backend?: Backend;
	#subscribe: () => void;
	#stored = true;

	constructor(key: string, initial: T, backend?: Backend) {
		this.#key = key;
		this.#backend = backend;
		this.#value = read(key, initial, backend);
		this.#subscribe = createSubscriber(
			() =>
				backend &&
				on(backend.target, 'storage', (event) => {
					if ([key, null].includes((event as StorageEvent).key))
						this.#value = read(key, initial, backend);
				})
		);
	}

	// the last value set is there after a reload
	get stored() {
		return this.#stored;
	}

	get value() {
		this.#subscribe();
		return this.#value;
	}

	set value(value: T) {
		this.#value = value;
		try {
			this.#backend?.storage.setItem(this.#key, JSON.stringify(value));
			this.#stored = true;
		} catch {
			// shortcut: with storage blocked or full the value lasts as long as this object, say so on the page when learners lose settings
			this.#stored = false;
		}
	}
}

function read<T>(key: string, initial: T, backend?: Backend): T {
	try {
		const stored = backend?.storage.getItem(key);
		if (stored == null) return initial;
		return JSON.parse(stored) as T;
	} catch {
		return initial;
	}
}

// a browser that blocks storage throws as soon as localStorage is named, so only inside the calls
const browserStorage: Backend['storage'] = {
	getItem: (key) => localStorage.getItem(key),
	setItem: (key, value) => localStorage.setItem(key, value)
};

export function persisted<T>(
	scope: string,
	version: number,
	initial: T,
	backend: Backend | undefined = typeof window === 'undefined'
		? undefined
		: { storage: browserStorage, target: window }
) {
	return new Persisted(`headstart:v${version}:${scope}`, initial, backend);
}
