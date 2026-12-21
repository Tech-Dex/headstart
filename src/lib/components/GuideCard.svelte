<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Guide } from '#lib/guides/index.ts';

	let { guide, forced }: { guide: Guide; forced?: 'hover' | 'focus' } = $props();
</script>

{#if guide.status === 'ready'}
	<a
		class={['card', forced && `is-${forced}`]}
		href="{resolve('/[guide]/[...rest]', { guide: guide.id, rest: '' })}/"
	>
		<h3 class="heading">{guide.title}</h3>
		<p class="ui">{guide.blurb}</p>
	</a>
{:else}
	<div class="card soon">
		<h3 class="heading">{guide.title} <em class="tag">Soon</em></h3>
		<p class="ui">{guide.blurb}</p>
	</div>
{/if}

<style>
	.card {
		display: grid;
		gap: var(--space-2);
		align-content: start;
		height: 100%;
		padding: var(--space-4);
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		text-decoration: none;
	}

	a:is(:hover, .is-hover) {
		border-color: var(--ink);
	}

	p {
		color: var(--ink-muted);
	}

	.soon {
		background: var(--panel);
	}

	.soon h3 {
		color: var(--ink-muted);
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
