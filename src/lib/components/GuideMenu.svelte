<script lang="ts">
	import { Popover } from 'bits-ui';
	import Button from './Button.svelte';
	import GuideList from './GuideList.svelte';

	let open = $state(false);
</script>

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button variant="quiet" {...props}>Guides <span aria-hidden="true">▾</span></Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content align="end" sideOffset={8} collisionPadding={16}>
			<div class="panel">
				<GuideList onchoose={() => (open = false)} />
			</div>
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>

<style>
	.panel {
		width: min(1000px, calc(100vw - 2 * var(--space-4)));
		max-height: var(--bits-popover-content-available-height);
		overflow: auto;
	}
</style>
