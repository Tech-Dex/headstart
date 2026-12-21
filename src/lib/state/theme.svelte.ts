import { createContext } from 'svelte';
import { MediaQuery } from 'svelte/reactivity';
import { persisted } from './persisted.svelte.ts';

export type ThemeName = 'light' | 'dark';

// Key and value shape shared with the inline script in src/app.html.
const SITE_SCOPE = 'site';
const SITE_VERSION = 1;

export class Theme {
	#choice = persisted<ThemeName | null>(SITE_SCOPE, SITE_VERSION, null);
	#prefersDark = new MediaQuery('prefers-color-scheme: dark');

	constructor() {
		$effect(() => {
			document.documentElement.dataset.theme = this.current;
		});
	}

	get current(): ThemeName {
		const choice = this.#choice.value;
		if (choice === 'light' || choice === 'dark') return choice;
		return this.#prefersDark.current ? 'dark' : 'light';
	}

	get next(): ThemeName {
		return this.current === 'dark' ? 'light' : 'dark';
	}

	toggle() {
		this.#choice.value = this.next;
	}
}

export const [getTheme, setTheme] = createContext<Theme>();
