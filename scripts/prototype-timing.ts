import { chromium } from '@playwright/test';
import { cpus } from 'node:os';
const SLOW = 4;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
await page.goto('http://localhost:5173/prototype/shape-sliders/?variant=try');
await page.locator('figure[data-built=true]').waitFor();
const read = () => page.evaluate(() => performance.getEntriesByType('measure').filter((m) => / mesh$/.test(m.name)).map((m) => [m.name, m.duration] as const));
console.log(cpus()[0]!.model, `page throttled ${SLOW}x; first full mesh ${(await read())[0]![1].toFixed(0)} ms`);
const stats = (all: number[]) => { all.sort((a, b) => a - b); return `middle ${all[all.length >> 1]!.toFixed(0)}, slowest ${all.at(-1)!.toFixed(0)} ms (${all.length})`; };
await page.evaluate(() => performance.clearMeasures());
const sliders = page.locator('.sliders input');
const from = Date.now();
let moves = 0;
while (Date.now() - from < 12000) {
	await sliders.nth(Math.floor(moves / 15) % 20).evaluate((el: HTMLInputElement, t) => { el.value = String(Number(el.max) * Math.sin(t)); el.dispatchEvent(new Event('input', { bubbles: true })); }, moves / 5);
	moves++;
	await page.waitForTimeout(16);
}
await page.waitForTimeout(1500);
const drag = (await read()).filter(([n]) => n === 'rough mesh').map(([, ms]) => ms);
console.log(`dragging: rough ${stats(drag)}, ${(drag.length / 12).toFixed(1)} new shapes a second`);
await page.screenshot({ path: process.argv[2]! + '/try.png' });
await page.evaluate(() => performance.clearMeasures());
for (let i = 0; i < 12; i++) { await page.getByRole('button', { name: ['Man', 'Woman', 'Neutral'][i % 3]!, exact: true }).click(); await page.waitForTimeout(900); }
console.log(`full: ${stats((await read()).map(([, ms]) => ms))}`);
await browser.close();
