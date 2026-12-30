<script lang="ts">
	import type { Highlight } from '#lib/guides/highlight.ts';

	let { highlight }: { highlight: Highlight } = $props();

	const { name, why, kind, parallelTo, squareTo, carriedAlong, reference, angleTo, madeBy } =
		$derived(highlight);
	const list = (names: readonly string[]) => names.join(', ') || 'nothing drawn';
	const degrees = (angle: number) => `${Number(angle.toFixed(1))}°`;
</script>

<section aria-label="Highlighted {kind === 'point' ? 'point' : 'line'}">
	<h2 class="ui-strong">{name}</h2>
	<p class="ui">{why}</p>
	{#if kind === 'curve'}
		<p class="ui">A curve: follow it round the form.</p>
	{/if}
	{#if parallelTo || angleTo || madeBy?.length}
		<dl class="ui">
			{#if parallelTo}
				<dt>
					{#if carriedAlong}
						Its upright bars are parallel on the paper to
					{:else if kind === 'paper'}
						Parallel on the paper to
					{:else}
						Parallel to
					{/if}
				</dt>
				<dd>{list(parallelTo)}</dd>
			{/if}
			{#if carriedAlong}
				<dt>Its dashed line starts parallel on the paper to</dt>
				<dd>{carriedAlong}</dd>
			{/if}
			{#if squareTo}
				<dt>At a right angle on the paper to</dt>
				<dd>{squareTo}</dd>
			{/if}
			{#if reference}
				<dt>Angle to the Reference line</dt>
				<dd>
					{#if reference.itself}
						This is the Reference line
					{:else}
						<span class="readout">{degrees(reference.angle)}</span> to {reference.label}
					{/if}
				</dd>
			{/if}
			{#if angleTo}
				<dt>Not parallel now. Its angle</dt>
				<dd><span class="readout">{degrees(angleTo.angle)}</span> to {angleTo.label}</dd>
			{/if}
			{#if madeBy?.length}
				<dt>Lines that make it</dt>
				<dd>{list(madeBy)}</dd>
			{/if}
		</dl>
	{/if}
</section>

<style>
	section {
		display: grid;
		gap: var(--space-2);
		padding: var(--space-3) var(--space-4);
		border-top: 1px solid var(--rule);
	}

	dl {
		display: grid;
		gap: var(--space-1);
		margin: 0;
	}

	dt {
		font: var(--type-label);
	}

	dd {
		margin: 0;
	}
</style>
