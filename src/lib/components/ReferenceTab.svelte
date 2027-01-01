<script lang="ts">
	// shortcut: head-only (head settings); split per guide when a second guide gets a Rail.
	import { tick } from 'svelte';
	import { IMAGE_RANGES, type HeadSettings } from '#lib/state/head.svelte.ts';
	import Button from './Button.svelte';
	import RangeField from './RangeField.svelte';

	let { settings, forced }: { settings: HeadSettings; forced?: 'hover' | 'focus' } = $props();

	const AT_ZERO = 'The image is at 0%. Raise Image opacity to use this.';
	const percent = (value: number) => `${value}%`;

	let tab: HTMLDivElement;
	let picker: HTMLInputElement;

	async function choose() {
		const file = picker.files?.[0];
		// the same file can be chosen again
		picker.value = '';
		if (!file) return;
		await settings.chooseImage(file);
	}

	async function remove() {
		settings.removeImage();
		// the button goes away with the focus on it
		await tick();
		if (document.activeElement === document.body) tab.focus();
	}
</script>

<div class="reference" bind:this={tab} role="group" aria-label="Reference image" tabindex="-1">
	<input type="file" accept="image/*" hidden bind:this={picker} onchange={choose} />
	<div class="buttons">
		<!-- one button with two names, so the focus stays on it -->
		<Button class={forced && `is-${forced}`} onclick={() => picker.click()}>
			{settings.image ? 'Replace' : 'Choose image'}
		</Button>
		{#if settings.image}
			<Button class={forced && `is-${forced}`} onclick={remove}>Remove</Button>
		{/if}
	</div>
	<div class="messages" role="alert">
		{#if settings.imageRefused}
			<p class="small message">
				This browser cannot show that file. Choose a JPEG, PNG or WebP image.
			</p>
		{/if}
		{#if settings.imageNotStored}
			<p class="small message">
				This browser does not store the image. It is gone when you close the page.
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

	.buttons {
		display: flex;
		gap: var(--space-2);
	}

	.messages {
		display: grid;
		gap: var(--space-2);
	}

	.message {
		padding: var(--space-2);
		background: var(--tint-alert);
		border-radius: var(--radius-sm);
	}

	.muted {
		color: var(--ink-muted);
	}
</style>
