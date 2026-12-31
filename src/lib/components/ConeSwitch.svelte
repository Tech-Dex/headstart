<!-- PROTOTYPE, throwaway: the checkbox "Cone of vision", in the Pose tab or in the lens drawer -->
<script lang="ts">
	import { getHeadSettings, type HeadSettings } from '#lib/state/head.svelte.ts';
	import Field from './Field.svelte';

	let { settings = getHeadSettings() }: { settings?: HeadSettings } = $props();
	const flat = $derived(settings.view.lens === 0);
</script>

<Field
	label="Cone"
	role="group"
	changed={settings.cone}
	onreset={() => (settings.cone = false)}
	hint={flat
		? 'The Flat view has no cone: the eye is endlessly far away.'
		: settings.cone
			? 'Solid circle: 60°. Dashed circle: 90°. What lies outside the solid circle looks stretched.'
			: undefined}
>
	{#snippet children({ describedby })}
		<label class="ui">
			<input
				type="checkbox"
				disabled={flat}
				checked={settings.cone}
				aria-describedby={describedby}
				onchange={(event) => (settings.cone = event.currentTarget.checked)}
			/>
			Cone of vision
		</label>
	{/snippet}
</Field>

<style>
	label {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
</style>
