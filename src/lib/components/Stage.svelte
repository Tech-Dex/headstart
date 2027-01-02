<script lang="ts">
	// shortcut: head-only (head settings and head scene); split per guide when a second guide gets a Stage.
	import { onMount } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import type { FailedSave, SaveAs } from '#lib/components/saving.ts';
	import StageToolbar from '#lib/components/StageToolbar.svelte';
	import type { Bend } from '#lib/guides/head/bend.ts';
	import { CONE_STROKE, coneOf } from '#lib/guides/head/cone.ts';
	import { aimed, STRAIGHT, type Gaze } from '#lib/guides/head/gaze.ts';
	import { headIn } from '#lib/guides/head/field.ts';
	import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
	import type { Field } from '#lib/guides/head/form/maths.ts';
	import { framed } from '#lib/guides/head/framing.ts';
	import type { ImageUnder } from '#lib/guides/head/image-under.ts';
	import { imageOnStage } from '#lib/guides/head/reference-image.ts';
	import { pick } from '#lib/guides/head/pick.ts';
	import { besideSide, flatScale, readout, slideOf } from '#lib/guides/head/projection.ts';
	import type { Highlight } from '#lib/guides/highlight.ts';
	import type { View } from '#lib/guides/lesson.ts';
	import type { Stage3D } from '#lib/guides/head/scene.ts';
	import type { Shape } from '#lib/guides/head/shape.ts';
	import type { PageName } from '#lib/ora/page.ts';
	import { getHeadSettings, type HeadSettings } from '#lib/state/head.svelte.ts';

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
		hairReady = $bindable(false),
		coneSentence = $bindable(),
		onshape = () => {},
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
		hairReady?: boolean;
		coneSentence?: string;
		// the Stage has the form of this shape ready and needs its lines
		onshape?: (shape: Shape) => void;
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
	let imageEl = $state<HTMLImageElement>();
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
	const movesImage = $derived(settings.drags === 'image' && !movesView);
	const turns = $derived(!movesView && !movesImage);
	const locked = $derived(turns && !settings.canTurn);
	const label = $derived.by(() => {
		if (movesView) return 'Head: drag or use the arrow keys to move the picture';
		if (movesImage) return 'Reference image: drag or use the arrow keys to move it';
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
					(shown) => (neckReady = shown),
					(shown) => (hairReady = shown)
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

	const cone = $derived(
		stage && settings.cone
			? coneOf(settings.camera, size, picture.zoom, picture.shift, besideSide(settings.pose))
			: undefined
	);

	const image = $derived(settings.imageShown ? settings.image : undefined);
	const imageAt = $derived(
		stage &&
			image &&
			imageOnStage(image, settings.imagePlace, settings.camera, size, picture.zoom, picture.shift)
	);

	$effect(() => {
		coneSentence = cone?.sentence;
	});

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

	// a line that is kept lit would come back with the lines
	$effect(() => {
		if (settings.lookShown) focusOn(undefined, undefined);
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

	// after the view, so that the look never goes on the form of the Step before
	$effect(() =>
		stage?.dress(
			settings.lookShown
				? { skin: settings.skin, hairstyle: settings.hairstyle, hairColour: settings.hairColour }
				: undefined
		)
	);

	$effect(() => stage?.reshape(settings.shape, settings.held));

	$effect(() => stage?.showNeck(neck));

	$effect(() => stage?.setStrength(settings.figureStrength));

	$effect(() => {
		if (!stage) return;
		if (at !== previousStep) focusOn(undefined, undefined);
		const forward = at !== undefined && (previousStep === undefined || at > previousStep);
		previousStep = at;
		if (forward && (view.fadeIn || view.drawIn.length > 0)) stage.play();
	});

	// the Reference image under the figure, once the browser can draw it
	async function loadedImage(): Promise<ImageUnder | undefined> {
		await imageEl?.decode();
		return (
			imageEl &&
			imageAt && {
				picture: imageEl,
				at: imageAt,
				opacity: settings.imageOpacity / 100,
				flipped: settings.imageFlipped
			}
		);
	}

	export async function save(as: SaveAs, name: string): Promise<FailedSave | undefined> {
		const stopped = {
			reason: 'The graphics card stopped drawing. Reload the page and save again.'
		};
		if (!stage || stage.lost) return stopped;
		// When the card stops, every canvas can be empty without an error, also after it draws again, and a PNG can
		// be waited for without an end.
		const saving = new AbortController();
		const stop = new Promise<'stopped'>((done) =>
			canvas.addEventListener('webglcontextlost', () => done('stopped'), { signal: saving.signal })
		);
		try {
			const file = await Promise.race([stop, as === 'png' ? makePng(stage) : makeOra(stage, as)]);
			if (file === 'stopped' || stage.lost) return stopped;
			if (!file) {
				// a card that stopped cannot draw the page either, and its event can come a little later
				const late = await Promise.race([stop, new Promise((done) => setTimeout(done, 500))]);
				if (late === 'stopped') return stopped;
				return { reason: 'The graphics card cannot draw a page this large.' };
			}
			download(file, `${name}.${as === 'png' ? 'png' : 'ora'}`);
			return undefined;
		} catch (error) {
			if (stage.lost) return stopped;
			throw error;
		} finally {
			saving.abort();
		}
	}

	async function makePng({ png }: Stage3D) {
		return png(cone, settings.imageInPng ? await loadedImage() : undefined);
	}

	async function makeOra({ drawPage }: Stage3D, page: PageName) {
		// shortcut: a slider or a hairstyle changed while this loads can bring a rough neck or older hair into the file, wait for both again when that happens to a learner
		const { oraOf } = await import('#lib/guides/head/save-ora.ts');
		const image = await loadedImage();
		return oraOf({
			stage: size,
			page,
			drawPage: (...sheet) => drawPage(...sheet, cone),
			figureStrength: settings.figureStrength,
			image
		});
	}

	function download(file: Blob, name: string) {
		const url = URL.createObjectURL(file);
		Object.assign(document.createElement('a'), { href: url, download: name }).click();
		setTimeout(() => URL.revokeObjectURL(url));
	}

	function key(event: KeyboardEvent) {
		const turn = KEYS[event.key];
		if (!turn) return;
		event.preventDefault();
		focusOn(undefined, pinned);
		if (turns) settings.rotate(turn[0] * DEGREES_PER_KEY, turn[1] * DEGREES_PER_KEY);
		else moveOnStage(turn[0] * PIXELS_PER_KEY, -turn[1] * PIXELS_PER_KEY);
	}

	function moveOnStage(right: number, down: number) {
		if (movesImage) {
			const scale = flatScale(size, picture.zoom);
			return settings.moveImage(right / scale, -down / scale);
		}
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
		const factor = Math.exp(-pixels * ZOOM_PER_PIXEL);
		if (movesImage) settings.sizeImageBy(factor);
		else settings.zoomBy(factor);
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
		if (!turns) moveOnStage(right, down);
		else {
			// on every move, because another finger that lets go ends the hold for the whole page
			settings.held = true;
			if (!starts) settings.rotate(right * DEGREES_PER_PIXEL, -down * DEGREES_PER_PIXEL);
		}
	}
</script>

<div class="frame" bind:this={frame}>
	{#if image && imageAt}
		<img
			bind:this={imageEl}
			src={image.url}
			alt="The file you chose, behind the head"
			draggable="false"
			style:left="{imageAt.left}px"
			style:top="{imageAt.top}px"
			style:width="{imageAt.width}px"
			style:height="{imageAt.height}px"
			style:opacity={settings.imageOpacity / 100}
			class:flipped={settings.imageFlipped}
		/>
	{/if}
	<canvas
		bind:this={canvas}
		tabindex="0"
		aria-label={label}
		onkeydown={key}
		class:locked
		class:hovered
		class:held={!turns && drag?.moving}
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
		{@const [cx, cy] = cone.middle}
		<svg class="cone" role="group" aria-label="Cone of vision" stroke-width={CONE_STROKE}>
			{#each cone.circles as { angle, radius, dash } (angle)}
				<circle {cx} {cy} r={radius} stroke-dasharray={dash.join(' ') || undefined} />
			{/each}
			{#each cone.circles as { angle, name } (angle)}
				{#if name}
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
		{#if at !== undefined && !settings.lookShown}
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

	/* before the canvas, so under all that the Stage draws */
	img {
		position: absolute;
		max-width: none;
	}

	.flipped {
		scale: -1 1;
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
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.cone circle {
		fill: none;
		stroke: var(--line-perspective);
	}

	.cone text {
		font: var(--type-label);
		text-anchor: middle;
		dominant-baseline: central;
		fill: var(--line-perspective);
		stroke: var(--canvas-paper);
		stroke-width: var(--space-2);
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
