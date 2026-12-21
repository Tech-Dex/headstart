import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const prerender = false;

export const load: PageLoad = async () => {
	if (import.meta.env.DEV) {
		return { DesignPage: (await import('#lib/design/DesignPage.svelte')).default };
	}
	error(404);
};
