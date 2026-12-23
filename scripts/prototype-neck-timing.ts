import { chromium } from '@playwright/test';
import { cpus } from 'node:os';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1320, height: 900 } });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto('http://localhost:5173/prototype/neck/?variant=try');
await page.locator('figure[data-built=true]').waitFor();
const read = () =>
	page.evaluate(() =>
		performance
			.getEntriesByType('measure')
			.filter((m) => / mesh$/.test(m.name))
			.map((m) => [m.name, m.duration] as const)
	);
const stats = (all: number[]) => {
	all.sort((a, b) => a - b);
	return `middle ${all[all.length >> 1]?.toFixed(0)}, slowest ${all.at(-1)?.toFixed(0)} ms (${all.length})`;
};
console.log(cpus()[0]!.model, `first neck ${(await read())[0]![1].toFixed(0)} ms`);
await page.evaluate(() => performance.clearMeasures());
const canvas = (await page.locator('figure canvas').boundingBox())!;
const [cx, cy] = [canvas.x + canvas.width / 2, canvas.y + canvas.height / 2];
const angles = () => page.locator('.sliders output').allTextContents();
const from = Date.now();
await page.mouse.move(cx, cy);
await page.mouse.down();
for (let i = 0; Date.now() - from < 8000; i++) {
	await page.mouse.move(cx + 180 * Math.sin(i / 25), cy);
	await page.waitForTimeout(16);
}
await page.screenshot({ path: `${process.argv[2]!}/try-during.png` });
await page.mouse.up();
await page.waitForTimeout(1200);
console.log(await page.locator('#times').textContent());
const drag = (await read()).filter(([n]) => n === 'rough mesh').map(([, ms]) => ms);
console.log(
	`dragging the head: rough ${stats(drag)}, ${(drag.length / 8).toFixed(1)} new necks a second`
);
console.log(
	`full after release: ${stats((await read()).filter(([n]) => n === 'full mesh').map(([, ms]) => ms))}`
);
for (const part of ['Head', 'Body']) {
	await page.getByRole('button', { name: 'Straight', exact: true }).click();
	await page.getByRole('button', { name: part, exact: true }).click();
	await page.mouse.move(cx, cy);
	await page.mouse.down();
	await page.mouse.move(cx + 330, cy, { steps: 20 });
	await page.mouse.up();
	await page.waitForTimeout(900);
	console.log(`${part} dragged 132°: head against body ${(await angles())[0]}`);
	await page.screenshot({ path: `${process.argv[2]!}/try-${part}.png` });
}
console.log('errors', errors);
await browser.close();
