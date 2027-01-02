import type { Frame } from './page.ts';

// The smallest box that holds every pixel that is not empty.
export function drawnBox(pixels: Uint32Array, width: number): Frame | undefined {
	const first = pixels.findIndex((pixel) => pixel !== 0);
	if (first < 0) return undefined;
	const last = pixels.findLastIndex((pixel) => pixel !== 0);
	const [top, bottom] = [first, last].map((at) => Math.floor(at / width)) as [number, number];
	let [left, right] = [width - 1, 0];
	for (let row = top; row <= bottom; row++) {
		const start = row * width;
		for (let x = 0; x < left; x++) if (pixels[start + x] !== 0) left = x;
		for (let x = width - 1; x > right; x--) if (pixels[start + x] !== 0) right = x;
	}
	return { left, top, width: right - left + 1, height: bottom - top + 1 };
}
