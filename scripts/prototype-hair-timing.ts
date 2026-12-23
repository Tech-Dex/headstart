// drags one slider for 5 seconds in each of the three ways, one browser page after the other, so that they do not disturb each other
import { chromium } from '@playwright/test';
import { cpus } from 'node:os';
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'] });
const stats = (all: number[]) => {
	const s = all.toSorted((a, b) => a - b);
	return s.length
		? `middle ${s[s.length >> 1]!.toFixed(0)}, slowest ${s.at(-1)!.toFixed(0)} ms (${s.length})`
		: 'none';
};
console.log(cpus()[0]!.model);
for (const [style, slider] of [
	['Long', 'jawWidth'],
	['Over the shoulders', 'lean']
] as const)
	for (const way of ['grow', 'keep', 'hide']) {
		const page = await browser.newPage({ viewport: { width: 1320, height: 1000 } });
		page.on('pageerror', (e) => console.log(way, e.message));
		await page.goto(
			`http://localhost:5173/prototype/hair/?variant=try&way=${way}&style=${encodeURIComponent(style)}`
		);
		await page.locator('figure[data-built=true]').waitFor();
		const read = () =>
			page.evaluate(() =>
				performance.getEntriesByType('measure').map((m) => [m.name, m.duration] as const)
			);
		const first = await read();
		const box = (await page.locator(`input[data-name=${slider}]`).boundingBox())!;
		await page.evaluate(() => performance.clearMeasures());
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.mouse.down();
		const from = Date.now();
		for (let i = 0; Date.now() - from < 5000; i++) {
			await page.mouse.move(
				box.x + box.width * (0.5 + 0.48 * Math.sin(i / 25)),
				box.y + box.height / 2
			);
			await page.waitForTimeout(16);
		}
		const during = await read();
		await page.screenshot({ path: `${process.argv[2]!}/drag-${slider}-${way}.png` });
		await page.mouse.up();
		await page.waitForTimeout(1200);
		const all = (await read()).slice(during.length);
		const of = (list: typeof first, name: string) =>
			list.filter(([n]) => n === name).map(([, ms]) => ms);
		console.log(
			`${style}, ${slider}, ${way}: first full ${stats(of(first, 'full'))}, first hair ${stats(of(first, 'hair'))} | dragging: rough mesh ${stats(of(during, 'rough'))}, hair ${stats(of(during, 'hair'))} | release: full ${stats(of(all, 'full'))}, hair ${stats(of(all, 'hair'))}`
		);
		await page.close();
	}
await browser.close();
