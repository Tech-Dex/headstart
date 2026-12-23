<script lang="ts">
	import type { ResolvedLesson } from '#lib/guides/lesson.ts';
	import Button from './Button.svelte';

	let {
		lessons,
		onstart
	}: {
		lessons: readonly Pick<ResolvedLesson, 'id' | 'start' | 'steps'>[];
		onstart: (lesson: string) => void;
	} = $props();
	const uid = $props.id();
</script>

<ul>
	{#each lessons as { id, start, steps }, index (id)}
		<li>
			<Button
				variant={index === 0 ? 'primary' : 'plain'}
				aria-describedby="{uid}-{id}"
				onclick={() => onstart(id)}
			>
				{start.label}
			</Button>
			<p class="small" id="{uid}-{id}">{steps.length} Steps. {start.text}</p>
		</li>
	{/each}
</ul>

<style>
	ul,
	li {
		display: grid;
		gap: var(--space-2);
	}

	ul {
		gap: var(--space-3);
		padding: 0;
		list-style: none;
	}

	p {
		color: var(--ink-muted);
	}
</style>
