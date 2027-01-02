import { WebGLRenderer, type Camera, type Scene } from 'three';
import type { Frame, Size } from '#lib/ora/page.ts';

// Draws the scene of the Stage on a page that is larger than it, on a canvas of its own, so that the Stage never
// changes. It starts with the first page, and between two pages its canvas is one pixel, which frees the memory.
export function pageRenderer() {
	let renderer: WebGLRenderer | undefined;
	let disposed = false;

	function stop() {
		renderer?.dispose();
		renderer?.forceContextLoss();
		renderer = undefined;
	}

	function start() {
		// a save can outlive the page that it began on
		if (disposed) return undefined;
		if (renderer?.getContext().isContextLost()) stop();
		try {
			renderer ??= new WebGLRenderer({ antialias: true, alpha: true, stencil: true });
		} catch (error) {
			console.warn('page:', error);
		}
		return renderer;
	}

	return {
		// One scene over the other. A line is as wide as on the window that the page shows. False when the graphics card
		// cannot draw a page of this size; the drawing lasts only while take runs.
		draw(
			scenes: readonly (readonly [Scene, Camera])[],
			{ width, height }: Size,
			window: Frame,
			take: (drawing: HTMLCanvasElement) => void
		) {
			const drawer = start();
			if (!drawer) return false;
			const gl = drawer.getContext();
			try {
				// a little more than the page, because three.js rounds its size down
				const room = 0.01;
				const scale = width / window.width;
				drawer.setDrawingBufferSize((width + room) / scale, (height + room) / scale, scale);
				// a browser makes the drawing smaller without a word when the card cannot hold it
				if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) return false;
				for (const [i, [scene, eye]] of scenes.entries()) {
					drawer.autoClear = i === 0;
					drawer.render(scene, eye);
				}
				if (gl.getError() === gl.OUT_OF_MEMORY || gl.isContextLost()) {
					stop();
					return false;
				}
				take(drawer.domElement);
				return true;
			} finally {
				renderer?.setDrawingBufferSize(1, 1, 1);
			}
		},
		dispose() {
			disposed = true;
			stop();
		}
	};
}
