<script lang="ts">
	// shortcut: head-only (head settings and head projection); split per guide when a second guide gets a lens drawer.
	import { describeLens } from '#lib/guides/head/lens.ts';
	import { prototype } from '#lib/state/prototype.svelte.ts';
	import type { StageSize } from '#lib/guides/head/projection.ts';
	import ConeSwitch from './ConeSwitch.svelte';
	import { getHeadSettings, type HeadSettings } from '#lib/state/head.svelte.ts';
	import Button from './Button.svelte';
	import LensSideView from './LensSideView.svelte';

	let {
		stage,
		oncompare,
		open = true,
		forced,
		coneNote,
		settings = getHeadSettings()
	}: {
		stage: StageSize;
		oncompare: () => void;
		open?: boolean;
		forced?: 'hover' | 'focus';
		// PROTOTYPE: where the circles are, when they are not on the Stage
		coneNote?: string;
		settings?: HeadSettings;
	} = $props();

	const lens = $derived(settings.view.lens);
	const { name, words } = $derived(describeLens(lens));
	let last: number | undefined;

	$effect(() => {
		if (last !== undefined && last !== lens) open = true;
		last = lens;
	});
</script>

<div class="edge">
	<div class={['dock', { open }]}>
		<Button
			class={['toggle', forced && `is-${forced}`]}
			variant={open ? 'quiet' : 'plain'}
			aria-label={open ? 'Hide the lens drawing' : 'Show the lens drawing'}
			onclick={() => (open = !open)}
		>
			{open ? 'Hide ▶' : '◀ Lens'}
		</Button>
		<aside aria-label="Where the eye is">
			<p class="label">{name}: side view</p>
			<div class="body">
				<LensSideView fov={lens} {stage} cone={settings.cone} width={214} height={84} unit={24} />
				<p class="small words">{words}</p>
				{#if coneNote}<p class="small" role="status">{coneNote}</p>{/if}
				{#if prototype.place === 'drawer'}<ConeSwitch {settings} />{/if}
				<Button class={forced && `is-${forced}`} onclick={oncompare}>Compare lenses</Button>
			</div>
		</aside>
	</div>
</div>

<style>
	/* shortcut: covers part of the lens note on windows under about 850px wide; move it when the mobile layout is decided. */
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

	.dock > :global(.toggle) {
		position: absolute;
		top: var(--space-3);
		right: 0;
		z-index: 1;
		width: calc(2 * var(--size-hit));
		border-radius: var(--radius-sm) 0 0 var(--radius-sm);
		pointer-events: auto;
	}

	.dock > :global(.toggle:is(:focus-visible, .is-focus)) {
		outline-offset: -2px;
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
		.dock > :global(.toggle) {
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

		.dock > :global(.toggle) {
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
