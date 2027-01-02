import type { MadePng } from './png.worker.ts';

// The PNG file of a canvas, which is empty afterwards. On the page Chromium makes a PNG only when it is idle, and after
// a click it can wait 1 s for that until the mouse moves. In a worker it never waits.
export async function pngOf(canvas: HTMLCanvasElement) {
	const picture = await createImageBitmap(canvas);
	canvas.width = canvas.height = 0;
	const worker = new Worker(new URL('./png.worker.ts', import.meta.url), { type: 'module' });
	try {
		return await new Promise<Blob>((done, fail) => {
			worker.onerror = ({ message }) => fail(new Error(`png: ${message}`));
			worker.onmessage = ({ data }: MessageEvent<MadePng>) =>
				data.png ? done(data.png) : fail(new Error(`png: ${data.error}`));
			worker.postMessage(picture, [picture]);
		});
	} finally {
		worker.terminate();
	}
}
