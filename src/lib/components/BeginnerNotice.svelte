<script lang="ts">
	import Notice from './Notice.svelte';

	let { forced }: { forced?: 'hover' | 'focus' } = $props();
</script>

<Notice title="Made by a beginner">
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
</Notice>

<style>
	a.is-hover {
		text-decoration-thickness: 2px;
	}
</style>
