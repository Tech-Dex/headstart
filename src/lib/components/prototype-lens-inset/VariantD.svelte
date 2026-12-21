<script lang="ts">
	import { tick } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly, slide } from 'svelte/transition';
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

	function drawer(node: Element, options: { x: number; duration: number; delay?: number }) {
		if (prefersReducedMotion.current) return { duration: 0 };
		return matchMedia('(width < 720px)').matches
			? slide(node, { duration: options.duration, easing: cubicOut })
			: fly(node, { ...options, opacity: 1, easing: cubicOut });
	}

	async function toggle(to: boolean) {
		open = to;
		await tick();
		document
			.querySelector<HTMLElement>(`[data-drawer=${to ? 'hide' : 'show'}]`)
			?.focus({ preventScroll: true });
	}
</script>

<div class="edge">
	{#if open}
		<aside aria-label="Where the eye is" transition:drawer={{ x: 256, duration: 320 }}>
			<div class="head">
				<p class="label">{nameOf(lens)}: side view</p>
				<Button
					variant="quiet"
					data-drawer="hide"
					aria-label="Hide the lens drawing"
					onclick={() => toggle(false)}
				>
					Hide ▶
				</Button>
			</div>
			<SideDrawing fov={lens} width={214} height={84} unit={24} />
			<p class="small words">{wordsFor(lens)}</p>
			<Button onclick={() => (compare = true)}>Compare lenses</Button>
		</aside>
	{:else}
		<div
			class="handle"
			in:drawer={{ x: 96, duration: 180, delay: 220 }}
			out:drawer={{ x: 96, duration: 120 }}
		>
			<Button
				variant="quiet"
				data-drawer="show"
				aria-label="Show the lens drawing"
				onclick={() => toggle(true)}
			>
				◀ Lens
			</Button>
		</div>
	{/if}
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
	aside,
	.handle {
		position: absolute;
		right: 0;
		bottom: var(--space-3);
		pointer-events: auto;
		background: var(--raised);
		border: 1px solid var(--rule);
		border-right: 0;
		border-radius: var(--radius-md) 0 0 var(--radius-md);
		box-shadow: var(--shadow-float);
	}
	aside {
		display: grid;
		gap: var(--space-2);
		width: var(--size-card-min);
		padding: var(--space-3);
	}
	.label {
		white-space: nowrap;
	}
	.words {
		min-height: 3lh;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	@media (width < 720px) {
		.edge {
			position: static;
			margin-top: var(--space-3);
		}
		aside,
		.handle {
			position: static;
			width: auto;
			border-right: 1px solid var(--rule);
			border-radius: var(--radius-md);
			box-shadow: none;
		}
	}
</style>
