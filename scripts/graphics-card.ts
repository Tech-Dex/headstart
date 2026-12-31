import { platform } from 'node:os';
import { chromium } from '@playwright/test';

// Without these, Chromium on Linux renders in software when it has no screen, or only Xvfb.
export const LINUX_GPU = platform() === 'linux' ? ['--use-gl=angle', '--use-angle=gl-egl'] : [];
export const HEADLESS_CARD = [...LINUX_GPU, '--ignore-gpu-blocklist', '--enable-gpu'];

// the name of the graphics card that draws WebGL with HEADLESS_CARD, or '' when software would draw it
export async function workingCard() {
	const browser = await chromium.launch({ args: HEADLESS_CARD }).catch(() => undefined);
	try {
		const page = await browser?.newPage();
		const name = await page?.evaluate(() => {
			const gl = document.createElement('canvas').getContext('webgl2');
			const info = gl?.getExtension('WEBGL_debug_renderer_info');
			return info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
		});
		return !name || /swiftshader|llvmpipe|softpipe|basic render/i.test(name) ? '' : name;
	} catch {
		return '';
	} finally {
		await browser?.close();
	}
}
