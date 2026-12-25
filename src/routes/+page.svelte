<script lang="ts">
	import { resolve } from '$app/paths';
	import BeginnerNotice from '#lib/components/BeginnerNotice.svelte';
	import GroupHeading from '#lib/components/GroupHeading.svelte';
	import GuideCard from '#lib/components/GuideCard.svelte';
	import Notice from '#lib/components/Notice.svelte';
	import { GROUPS, guidesInGroup } from '#lib/guides/index.ts';
</script>

<main>
	<h1 class="display">headstart</h1>
	<p class="lead">
		Learn to draw heads, hands and more with interactive guides you can turn, tilt and follow step
		by step, right in your browser.
	</p>
	<div class="notices">
		<BeginnerNotice />
		<Notice title="Not sure where to start?">
			Many artists say perspective is the big one to learn, so you can start there. The
			<a href="{resolve('/learn')}/">Learn page</a> shows the order I had in mind, but feel free to
			go your own way. Just want to play around and see the cool features? Open the
			<a href="{resolve('/[guide]/[...rest]', { guide: 'head', rest: '' })}/">head</a>: it is the
			first guide I made, and headstart is named after it.
		</Notice>
	</div>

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

	.notices {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--size-rail)), 1fr));
		gap: var(--space-3);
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
