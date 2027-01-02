import type { Size } from './page.ts';
import type { Layer, Picture, Stack } from './writer.ts';

// one without a picture is empty: it is left out, unless it is always there
export type GuideLayer = Omit<Layer, 'picture'> & { picture?: Picture; always?: boolean };

// The groups of the drawing template (templates/DrawingTemplate.pcraft), top first, with the layers of a Guide in them.
export function drawingTemplate({
	page,
	blanks,
	guideLayers,
	referenceImage
}: {
	page: Size;
	// an empty picture of the size of the page, one of 1 x 1, and a white page
	blanks: Record<'clear' | 'dot' | 'white', Blob>;
	// top first
	guideLayers: readonly GuideLayer[];
	referenceImage?: Layer;
}): Stack {
	const ofPage = (png: Blob): Picture => ({ png, x: 0, y: 0, ...page });
	const toDrawOn = ofPage(blanks.clear);
	const dot: Picture = { png: blanks.dot, x: 0, y: 0, width: 1, height: 1 };
	return [
		{
			name: '4 Sketch (use blue)',
			layers: [
				{ name: 'Clean sketch', picture: toDrawOn, opacity: 0.6 },
				{ name: 'Rough sketch', picture: toDrawOn, opacity: 0.4, selected: true }
			]
		},
		{ name: '3 Line art (use black)', layers: [{ name: 'Lines', picture: toDrawOn }] },
		{
			name: '2 Color',
			layers: [
				{ name: 'Shadows', picture: toDrawOn },
				{ name: 'Flat color', picture: toDrawOn }
			]
		},
		{
			name: '5 Guides (hide when done)',
			layers: [
				...guideLayers.flatMap(({ always, picture, ...layer }) =>
					picture || always ? [{ ...layer, picture: picture ?? dot }] : []
				),
				{ name: 'My guide lines', picture: dot, opacity: 0.35 }
			]
		},
		{
			name: '6 Reference',
			layers: [
				{ name: 'Paste references here', picture: dot },
				...(referenceImage ? [referenceImage] : [])
			]
		},
		{ name: 'Background', picture: ofPage(blanks.white) }
	];
}
