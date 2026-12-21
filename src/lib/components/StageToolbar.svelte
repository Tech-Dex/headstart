<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="toolbar" role="toolbar" aria-label="Stage tools">{@render children()}</div>

<style>
	.toolbar {
		position: absolute;
		top: var(--space-3);
		right: var(--space-3);
		display: flex;
		gap: var(--space-1);
		padding: var(--space-1);
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-float);
	}
</style>
