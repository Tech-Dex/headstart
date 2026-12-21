<script lang="ts">
	import type { Group } from '#lib/guides/index.ts';

	let { group }: { group: Group } = $props();
</script>

<h2 class="label" style:background="var({group.pastel})">{group.title}</h2>

<style>
	h2 {
		display: inline-flex;
		align-items: center;
		height: var(--space-5);
		padding: 0 var(--space-2);
		border-radius: var(--radius-pill);
	}
</style>
