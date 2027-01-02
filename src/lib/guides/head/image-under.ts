import type { imageOnStage } from './reference-image.ts';

// the Reference image as it lies under the figure, in pixels of the Stage
export type ImageUnder = {
	picture: CanvasImageSource;
	at: ReturnType<typeof imageOnStage>;
	opacity: number;
	flipped: boolean;
};

export function drawImageUnder(
	ink: CanvasRenderingContext2D,
	{ picture, at, opacity, flipped }: ImageUnder
) {
	ink.save();
	ink.globalAlpha = opacity;
	ink.imageSmoothingQuality = 'high';
	ink.translate(at.left + at.width / 2, at.top + at.height / 2);
	if (flipped) ink.scale(-1, 1);
	ink.drawImage(picture, -at.width / 2, -at.height / 2, at.width, at.height);
	ink.restore();
}
