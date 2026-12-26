<script lang="ts">
	// shortcut: head-only (head curves and head projection); split per guide when a second guide gets a lens drawer.
	import { browCircle, middleCircle } from '#lib/guides/head/form/ball.ts';
	import { cameraOf, seenPath } from '#lib/guides/head/lens.ts';
	import { paperLines, ROOM, type Pose, type StageSize } from '#lib/guides/head/projection.ts';

	let { fov, pose, stage, size }: { fov: number; pose: Pose; stage: StageSize; size: number } =
		$props();

	const CURVES = [
		{ line: 'brow', points: browCircle() },
		{ line: 'centre', points: middleCircle() }
	];

	const { centre, radius } = $derived(paperLines(pose, cameraOf(fov), stage, 1).circle);
	const across = $derived(Math.min(stage.width, stage.height) * ROOM);
</script>

<svg
	viewBox="{centre[0] - across / 2} {centre[1] - across / 2} {across} {across}"
	width={size}
	height={size}
	aria-hidden="true"
>
	<circle cx={centre[0]} cy={centre[1]} r={radius} />
	{#each CURVES as { line, points } (line)}
		<path d={seenPath(points, pose, fov, stage)} style:stroke="var(--line-{line})" />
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
