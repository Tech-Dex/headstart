<script lang="ts">
	// shortcut: the words name the head; move them into the Lesson data when a second Guide gets a long Lesson.
	import StageNote from './StageNote.svelte';

	let {
		shows,
		href,
		forced
	}: { shows: readonly string[]; href: string; forced?: 'hover' | 'focus' } = $props();
</script>

<StageNote label="Long lesson note" alert={false}>
	<p class="heading">This is the long lesson</p>
	<div class="ui">
		<p>It shows things that are easy to miss when you first look at a head:</p>
		<ul>
			{#each shows as item (item)}
				<li>{item}</li>
			{/each}
		</ul>
	</div>
	<p class="ui">
		You do not need to remember them all. If it is too much, start with
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the page resolves it -->
		<a class={forced && `is-${forced}`} {href}>the simplified lesson</a>.
	</p>
</StageNote>

<style>
	ul {
		padding-left: var(--space-4);
	}

	a.is-hover {
		text-decoration-thickness: 2px;
	}
</style>
