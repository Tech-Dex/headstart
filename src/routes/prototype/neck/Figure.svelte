<script lang="ts">
	import type { Shape } from '#lib/guides/head/field.ts';
	import { NECK, type Neck } from '#lib/guides/head/prototype/neck.ts';
	import { bend, type Figures, type Parts, type Style, type View } from './figures.ts';

	let {
		figures,
		shape = {},
		neck = {},
		view,
		look,
		label,
		size = 330,
		bent = false,
		parts
	}: {
		figures: Figures;
		shape?: Partial<Shape>;
		neck?: Partial<Neck>;
		view: View;
		look: { strong: boolean; marks: boolean; close: boolean; style?: Style };
		label: string;
		size?: number;
		bent?: boolean;
		parts?: Parts;
	} = $props();
	let canvas: HTMLCanvasElement;
	let own = $state.raw<Parts>();
	const options = $derived({ ...NECK, ...neck });
	$effect(() => {
		if (parts) return;
		const [s, n, b, style] = [{ ...shape }, { ...options }, bent, look.style];
		let stale = false;
		void Promise.all([
			figures.head(s),
			figures.keptNeck(s, n, b),
			b ? undefined : figures.torso(s, n),
			style && style !== 'None' ? figures.hair(s, n, style) : undefined,
			style ? figures.brows(s) : undefined
		]).then(([head, made, torso, hair, brows]) => {
			if (stale) return;
			own = {
				head: head.geometry,
				torso: torso?.geometry,
				hair: hair?.geometry,
				brows: brows?.geometry,
				neck: b ? bend(made.geometry, n) : made.geometry
			};
		});
		return () => (stale = true);
	});
	$effect(() => {
		const shown = parts ?? own;
		if (shown) figures.paint(canvas, shown, shape, options, view, look);
	});
</script>

<figure data-built={!!(parts ?? own)}>
	<canvas bind:this={canvas} style:width="{size}px" style:height="{size}px"></canvas>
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
