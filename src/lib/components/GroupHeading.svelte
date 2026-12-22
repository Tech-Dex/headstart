<script lang="ts">
	import type { Group } from '#lib/guides/index.ts';

	let { group, tag = 'h2' }: { group: Group; tag?: 'h2' | 'span' } = $props();
</script>

<svelte:element this={tag} class="label" style:background="var({group.pastel})">
	{group.title}
</svelte:element>

<style>
	.label {
		display: inline-flex;
		align-items: center;
		height: var(--space-5);
		padding: 0 var(--space-2);
		border-radius: var(--radius-pill);
	}
</style>
