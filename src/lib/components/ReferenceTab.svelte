<script lang="ts">
	// shortcut: head-only (head settings); split per guide when a second guide gets a Rail.
	import { tick } from 'svelte';
	import { IMAGE_RANGES, type HeadSettings } from '#lib/state/head.svelte.ts';
	import { readImage } from '#lib/state/read-image.ts';
	import Button from './Button.svelte';
	import RangeField from './RangeField.svelte';

	let { settings, forced }: { settings: HeadSettings; forced?: 'hover' | 'focus' } = $props();

	const AT_ZERO = 'The image is at 0%. Raise Image opacity to use this.';
	const percent = (value: number) => `${value}%`;

	let tab: HTMLDivElement;
	let picker: HTMLInputElement;
	let latest: File | undefined;

	async function choose() {
		const file = picker.files?.[0];
		// the same file can be chosen again
		picker.value = '';
		if (!file) return;
		latest = file;
		const image = await readImage(file);
		// a later choice, or Remove, came first
		if (latest !== file) return image && URL.revokeObjectURL(image.url);
		await keepFocus(() => (image ? settings.useImage(image) : settings.refuseImage()));
	}

	function remove() {
		latest = undefined;
		return keepFocus(() => settings.removeImage());
	}

	// the button that was pressed can go away with the focus on it
	async function keepFocus(change: () => void) {
		const focused = document.activeElement;
		change();
		await tick();
		if (focused && !focused.isConnected) tab.focus();
	}
</script>

<div class="reference" bind:this={tab} role="group" aria-label="Reference image" tabindex="-1">
	<input type="file" accept="image/*" hidden bind:this={picker} onchange={choose} />
	<div>
		{#if settings.image}
			<Button class={forced && `is-${forced}`} onclick={remove}>Remove</Button>
		{:else}
			<Button class={forced && `is-${forced}`} onclick={() => picker.click()}>Choose image</Button>
		{/if}
	</div>
	<div role="alert">
		{#if settings.imageRefused}
			<p class="small refused">
				This browser cannot show that file. Choose a JPEG, PNG or WebP image.
			</p>
		{/if}
	</div>
	{#if settings.image}
		<RangeField
			label="Image opacity"
			readout={percent(settings.imageOpacity)}
			range={IMAGE_RANGES.imageOpacity}
			value={settings.imageOpacity}
			changed={settings.imageOpacity !== IMAGE_RANGES.imageOpacity.default}
			onvalue={(value: number) => (settings.imageOpacity = value)}
			onreset={() => (settings.imageOpacity = IMAGE_RANGES.imageOpacity.default)}
		/>
		<RangeField
			label="Head see-through"
			readout={percent(settings.seeThrough)}
			range={IMAGE_RANGES.seeThrough}
			value={settings.seeThrough}
			changed={settings.seeThrough !== IMAGE_RANGES.seeThrough.default}
			disabled={!settings.imageShown}
			hint={settings.imageShown ? undefined : AT_ZERO}
			onvalue={(value: number) => (settings.seeThrough = value)}
			onreset={settings.imageShown
				? () => (settings.seeThrough = IMAGE_RANGES.seeThrough.default)
				: undefined}
		/>
	{/if}
	<p class="small muted">The image stays in this browser. It is never uploaded.</p>
</div>

<style>
	.reference {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-2);
	}

	.refused {
		padding: var(--space-2);
		background: var(--tint-alert);
		border-radius: var(--radius-sm);
	}

	.muted {
		color: var(--ink-muted);
	}
</style>
