<script lang="ts">
	import { cameraOf } from '#lib/guides/head/lens.ts';
	import {
		facesEye,
		paperLines,
		project,
		type Pose,
		type StageSize
	} from '#lib/guides/head/projection.ts';
	import type { Vec3 } from '#lib/guides/lesson.ts';

	let { fov, pose, stage, size }: { fov: number; pose: Pose; stage: StageSize; size: number } =
		$props();

	const RING = Array.from({ length: 91 }, (_, i) => (i * Math.PI) / 45);
	const CURVES: { line: string; points: Vec3[] }[] = [
		{ line: 'brow', points: RING.map((t) => [Math.sin(t), 0, Math.cos(t)]) },
		{ line: 'centre', points: RING.map((t) => [0, Math.sin(t), Math.cos(t)]) }
	];

	const camera = $derived(cameraOf(fov));
	const { centre, radius } = $derived(paperLines(pose, camera, stage, 1).circle);
	const side = $derived(Math.min(stage.width, stage.height));

	function path(points: Vec3[]) {
		let pen = 'M';
		let d = '';
		for (const point of points) {
			if (facesEye(point, pose, camera, stage)) {
				d += pen + project(point, pose, camera, stage, 1).join(' ');
				pen = 'L';
			} else pen = 'M';
		}
		return d;
	}
</script>

<svg
	viewBox="{centre[0] - side / 2} {centre[1] - side / 2} {side} {side}"
	width={size}
	height={size}
	aria-hidden="true"
>
	<circle cx={centre[0]} cy={centre[1]} r={radius} />
	{#each CURVES as { line, points } (line)}
		<path d={path(points)} style:stroke="var(--line-{line})" />
	{/each}
</svg>

<style>
	svg {
		display: block;
		background: var(--canvas-paper);
	}

	circle,
	path {
		fill: none;
		stroke-width: 2;
		vector-effect: non-scaling-stroke;
	}

	circle {
		stroke: var(--line-ink);
		stroke-width: 1.5;
	}
</style>
