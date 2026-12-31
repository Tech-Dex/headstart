<script lang="ts">
	import type { Line, ShowMap } from '#lib/guides/lesson.ts';

	let {
		lines,
		step,
		show,
		ontoggle,
		forced
	}: {
		lines: readonly Line[];
		step?: ShowMap;
		show: ShowMap;
		ontoggle: (id: string, shown: boolean) => void;
		forced?: 'hover' | 'focus';
	} = $props();

	const layers = $derived(lines.filter((line) => !line.box && !line.bodyBox));
	const inStep = $derived(step ? layers.filter((line) => line.id in step) : []);
	const others = $derived(step ? layers.filter((line) => !(line.id in step)) : layers);
</script>

{#snippet rows(list: readonly Line[])}
	<ul>
		{#each list as line (line.id)}
			<li>
				<label class={forced && `is-${forced}`}>
					<input
						type="checkbox"
						checked={line.id in show}
						onchange={(event) => ontoggle(line.id, event.currentTarget.checked)}
					/>
					<i style:background="var({line.colour})"></i>
					{line.label}
				</label>
			</li>
		{/each}
	</ul>
{/snippet}

{#if step}
	<section class="step">
		<h3 class="label">This step</h3>
		{@render rows(inStep)}
	</section>
	<details>
		<summary class="label">All layers</summary>
		{@render rows(others)}
	</details>
{:else}
	<h3 class="label">All layers</h3>
	{@render rows(others)}
{/if}

<style>
	ul {
		display: grid;
		gap: 2px;
		padding: 0;
		margin: var(--space-1) 0 var(--space-2);
		list-style: none;
	}

	label {
		display: grid;
		grid-template-columns: var(--space-4) var(--size-swatch) 1fr;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-1);
		font: var(--type-ui);
		border-radius: var(--radius-sm);
		cursor: pointer;
	}

	label:is(:hover, .is-hover) {
		background: var(--sunk);
	}

	.step label {
		font: var(--type-ui-strong);
	}

	input {
		width: var(--space-4);
		height: var(--space-4);
		margin: 0;
		accent-color: var(--ink);
	}

	i {
		height: var(--space-1);
		outline: 2px solid var(--canvas-paper);
	}

	summary {
		cursor: pointer;
	}
</style>
