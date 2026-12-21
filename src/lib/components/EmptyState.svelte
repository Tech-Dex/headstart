<script lang="ts">
	let { title, hint, arrow = false }: { title: string; hint: string; arrow?: boolean } = $props();
</script>

<div>
	<p class="ui-strong">{title}</p>
	<p class="small">{hint}</p>
	{#if arrow}
		<svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
			<path d="M6 6 C 18 30, 34 36, 52 36 M44 29 L 53 36 L 43 41" />
		</svg>
	{/if}
</div>

<style>
	div {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-5);
		color: var(--ink-muted);
		text-align: center;
		border: 1px dashed var(--rule-strong);
		border-radius: var(--radius-md);
	}

	.ui-strong {
		color: var(--ink);
	}

	svg {
		fill: none;
		stroke: var(--ink-muted);
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
