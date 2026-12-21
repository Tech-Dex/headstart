<script lang="ts">
	import { distanceOf } from './lens.ts';

	let { fov, width, height, unit }: { fov: number; width: number; height: number; unit: number } =
		$props();

	const cx = $derived(unit + 6);
	const cy = $derived((height - 20) / 2);
	const distance = $derived(distanceOf(fov));
	const eye = $derived(cx + distance * unit);
	const inside = $derived(eye <= width - 14);
	// where a line of sight touches the ball
	const tx = $derived(unit / distance);
	const ty = $derived(Math.sqrt(unit ** 2 - tx ** 2));
	const end = $derived(inside ? eye : width);
	const spread = $derived(inside ? 0 : fov === 0 ? ty : (ty * (eye - width)) / (eye - cx - tx));
	const bar = $derived(height - 14);
</script>

<svg
	viewBox="0 0 {width} {height}"
	{width}
	{height}
	role="img"
	aria-label={fov === 0
		? 'Side view: the lines of sight to the ball are parallel, the eye is endlessly far away'
		: `Side view: the eye is ${distance.toFixed(1)} R from the middle of the ball`}
>
	<circle class="ball" {cx} {cy} r={unit} />
	<path class="seen" d="M{cx + tx} {cy - ty}A{unit} {unit} 0 0 1 {cx + tx} {cy + ty}" />
	<path
		class="sight"
		d="M{cx + tx} {cy - ty}L{end} {cy - spread}M{cx + unit} {cy}H{end}M{cx + tx} {cy +
			ty}L{end} {cy + spread}"
	/>
	{#if inside}
		<circle class="eye" cx={eye + 7} {cy} r="7" />
		<circle class="pupil" cx={eye + 2.5} {cy} r="2.5" />
	{/if}
	{#if fov === 0}
		<text x={width} y={height - 4} text-anchor="end">eye endlessly far away</text>
	{:else}
		<path
			class="bar"
			d="M{cx} {bar - 4}v8M{cx} {bar}H{end}{inside ? `M${end} ${bar - 4}v8` : ''}"
		/>
		<text class="on" x={(cx + end) / 2} y={bar + 4} text-anchor="middle">
			{distance.toFixed(1)} R{inside ? '' : ' →'}
		</text>
	{/if}
	<path class="bar" d="M{cx} {cy}V{cy - unit}" />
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
		stroke-width: 3;
	}
	.sight,
	.bar {
		stroke: var(--ink-muted);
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
		stroke-width: 6;
	}
</style>
