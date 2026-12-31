<script lang="ts">
	import type { Snippet } from 'svelte';
	import Button from './Button.svelte';

	type Ids = { id: string; describedby: string | undefined };

	let {
		label,
		readout,
		hint,
		role,
		changed = false,
		inline = false,
		onreset,
		children
	}: {
		label: string;
		readout?: string;
		hint?: string;
		role?: 'group' | 'radiogroup';
		changed?: boolean;
		// label, control and value on one line
		inline?: boolean;
		onreset?: () => void;
		children: Snippet<[Ids]>;
	} = $props();

	const id = $props.id();
	const describedby = $derived(hint && `${id}-hint`);
</script>

<div class={['field', { inline, group: role }]} {role} aria-labelledby={role && `${id}-label`}>
	<div class="top">
		{#if changed && !(inline && onreset)}<i class="dot"></i>{/if}
		{#if role}
			<span class="ui name" id="{id}-label">{label}</span>
		{:else}
			<label class="ui name" for={id}>{label}</label>
		{/if}
		{#if readout}<span class="readout">{readout}</span>{/if}
		{#if changed && onreset}
			<Button variant="quiet" icon aria-label="Reset {label}" onclick={onreset}>↺</Button>
		{/if}
	</div>
	{@render children({ id, describedby })}
	{#if hint}<p class="small hint" id={describedby}>{hint}</p>{/if}
</div>

<style>
	.top {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--size-control);
	}

	.name {
		flex: 1;
	}

	.dot {
		width: var(--space-2);
		height: var(--space-2);
		background: var(--ink);
		border-radius: var(--radius-round);
	}

	.inline {
		display: grid;
		grid-template-columns: 38px 1fr 38px var(--space-5);
		grid-template-areas: 'name control readout reset' 'hint hint hint hint';
		column-gap: var(--space-2);
		align-items: center;
	}

	.inline.group {
		grid-template-columns: auto 1fr var(--space-5);
		grid-template-areas: 'name control reset' 'hint hint hint';
	}

	.inline .top {
		display: contents;
	}

	.inline .name {
		grid-area: name;
	}

	.inline .readout {
		grid-area: readout;
		text-align: right;
	}

	.inline .dot,
	.inline .top :global(button) {
		grid-area: reset;
		justify-self: center;
	}

	.inline .top :global(button) {
		width: var(--space-5);
		height: var(--space-5);
	}

	.inline .hint {
		grid-area: hint;
	}

	.readout,
	.hint {
		color: var(--ink-muted);
	}
</style>
