import { describe, expect, it } from 'vitest';
import { readStack, readZip } from './spec-read.ts';
import { oraFile, type Layer, type Stack } from './writer.ts';

const page = { width: 40, height: 30 };
const png = (text: string) => new Blob([text], { type: 'image/png' });
const layer = (name: string, more: Partial<Layer> = {}): Layer => ({
	name,
	picture: { png: png(name), x: 0, y: 0, width: 40, height: 30 },
	...more
});

async function written(stack: Stack, size = page) {
	const file = await oraFile({
		page: size,
		ppi: 300,
		stack,
		merged: png('merged'),
		thumbnail: png('thumbnail')
	});
	const entries = readZip(Buffer.from(await file.arrayBuffer()));
	const text = (name: string) => entries.find((each) => each.name === name)?.data.toString();
	return { file, entries, text, tags: readStack(text('stack.xml')!) };
}

describe('oraFile', () => {
	it('starts with an uncompressed mimetype that stands at its fixed place', async () => {
		const { file, entries } = await written([layer('One')]);
		expect(entries[0]).toMatchObject({ name: 'mimetype', method: 0 });
		expect(entries[0]!.data.toString()).toBe('image/openraster');
		const bytes = Buffer.from(await file.arrayBuffer());
		expect(bytes.toString('latin1', 30, 54)).toBe('mimetypeimage/openraster');
		expect(file.type).toBe('image/openraster');
	});

	it('has the right checksum for every file', async () => {
		const { entries } = await written([layer('One'), layer('Two')]);
		expect(entries.map(({ name }) => name)).toEqual([
			'mimetype',
			'stack.xml',
			'data/0.png',
			'data/1.png',
			'mergedimage.png',
			'Thumbnails/thumbnail.png'
		]);
		expect(entries.filter(({ sound }) => !sound)).toEqual([]);
	});

	it('names only files that exist, each with the picture of its layer', async () => {
		const { tags, text } = await written([
			{ name: 'Group', layers: [layer('Inner')] },
			layer('Under')
		]);
		const layers = tags.filter(({ tag }) => tag === 'layer');
		expect(layers.map(({ name, src }) => [name, text(String(src))])).toEqual([
			['Inner', 'Inner'],
			['Under', 'Under']
		]);
		expect([text('mergedimage.png'), text('Thumbnails/thumbnail.png')]).toEqual([
			'merged',
			'thumbnail'
		]);
	});

	it('stores a picture once that several layers share', async () => {
		const { picture } = layer('blank');
		const { entries, tags } = await written([layer('One', { picture }), layer('Two', { picture })]);
		expect(entries.filter(({ name }) => name.startsWith('data/'))).toHaveLength(1);
		expect(tags.filter(({ tag }) => tag === 'layer').map(({ src }) => src)).toEqual([
			'data/0.png',
			'data/0.png'
		]);
	});

	it('writes the page, the groups, and the place and state of each layer, top first', async () => {
		const picture = { png: png('p'), x: 3, y: 4, width: 5, height: 6 };
		const { tags } = await written([
			{ name: 'Group', layers: [layer('Chosen', { opacity: 0.4, selected: true })] },
			layer('Gone', { hidden: true, picture })
		]);
		expect(tags).toMatchObject([
			{ tag: 'image', depth: 0, w: '40', h: '30', xres: '300', yres: '300' },
			{ tag: 'stack', depth: 1 },
			{ tag: 'stack', depth: 2, name: 'Group' },
			{ tag: 'layer', depth: 3, name: 'Chosen', opacity: '0.4', selected: 'true' },
			{ tag: 'layer', depth: 2, name: 'Gone', visibility: 'hidden', x: '3', y: '4' }
		]);
		expect(tags[3]).toMatchObject({ visibility: 'visible', x: '0', y: '0' });
		expect(tags[4]).not.toHaveProperty('selected');
	});

	it('escapes names', async () => {
		const name = `<"Tom" & 'Ann'>`;
		const { tags, text } = await written([{ name, layers: [layer(name)] }]);
		expect(tags.slice(2).map((tag) => tag.name)).toEqual([name, name]);
		expect(text('stack.xml')).toContain('&lt;&quot;Tom&quot; &amp; &apos;Ann&apos;&gt;');
	});

	it('refuses a file above 900 MiB decoded, counting a shared picture for each layer', async () => {
		// 8 bytes for each pixel: 75 MiB
		const picture = { png: png('big'), x: 0, y: 0, width: 4096, height: 2400 };
		const layers = Array.from({ length: 12 }, (_, i) => layer(`${i}`, { picture }));
		await expect(written(layers)).resolves.toBeDefined();
		const dot = layer('one more', { picture: { ...picture, width: 1, height: 1 } });
		await expect(written([{ name: 'Group', layers: [dot] }, ...layers])).rejects.toThrow('900 MiB');
	});
});
