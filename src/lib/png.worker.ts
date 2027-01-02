export type MadePng = { png: Blob } | { png?: undefined; error: string };

onmessage = async ({ data }: MessageEvent<ImageBitmap>) => {
	const send = (made: MadePng) => postMessage(made);
	try {
		const canvas = new OffscreenCanvas(data.width, data.height);
		canvas.getContext('bitmaprenderer')!.transferFromImageBitmap(data);
		send({ png: await canvas.convertToBlob() });
	} catch (error) {
		send({ error: String(error) });
	}
};
