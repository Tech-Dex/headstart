<script lang="ts">
	import { asset } from '$app/paths';
	import Notice from '#lib/components/Notice.svelte';

	type Template = Extract<Parameters<typeof asset>[0], `templates/${string}`>;
</script>

{#snippet download(file: Template)}
	<a class="ui-strong" href={asset(file)} download>{file.replace('templates/', '')}</a>
{/snippet}

<main>
	<h1 class="display">Resources</h1>
	<p class="lead">
		A warm-up sheet to print or draw over, and page templates and brushes for drawing in PhotoCraft.
	</p>

	<section>
		<h2 class="title">Warm-up sheet</h2>
		<p class="body">
			Eight short exercises for lines, circles, ellipses and pressure, about 10 minutes in all. It
			fills one A4 page, landscape. It was made for a drawing tablet: open it in any drawing program
			and draw on a layer above it. You can also print it.
		</p>
		<img
			src={asset('templates/WarmupSheet.png')}
			width="3508"
			height="2480"
			alt="Warm-up sheet with eight boxes: dot to dot, trace 8 times, every direction, parallel lines, circles in squares, ellipses in planes, funnel and pressure."
		/>
		<p class="ui">Download {@render download('templates/WarmupSheet.png')} (260 kB)</p>
	</section>

	<section>
		<h2 class="title">Templates and brushes</h2>
		<Notice title="What PhotoCraft is">
			PhotoCraft is a free, open-source image editor with layers and brushes, much like Photoshop.
			It is a separate project, still in early alpha, so save often. You need it only for the
			<code class="ui-strong">.pcraft</code> templates and the brushes; the guides and the two
			images on this page work without it. Get it from
			<a href="https://github.com/storytold/photocraft">PhotoCraft on GitHub</a>.
		</Notice>
		<ul>
			<li>
				{@render download('templates/DrawingTemplate-landscape.pcraft')}
				<p class="ui">
					A4 landscape, 300 ppi, 3.0 MB. Layers for sketch, line art and colour, with thirds, 1-, 2-
					and 3-point perspective guides and a cone of vision.
				</p>
			</li>
			<li>
				{@render download('templates/DrawingTemplate.pcraft')}
				<p class="ui">The same layers on an A4 portrait page, 2.7 MB.</p>
			</li>
			<li>
				{@render download('templates/DrawingBrushes.json')}
				<p class="ui">
					Five brushes, 17 kB: sketch pencil, 6B shading pencil, inker, flat fill and soft shader.
				</p>
			</li>
		</ul>
		<h3 class="heading">How to use them</h3>
		<ol class="body">
			<li>
				Open a template in PhotoCraft and use <b>File &gt; Save As</b> with a new name at once, so the
				template stays empty.
			</li>
			<li>
				The perspective guides and the cone of vision start hidden. Show the one you need in the
				group <b>5 Guides</b>.
			</li>
			<li>
				For the brushes, use <b>Edit &gt; Presets &gt; Export/Import Presets</b>, pick
				<b>Import Presets</b> and choose <code class="ui-strong">DrawingBrushes.json</code>. This
				works up to PhotoCraft 0.23. Version 0.24 took this entry out of the menu, so newer versions
				cannot load the brushes this way.
			</li>
		</ol>
	</section>

	<section>
		<h2 class="title">How to use the cone of vision</h2>
		<p class="body">
			In a template, open the group <b>5 Guides</b> and show the group <b>Cone of vision</b>. Scale
			the whole group to change how far you stand from the page, then keep your subject inside the
			solid circle.
		</p>
		<img
			src={asset('templates/ConeOfVision-howto.png')}
			width="1600"
			height="1000"
			alt="Left, seen from above: the eye, the page and the 60° and 90° cones between them. Right, on the page: shapes look round inside the solid 60° circle and stretched between it and the dashed 90° circle."
		/>
		<p class="ui">Download {@render download('templates/ConeOfVision-howto.png')} (144 kB)</p>
	</section>
</main>

<style>
	main {
		display: grid;
		gap: var(--space-5);
		max-width: var(--size-page);
		margin: 0 auto;
		padding: var(--space-7) var(--space-5) var(--space-8);
	}

	section {
		display: grid;
		gap: var(--space-4);
		margin-top: var(--space-4);
	}

	p,
	ul,
	ol {
		max-width: var(--size-measure);
	}

	.lead {
		margin-top: calc(-1 * var(--space-3));
		color: var(--ink-muted);
	}

	img {
		display: block;
		width: 100%;
		height: auto;
		background: var(--canvas-paper);
		border: 1px solid var(--rule);
	}

	ul {
		padding: 0;
		list-style: none;
	}

	ul li {
		padding: var(--space-3) 0;
		border-bottom: 1px solid var(--rule);
	}

	ul p {
		color: var(--ink-muted);
	}

	ol {
		display: grid;
		gap: var(--space-2);
		padding-left: var(--space-5);
	}
</style>
