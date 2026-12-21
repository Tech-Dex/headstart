<script lang="ts">
	import GroupHeading from '#lib/components/GroupHeading.svelte';
	import PathItem from '#lib/components/PathItem.svelte';
	import { GROUPS, GUIDES } from '#lib/guides/index.ts';
</script>

<main>
	<h1 class="display">Learn</h1>

	<ol>
		{#each GUIDES as guide, index (guide.id)}
			<li>
				{#if guide.group !== GUIDES[index - 1]?.group}
					<GroupHeading group={GROUPS.find((group) => group.id === guide.group)!} />
				{/if}
				<PathItem {guide} number={index + 1} />
			</li>
		{/each}
	</ol>
</main>

<style>
	main {
		display: grid;
		gap: var(--space-5);
		max-width: var(--size-measure);
		margin: 0 auto;
		padding: var(--space-7) var(--space-5) var(--space-8);
	}

	ol {
		padding: 0;
		list-style: none;
	}

	li:has(:global(h2)):not(:first-child) {
		margin-top: var(--space-6);
	}

	li :global(h2) {
		margin-bottom: var(--space-2);
	}
</style>
