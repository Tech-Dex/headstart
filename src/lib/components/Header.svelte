<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { groupOf, GUIDES, neighbours, type Guide } from '#lib/guides/index.ts';
	import { getTheme } from '#lib/state/theme.svelte.ts';
	import Button from './Button.svelte';
	import GroupHeading from './GroupHeading.svelte';
	import GuideMenu from './GuideMenu.svelte';

	let {
		route,
		guide = page.data.guide,
		lesson = page.data.lesson,
		guides = GUIDES,
		forced
	}: {
		route?: string;
		guide?: Guide;
		lesson?: string;
		guides?: readonly Guide[];
		forced?: 'hover' | 'focus';
	} = $props();

	const pageNames: Record<string, string> = { '/': 'Home', '/learn': 'Learn' };
	const theme = getTheme();

	const current = $derived(route ?? page.route.id ?? '');
	const name = $derived(pageNames[current]);
	const { previous, next } = $derived(neighbours(guide?.id ?? '', guides));
</script>

{#snippet neighbour(to: Guide, label: string, text: string)}
	<a
		class={['link', forced && `is-${forced}`]}
		href="{resolve('/[guide]/[...rest]', { guide: to.id, rest: '' })}/"
		aria-label="{label}: {to.title}"
	>
		{text}
	</a>
{/snippet}

<header>
	<a class="wordmark" href={resolve('/')}>headstart</a>
	{#if name}
		<nav class="crumb" aria-label="Breadcrumb"><b>{name}</b></nav>
	{:else if guide}
		<nav class="crumb" aria-label="Breadcrumb">
			<GroupHeading group={groupOf(guide)} tag="span" />
			<span class="slash" aria-hidden="true">/</span>
			{#if lesson}
				<a href="{resolve('/[guide]/[...rest]', { guide: guide.id, rest: '' })}/">{guide.title}</a>
				<span class="slash" aria-hidden="true">/</span>
				<span class="ui">{lesson}</span>
			{:else}
				<b>{guide.title}</b>
			{/if}
		</nav>
	{/if}
	<span class="spacer"></span>
	{#if previous || next}
		<nav class="neighbours" aria-label="Previous and next Guide">
			{#if previous}{@render neighbour(previous, 'Previous Guide', '◀ prev')}{/if}
			{#if next}{@render neighbour(next, 'Next Guide', 'next ▶')}{/if}
		</nav>
	{/if}
	<GuideMenu />
	<a
		class={['link', forced && `is-${forced}`]}
		href="{resolve('/learn')}/"
		aria-current={current === '/learn' ? 'page' : undefined}
	>
		Learn
	</a>
	<!-- shortcut: no /resources route until the head phase; use resolve('/resources') then. -->
	<a class={['link', forced && `is-${forced}`]} href="{resolve('/')}resources/">Resources</a>
	<Button
		variant="quiet"
		icon
		aria-label="Switch to {theme.next} theme"
		onclick={() => theme.toggle()}
	>
		<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
			{#if theme.current === 'dark'}
				<circle cx="10" cy="10" r="3.5" />
				<path
					d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4"
				/>
			{:else}
				<path d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8Z" />
			{/if}
		</svg>
	</Button>
</header>

<style>
	header {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		height: var(--size-header);
		padding: 0 var(--space-4);
		background: var(--ground);
		border-bottom: 1px solid var(--rule);
	}

	.wordmark {
		text-decoration: none;
	}

	.crumb {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font: var(--type-ui-strong);
		white-space: nowrap;
	}

	.slash {
		color: var(--ink-muted);
	}

	.neighbours {
		display: flex;
		gap: var(--space-2);
		white-space: nowrap;
	}

	.link {
		display: inline-flex;
		align-items: center;
		height: var(--size-control);
		padding: 0 var(--space-3);
		font: var(--type-ui-strong);
		text-decoration: none;
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
	}

	.link:is(:hover, .is-hover) {
		background: var(--sunk);
		border-color: var(--rule-strong);
	}

	.link[aria-current='page'] {
		text-decoration: underline;
		text-underline-offset: var(--space-1);
	}

	.spacer {
		flex: 1;
	}

	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
	}

	/* shortcut: the header wraps until the mobile layout is decided; replace it then. */
	@media (width < 720px) {
		header {
			flex-wrap: wrap;
			gap: 0 var(--space-2);
			height: auto;
			min-height: var(--size-header);
			padding-block: var(--space-2);
		}

		.spacer {
			flex-basis: 100%;
		}
	}
</style>
