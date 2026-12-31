<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	let { children }: { children?: Snippet } = $props();

	// a browser keeps about 16 WebGL contexts, fewer than this page has Stages
	let inView = $state(false);
	const watch: Attachment = (node) => {
		const observer = new IntersectionObserver(
			(entries) => (inView = entries.at(-1)!.isIntersecting)
		);
		observer.observe(node);
		return () => observer.disconnect();
	};
</script>

<div class="sample" {@attach watch}>
	{#if inView}{@render children?.()}{/if}
</div>

<style>
	.sample {
		aspect-ratio: 4 / 3;
		background: var(--canvas-paper);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		overflow: hidden;
	}
</style>
