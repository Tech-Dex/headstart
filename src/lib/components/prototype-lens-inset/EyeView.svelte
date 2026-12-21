<script lang="ts">
	import {
		eyeDistance,
		paperLines,
		project,
		turn,
		type Camera
	} from '#lib/guides/head/projection.ts';
	import type { Vec3 } from '#lib/guides/lesson.ts';
	import { getHeadSettings } from '#lib/state/head.svelte.ts';

	let { fov, size }: { fov: number; size: number } = $props();

	const settings = getHeadSettings();
	const box = $derived({ width: size, height: size });
	const camera: Camera = $derived(
		fov === 0 ? { kind: 'orthographic' } : { kind: 'perspective', fov }
	);
	const radius = $derived(paperLines(settings.pose, camera, box, 1).circle.radius);
	const RING = Array.from({ length: 91 }, (_, i) => (i * Math.PI) / 45);
	const CURVES: { line: string; points: Vec3[] }[] = [
		{ line: 'brow', points: RING.map((t) => [Math.sin(t), 0, Math.cos(t)]) },
		{ line: 'centre', points: RING.map((t) => [0, Math.sin(t), Math.cos(t)]) }
	];

	function path(points: Vec3[]) {
		const limit = fov === 0 ? 0 : 1 / eyeDistance(fov, box);
		let pen = 'M';
		let d = '';
		for (const point of points) {
			if (turn(point, settings.pose)[2] < limit) {
				pen = 'M';
				continue;
			}
			d += pen + project(point, settings.pose, camera, box, 1).join(' ');
			pen = 'L';
		}
		return d;
	}
</script>

<svg viewBox="0 0 {size} {size}" width={size} height={size} aria-hidden="true">
	<circle cx={size / 2} cy={size / 2} r={radius} />
	{#each CURVES as { line, points } (line)}
		<path d={path(points)} style:stroke="var(--line-{line})" />
	{/each}
</svg>

<style>
	svg {
		display: block;
		background: var(--canvas-paper);
	}
	circle {
		fill: none;
		stroke: var(--line-ink);
		stroke-width: 1.5;
	}
	path {
		fill: none;
		stroke-width: 2;
	}
</style>
