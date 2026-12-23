<script lang="ts">
	import type { Shape } from '#lib/guides/head/field.ts';
	import type { BufferGeometry } from 'three';
	import { formOf, type Heads } from './heads.ts';

	let {
		heads,
		shape,
		pose,
		strong,
		zoom = 1,
		label,
		size = 260,
		geometry
	}: {
		heads: Heads;
		shape: Partial<Shape>;
		pose: { yaw: number; up: number };
		strong: boolean;
		zoom?: number;
		label: string;
		size?: number;
		geometry?: BufferGeometry;
	} = $props();
	let canvas: HTMLCanvasElement;
	let own = $state.raw<BufferGeometry>();
	$effect(() => {
		if (!geometry) void heads.kept(formOf(shape)).then((built) => (own = built.geometry));
	});
	$effect(() => {
		const shown = geometry ?? own;
		if (shown) heads.paint(canvas, shown, pose, strong, zoom);
	});
</script>

<figure data-built={!!(geometry ?? own)}>
	<canvas bind:this={canvas} style:width="{size}px" style:height="{size * 1.1}px"></canvas>
	<figcaption class="small">{label}</figcaption>
</figure>

<style>
	figure {
		margin: 0;
		text-align: center;
	}
	canvas {
		display: block;
		background: var(--canvas-paper);
	}
</style>
