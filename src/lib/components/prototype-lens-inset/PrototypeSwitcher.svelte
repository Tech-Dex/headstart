<script lang="ts">
	import { goto } from '$app/navigation';

	let {
		current,
		onlyOnChange,
		lensOnly
	}: { current: string; onlyOnChange: boolean; lensOnly: boolean } = $props();

	const NAMES: Record<string, string> = {
		A: 'Stage corner',
		B: 'Under the lens slider',
		C: 'Compare panel',
		D: 'Drawer plus compare'
	};
	const KEYS = Object.keys(NAMES);

	function set(name: string, value: string | null) {
		const url = new URL(location.href);
		if (value === null) url.searchParams.delete(name);
		else url.searchParams.set(name, value);
		goto(url, { replace: true, reset: false });
	}
	const cycle = (by: number) =>
		set('variant', KEYS[(KEYS.indexOf(current) + by + KEYS.length) % KEYS.length] ?? 'A');

	function key(event: KeyboardEvent) {
		if (event.defaultPrevented) return;
		if (
			(event.target as Element).closest?.('input, textarea, [contenteditable], canvas, [role=tab]')
		)
			return;
		if (event.key === 'ArrowLeft') cycle(-1);
		if (event.key === 'ArrowRight') cycle(1);
	}
</script>

<svelte:window onkeydown={key} />

<div class="bar ui-strong">
	<button aria-label="Previous variant" onclick={() => cycle(-1)}>◀</button>
	<span>Prototype {current} ({NAMES[current]})</span>
	<button aria-label="Next variant" onclick={() => cycle(1)}>▶</button>
	{#if current === 'A'}
		<label>
			<input
				type="checkbox"
				checked={onlyOnChange}
				onchange={() => set('when', onlyOnChange ? null : 'change')}
			/>
			only while the lens changes
		</label>
	{/if}
	{#if current === 'D'}
		<label>
			<input
				type="checkbox"
				checked={lensOnly}
				onchange={() => set('reopen', lensOnly ? null : 'lens')}
			/>
			reopen on lens changes only
		</label>
	{/if}
</div>

<style>
	.bar {
		position: fixed;
		bottom: var(--space-3);
		left: 50%;
		z-index: 10;
		display: flex;
		gap: var(--space-3);
		align-items: center;
		padding: var(--space-2) var(--space-4);
		color: #fff;
		white-space: nowrap;
		background: #b0005a;
		border-radius: var(--radius-pill);
		translate: -50% 0;
	}
	button {
		color: inherit;
		background: none;
		border: 0;
		cursor: pointer;
	}
</style>
