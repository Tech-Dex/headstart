<script lang="ts" generics="Id extends string">
	let {
		name,
		options,
		chosen,
		onchoose,
		forced
	}: {
		name: string;
		options: readonly { id: Id; label: string; colour: `--${string}` }[];
		chosen: Id;
		onchoose: (id: Id) => void;
		forced?: 'hover' | 'focus';
	} = $props();
</script>

<div class="swatches">
	{#each options as { id, label, colour } (id)}
		<input
			type="radio"
			class={forced && `is-${forced}`}
			{name}
			value={id}
			title={label}
			aria-label={label}
			checked={chosen === id}
			style:background-color="var({colour})"
			onchange={() => onchoose(id)}
		/>
	{/each}
</div>

<style>
	.swatches {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		padding: var(--space-1);
	}

	input {
		width: var(--size-skin);
		height: var(--size-skin);
		margin: 0;
		appearance: none;
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-round);
		cursor: pointer;
	}

	/* a gap between the ink and the colour, so the mark shows on every tone */
	input:checked {
		padding: 2px;
		background-clip: content-box;
		border: 2px solid var(--ink);
	}

	input:is(:hover, .is-hover):not(:checked) {
		box-shadow: 0 0 0 2px var(--sunk);
	}

	input:is(:focus-visible, .is-focus) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
</style>
