import { describe, expect, it } from 'vitest';
import { onPage, PAGES, PPI } from './page.ts';

const STAGES = [
	['wide', { width: 930, height: 500 }],
	['square', { width: 400, height: 400 }],
	['tall', { width: 300, height: 800 }]
] as const;

it('the pages are A4 at 300 ppi', () => {
	expect(PPI).toBe(300);
	expect(PAGES).toEqual({
		upright: { width: 2480, height: 3508 },
		wide: { width: 3508, height: 2480 }
	});
});

describe.each(STAGES)('onPage for a %s Stage', (_, stage) => {
	describe.each(Object.entries(PAGES))('%s', (_, page) => {
		const { scale, window } = onPage(stage, page);

		it('has the shape of the page', () => {
			expect(window.width * scale).toBeCloseTo(page.width);
			expect(window.height * scale).toBeCloseTo(page.height);
		});

		it('has the middle of the Stage in its middle', () => {
			expect(window.left + window.width / 2).toBeCloseTo(stage.width / 2);
			expect(window.top + window.height / 2).toBeCloseTo(stage.height / 2);
		});

		it('fills the shorter side of the page with the shorter side of the Stage', () => {
			expect(Math.min(stage.width, stage.height) * scale).toBeCloseTo(2480);
		});
	});
});
