<script lang="ts">
	import ShapeNote from './ShapeNote.svelte';

	let {
		number,
		count,
		title,
		caption,
		onPaper,
		notes = [],
		pastel
	}: {
		number: number;
		count: number;
		title: string;
		caption: string;
		onPaper: string;
		// how far each mark of this Step is from its standard place
		notes?: readonly string[];
		pastel: `--tint-${string}`;
	} = $props();
</script>

<section aria-label="Lesson">
	<div class="progress">
		<p class="readout muted">Step {number} of {count}</p>
		<div class="ticks" aria-hidden="true" style:--now="var({pastel})">
			{#each Array(count).keys() as i (i)}
				<i class={{ done: i + 1 < number, now: i + 1 === number }}></i>
			{/each}
		</div>
	</div>
	<h2 class="heading">{title}</h2>
	<div class="text">
		<p class="body">{caption}</p>
		<div>
			<p class="body"><b>On paper:</b> {onPaper}</p>
			{#if notes.length > 0}<ShapeNote lines={notes} />{/if}
		</div>
	</div>
</section>

<style>
	section {
		display: grid;
		align-content: start;
		gap: var(--space-2);
		padding: var(--space-4);
	}

	.text {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-6);
	}

	.text > * {
		flex: 1 1 var(--size-card-min);
		max-width: var(--size-measure);
	}

	.text > div {
		display: grid;
		align-content: start;
		gap: var(--space-2);
	}

	.text > :first-child {
		flex-grow: 2;
	}

	.progress {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}

	.muted {
		color: var(--ink-muted);
	}

	.ticks {
		display: flex;
		flex: 1;
		gap: 2px;
	}

	.ticks i {
		flex: 1;
		height: var(--space-2);
		background: var(--sunk);
		border: 1px solid var(--rule);
	}

	.ticks .done {
		background: var(--ink);
		border-color: var(--ink);
	}

	.ticks .now {
		background: var(--now);
		border-color: var(--ink);
	}
</style>
