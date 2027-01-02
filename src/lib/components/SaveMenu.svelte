<script lang="ts">
	import { tick } from 'svelte';
	import { DropdownMenu } from 'bits-ui';
	import Button from './Button.svelte';
	import type { FailedSave, SaveAs } from './failed-save.ts';

	let {
		onsave,
		saving = false,
		failed,
		open = false,
		forced,
		...menu
	}: Omit<DropdownMenu.ContentProps, 'child' | 'children'> & {
		// none while the Stage is not ready to be saved
		onsave?: (as: SaveAs) => Promise<void>;
		saving?: boolean;
		failed?: FailedSave;
		open?: boolean;
		forced?: 'hover' | 'focus';
	} = $props();

	let trigger = $state<HTMLElement | null>(null);
	let list = $state<HTMLElement | null>(null);

	const ENTRIES: { as: SaveAs; name: string }[] = [
		{ as: 'png', name: 'PNG' },
		{ as: 'upright', name: 'ORA, A4 upright' },
		{ as: 'wide', name: 'ORA, A4 wide' }
	];

	async function save(as: SaveAs) {
		await onsave?.(as);
		await tick();
		// the menu could not give the focus back to a disabled button; after a quick save it is still closing
		const at = document.activeElement;
		if (at === document.body || list?.contains(at)) trigger?.focus({ preventScroll: true });
	}
</script>

{#if failed}
	<p class="small failed" role="alert">The file could not be saved. {failed.reason}</p>
{/if}
<DropdownMenu.Root {open}>
	<DropdownMenu.Trigger bind:ref={trigger} disabled={!onsave || saving}>
		{#snippet child({ props })}
			<Button class={forced && `is-${forced}`} {...props}>
				{#if saving}Saving…{:else}Save <span aria-hidden="true">▾</span>{/if}
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content
		bind:ref={list}
		side="top"
		align="end"
		sideOffset={8}
		collisionPadding={16}
		preventScroll={false}
		{...menu}
	>
		{#snippet child({ wrapperProps, props })}
			<div {...wrapperProps}>
				<div {...props} class="menu">
					{#each ENTRIES as { as, name }, i (as)}
						<DropdownMenu.Item disabled={!onsave} onSelect={() => save(as)}>
							{#snippet child({ props })}
								<div {...props} class={['entry', i === 0 && forced && `is-${forced}`]}>{name}</div>
							{/snippet}
						</DropdownMenu.Item>
					{/each}
				</div>
			</div>
		{/snippet}
	</DropdownMenu.Content>
</DropdownMenu.Root>

<style>
	.failed {
		order: -1;
		flex-basis: 100%;
		padding: var(--space-2);
		background: var(--tint-alert);
		border-radius: var(--radius-sm);
	}

	.menu {
		min-width: var(--bits-dropdown-menu-anchor-width);
		padding: var(--space-1);
		background: var(--panel);
		color: var(--ink);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-float);
	}

	.entry {
		padding: var(--space-1) var(--space-2);
		font: var(--type-ui-strong);
		border-radius: var(--radius-sm);
		cursor: pointer;
	}

	.entry:is([data-highlighted], .is-hover) {
		background: var(--sunk);
	}

	.entry[data-disabled] {
		opacity: 0.45;
		cursor: default;
	}
</style>
