import { availableParallelism } from 'node:os';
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
			paths: { base: (process.env.BASE_PATH ?? '') as '' | `/${string}` }
		})
	],
	test: {
		// More processes, or none left for lint and svelte-check beside them, push a sound test over its 5 s limit.
		maxWorkers: Math.max(1, Math.min(8, availableParallelism() - 2)),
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
