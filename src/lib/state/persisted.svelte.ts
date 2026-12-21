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

	get value() {
		this.#subscribe();
		return this.#value;
	}

	set value(value: T) {
		this.#value = value;
		this.#backend?.storage.setItem(this.#key, JSON.stringify(value));
	}
}

function read<T>(key: string, initial: T, backend?: Backend): T {
	const stored = backend?.storage.getItem(key);
	if (stored == null) return initial;
	try {
		return JSON.parse(stored) as T;
	} catch {
		return initial;
	}
}

export function persisted<T>(
	scope: string,
	version: number,
	initial: T,
	backend: Backend | undefined = typeof window === 'undefined'
		? undefined
		: { storage: localStorage, target: window }
) {
	return new Persisted(`headstart:v${version}:${scope}`, initial, backend);
}
