<script lang="ts">
	import { onMount } from 'svelte';
	import type { View } from '#lib/guides/lesson.ts';
	import type { Stage3D } from '#lib/guides/head/scene.ts';
	import { getHeadSettings } from '#lib/state/head.svelte.ts';

	let { view, ready = $bindable(false) }: { view: View; ready?: boolean } = $props();

	const settings = getHeadSettings();
	const DEGREES_PER_PIXEL = 0.4;

	let frame: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let labels: HTMLDivElement;
	let stage = $state.raw<Stage3D>();
	let drag: { x: number; y: number } | undefined;

	onMount(() => {
		let made: Stage3D | undefined;
		let gone = false;
		const resize = new ResizeObserver(() => stage?.resize(frame.clientWidth, frame.clientHeight));
		import('#lib/guides/head/scene.ts')
			.then(({ createStage }) => {
				if (gone) return;
				stage = made = createStage(canvas, labels, () => (ready = true));
				stage.resize(frame.clientWidth, frame.clientHeight);
				resize.observe(frame);
			})
			.catch((error: unknown) => console.error('stage:', error));
		return () => {
			gone = true;
			resize.disconnect();
			made?.dispose();
		};
	});

	$effect(() => stage?.draw(view, settings.pose, settings.camera, settings.zoom));

	function down(event: PointerEvent) {
		canvas.setPointerCapture(event.pointerId);
		drag = { x: event.clientX, y: event.clientY };
	}

	function move(event: PointerEvent) {
		if (!drag) return;
		settings.rotate(
			(event.clientX - drag.x) * DEGREES_PER_PIXEL,
			-(event.clientY - drag.y) * DEGREES_PER_PIXEL
		);
		drag = { x: event.clientX, y: event.clientY };
	}
</script>

<div class="frame" bind:this={frame}>
	<canvas
		bind:this={canvas}
		aria-label="Head: drag to turn it"
		onpointerdown={down}
		onpointermove={move}
		onpointerup={() => (drag = undefined)}
		onpointercancel={() => (drag = undefined)}
	></canvas>
	<div class="labels" bind:this={labels}></div>
</div>

<style>
	.frame {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: grab;
	}

	.labels {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.labels :global(span) {
		position: absolute;
		translate: var(--space-2) -100%;
		color: var(--line-ink);
	}
</style>
