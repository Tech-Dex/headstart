import { createContext } from 'svelte';

const STORE = 'reference-image';
// one at a time, so each file takes the place of the one before
const KEY = 'file';

const openDatabase = () =>
	new Promise<IDBDatabase>((done, fail) => {
		const request = indexedDB.open('headstart', 1);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE);
		request.onsuccess = () => done(request.result);
		request.onerror = () => fail(request.error!);
	});

const asked = <T>(
	database: IDBDatabase,
	mode: IDBTransactionMode,
	ask: (files: IDBObjectStore) => IDBRequest<T>
) =>
	new Promise<T>((done, fail) => {
		const transaction = database.transaction(STORE, mode);
		const request = ask(transaction.objectStore(STORE));
		transaction.oncomplete = () => done(request.result);
		transaction.onabort = () => fail(transaction.error!);
	});

// The original file of the Reference image, in this browser. The root layout makes one, so that a file that
// cannot be stored lasts until the page closes.
export class ImageStore {
	#unstored = $state.raw<File>();
	#refused = $state(false);
	#last: Promise<unknown> = Promise.resolve();
	#open: () => Promise<IDBDatabase>;

	constructor(open = openDatabase) {
		this.#open = open;
	}

	// the browser did not store the last file
	get refused() {
		return this.#refused;
	}

	get hasUnstored() {
		return !!this.#unstored;
	}

	async keep(file: File) {
		this.#unstored = file;
		this.#refused = false;
		try {
			await this.#inTurn(async (database) => {
				// on its own first: a file that does not fit must not leave the one before for the next visit
				await asked(database, 'readwrite', (files) => files.clear());
				await asked(database, 'readwrite', (files) => files.put(file, KEY));
			});
			if (this.#unstored === file) this.#unstored = undefined;
		} catch {
			if (this.#unstored === file) this.#refused = true;
		}
	}

	async kept(): Promise<File | undefined> {
		if (this.#unstored) return this.#unstored;
		try {
			return await this.#inTurn((database) =>
				asked(database, 'readonly', (files) => files.get(KEY) as IDBRequest<File | undefined>)
			);
		} catch {
			return undefined;
		}
	}

	async forget() {
		this.#unstored = undefined;
		this.#refused = false;
		try {
			await this.#inTurn((database) => asked(database, 'readwrite', (files) => files.clear()));
		} catch {
			// a browser that blocks the store has no file in it
		}
	}

	// one after another, so that the last choice of the learner is the one that stays
	#inTurn<T>(work: (database: IDBDatabase) => Promise<T>): Promise<T> {
		const turn = this.#last.then(async () => {
			const database = await this.#open();
			try {
				return await work(database);
			} finally {
				database.close();
			}
		});
		this.#last = turn.catch(() => {});
		return turn;
	}
}

export const [getImageStore, setImageStore] = createContext<ImageStore>();
