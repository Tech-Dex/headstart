<script lang="ts">
	import type { Snippet } from 'svelte';

	let { label, alert, children }: { label: string; alert: boolean; children: Snippet } = $props();
</script>

<aside class={{ alert }} aria-label={label}>
	{@render children()}
</aside>

<style>
	aside {
		display: grid;
		gap: var(--space-3);
		padding: var(--space-3);
		color: var(--ink);
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-float);
	}

	.alert {
		border: 2px solid var(--ink);
	}

	@media (width < 720px) {
		aside {
			box-shadow: none;
		}
	}
</style>
