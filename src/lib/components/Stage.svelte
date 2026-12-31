<script lang="ts">
	// shortcut: head-only (head settings and head scene); split per guide when a second guide gets a Stage.
	import { onMount } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import StageToolbar from '#lib/components/StageToolbar.svelte';
	import type { Bend } from '#lib/guides/head/bend.ts';
	import { aimed, STRAIGHT, type Gaze } from '#lib/guides/head/gaze.ts';
	import { headIn } from '#lib/guides/head/field.ts';
	import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
	import type { Field } from '#lib/guides/head/form/maths.ts';
	import { framed } from '#lib/guides/head/framing.ts';
	import { pick } from '#lib/guides/head/pick.ts';
	import { coneRadius, readout, slideOf } from '#lib/guides/head/projection.ts';
	import type { Highlight } from '#lib/guides/highlight.ts';
	import type { View } from '#lib/guides/lesson.ts';
	import type { Stage3D } from '#lib/guides/head/scene.ts';
	import type { Shape } from '#lib/guides/head/shape.ts';
	import { getHeadSettings, type HeadSettings } from '#lib/state/head.svelte.ts';

	import { prototype } from '#lib/state/prototype.svelte.ts';

	let {
		view,
		at,
		gaze = STRAIGHT,
		withBody = false,
		neck,
		highlight,
		highlighted = $bindable(),
		ready = $bindable(false),
		drawing = $bindable(false),
		neckReady = $bindable(false),
		onshape = () => {},
		coneNote = $bindable(),
		settings = getHeadSettings()
	}: {
		view: View;
		at?: number;
		gaze?: Gaze;
		// the picture leaves room for the body, and the head can turn against it
		withBody?: boolean;
		// the form of the neck and the torso on the Stage
		neck?: NeckForm;
		highlight?: Highlight;
		highlighted?: string;
		ready?: boolean;
		drawing?: boolean;
		neckReady?: boolean;
		// the Stage has the form of this shape ready and needs its lines
		onshape?: (shape: Shape) => void;
		coneNote?: string;
		settings?: HeadSettings;
	} = $props();

	const DEGREES_PER_PIXEL = 0.4;
	const DEGREES_PER_KEY = 5;
	const ZOOM_PER_PIXEL = 0.001;
	// some browsers count a wheel in lines
	const PIXELS_PER_LINE = 33;
	const PIXELS_PER_KEY = 20;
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
	let drag = $state.raw<{
		finger: number;
		x: number;
		y: number;
		moving: boolean;
		// with the middle button down, Move view is on for this drag
		middle: boolean;
	}>();
	const movesView = $derived(settings.drags === 'view' || !!drag?.middle);
	const locked = $derived(!movesView && !settings.canTurn);
	const label = $derived.by(() => {
		if (movesView) return 'Head: drag or use the arrow keys to move the picture';
		if (locked)
			return settings.bodyHeld
				? 'Head and body: locked, untick Lock head or Lock body in the Pose tab to turn one'
				: 'Head: locked, untick Lock head in the Pose tab to turn it';
		if (settings.moves === 'both') return 'Head: drag or use the arrow keys to turn it';
		const [moved, other] = settings.moves === 'head' ? ['Head', 'body'] : ['Body', 'head'];
		return `${moved}: drag or use the arrow keys to turn it against the ${other}`;
	});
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
					(on) => (drawing = on),
					(shape) => onshape(shape),
					(shown) => (neckReady = shown)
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

	const head = $derived(headIn(view));
	const picture = $derived(
		framed(
			withBody ? { head, bend: settings.bend } : undefined,
			settings.pose,
			settings.camera,
			size,
			settings.view.zoom,
			settings.shift
		)
	);

	// PROTOTYPE: ?variant= A circles only, B with names, C with names and the stretched part toned
	const variant = $derived(prototype.variant);
	const cone = $derived.by(() => {
		if (!settings.cone || settings.view.lens === 0) return undefined;
		const [right, down] = slideOf(picture.shift, settings.camera, size, picture.zoom);
		const [x, y] = [size.width / 2 + right, size.height / 2 + down];
		const circles = ([60, 90] as const).map((angle) => {
			const r = coneRadius(angle, settings.view.lens, size, picture.zoom);
			// the name goes where the circle is on the Stage: at its top, or down its left side, clear of the ruler
			const spots = [-135, -150, 180, 150, 135, -120, -90, 90, -60, -45, 45, 0].map((turn) => {
				const a = (turn * Math.PI) / 180;
				return [x + r * Math.cos(a), y + r * Math.sin(a)] as const;
			});
			const name = spots.find(
				([a, b]) => a > 24 && a < size.width - 24 && b > 16 && b < size.height - 60
			);
			return { angle, r, name };
		});
		return { x, y, circles };
	});

	// the furthest corner of the Stage from where the eye looks
	$effect(() => {
		const [solid, dashed] = cone?.circles ?? [];
		const far = cone
			? Math.hypot(Math.max(cone.x, size.width - cone.x), Math.max(cone.y, size.height - cone.y))
			: 0;
		coneNote =
			!solid || !dashed
				? undefined
				: far <= solid.r
					? 'The whole picture lies inside the 60° cone. Zoom out or use a stronger lens to see its edge.'
					: far <= dashed.r
						? 'The 90° circle lies outside the picture.'
						: undefined;
	});

	function drawCone(ink: CanvasRenderingContext2D) {
		if (!cone) return;
		const style = getComputedStyle(frame);
		const colour = style.getPropertyValue('--line-planes');
		if (variant === 'C') {
			ink.globalAlpha = 0.12;
			ink.fillStyle = colour;
			ink.beginPath();
			ink.rect(0, 0, size.width, size.height);
			ink.arc(cone.x, cone.y, cone.circles[0]!.r, 0, 2 * Math.PI, true);
			ink.fill('evenodd');
			ink.globalAlpha = 1;
		}
		ink.strokeStyle = ink.fillStyle = colour;
		ink.lineWidth = 2;
		ink.font = style.font;
		ink.textAlign = 'center';
		for (const { angle, r, name } of cone.circles) {
			ink.setLineDash(angle === 90 ? [10, 8] : []);
			ink.beginPath();
			ink.arc(cone.x, cone.y, r, 0, 2 * Math.PI);
			ink.stroke();
			if (variant === 'A' || !name) continue;
			ink.setLineDash([]);
			ink.strokeStyle = '#fff';
			ink.lineWidth = 6;
			ink.strokeText(`${angle}°`, ...name);
			ink.fillText(`${angle}°`, ...name);
			ink.strokeStyle = colour;
			ink.lineWidth = 2;
		}
	}

	$effect.pre(() => {
		settings.bodyShown = withBody;
	});

	// the skin of the neck and the torso for the pointer; it brings the grid of the torso along, so it loads only
	// when the neck is shown
	let bodyFieldOf = $state.raw<(shape: Shape, bend: Bend, form: NeckForm) => Field>();
	const body = $derived(neck ? bodyFieldOf?.(settings.shape, settings.bend, neck) : undefined);
	$effect(() => {
		if (!neck || bodyFieldOf) return;
		import('#lib/guides/head/form/neck.ts')
			.then((module) => (bodyFieldOf = module.bodyFieldOf))
			.catch((error: unknown) => console.error('neck:', error));
	});

	const read = $derived(
		highlight?.reference &&
			readout(highlight.reference.along, settings.pose, settings.camera, size, picture.zoom)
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

	$effect(() =>
		stage?.draw(
			view,
			settings.pose,
			settings.camera,
			picture.zoom,
			picture.shift,
			highlight,
			read,
			gaze,
			settings.bend
		)
	);

	$effect(() => stage?.reshape(settings.shape, settings.held));

	$effect(() => stage?.showNeck(neck));

	$effect(() => {
		if (!stage) return;
		if (at !== previousStep) focusOn(undefined, undefined);
		const forward = at !== undefined && (previousStep === undefined || at > previousStep);
		previousStep = at;
		if (forward && (view.fadeIn || view.drawIn.length > 0)) stage.play();
	});

	export async function savePng(name: string) {
		const png = await stage?.png(drawCone);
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
		if (movesView) movePicture(turn[0] * PIXELS_PER_KEY, -turn[1] * PIXELS_PER_KEY);
		else settings.rotate(turn[0] * DEGREES_PER_KEY, turn[1] * DEGREES_PER_KEY);
	}

	function movePicture(right: number, down: number) {
		settings.move(right / picture.pixelsPerShift, -down / picture.pixelsPerShift);
	}

	function down(event: PointerEvent) {
		if (drag) return;
		canvas.setPointerCapture(event.pointerId);
		drag = {
			finger: event.pointerId,
			x: event.clientX,
			y: event.clientY,
			moving: false,
			middle: event.button === 1
		};
	}

	function wheel(event: WheelEvent) {
		event.preventDefault();
		const pixels =
			event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : PIXELS_PER_LINE);
		settings.zoomBy(Math.exp(-pixels * ZOOM_PER_PIXEL));
	}

	function focusOn(hover: string | undefined, pin: string | undefined) {
		hovered = hover;
		pinned = pin;
		highlighted = hover ?? pin;
	}

	function under(event: PointerEvent) {
		if (!stage || drawing) return undefined;
		const box = canvas.getBoundingClientRect();
		const [right, down] = slideOf(picture.shift, settings.camera, size, picture.zoom);
		return pick(
			[event.clientX - box.left - right, event.clientY - box.top - down],
			aimed(view, gaze),
			settings.pose,
			settings.camera,
			size,
			picture.zoom,
			body
		);
	}

	function up(event: PointerEvent) {
		if (event.pointerId !== drag?.finger) return;
		if (!drag.moving && event.button === 0) {
			const id = under(event);
			focusOn(settings.hover && event.pointerType === 'mouse' ? id : undefined, id);
		}
		letGo();
	}

	function letGo() {
		drag = undefined;
		settings.held = false;
	}

	function centre() {
		settings.centre();
		// the button goes away with the focus on it
		canvas.focus();
	}

	function replay() {
		focusOn(undefined, undefined);
		stage?.play();
	}

	function move(event: PointerEvent) {
		if (!drag) return focusOn(settings.hover ? under(event) : undefined, pinned);
		if (event.pointerId !== drag.finger) return;
		const [right, down] = [event.clientX - drag.x, event.clientY - drag.y];
		const starts = !drag.moving;
		if (starts) {
			if (Math.hypot(right, down) < CLICK_SLOP) return;
			focusOn(undefined, pinned);
		}
		drag = { ...drag, x: event.clientX, y: event.clientY, moving: true };
		if (movesView) movePicture(right, down);
		else {
			// on every move, because another finger that lets go ends the hold for the whole page
			settings.held = true;
			if (!starts) settings.rotate(right * DEGREES_PER_PIXEL, -down * DEGREES_PER_PIXEL);
		}
	}
</script>

<div class="frame" bind:this={frame}>
	<canvas
		bind:this={canvas}
		tabindex="0"
		aria-label={label}
		onkeydown={key}
		class:locked
		class:hovered
		class:held={movesView && drag?.moving}
		onwheel={wheel}
		onmousedown={(event) => {
			// no scroll mark of the browser under the middle button
			if (event.button === 1) event.preventDefault();
		}}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointerleave={() => focusOn(undefined, pinned)}
		onpointercancel={({ pointerId }) => {
			if (pointerId === drag?.finger) letGo();
		}}
	></canvas>
	{#if cone}
		<svg
			class="cone"
			width={size.width}
			height={size.height}
			role="img"
			aria-label="Cone of vision"
		>
			{#if variant === 'C'}
				{@const r = cone.circles[0]!.r}
				<path
					class="stretched"
					fill-rule="evenodd"
					d="M0 0H{size.width}V{size.height}H0ZM{cone.x - r} {cone.y}a{r} {r} 0 1 0 {2 *
						r} 0a{r} {r} 0 1 0 {-2 * r} 0Z"
				/>
			{/if}
			{#each cone.circles as { angle, r, name } (angle)}
				<circle class={{ wide: angle === 90 }} cx={cone.x} cy={cone.y} {r} />
				{#if name && variant !== 'A'}
					<text x={name[0]} y={name[1]}>{angle}°</text>
				{/if}
			{/each}
		</svg>
	{/if}
	<div class="labels" bind:this={labels}></div>
	{#if words}
		<p class="reading ui" role="status">{words}</p>
	{/if}
	<StageToolbar>
		{#if settings.moved}
			<Button variant="quiet" onclick={centre}>Centre</Button>
		{/if}
		<Button
			variant="quiet"
			aria-pressed={movesView}
			onclick={() => (settings.drags = movesView ? 'head' : 'view')}
		>
			Move view
		</Button>
		{#if at !== undefined}
			<Button variant="quiet" onclick={replay}>Replay</Button>
		{/if}
	</StageToolbar>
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

	canvas.locked {
		cursor: default;
	}

	canvas.hovered {
		cursor: pointer;
	}

	canvas.held {
		cursor: grabbing;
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

	.cone {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.cone circle {
		fill: none;
		stroke: var(--line-planes);
		stroke-width: 2;
	}

	.cone .wide {
		stroke-dasharray: 10 8;
	}

	.cone .stretched {
		fill: var(--line-planes);
		opacity: 0.12;
	}

	.cone text {
		font: var(--type-label);
		text-anchor: middle;
		dominant-baseline: middle;
		fill: var(--line-planes);
		stroke: var(--canvas-paper);
		stroke-width: 6;
		paint-order: stroke;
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
