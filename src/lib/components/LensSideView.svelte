<script lang="ts">
	// shortcut: head-only (head projection); split per guide when a second guide gets a lens drawer.
	import { sideView } from '#lib/guides/head/lens.ts';
	import type { StageSize } from '#lib/guides/head/projection.ts';

	let {
		fov,
		stage,
		width,
		height,
		unit,
		cone = false
	}: {
		cone?: boolean;
		fov: number;
		stage: StageSize;
		width: number;
		height: number;
		unit: number;
	} = $props();

	const side = $derived(sideView(fov, stage, { width, height, unit }));
	const [cx, cy] = $derived(side.centre);
	const [tx, ty] = $derived(side.touch);
	const bar = $derived(height - 14);
	// PROTOTYPE: the cone of vision, from the eye back past the ball
	const eyeAt = $derived(cx + side.distance * unit);
	const cones = $derived(
		cone && fov !== 0
			? [60, 90].map((angle) => ({ angle, rise: eyeAt * Math.tan((angle * Math.PI) / 360) }))
			: []
	);
	const distance = $derived(`${side.distance.toFixed(1)} R`);
</script>

<svg
	viewBox="0 0 {width} {height}"
	{width}
	{height}
	role="img"
	aria-label={fov === 0
		? 'Side view: the lines of sight to the ball are parallel, the eye is endlessly far away'
		: `Side view: the eye is ${distance} from the middle of the ball`}
>
	<circle class="ball" {cx} {cy} r={unit} />
	<path class="seen" d="M{tx} {ty}A{unit} {unit} 0 0 1 {tx} {2 * cy - ty}" />
	<path
		class="thin"
		d="M{tx} {ty}L{side.end} {cy - side.spread}M{cx + unit} {cy}H{side.end}M{tx} {2 * cy -
			ty}L{side.end} {cy + side.spread}"
	/>
	{#each cones as { angle, rise } (angle)}
		<path
			class={['cone', { wide: angle === 90 }]}
			d="M0 {cy - rise}L{eyeAt} {cy}L0 {cy + rise}"
			clip-path="inset(0 0 {20}px 0)"
		/>
	{/each}
	{#if side.eye !== undefined}
		<circle class="eye" cx={side.eye + 7} {cy} r="7" />
		<circle class="pupil" cx={side.eye + 2.5} {cy} r="2.5" />
	{/if}
	{#if fov === 0}
		<text x={width} y={height - 4} text-anchor="end">eye endlessly far away</text>
	{:else}
		<path
			class="thin"
			d="M{cx} {bar - 4}v8M{cx} {bar}H{side.end}{side.eye === undefined
				? ''
				: `M${side.end} ${bar - 4}v8`}"
		/>
		<text class="on" x={(cx + side.end) / 2} y={bar + 4} text-anchor="middle">
			{distance}{side.eye === undefined ? ' →' : ''}
		</text>
	{/if}
	<path class="thin" d="M{cx} {cy}V{cy - unit}" />
	<text x={cx - 3} y={cy - unit / 2 + 4} text-anchor="end">R</text>
</svg>

<style>
	svg {
		display: block;
		max-width: 100%;
	}

	path,
	circle {
		fill: none;
		stroke: var(--ink);
	}

	.ball {
		fill: var(--sunk);
		stroke: var(--ink-muted);
	}

	.seen {
		stroke-width: 2;
	}

	.thin {
		stroke: var(--ink-muted);
	}

	.cone {
		stroke: var(--line-planes);
		stroke-width: 1.5;
	}

	.wide {
		stroke-dasharray: 5 4;
	}

	.eye {
		fill: var(--raised);
		stroke-width: 1.5;
	}

	.pupil {
		fill: var(--ink);
	}

	text {
		font: var(--type-small);
		fill: var(--ink);
	}

	.on {
		paint-order: stroke;
		stroke: var(--raised);
		stroke-width: var(--space-2);
	}
</style>
