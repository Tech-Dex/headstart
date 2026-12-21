<script lang="ts">
	let { forced }: { forced?: 'hover' | 'focus' } = $props();
	const id = $props.id();
</script>

<aside role="note" aria-labelledby={id}>
	<h2 {id} class="label">Made by a beginner</h2>
	<svg width="150" height="8" viewBox="0 0 150 8" aria-hidden="true">
		<path d="M2 5 C 30 2, 55 7, 80 4 S 130 2, 148 5" />
	</svg>
	<p class="ui">
		headstart was built by a beginner in drawing, with a lot of AI help (Claude). It can contain
		mistakes, and a wrong line in a guide teaches the wrong thing. If you spot something wrong,
		confusing or missing, please
		<a class={forced && `is-${forced}`} href="https://github.com/Tech-Dex/headstart/issues/1">
			leave a comment on the review issue
		</a>
		or
		<a class={forced && `is-${forced}`} href="https://github.com/Tech-Dex/headstart/issues/new">
			open a new issue
		</a> for one specific problem. Name the guide and the step, and say what you would change.
	</p>
</aside>

<style>
	aside {
		max-width: var(--size-measure);
		padding: var(--space-3) var(--space-4);
		background: var(--sunk);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-md);
	}

	a.is-hover {
		text-decoration-thickness: 2px;
	}

	svg {
		display: block;
		margin-bottom: var(--space-2);
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.6;
		stroke-linecap: round;
	}
</style>
