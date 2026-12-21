<script lang="ts">
	import { resolve } from '$app/paths';
	import { GROUPS, GUIDES, guidesInGroup, type Guide } from '#lib/guides/index.ts';

	let {
		guides = GUIDES,
		forced,
		onchoose
	}: { guides?: readonly Guide[]; forced?: 'hover' | 'focus'; onchoose?: () => void } = $props();
</script>

<nav aria-label="Guides">
	{#each GROUPS as group (group.id)}
		<section style:--tint="var({group.pastel})">
			<h2 class="label">{group.title}</h2>
			<ul>
				{#each guidesInGroup(group.id, guides) as guide (guide.id)}
					<li>
						{#if guide.status === 'ready'}
							<a
								href="{resolve('/[guide]/[...rest]', { guide: guide.id, rest: '' })}/"
								class={forced && `is-${forced}`}
								onclick={onchoose}
							>
								{guide.title}<span class="small">{guide.blurb}</span>
							</a>
						{:else}
							<span class="soon">
								{guide.title}<em class="tag">Soon</em><span class="small">{guide.blurb}</span>
							</span>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</nav>

<style>
	nav {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: var(--space-5);
		padding: var(--space-4);
		background: var(--raised);
		color: var(--ink);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-float);
	}

	h2 {
		display: inline-flex;
		align-items: center;
		height: var(--space-5);
		padding: 0 var(--space-2);
		background: var(--tint);
		border-radius: var(--radius-pill);
	}

	ul {
		display: grid;
		gap: 2px;
		margin: var(--space-2) 0 0;
		padding: 0;
		list-style: none;
	}

	a,
	.soon {
		display: block;
		padding: var(--space-1) var(--space-2);
		font: var(--type-ui-strong);
		border-radius: var(--radius-sm);
		text-decoration: none;
	}

	a:is(:hover, .is-hover) {
		background: var(--sunk);
	}

	.soon {
		font: var(--type-ui);
		color: var(--ink-muted);
	}

	.small {
		display: block;
		color: var(--ink-muted);
	}

	.tag {
		margin-left: var(--space-1);
		padding: 0 var(--space-2);
		font: var(--type-small);
		font-style: normal;
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-pill);
	}
</style>
