<script lang="ts">
	// shortcut: latin subset only, other scripts fall back to the system font; add subsets when a Guide needs them.
	import '@fontsource/atkinson-hyperlegible/latin-400.css';
	import '@fontsource/atkinson-hyperlegible/latin-700.css';
	import '@fontsource/ibm-plex-mono/latin-500.css';
	import '#lib/styles/tokens.css';
	import favicon from '#lib/assets/favicon.svg';
	import Header from '#lib/components/Header.svelte';
	import { ImageStore, setImageStore } from '#lib/state/image-store.svelte.ts';
	import { Theme, setTheme } from '#lib/state/theme.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	setTheme(new Theme());
	setImageStore(new ImageStore());
</script>

<svelte:head>
	<title>headstart</title>
	<link rel="icon" href={favicon} />
</svelte:head>

<Header />

{@render children()}
