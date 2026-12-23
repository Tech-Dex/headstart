<script lang="ts">
	import BeginnerNotice from '#lib/components/BeginnerNotice.svelte';
	import GroupHeading from '#lib/components/GroupHeading.svelte';
	import GuideCard from '#lib/components/GuideCard.svelte';
	import HowToUseNotice from '#lib/components/HowToUseNotice.svelte';
	import { GROUPS, guidesInGroup } from '#lib/guides/index.ts';
</script>

<main>
	<h1 class="display">headstart</h1>
	<p class="lead">
		Learn to draw heads, hands and more with interactive guides you can turn, tilt and follow step
		by step, right in your browser.
	</p>
	<BeginnerNotice />
	<HowToUseNotice />

	{#each GROUPS as group (group.id)}
		<section>
			<GroupHeading {group} />
			<ul>
				{#each guidesInGroup(group.id) as guide (guide.id)}
					<li><GuideCard {guide} /></li>
				{/each}
			</ul>
		</section>
	{/each}
</main>

<style>
	main {
		display: grid;
		gap: var(--space-5);
		max-width: var(--size-page);
		margin: 0 auto;
		padding: var(--space-7) var(--space-5) var(--space-8);
	}

	.lead {
		max-width: var(--size-measure);
		margin-top: calc(-1 * var(--space-3));
		color: var(--ink-muted);
	}

	section {
		margin-top: var(--space-4);
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--size-card-min), 1fr));
		gap: var(--space-3);
		margin-top: var(--space-3);
		padding: 0;
		list-style: none;
	}
</style>
