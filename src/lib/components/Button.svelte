<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = HTMLButtonAttributes & {
		variant?: 'primary' | 'plain' | 'quiet';
		icon?: boolean;
	};

	let {
		variant = 'plain',
		icon = false,
		type = 'button',
		class: className,
		children,
		...rest
	}: Props = $props();
</script>

<button class={[variant, { icon }, className]} {type} {...rest}>{@render children?.()}</button>

<style>
	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-1);
		height: var(--size-control);
		padding: 0 var(--space-3);
		font: var(--type-ui-strong);
		color: var(--ink);
		background: var(--raised);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-sm);
		cursor: pointer;
		white-space: nowrap;
	}

	button:is(:hover, .is-hover):not(:disabled) {
		background: var(--sunk);
	}

	button:disabled {
		opacity: 0.45;
		cursor: default;
	}

	.quiet {
		background: transparent;
		border-color: transparent;
	}

	.quiet:is(:hover, .is-hover):not(:disabled) {
		background: var(--sunk);
		border-color: var(--rule);
	}

	.primary,
	[aria-pressed='true'],
	[aria-expanded='true'] {
		background: var(--ink);
		color: var(--on-ink);
		border-color: var(--ink);
	}

	.primary:is(:hover, .is-hover):not(:disabled),
	[aria-pressed='true']:is(:hover, .is-hover):not(:disabled),
	[aria-expanded='true']:is(:hover, .is-hover):not(:disabled) {
		background: var(--ink);
		filter: brightness(1.25);
	}

	.icon {
		width: var(--size-control);
		padding: 0;
	}
</style>
