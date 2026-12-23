<script lang="ts">
	// shortcut: head-only (head settings and head scene); split per guide when a second guide gets a Stage.
	import { onMount } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import StageToolbar from '#lib/components/StageToolbar.svelte';
	import { pick } from '#lib/guides/head/pick.ts';
	import { readout } from '#lib/guides/head/projection.ts';
	import { look, stats } from '#lib/guides/head/prototype/look.svelte.ts';
	import type { Highlight } from '#lib/guides/highlight.ts';
	import type { View } from '#lib/guides/lesson.ts';
	import type { Stage3D } from '#lib/guides/head/scene.ts';
	import { getHeadSettings, type HeadSettings } from '#lib/state/head.svelte.ts';

	let {
		view,
		at,
		highlight,
		highlighted = $bindable(),
		ready = $bindable(false),
		drawing = $bindable(false),
		settings = getHeadSettings()
	}: {
		view: View;
		at?: number;
		highlight?: Highlight;
		highlighted?: string;
		ready?: boolean;
		drawing?: boolean;
		settings?: HeadSettings;
	} = $props();

	const DEGREES_PER_PIXEL = 0.4;
	const DEGREES_PER_KEY = 5;
	const CLICK_SLOP = 4;
	const WORDS = {
		vanishing: 'they meet at a vanishing point',
		'parallel-on-screen': 'parallel on screen',
		'almost-parallel-on-screen': 'almost parallel on screen'
	};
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
	let size = $state.raw({ width: 1, height: 1 });
	let drag: { x: number; y: number; turning: boolean } | undefined;
	let hovered = $state<string>();
	let pinned: string | undefined;
	let previousStep: number | undefined;

	onMount(() => {
		let made: Stage3D | undefined;
		let gone = false;
		const measure = () => {
			size = { width: frame.clientWidth, height: frame.clientHeight };
			made?.resize(size.width, size.height);
		};
		const resize = new ResizeObserver(measure);
		import('#lib/guides/head/scene.ts')
			.then(({ createStage }) => {
				if (gone) return;
				stage = made = createStage(
					canvas,
					labels,
					() => (ready = true),
					(on) => (drawing = on)
				);
				measure();
				resize.observe(frame);
			})
			.catch((error: unknown) => console.error('stage:', error));
		return () => {
			gone = true;
			resize.disconnect();
			made?.dispose();
		};
	});

	const read = $derived(
		highlight?.reference &&
			readout(highlight.reference.along, settings.pose, settings.camera, size, settings.view.zoom)
	);
	// one line alone is parallel to nothing drawn, so it gets no words about parallels
	const words = $derived.by(() => {
		if (!highlight || !read || read.kind === 'end-on') return undefined;
		if (!highlight.parallelTo?.length)
			return read.kind === 'vanishing'
				? `${highlight.name}: runs to its vanishing point`
				: undefined;
		return `${highlight.family?.label} lines: ${WORDS[read.kind]}`;
	});

	$effect(() => {
		const bare = look.on && look.lines !== 'all';
		const few = look.lines === 'few';
		const keep = ['centre-line', 'brow-line', 'outline'];
		const shown = shownView(view, bare, few, keep);
		void look.halo;
		stage?.setLook({ ...look });
		stage?.draw(shown, settings.pose, settings.camera, settings.view.zoom, highlight, read);
	});
	let kept: { key: string; from: View; made: View } | undefined;
	function shownView(from: View, bare: boolean, few: boolean, keep: string[]): View {
		const key = `${bare} ${few} ${look.halo}`;
		if (kept?.key === key && kept.from === from) return kept.made;
		const made = bare
			? {
					...from,
					lines: from.lines.filter(({ id }) => few && keep.includes(id)),
					points: [],
					hiddenReferences: [],
					drawIn: []
				}
			: { ...from };
		kept = { key, from, made };
		return made;
	}
	$effect(() => {
		const timer = setInterval(() => {
			if (!stage) return;
			stats.ready = stage.finish.ready;
			stats.text = `${Math.round(stage.finish.triangles / 1000)}k triangles, built in ${Object.entries(
				stage.finish.times
			)
				.filter(([key]) => key === `${look.style} ${look.way}`)
				.map(([, ms]) => `${ms.toFixed(0)} ms`)
				.join('')}`;
		}, 200);
		return () => clearInterval(timer);
	});

	$effect(() => {
		if (!stage) return;
		if (at !== previousStep) focusOn(undefined, undefined);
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
		focusOn(undefined, pinned);
		settings.rotate(turn[0] * DEGREES_PER_KEY, turn[1] * DEGREES_PER_KEY);
	}

	function down(event: PointerEvent) {
		canvas.setPointerCapture(event.pointerId);
		drag = { x: event.clientX, y: event.clientY, turning: false };
	}

	function focusOn(hover: string | undefined, pin: string | undefined) {
		hovered = hover;
		pinned = pin;
		highlighted = hover ?? pin;
	}

	function under(event: PointerEvent) {
		if (!stage || drawing) return undefined;
		const box = canvas.getBoundingClientRect();
		return pick(
			[event.clientX - box.left, event.clientY - box.top],
			view,
			settings.pose,
			settings.camera,
			size,
			settings.view.zoom
		);
	}

	function up(event: PointerEvent) {
		if (drag && !drag.turning && event.button === 0) {
			const id = under(event);
			focusOn(settings.hover && event.pointerType === 'mouse' ? id : undefined, id);
		}
		drag = undefined;
	}

	function replay() {
		focusOn(undefined, undefined);
		stage?.play();
	}

	function move(event: PointerEvent) {
		if (!drag) return focusOn(settings.hover ? under(event) : undefined, pinned);
		if (!drag.turning) {
			if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < CLICK_SLOP) return;
			focusOn(undefined, pinned);
			drag = { x: event.clientX, y: event.clientY, turning: true };
			return;
		}
		settings.rotate(
			(event.clientX - drag.x) * DEGREES_PER_PIXEL,
			-(event.clientY - drag.y) * DEGREES_PER_PIXEL
		);
		drag = { x: event.clientX, y: event.clientY, turning: true };
	}
</script>

<div class="frame" bind:this={frame}>
	<canvas
		bind:this={canvas}
		tabindex="0"
		aria-label="Head: drag or use the arrow keys to turn it"
		onkeydown={key}
		class:hovered
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointerleave={() => focusOn(undefined, pinned)}
		onpointercancel={() => (drag = undefined)}
	></canvas>
	<div class="labels" bind:this={labels}></div>
	{#if words}
		<p class="reading ui" role="status">{words}</p>
	{/if}
	{#if at !== undefined}
		<StageToolbar>
			<Button variant="quiet" onclick={replay}>Replay</Button>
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

	canvas.hovered {
		cursor: pointer;
	}

	.reading {
		position: absolute;
		bottom: var(--space-3);
		left: 50%;
		translate: -50%;
		white-space: nowrap;
		padding: var(--space-1) var(--space-2);
		pointer-events: none;
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-sm);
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
		white-space: nowrap;
		color: var(--line-ink);
	}
</style>
