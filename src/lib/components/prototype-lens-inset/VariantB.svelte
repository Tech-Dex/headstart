<script lang="ts">
	import { getHeadSettings, LENSES } from '#lib/state/head.svelte.ts';
	import { distanceOf, fovAt } from './lens.ts';
	import SideDrawing from './SideDrawing.svelte';

	const settings = getHeadSettings();
	const [WIDTH, UNIT] = [268, 22];
	const CENTRE = UNIT + 6;
	const FAR = WIDTH - 16;
	const lens = $derived(settings.view.lens);
	let dragging = false;

	function place(event: PointerEvent) {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const x = event.clientX - box.left;
		settings.adjust({ lens: x > FAR ? 0 : fovAt(Math.max(0.1, (x - CENTRE) / UNIT)) });
	}
	const spot = (fov: number) => Math.min(FAR, CENTRE + distanceOf(fov) * UNIT);
</script>

<div class="picker">
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="drag"
		onpointerdown={(event) => {
			dragging = true;
			event.currentTarget.setPointerCapture(event.pointerId);
			place(event);
		}}
		onpointermove={(event) => dragging && place(event)}
		onpointerup={() => (dragging = false)}
		onpointercancel={() => (dragging = false)}
	>
		<SideDrawing fov={lens} width={WIDTH} height={80} unit={UNIT} />
	</div>
	<div class="spots">
		{#each LENSES as { label, fov } (label)}
			<button
				class="small"
				style:left="{spot(fov)}px"
				aria-pressed={lens === fov}
				onclick={() => settings.adjust({ lens: fov })}
			>
				{label}
			</button>
		{/each}
	</div>
	<p class="small muted">Drag the eye. Closer to the ball is a stronger lens.</p>
</div>

<style>
	.picker {
		display: grid;
		gap: var(--space-1);
	}
	.drag {
		width: 268px;
		cursor: ew-resize;
		touch-action: none;
	}
	.spots {
		position: relative;
		width: 268px;
		height: var(--size-control);
	}
	button {
		position: absolute;
		translate: -50% 0;
		height: var(--space-5);
		padding: 0 var(--space-1);
		color: var(--ink);
		background: var(--raised);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-sm);
		cursor: pointer;
	}
	button:hover {
		background: var(--sunk);
	}
	[aria-pressed='true'],
	[aria-pressed='true']:hover {
		color: var(--on-ink);
		background: var(--ink);
	}
	.muted {
		color: var(--ink-muted);
	}
</style>
