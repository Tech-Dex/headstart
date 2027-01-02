import { crc32 } from 'node:zlib';

export type Entry = { name: string; method: number; sound: boolean; data: Buffer };

// reads a zip by its central directory, the way a drawing program does
export function readZip(file: Buffer): Entry[] {
	const end = file.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
	const count = file.readUInt16LE(end + 10);
	let at = file.readUInt32LE(end + 16);
	return Array.from({ length: count }, () => {
		if (file.readUInt32LE(at) !== 0x02014b50) throw new Error(`no entry at ${at}`);
		const method = file.readUInt16LE(at + 10);
		const crc = file.readUInt32LE(at + 16);
		const size = file.readUInt32LE(at + 20);
		const nameLength = file.readUInt16LE(at + 28);
		const local = file.readUInt32LE(at + 42);
		const name = file.toString('utf8', at + 46, at + 46 + nameLength);
		at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
		const start = local + 30 + file.readUInt16LE(local + 26) + file.readUInt16LE(local + 28);
		const data = file.subarray(start, start + size);
		const sound =
			file.readUInt32LE(local) === 0x04034b50 &&
			file.readUInt32LE(local + 14) === crc &&
			file.readUInt32LE(local + 18) === size &&
			crc32(data) === crc;
		return { name, method, sound, data };
	});
}

export type Tag = { tag: 'image' | 'stack' | 'layer'; depth: number } & Record<
	string,
	string | number
>;

// the tags of stack.xml in order, with how deep each one stands
export function readStack(xml: string): Tag[] {
	const plain: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
	let depth = 0;
	return [...xml.matchAll(/<(\/?)(image|stack|layer)((?:\s+[\w-]+="[^"<>]*")*)\s*(\/?)>/g)].flatMap(
		([, closes, tag, attributes, alone]) => {
			if (closes) {
				depth--;
				return [];
			}
			const values = [...attributes!.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [
				key!,
				value!.replace(/&(\w+);/g, (_, name: string) => plain[name]!)
			]);
			const read = { ...Object.fromEntries(values), tag, depth } as Tag;
			if (!alone) depth++;
			return [read];
		}
	);
}
