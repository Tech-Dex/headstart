<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	type Props = HTMLAttributes<HTMLDivElement> & {
		label: string;
		// both values in words
		readout: string;
		// from the middle, right and up
		x: number;
		y: number;
		// the value at the edge
		reach: number;
		disabled?: boolean;
		// a place outside the dial gives values past its reach
		onaim: (x: number, y: number) => void;
	};

	let {
		label,
		readout,
		x,
		y,
		reach,
		disabled = false,
		onaim,
		class: className,
		...rest
	}: Props = $props();

	const KEYS: Record<string, [number, number]> = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, 1],
		ArrowDown: [0, -1]
	};

	let dial: HTMLDivElement;
	let puck: HTMLElement;

	function key(event: KeyboardEvent) {
		const by = KEYS[event.key];
		if (!by || disabled) return;
		event.preventDefault();
		onaim(Math.round(x) + by[0], Math.round(y) + by[1]);
	}

	function aim({ clientX, clientY }: PointerEvent) {
		const box = dial.getBoundingClientRect();
		const perPixel = reach / ((dial.clientWidth - puck.offsetWidth) / 2);
		onaim(
			Math.round((clientX - box.left - box.width / 2) * perPixel),
			Math.round((box.top + box.height / 2 - clientY) * perPixel)
		);
	}

	function down(event: PointerEvent) {
		if (disabled || event.button !== 0) return;
		dial.setPointerCapture(event.pointerId);
		aim(event);
	}
</script>

<div class={['around', 'small', { disabled }]}>
	<span class="up">up</span>
	<span>left</span>
	<div
		{...rest}
		bind:this={dial}
		class={['dial', className]}
		role="slider"
		tabindex={disabled ? undefined : 0}
		aria-label={label}
		aria-valuemin={-reach}
		aria-valuemax={reach}
		aria-valuenow={Math.round(x)}
		aria-valuetext={readout}
		aria-disabled={disabled}
		style:--x={x / reach}
		style:--y={y / reach}
		onkeydown={key}
		onpointerdown={down}
		onpointermove={(event) => dial.hasPointerCapture(event.pointerId) && aim(event)}
	>
		<i bind:this={puck}></i>
	</div>
	<span>right</span>
	<span class="down">down</span>
</div>

<style>
	.around {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: var(--space-1) var(--space-2);
		color: var(--ink-muted);
	}

	.around > span:first-of-type + span {
		text-align: right;
	}

	.up,
	.down {
		grid-column: 1 / -1;
		text-align: center;
	}

	.dial {
		position: relative;
		width: var(--size-dial);
		height: var(--size-dial);
		background:
			linear-gradient(var(--rule-strong), var(--rule-strong)) 50% / 1px 100% no-repeat,
			linear-gradient(var(--rule-strong), var(--rule-strong)) 50% / 100% 1px no-repeat,
			var(--raised);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-round);
		touch-action: none;
		cursor: pointer;
	}

	.dial:is(:hover, :global(.is-hover)) {
		background-color: var(--sunk);
	}

	i {
		--half: calc(var(--space-4) / 2);
		position: absolute;
		top: calc(50% - var(--half) - var(--y) * (50% - var(--half)));
		left: calc(50% - var(--half) + var(--x) * (50% - var(--half)));
		width: var(--space-4);
		height: var(--space-4);
		background: var(--ink);
		border-radius: var(--radius-round);
	}

	.disabled {
		opacity: 0.45;
	}

	.disabled .dial {
		background-color: var(--raised);
		cursor: default;
	}
</style>
