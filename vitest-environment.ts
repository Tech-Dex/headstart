// Node globals, no window; Svelte compiled for the client so $effect runs in tests.
export default {
	name: 'node-client',
	viteEnvironment: 'client',
	setup: () => ({ teardown() {} })
};
