import { drawnBox } from '#lib/ora/drawn-box.ts';
import { onPage, PAGES, PPI, type Frame, type PageName, type Size } from '#lib/ora/page.ts';
import { drawingTemplate, type GuideLayer } from '#lib/ora/skeleton.ts';
import { oraFile, type Picture } from '#lib/ora/writer.ts';
import type { DrawnLayer } from './scene.ts';
import { drawImageUnder, type ImageUnder } from './image-under.ts';

const MODEL_OPACITY = 0.4;
const THUMBNAIL = 256;

const canvasOf = ({ width, height }: Size) =>
	Object.assign(document.createElement('canvas'), { width, height });

function inkOn(canvas: HTMLCanvasElement) {
	const ink = canvas.getContext('2d');
	if (!ink) throw new Error(`no canvas of ${canvas.width} x ${canvas.height}`);
	return ink;
}

const free = (canvas: HTMLCanvasElement) => (canvas.width = canvas.height = 0);

// shortcut: Chromium waits 1 s for each PNG after a click until the mouse moves, make them in a worker when learners find the save slow
async function pngOf(canvas: HTMLCanvasElement) {
	const png = await new Promise<Blob | null>((done) => canvas.toBlob(done));
	free(canvas);
	if (!png) throw new Error('the browser made no PNG');
	return png;
}

function white(size: Size) {
	const canvas = canvasOf(size);
	const ink = inkOn(canvas);
	ink.fillStyle = 'white';
	ink.fillRect(0, 0, size.width, size.height);
	return canvas;
}

// The ORA file of the picture on the Stage, or none when the graphics card cannot draw a page of this size.
export async function oraOf({
	stage,
	page: name,
	drawPage,
	figureStrength,
	image
}: {
	stage: Size;
	page: PageName;
	drawPage: (
		page: Size,
		window: Frame,
		take: (layer: DrawnLayer, paint: (ink: CanvasRenderingContext2D) => void) => void
	) => boolean;
	figureStrength: number;
	image?: ImageUnder;
}) {
	const page = PAGES[name];
	const { scale, window } = onPage(stage, page);

	// All are drawn before the first wait: the learner can turn the head or replace the image while the file is made.
	const layers = new Map<DrawnLayer, HTMLCanvasElement>();
	const fits = drawPage(page, window, (layer, paint) => {
		const copy = canvasOf(page);
		layers.set(layer, copy);
		paint(inkOn(copy));
	});
	if (!fits) {
		for (const layer of layers.values()) free(layer);
		return undefined;
	}
	const under = image && canvasOf(page);
	if (under) {
		const ink = inkOn(under);
		ink.scale(scale, scale);
		ink.translate(-window.left, -window.top);
		// its opacity is that of the layer
		drawImageUnder(ink, { ...image, opacity: 1 });
	}

	// put together from the top layer down
	const merged = canvasOf(page);
	const together = inkOn(merged);
	together.globalCompositeOperation = 'destination-over';

	async function pictureOf(
		layer: HTMLCanvasElement,
		opacity: number
	): Promise<Picture | undefined> {
		together.globalAlpha = opacity;
		together.drawImage(layer, 0, 0);
		const { data } = inkOn(layer).getImageData(0, 0, page.width, page.height);
		const box = drawnBox(new Uint32Array(data.buffer), page.width);
		if (!box) {
			free(layer);
			return undefined;
		}
		const { left: x, top: y, width, height } = box;
		const cut = canvasOf(box);
		inkOn(cut).drawImage(layer, -x, -y);
		free(layer);
		return { png: await pngOf(cut), x, y, width, height };
	}

	const hasLook = layers.has('Finished look');
	const stateOf = (layer: DrawnLayer): Omit<GuideLayer, 'name' | 'picture'> => {
		if (layer === 'Finished look') return { opacity: figureStrength };
		// under the Finished look it would darken the picture that the Stage shows
		if (layer === 'Model') return { opacity: MODEL_OPACITY, always: true, hidden: hasLook };
		return {};
	};
	const guideLayers: GuideLayer[] = [];
	for (const [layerName, layer] of layers) {
		const state = stateOf(layerName);
		const picture = await pictureOf(layer, state.hidden ? 0 : (state.opacity ?? 1));
		guideLayers.push({ name: layerName, picture, ...state });
	}
	const imagePicture = under && (await pictureOf(under, image.opacity));
	together.globalAlpha = 1;
	together.fillStyle = 'white';
	together.fillRect(0, 0, page.width, page.height);

	const smaller = THUMBNAIL / Math.max(page.width, page.height);
	const thumbnail = canvasOf({
		width: Math.round(page.width * smaller),
		height: Math.round(page.height * smaller)
	});
	const small = inkOn(thumbnail);
	small.imageSmoothingQuality = 'high';
	small.drawImage(merged, 0, 0, thumbnail.width, thumbnail.height);

	const blanks = {
		clear: await pngOf(canvasOf(page)),
		dot: await pngOf(canvasOf({ width: 1, height: 1 })),
		white: await pngOf(white(page))
	};
	return oraFile({
		page,
		ppi: PPI,
		stack: drawingTemplate({
			page,
			blanks,
			guideLayers,
			referenceImage: image &&
				imagePicture && {
					name: 'Reference image',
					picture: imagePicture,
					opacity: image.opacity
				}
		}),
		merged: await pngOf(merged),
		thumbnail: await pngOf(thumbnail)
	});
}
