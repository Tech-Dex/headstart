<script lang="ts">
	let {
		number,
		count,
		title,
		caption,
		onPaper,
		pastel
	}: {
		number: number;
		count: number;
		title: string;
		caption: string;
		onPaper: string;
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
	<p class="body">{caption}</p>
	<p class="body"><b>On paper:</b> {onPaper}</p>
</section>

<style>
	section {
		display: grid;
		gap: var(--space-2);
		padding: var(--space-4);
		border-top: 1px solid var(--rule);
	}

	p {
		max-width: var(--size-measure);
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
