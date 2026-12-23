import { cpus, platform, release, totalmem } from 'node:os';
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:4173';
const CPU_SLOWDOWN = 4;

// Without these, Chromium on Linux under Xvfb renders in software.
const LINUX_GPU = platform() === 'linux' ? ['--use-gl=angle', '--use-angle=gl-egl'] : [];

const browser = await chromium.launch({
	headless: false,
	args: ['--ignore-gpu-blocklist', ...LINUX_GPU]
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });

const stage = page.getByRole('region', { name: 'Stage' });
await page.goto(`${base}/head/`);
await stage.and(page.locator('[aria-busy="false"]')).waitFor();

const gpu = await page.evaluate(() => {
	const gl = document.createElement('canvas').getContext('webgl2');
	const info = gl?.getExtension('WEBGL_debug_renderer_info');
	return info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'unknown';
});
console.log(
	`machine: ${cpus()[0]?.model.trim() ?? 'unknown CPU'}, ${cpus().length} threads, ${Math.round(totalmem() / 2 ** 30)} GB, ${platform()} ${release()}`
);
console.log(`gpu: ${gpu}`);
console.log(`cpu throttling: ${CPU_SLOWDOWN}x`);

await page.getByRole('button', { name: 'Start lesson' }).click();
const bar = page.getByRole('region', { name: 'Lesson' });
const count = Number((await bar.getByText(/^Step 1 of \d+$/).textContent())!.split(' of ')[1]);
for (let n = 2; n <= count; n++) {
	await page.getByRole('button', { name: 'Next' }).click();
	await bar.getByText(`Step ${n} of ${count}`).waitFor();
	await stage.and(page.locator('[aria-busy="false"]')).waitFor();
}

const box = (await stage.boundingBox())!;
const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
await page.evaluate(() => {
	const w = window as unknown as { stageFrames: number; counting: boolean };
	w.stageFrames = 0;
	w.counting = true;
	const tick = () => {
		w.stageFrames++;
		if (w.counting) requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
});
const started = Date.now();
await page.mouse.move(x, y);
await page.mouse.down();
for (let i = 0; i < 180; i++)
	await page.mouse.move(x + 200 * Math.sin(i / 20), y + 60 * Math.cos(i / 30));
await page.mouse.up();
const seconds = (Date.now() - started) / 1000;
const frames = await page.evaluate(() => {
	const w = window as unknown as { stageFrames: number; counting: boolean };
	w.counting = false;
	return w.stageFrames;
});

const measures = await page.evaluate(() =>
	performance.getEntriesByType('measure').map((m) => [m.name, m.duration] as const)
);
for (const [name, ms] of measures) console.log(`${name}: ${ms.toFixed(0)} ms`);
console.log(`drag: ${(frames / seconds).toFixed(0)} fps over ${seconds.toFixed(1)} s`);
await browser.close();
