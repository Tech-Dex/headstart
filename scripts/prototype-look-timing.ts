// PROTOTYPE: build time of each hair and frames a second while dragging (real GPU: run with xvfb-run -a)
import { chromium } from '@playwright/test';
const browser = await chromium.launch({ headless: false, args: ['--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl-egl'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
for (const way of ['off', 'locks', 'solid', 'strokes'])
	for (const style of way === 'off' ? ['None'] : ['Cropped', 'Long', 'Curls']) {
		await page.goto(`http://localhost:5173/head/?variant=${way === 'off' ? 'locks' : way}&style=${style}&on=${way !== 'off'}`);
		await page.locator('.look[data-ready=true]').waitFor();
		await page.locator('[aria-label="Stage"][aria-busy="false"]').waitFor();
		await page.waitForTimeout(400);
		const text = await page.locator('.look > span').last().textContent();
		const fps = await page.evaluate(async () => {
			const canvas = document.querySelector<HTMLCanvasElement>('[aria-label="Stage"] canvas')!;
			canvas.focus();
			const gl = canvas.getContext('webgl2')!;
			const start = performance.now();
			let n = 0;
			const pixel = new Uint8Array(4);
			while (performance.now() - start < 1500) {
				canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
				await new Promise(requestAnimationFrame);
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
				n++;
			}
			return (n / (performance.now() - start)) * 1000;
		});
		console.log(way, style, text, `${fps.toFixed(0)} fps`);
	}
console.log(await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2')!; return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL); }));
await browser.close();
