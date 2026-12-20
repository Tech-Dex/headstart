<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	onMount(() => {
		if (page.status === 404) void goto(resolve('/'), { replaceState: true });
	});
</script>

{#if page.status !== 404}
	<h1>{page.status}</h1>
	<p>{page.error?.message}</p>
{/if}
