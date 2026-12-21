<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = HTMLButtonAttributes & {
		variant?: 'primary' | 'plain' | 'quiet';
		icon?: boolean;
	};

	let { variant = 'plain', icon = false, type = 'button', children, ...rest }: Props = $props();
</script>

<button class={[variant, { icon }]} {type} {...rest}>{@render children?.()}</button>

<style>
	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-1);
		height: var(--size-control);
		padding: 0 var(--space-3);
		font: 700 14px/20px var(--font-sans);
		color: var(--ink);
		background: var(--raised);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-sm);
		cursor: pointer;
		white-space: nowrap;
	}

	button:hover:not(:disabled) {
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

	.quiet:hover:not(:disabled) {
		background: var(--sunk);
		border-color: var(--rule);
	}

	.primary,
	[aria-pressed='true'] {
		background: var(--ink);
		color: var(--on-ink);
		border-color: var(--ink);
	}

	.primary:hover:not(:disabled),
	[aria-pressed='true']:hover:not(:disabled) {
		background: var(--ink);
		filter: brightness(1.25);
	}

	.icon {
		width: var(--size-control);
		padding: 0;
	}
</style>
