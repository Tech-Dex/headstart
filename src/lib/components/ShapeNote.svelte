<script lang="ts">
	let { lines }: { lines: readonly string[] } = $props();
</script>

<aside class="ui" aria-label="Shape note">
	<p><b>Your head:</b></p>
	<ul>
		{#each lines as line (line)}
			<li>{line}</li>
		{/each}
	</ul>
</aside>

<style>
	aside {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-2);
	}

	ul {
		padding: 0;
		list-style: none;
	}
</style>
