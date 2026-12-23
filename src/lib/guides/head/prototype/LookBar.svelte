<script lang="ts">
	// PROTOTYPE, never merged: three ways to build the hair, ?variant=locks|solid|strokes, on the real head page
	import { onMount } from 'svelte';
	import { EYES, HAIRS, LINES, SKINS, STYLES, WAYS, type Look } from './looks.ts';
	import { look, stats } from './look.svelte.ts';

	const ways = Object.keys(WAYS) as Look['way'][];
	onMount(() => {
		for (const [key, value] of new URLSearchParams(location.search)) {
			const name = key === 'variant' ? 'way' : key;
			if (!(name in look)) continue;
			const now = look[name as keyof Look];
			Object.assign(look, {
				[name]: typeof now === 'number' ? Number(value) : typeof now === 'boolean' ? value === 'true' : value
			});
		}
	});
	$effect(() => {
		const url = new URL(location.href);
		for (const [key, value] of Object.entries(look))
			url.searchParams.set(key === 'way' ? 'variant' : key, String(value));
		history.replaceState(history.state, '', url);
	});
	const cycle = (by: number) =>
		(look.way = ways[(ways.indexOf(look.way) + by + ways.length) % ways.length]!);
</script>

<div class="look small" data-ready={stats.ready}>
	<strong>PROTOTYPE</strong>
	<label><input type="checkbox" bind:checked={look.on} /> Finished look</label>
	<button onclick={() => cycle(-1)} aria-label="Previous way">◀</button>
	<b>{WAYS[look.way]}</b>
	<button onclick={() => cycle(1)} aria-label="Next way">▶</button>
	<select bind:value={look.style} aria-label="Hairstyle">
		{#each STYLES as name (name)}<option>{name}</option>{/each}
	</select>
	{#each Object.entries(HAIRS) as [name, colour] (name)}
		<button class="dot" class:on={look.hair === name} style:background={colour} title={name} aria-label="{name} hair" onclick={() => (look.hair = name as Look['hair'])}></button>
	{/each}
	<span>Skin</span>
	{#each Object.entries(SKINS) as [name, colour] (name)}
		<button class="dot" class:on={look.skin === name} style:background={colour} title={name} aria-label="{name} skin" onclick={() => (look.skin = name as Look['skin'])}></button>
	{/each}
	<label>Lips <input type="range" min="0" max="1" step="0.05" bind:value={look.lips} /></label>
	<label>Brow hairs <input type="range" min="0" max="140" step="10" bind:value={look.brows} /></label>
	<select bind:value={look.eyes} aria-label="Eyes">
		{#each Object.entries(EYES) as [id, name] (id)}<option value={id}>Eyes: {name}</option>{/each}
	</select>
	<select bind:value={look.lines} aria-label="Lines">
		{#each Object.entries(LINES) as [id, name] (id)}<option value={id}>{name}</option>{/each}
	</select>
	<label><input type="checkbox" bind:checked={look.halo} /> White edge on lines</label>
	<span>{stats.text}</span>
</div>

<style>
	.look {
		position: fixed;
		bottom: 8px;
		left: 50%;
		translate: -50%;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 6px 10px;
		width: min(1100px, 96vw);
		padding: 8px 14px;
		color: #fff;
		background: #1d2230;
		border: 2px solid #f0b429;
		border-radius: 12px;
	}
	.dot {
		width: 20px;
		height: 20px;
		padding: 0;
		border: 2px solid #777;
		border-radius: 50%;
	}
	.dot.on {
		border-color: #f0b429;
		outline: 2px solid #f0b429;
	}
	input[type='range'] {
		width: 80px;
		vertical-align: middle;
	}
</style>
