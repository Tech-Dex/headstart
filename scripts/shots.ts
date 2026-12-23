import { mkdirSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import { LENSES } from '#lib/guides/head/lens.ts';
import { defaultValues } from '#lib/guides/lesson.ts';
import { addressesOf } from '#lib/guides/route.ts';
import type { HeadView } from '#lib/state/head.svelte.ts';

// shortcut: head-only, as Stage.svelte is; take the guide from the address when a second guide gets a Stage.
const OUT = 'shots';
const MAX_PAGES = 4;
const VIEWS: Record<string, Partial<HeadView>> = {
	'default pose': {},
	front: { yaw: 0, up: 0 },
	side: { yaw: 90, up: 0 },
	'other side': { yaw: -45, up: 0 },
	'from above': { up: -40 },
	'from below': { up: 40 }
};

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: { mild: { type: 'boolean' }, strong: { type: 'boolean' } }
});
const addresses = [...new Set(positionals)];
const known = addressesOf(HEAD_MODEL.resolve(defaultValues(HEAD_MODEL.settings)).lessons);
const unknown = addresses.filter((address) => !known.includes(address));
if (addresses.length === 0 || unknown.length > 0) {
	console.error(
		unknown.length > 0
			? `shots: no Step ${unknown.join(', ')}`
			: 'usage: pnpm shots [--mild] [--strong] <lesson>/<step> ...'
	);
	process.exit(1);
}

const shots = LENSES.filter(
	({ label }) =>
		label === 'Flat' || (label === 'Mild' && values.mild) || (label === 'Strong' && values.strong)
).flatMap(({ label, fov }) =>
	Object.entries(VIEWS).map(([name, view]) => ({
		label: `${name}, ${label} lens`,
		view: { ...view, lens: fov }
	}))
);

const server = await createServer({ logLevel: 'warn', server: { port: 0, open: false } });
const browser = await chromium.launch();
try {
	await server.listen();
	const base = server.resolvedUrls!.local[0]!;
	const { HeadSettings } = (await server.ssrLoadModule(
		'/src/lib/state/head.svelte.ts'
	)) as typeof import('#lib/state/head.svelte.ts');

	const stored = (view: Partial<HeadView>) => {
		const items: [string, string][] = [];
		const storage = {
			getItem: () => null,
			setItem: (key: string, value: string) => void items.push([key, value])
		};
		new HeadSettings({ storage, target: new EventTarget() }).adjust(view);
		return items;
	};

	const shoot = async (address: string, view: Partial<HeadView>) => {
		const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
		await page.addInitScript((items) => {
			for (const [key, value] of items) localStorage.setItem(key, value);
		}, stored(view));
		await page.goto(`${base}head/${address}/`);
		const stage = page.getByRole('region', { name: 'Stage' });
		await stage.and(page.locator('[aria-busy="false"]')).waitFor();
		const png = await stage.screenshot({
			style: '[aria-label="Stage"] ~ *, [role="toolbar"] { display: none !important }'
		});
		await page.close();
		return png.toString('base64');
	};

	const jobs = addresses.flatMap((address) => shots.map((shot) => ({ address, ...shot, png: '' })));
	const queue = [...jobs];
	await Promise.all(
		Array.from({ length: MAX_PAGES }, async () => {
			for (let job = queue.shift(); job; job = queue.shift())
				job.png = await shoot(job.address, job.view);
		})
	);

	mkdirSync(OUT, { recursive: true });
	const sheet = await browser.newPage({ viewport: { width: 1920, height: 800 } });
	for (const address of addresses) {
		const figures = jobs
			.filter((job) => job.address === address)
			.map(
				({ label, png }) =>
					`<figure><figcaption>${label}</figcaption><img src="data:image/png;base64,${png}"></figure>`
			);
		await sheet.setContent(
			`<style>
				body { margin: 16px; font: 20px sans-serif }
				main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px }
				figure { margin: 0 }
				img { width: 100% }
			</style><h1>${address}</h1><main>${figures.join('')}</main>`
		);
		const path = `${OUT}/${address.replace('/', '-')}.png`;
		await sheet.screenshot({ path, fullPage: true });
		console.log(path);
	}
} finally {
	await browser.close();
	await server.close();
}
