import { describe, expect, it } from 'vitest';
import { PAGES } from './page.ts';
import { drawingTemplate, type GuideLayer } from './skeleton.ts';
import { decodedBytes, type Group, type Layer, type Stack } from './writer.ts';

const blanks = { clear: new Blob(['clear']), dot: new Blob(['dot']), white: new Blob(['white']) };
const page = PAGES.upright;
const full = { png: new Blob(['drawn']), x: 0, y: 0, ...page };
const GUIDES: GuideLayer[] = [
	{ name: 'Labels', picture: full },
	{ name: 'Construction' },
	{ name: 'Model', picture: full, opacity: 0.4, always: true }
];
const IMAGE: Layer = { name: 'Reference image', picture: full, opacity: 0.6 };

const linesOf = (stack: Stack, indent = ''): string[] =>
	stack.flatMap((each) =>
		'layers' in each
			? [`${indent}${each.name}`, ...linesOf(each.layers, `${indent}  `)]
			: [
					`${indent}${each.name} ${(each.opacity ?? 1) * 100}%${each.selected ? ' selected' : ''}${each.hidden ? ' hidden' : ''}`
				]
	);
const layersIn = (stack: Stack, group: string) =>
	(stack.find(({ name }) => name === group) as Group).layers as Layer[];

describe('drawingTemplate', () => {
	it('puts the layers of a Guide into the groups of the template', () => {
		const stack = drawingTemplate({ page, blanks, guideLayers: GUIDES, referenceImage: IMAGE });
		expect(linesOf(stack)).toEqual([
			'4 Sketch (use blue)',
			'  Clean sketch 60%',
			'  Rough sketch 40% selected',
			'3 Line art (use black)',
			'  Lines 100%',
			'2 Color',
			'  Shadows 100%',
			'  Flat color 100%',
			'5 Guides (hide when done)',
			'  Labels 100%',
			'  Model 40%',
			'  My guide lines 35%',
			'6 Reference',
			'  Paste references here 100%',
			'  Reference image 60%',
			'Background 100%'
		]);
	});

	it('keeps a layer that is always there when it is empty, and has no image layer without an image', () => {
		const guideLayers = [{ name: 'Model', always: true, opacity: 0.4 }, { name: 'Labels' }];
		const stack = drawingTemplate({ page, blanks, guideLayers });
		expect(layersIn(stack, '5 Guides (hide when done)').map(({ name }) => name)).toEqual([
			'Model',
			'My guide lines'
		]);
		expect(layersIn(stack, '5 Guides (hide when done)')[0]!.picture).toMatchObject({
			width: 1,
			height: 1
		});
		expect(layersIn(stack, '6 Reference').map(({ name }) => name)).toEqual([
			'Paste references here'
		]);
	});

	it('gives the layers to draw on the size of the page, and the helpers one pixel', () => {
		const stack = drawingTemplate({ page, blanks, guideLayers: [] });
		const places = stack.flatMap((each) => ('layers' in each ? (each.layers as Layer[]) : each));
		const sizeOf = ({ picture: { x, y, width, height } }: Layer) => [x, y, width, height];
		const helpers = ['My guide lines', 'Paste references here'];
		for (const layer of places)
			expect(sizeOf(layer), layer.name).toEqual(
				helpers.includes(layer.name) ? [0, 0, 1, 1] : [0, 0, 2480, 3508]
			);
		expect(places.at(-1)!.picture.png).toBe(blanks.white);
	});

	it.each(Object.entries(PAGES))('stays under 900 MiB with every layer full: %s', (_, page) => {
		const picture = { ...full, ...page };
		const guideLayers = Array.from({ length: 6 }, (_, i) => ({ name: `${i}`, picture }));
		const stack = drawingTemplate({
			page,
			blanks,
			guideLayers,
			referenceImage: { ...IMAGE, picture }
		});
		const mib = decodedBytes(stack) / 2 ** 20;
		expect(mib).toBeGreaterThan(862);
		expect(mib).toBeLessThan(864);
	});
});
