import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 250;
const dir = process.argv[2] ?? 'build/_app/immutable';

let files: string[] = [];
try {
	files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((file) =>
		file.endsWith('.js')
	);
} catch (error) {
	console.log(`size report: cannot read ${dir} (${String(error)})`);
}

// three sets window.__THREE__ at load; the property name survives minification.
const chunks = files
	.map((file) => ({ file, code: readFileSync(join(dir, file)) }))
	.filter(({ code }) => code.includes('__THREE__'));

if (chunks.length === 0) {
	console.log('size report: no 3D chunk yet');
} else {
	const kb = chunks.reduce((sum, { code }) => sum + gzipSync(code).length, 0) / 1000;
	const over = kb > BUDGET_KB ? ' over' : '';
	const names = chunks.map(({ file }) => file).join(' + ');
	console.log(`size report: 3D chunk ${names} ${kb.toFixed(1)} kB gzip / ${BUDGET_KB} kB${over}`);
}
