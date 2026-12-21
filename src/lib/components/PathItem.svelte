<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Guide } from '#lib/guides/index.ts';

	let { guide, number, forced }: { guide: Guide; number: number; forced?: 'hover' | 'focus' } =
		$props();
</script>

<div class={['item', guide.status === 'soon' && 'soon']}>
	<span class="readout number">{number}</span>
	<div>
		<h3 class="heading">
			{#if guide.status === 'ready'}
				<a
					class={forced && `is-${forced}`}
					href="{resolve('/[guide]/[...rest]', { guide: guide.id, rest: '' })}/"
				>
					{guide.title}
				</a>
			{:else}
				{guide.title} <em class="tag">Soon</em>
			{/if}
		</h3>
		<p class="ui">{guide.blurb}</p>
	</div>
</div>

<style>
	.item {
		display: grid;
		grid-template-columns: var(--space-6) 1fr;
		align-items: baseline;
		gap: var(--space-3);
		padding: var(--space-3) 0;
		border-bottom: 1px solid var(--rule);
	}

	.number,
	p,
	.soon h3 {
		color: var(--ink-muted);
	}

	a.is-hover {
		text-decoration-thickness: 2px;
	}

	.tag {
		margin-left: var(--space-1);
		padding: 0 var(--space-2);
		font: var(--type-small);
		font-style: normal;
		vertical-align: 2px;
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-pill);
	}
</style>
