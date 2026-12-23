import { chromium } from '@playwright/test';
const [out, ...urls] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'] });
// a few pages at once, each its own shot
await Promise.all(
	urls.map(async (query) => {
		const page = await browser.newPage({ viewport: { width: 1140, height: 900 } });
		page.on('console', (m) => m.type() === 'error' && console.log(query, m.text()));
		page.on('pageerror', (e) => console.log(query, e.message));
		await page.goto(`http://localhost:5173/prototype/shape-sliders/?${query}`);
		await page.waitForFunction(
			() => {
				const all = [...document.querySelectorAll('figure')];
				const stage = document.querySelector('[aria-busy]');
				return stage
					? stage.getAttribute('aria-busy') === 'false'
					: all.length > 0 && all.every((f) => f.dataset.built === 'true');
			},
			null,
			{ timeout: 20000 }
		);
		await page.waitForTimeout(400);
		await page.screenshot({ path: `${out}/${query.replace(/[^\w]+/g, '-')}.png`, fullPage: true });
	})
);
await browser.close();
