<script lang="ts">
	import type { ResolvedLesson } from '#lib/guides/lesson.ts';
	import Button from './Button.svelte';

	let {
		lessons,
		onstart,
		forced
	}: {
		lessons: readonly ResolvedLesson[];
		onstart: (lesson: ResolvedLesson) => void;
		forced?: 'hover' | 'focus';
	} = $props();
	const uid = $props.id();
</script>

<ul>
	{#each lessons as lesson, index (lesson.id)}
		{@const { id, start, steps } = lesson}
		<li>
			<Button
				variant={index === 0 ? 'primary' : 'plain'}
				aria-describedby="{uid}-{id}"
				class={forced && `is-${forced}`}
				onclick={() => onstart(lesson)}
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
