import type { ReferenceImage } from './head.svelte.ts';

// The file as an image of this page, or nothing when this browser cannot show it. Nothing is sent anywhere.
export async function readImage(file: File): Promise<ReferenceImage | undefined> {
	const url = URL.createObjectURL(file);
	const image = new Image();
	image.src = url;
	try {
		await image.decode();
		// the sides as the browser shows them, so a phone photo is upright
		const { naturalWidth: width, naturalHeight: height } = image;
		if (width > 0 && height > 0) return { url, width, height };
	} catch {
		// not an image, or a format that this browser does not know
	}
	URL.revokeObjectURL(url);
	return undefined;
}
