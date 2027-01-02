import type { Size } from './page.ts';

// where a picture lies on the page, in pixels from its upper left corner
export type Picture = Size & { png: Blob; x: number; y: number };
export type Layer = {
	name: string;
	picture: Picture;
	opacity?: number;
	hidden?: boolean;
	selected?: boolean;
};
export type Group = { name: string; layers: Stack };
// top first
export type Stack = readonly (Layer | Group)[];

// PhotoCraft reads at most 1 GiB and counts 8 bytes for each pixel of every layer
const DECODED_PER_PIXEL = 8;
const MIB = 2 ** 20;
const MOST_DECODED = 900 * MIB;

const layersOf = (stack: Stack): Layer[] =>
	stack.flatMap((each) => ('layers' in each ? layersOf(each.layers) : [each]));

export const decodedBytes = (stack: Stack) =>
	layersOf(stack).reduce(
		(sum, { picture }) => sum + picture.width * picture.height * DECODED_PER_PIXEL,
		0
	);

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
	let crc = byte;
	for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
	return crc;
});

function crc32(bytes: Uint8Array) {
	let crc = 0xffffffff;
	for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 255]! ^ (crc >>> 8);
	return ~crc >>> 0;
}

function record(...fields: readonly (readonly [value: number, bytes: 2 | 4])[]) {
	const view = new DataView(new ArrayBuffer(fields.reduce((sum, [, bytes]) => sum + bytes, 0)));
	let at = 0;
	for (const [value, bytes] of fields) {
		if (bytes === 2) view.setUint16(at, value, true);
		else view.setUint32(at, value, true);
		at += bytes;
	}
	return view.buffer;
}

// shortcut: a plain zip, so at most 4 GiB and 65535 files; write zip64 when the limit on decoded bytes goes
async function zip(files: readonly { name: string; content: Blob }[], type: string) {
	const [VERSION, UTF8_NAMES, STORED] = [20, 0x0800, 0];
	const [MIDNIGHT, FIRST_OF_1980] = [0, 33];
	const local: BlobPart[] = [];
	const central: BlobPart[] = [];
	let [at, centralSize] = [0, 0];
	for (const { name, content } of files) {
		const nameBytes = new TextEncoder().encode(name);
		const shared = [
			[VERSION, 2],
			[UTF8_NAMES, 2],
			[STORED, 2],
			[MIDNIGHT, 2],
			[FIRST_OF_1980, 2],
			[crc32(new Uint8Array(await content.arrayBuffer())), 4],
			[content.size, 4],
			[content.size, 4],
			[nameBytes.length, 2],
			[0, 2]
		] as const;
		const head = record([0x04034b50, 4], ...shared);
		const entry = record(
			[0x02014b50, 4],
			[VERSION, 2],
			...shared,
			[0, 2],
			[0, 2],
			[0, 2],
			[0, 4],
			[at, 4]
		);
		local.push(head, nameBytes, content);
		central.push(entry, nameBytes);
		at += head.byteLength + nameBytes.length + content.size;
		centralSize += entry.byteLength + nameBytes.length;
	}
	const end = record(
		[0x06054b50, 4],
		[0, 2],
		[0, 2],
		[files.length, 2],
		[files.length, 2],
		[centralSize, 4],
		[at, 4],
		[0, 2]
	);
	return new Blob([...local, ...central, end], { type });
}

const ESCAPED: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&apos;'
};
const escaped = (text: string) => text.replace(/[&<>"']/g, (sign) => ESCAPED[sign]!);

// An OpenRaster file: a zip with the layers as PNG files and their order in stack.xml.
export async function oraFile({
	page,
	ppi,
	stack,
	merged,
	thumbnail
}: {
	page: Size;
	ppi: number;
	stack: Stack;
	// all layers that show, as one picture
	merged: Blob;
	thumbnail: Blob;
}) {
	const decoded = decodedBytes(stack);
	if (decoded > MOST_DECODED)
		throw new Error(
			`the file would decode to ${Math.ceil(decoded / MIB)} MiB, over the limit of ${MOST_DECODED / MIB} MiB`
		);
	const pngs = [...new Set(layersOf(stack).map(({ picture }) => picture.png))];
	const nameOf = (png: Blob) => `data/${pngs.indexOf(png)}.png`;
	const tagsOf = (each: Layer | Group): string => {
		const name = `name="${escaped(each.name)}"`;
		if ('layers' in each) return `<stack ${name}>\n${each.layers.map(tagsOf).join('\n')}\n</stack>`;
		const { picture, opacity = 1, hidden, selected } = each;
		const state = `opacity="${opacity}" visibility="${hidden ? 'hidden' : 'visible'}"${selected ? ' selected="true"' : ''}`;
		return `<layer ${name} src="${nameOf(picture.png)}" x="${picture.x}" y="${picture.y}" ${state} composite-op="svg:src-over"/>`;
	};
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<image version="0.0.3" w="${page.width}" h="${page.height}" xres="${ppi}" yres="${ppi}">
<stack>
${stack.map(tagsOf).join('\n')}
</stack>
</image>
`;
	const type = 'image/openraster';
	return zip(
		[
			{ name: 'mimetype', content: new Blob([type]) },
			{ name: 'stack.xml', content: new Blob([xml]) },
			...pngs.map((png) => ({ name: nameOf(png), content: png })),
			{ name: 'mergedimage.png', content: merged },
			{ name: 'Thumbnails/thumbnail.png', content: thumbnail }
		],
		type
	);
}
