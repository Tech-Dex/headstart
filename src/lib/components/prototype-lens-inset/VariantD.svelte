<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import { getHeadSettings } from '#lib/state/head.svelte.ts';
	import { nameOf, wordsFor } from './lens.ts';
	import SideDrawing from './SideDrawing.svelte';
	import VariantC from './VariantC.svelte';

	const settings = getHeadSettings();
	const lens = $derived(settings.view.lens);
	let open = $state(true);
	let compare = $state(false);
	let last: number | undefined;

	$effect(() => {
		if (last !== undefined && last !== lens) open = true;
		last = lens;
	});
</script>

<div class="edge">
	<div class={['dock', { open }]}>
		<Button
			class="toggle"
			variant={open ? 'quiet' : 'plain'}
			aria-label={open ? 'Hide the lens drawing' : 'Show the lens drawing'}
			onclick={() => (open = !open)}
		>
			{open ? 'Hide ▶' : '◀ Lens'}
		</Button>
		<aside aria-label="Where the eye is">
			<p class="label">{nameOf(lens)}: side view</p>
			<div class="body">
				<SideDrawing fov={lens} width={214} height={84} unit={24} />
				<p class="small words">{wordsFor(lens)}</p>
				<Button onclick={() => (compare = true)}>Compare lenses</Button>
			</div>
		</aside>
	</div>
</div>
<VariantC bind:open={compare} opener={false} />

<style>
	.edge {
		position: absolute;
		inset: var(--space-4);
		overflow: hidden;
		pointer-events: none;
		border-radius: var(--radius-md);
	}
	.dock {
		position: absolute;
		right: 0;
		bottom: var(--space-3);
		width: var(--size-card-min);
	}
	.dock :global(.toggle) {
		position: absolute;
		top: var(--space-3);
		right: 0;
		z-index: 1;
		width: 80px;
		border-radius: var(--radius-sm) 0 0 var(--radius-sm);
		pointer-events: auto;
	}
	aside {
		padding: var(--space-3);
		pointer-events: auto;
		visibility: hidden;
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md) 0 0 var(--radius-md);
		box-shadow: var(--shadow-float);
		translate: calc(100% + var(--space-5)) 0;
		transition:
			translate 320ms cubic-bezier(0.33, 1, 0.68, 1),
			visibility 320ms;
	}
	.open aside {
		visibility: visible;
		translate: 0 0;
	}
	.label {
		line-height: var(--size-control);
		white-space: nowrap;
	}
	.body {
		display: grid;
		gap: var(--space-2);
		padding-top: var(--space-2);
	}
	.words {
		min-height: 3lh;
	}
	@media (width >= 720px) {
		.dock :global(.toggle) {
			border-right-color: var(--rule);
		}
	}
	@media (width < 720px) {
		.edge {
			position: static;
			margin-top: var(--space-3);
		}
		.dock {
			position: relative;
			bottom: 0;
			width: auto;
		}
		.dock :global(.toggle) {
			right: var(--space-3);
			border-radius: var(--radius-sm);
		}
		aside {
			display: grid;
			grid-template-rows: auto 0fr;
			visibility: visible;
			border-radius: var(--radius-md);
			box-shadow: none;
			translate: none;
			transition: grid-template-rows 320ms cubic-bezier(0.33, 1, 0.68, 1);
		}
		.open aside {
			grid-template-rows: auto 1fr;
			translate: none;
		}
		.body {
			min-height: 0;
			padding-top: 0;
			overflow: hidden;
			visibility: hidden;
			transition: visibility 320ms;
		}
		.open .body {
			visibility: visible;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		aside,
		.body {
			transition: none;
		}
	}
</style>
