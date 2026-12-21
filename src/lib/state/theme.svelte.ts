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
		return this.#choice.value ?? (this.#prefersDark.current ? 'dark' : 'light');
	}

	toggle() {
		this.#choice.value = this.current === 'dark' ? 'light' : 'dark';
	}
}

export const [getTheme, setTheme] = createContext<Theme>();
