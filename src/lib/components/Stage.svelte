<script lang="ts">
	// shortcut: head-only (head settings and head scene); split per guide when a second guide gets a Stage.
	import { onMount } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import StageToolbar from '#lib/components/StageToolbar.svelte';
	import type { View } from '#lib/guides/lesson.ts';
	import type { Stage3D } from '#lib/guides/head/scene.ts';
	import { getHeadSettings } from '#lib/state/head.svelte.ts';

	let {
		view,
		at,
		ready = $bindable(false),
		drawing = $bindable(false)
	}: { view: View; at?: number; ready?: boolean; drawing?: boolean } = $props();

	const settings = getHeadSettings();
	const DEGREES_PER_PIXEL = 0.4;
	const DEGREES_PER_KEY = 5;
	const KEYS: Record<string, [number, number]> = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, 1],
		ArrowDown: [0, -1]
	};

	let frame: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let labels: HTMLDivElement;
	let stage = $state.raw<Stage3D>();
	let drag: { x: number; y: number } | undefined;
	let previousStep: number | undefined;

	onMount(() => {
		let made: Stage3D | undefined;
		let gone = false;
		const resize = new ResizeObserver(() => stage?.resize(frame.clientWidth, frame.clientHeight));
		import('#lib/guides/head/scene.ts')
			.then(({ createStage }) => {
				if (gone) return;
				stage = made = createStage(
					canvas,
					labels,
					() => (ready = true),
					(on) => (drawing = on)
				);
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

	$effect(() => stage?.draw(view, settings.pose, settings.camera, settings.view.zoom));

	$effect(() => {
		if (!stage) return;
		const forward = at !== undefined && (previousStep === undefined || at > previousStep);
		previousStep = at;
		if (forward && (view.fadeIn || view.drawIn.length > 0)) stage.play();
	});

	export async function savePng(name: string) {
		const png = await stage?.png();
		if (!png) return;
		const url = URL.createObjectURL(png);
		Object.assign(document.createElement('a'), { href: url, download: name }).click();
		setTimeout(() => URL.revokeObjectURL(url));
	}

	function key(event: KeyboardEvent) {
		const turn = KEYS[event.key];
		if (!turn) return;
		event.preventDefault();
		settings.rotate(turn[0] * DEGREES_PER_KEY, turn[1] * DEGREES_PER_KEY);
	}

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
		tabindex="0"
		aria-label="Head: drag or use the arrow keys to turn it"
		onkeydown={key}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={() => (drag = undefined)}
		onpointercancel={() => (drag = undefined)}
	></canvas>
	<div class="labels" bind:this={labels}></div>
	{#if at !== undefined}
		<StageToolbar>
			<Button variant="quiet" onclick={() => stage?.play()}>Replay</Button>
		</StageToolbar>
	{/if}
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

	canvas:focus-visible {
		outline-offset: -2px;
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
