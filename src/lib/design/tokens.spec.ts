import { describe, expect, it } from 'vitest';
import { groupTokens } from './tokens.ts';

describe('groupTokens', () => {
	it('lists each custom property once, grouped by prefix in order of first appearance', () => {
		const css = `
			:root, [data-theme='light'] { --ground: #fff; --tint-face: #cfe3f8; --done: #1b6a4a; --line-brow: #1c7ed6; --shadow-float: 0 1px 0 #000; }
			[data-theme='dark'] { --ground: #000; --tint-face: #27445f; --done: #58c79a; --line-brow: #1c7ed6; }
			:root { --space-1: 4px; --radius-sm: 6px; --size-hit: 40px; --font-sans: 'A', sans-serif; --type-ui: 400 14px/20px var(--font-sans); }
			.ui { font: var(--type-ui); }
		`;

		expect(groupTokens(css)).toEqual([
			{ group: 'chrome', tokens: ['ground', 'done'] },
			{ group: 'tint', tokens: ['tint-face'] },
			{ group: 'line', tokens: ['line-brow'] },
			{ group: 'shadow', tokens: ['shadow-float'] },
			{ group: 'space', tokens: ['space-1'] },
			{ group: 'radius', tokens: ['radius-sm'] },
			{ group: 'size', tokens: ['size-hit'] },
			{ group: 'font', tokens: ['font-sans'] },
			{ group: 'type', tokens: ['type-ui'] }
		]);
	});
});
