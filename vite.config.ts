import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ fallback: '404.html' }),
			prerender: {
				// shortcut: lets /[guide]/[...rest] go unseen while no Guide is ready; drop when the head phase ships head.
				handleUnseenRoutes: ({ routes, message }) => {
					if (routes.some((route) => route !== '/[guide]/[...rest]')) throw new Error(message);
				},
				// shortcut: the header links to /resources/ before the head phase builds it; drop then.
				handleHttpError: ({ path, message }) => {
					if (path !== `${process.env.BASE_PATH ?? ''}/resources/`) throw new Error(message);
				}
			},
			paths: { base: (process.env.BASE_PATH ?? '') as '' | `/${string}` }
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				resolve: { conditions: ['browser'] },
				test: {
					name: 'server',
					environment: './vitest-environment.ts',
					include: ['src/**/*.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
