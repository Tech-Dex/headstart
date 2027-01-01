<script lang="ts" generics="Id extends string">
	let {
		name,
		options,
		chosen,
		onchoose,
		disabled = false,
		forced
	}: {
		// shared by the swatches of one choice
		name: string;
		options: readonly { id: Id; label: string; colour: `--${string}` }[];
		chosen: Id;
		onchoose: (id: Id) => void;
		disabled?: boolean;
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
			{disabled}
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

	/* a ring of the panel between the colour and the ink, so the mark shows on every tone */
	input:checked {
		border: 2px solid var(--panel);
		box-shadow: 0 0 0 2px var(--ink);
	}

	input:is(:hover, .is-hover):not(:checked, :disabled) {
		box-shadow: 0 0 0 2px var(--sunk);
	}

	input:is(:focus-visible, .is-focus) {
		outline: 2px solid var(--focus);
		outline-offset: 4px;
	}

	input:disabled {
		opacity: 0.45;
		cursor: default;
	}
</style>
