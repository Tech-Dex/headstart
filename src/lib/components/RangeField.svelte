<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Field from './Field.svelte';

	type Props = Omit<HTMLInputAttributes, 'value' | 'oninput'> & {
		label: string;
		readout: string;
		hint?: string;
		range: { min: number; max: number; step: number; default: number };
		value: number;
		changed?: boolean;
		// label, slider and value on one line
		inline?: boolean;
		// the words at its low and its high end
		ends?: readonly [string, string];
		onvalue: (value: number) => void;
		onreset?: () => void;
	};

	let {
		label,
		readout,
		hint,
		range,
		value,
		changed,
		inline,
		ends,
		onvalue,
		onreset,
		class: className,
		...rest
	}: Props = $props();

	const tick = $derived((range.default - range.min) / (range.max - range.min));
</script>

<Field {label} {readout} {hint} {changed} {inline} {onreset}>
	{#snippet children({ id, describedby })}
		<input
			{id}
			class={className}
			type="range"
			min={range.min}
			max={range.max}
			step={range.step}
			{value}
			aria-valuetext={readout}
			aria-describedby={describedby}
			style:--tick={tick}
			oninput={(event) => onvalue(event.currentTarget.valueAsNumber)}
			{...rest}
		/>
		{#if ends}
			<div class="ends small">
				<span>{ends[0]}</span>
				<span>{ends[1]}</span>
			</div>
		{/if}
	{/snippet}
</Field>

<style>
	input {
		--thumb: var(--space-2);
		--track:
			linear-gradient(var(--ink-muted), var(--ink-muted)) 0 50% / 100% 1px no-repeat,
			linear-gradient(var(--rule-strong), var(--rule-strong))
				calc(var(--thumb) / 2 + (100% - var(--thumb)) * var(--tick)) 50% / 2px var(--space-3)
				no-repeat;
		display: block;
		width: 100%;
		height: var(--space-5);
		margin: 0;
		appearance: none;
		background: transparent;
		cursor: pointer;
	}

	input::-webkit-slider-runnable-track {
		height: var(--space-5);
		background: var(--track);
	}

	input::-moz-range-track {
		height: var(--space-5);
		background: var(--track);
	}

	input::-webkit-slider-thumb {
		width: var(--thumb);
		height: var(--space-5);
		appearance: none;
		background: var(--ink);
		border: 0;
	}

	input::-moz-range-thumb {
		width: var(--thumb);
		height: var(--space-5);
		background: var(--ink);
		border: 0;
	}

	input:is(:hover, .is-hover):not(:disabled) {
		background: var(--sunk);
		border-radius: var(--radius-sm);
	}

	.ends {
		display: flex;
		justify-content: space-between;
		color: var(--ink-muted);
	}

	input:disabled {
		opacity: 0.45;
		cursor: default;
	}
</style>
