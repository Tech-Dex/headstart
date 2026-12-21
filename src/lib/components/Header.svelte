<script lang="ts">
	import { resolve } from '$app/paths';
	import { getTheme } from '#lib/state/theme.svelte.ts';
	import Button from './Button.svelte';

	const theme = getTheme();
	const next = $derived(theme.current === 'dark' ? 'light' : 'dark');
</script>

<header>
	<a class="wordmark" href={resolve('/')}>headstart</a>
	<Button variant="quiet" icon aria-label="Switch to {next} theme" onclick={() => theme.toggle()}>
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
		justify-content: space-between;
		gap: var(--space-4);
		height: var(--size-header);
		padding: 0 var(--space-4);
		background: var(--ground);
		border-bottom: 1px solid var(--rule);
	}

	.wordmark {
		font: 700 20px/1 var(--font-sans);
		letter-spacing: -0.02em;
		text-decoration: none;
	}

	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
	}
</style>
