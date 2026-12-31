// PROTOTYPE: node scripts/prototype-shots.ts <neutral|man|woman|cone>
import { chromium, type Page } from '@playwright/test';
import { createServer } from 'vite';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import { NEUTRAL, STARTING_POINTS } from '#lib/guides/head/shape.ts';

const what = process.argv[2]!;
const OUT = 'shots/prototype';
type Job = { label: string; row: string; items: [string, string][]; query?: string; png?: string };
const server = await createServer({ logLevel: 'error', server: { port: 0, watch: null } });
const browser = await chromium.launch();
try {
	await server.listen();
	const base = server.resolvedUrls!.local[0]!;
	const { HeadSettings } = (await server.ssrLoadModule(
		'/src/lib/state/head.svelte.ts'
	)) as typeof import('#lib/state/head.svelte.ts');
	type Settings = InstanceType<typeof HeadSettings>;
	const saved = (set: (settings: Settings) => void) => {
		const items: [string, string][] = [];
		const storage = {
			getItem: () => null,
			setItem: (key: string, value: string) => void items.push([key, value])
		};
		set(new HeadSettings({ storage, target: new EventTarget() }));
		return items;
	};
	const shoot = async (job: Job, whole: boolean) => {
		const page: Page = await browser.newPage({
			viewport: whole ? { width: 1280, height: 800 } : { width: 1000, height: 960 }
		});
		page.on('pageerror', (error) => console.error(job.label, error.message));
		await page.addInitScript((items) => {
			for (const [key, value] of items) localStorage.setItem(key, value);
		}, job.items);
		await page.goto(`${base}head/?bar=off&${job.query ?? ''}`);
		const stage = page.getByRole('region', { name: 'Stage' });
		await stage.and(page.locator('[aria-busy="false"]')).waitFor();
		const png = whole
			? await page.screenshot()
			: await stage.screenshot({
					style: '[aria-label="Stage"] ~ *, [role="toolbar"] { display: none !important }'
				});
		await page.close();
		job.png = png.toString('base64');
	};
	const sheet = async (
		name: string,
		jobs: Job[],
		columns: number,
		width: number,
		whole = false
	) => {
		const queue = [...jobs];
		await Promise.all(
			Array.from({ length: 5 }, async () => {
				for (let job = queue.shift(); job; job = queue.shift()) await shoot(job, whole);
			})
		);
		const rows = [...new Set(jobs.map(({ row }) => row))];
		const page = await browser.newPage({ viewport: { width, height: 800 } });
		await page.setContent(
			`<style>body{margin:12px;font:16px sans-serif}h2{margin:10px 0 4px;font-size:18px}
			main{display:grid;grid-template-columns:repeat(${columns},1fr);gap:6px}figure{margin:0}img{width:100%;display:block}</style>` +
				rows
					.map(
						(row) =>
							`<h2>${row}</h2><main>${jobs
								.filter((job) => job.row === row)
								.map(
									(job) =>
										`<figure><figcaption>${job.label}</figcaption><img src="data:image/png;base64,${job.png}"></figure>`
								)
								.join('')}</main>`
					)
					.join('')
		);
		await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
		await page.close();
		console.log(`${OUT}/${name}.png`);
	};

	if (what === 'cone') {
		const jobs: Job[] = [];
		for (const neck of [false, true])
			for (const zoom of [1, 0.6])
				for (const lens of [28, 50, 60])
					jobs.push({
						row: `${neck ? 'Neck and shoulders' : 'Head alone'}, zoom ${zoom * 100}%`,
						label: `Lens ${lens}°`,
						items: saved((s) => {
							s.neck = neck;
							s.cone = true;
							s.adjust({ lens, zoom });
						}),
						query: 'variant=B'
					});
		await sheet('cone', jobs, 3, 2400, true);
		const each = ['A', 'B', 'C'].flatMap((variant) =>
			['pose', 'drawer'].map((place): Job => ({
				row: `Drawing ${variant}`,
				label: place === 'pose' ? 'switch in the Pose tab' : 'switch in the lens note',
				items: saved((s) => {
					s.neck = true;
					s.cone = true;
					s.adjust({ lens: 50 });
				}),
				query: `variant=${variant}&place=${place}`
			}))
		);
		await sheet('cone-variants', each, 2, 2000, true);
	} else if (what === 'cases') {
		const open = async (set: (settings: Settings) => void, query = '') => {
			const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
			await page.addInitScript((items) => {
				for (const [key, value] of items) localStorage.setItem(key, value);
			}, saved(set));
			await page.goto(`${base}head/?${query}`);
			const stage = page.getByRole('region', { name: 'Stage' });
			await stage.and(page.locator('[aria-busy="false"]')).waitFor();
			return page;
		};
		await Promise.all([
			(async () => {
				const page = await open((s) => s.adjust({ lens: 0 }));
				await page.screenshot({ path: `${OUT}/case-flat.png` });
				console.log('flat: disabled', await page.getByRole('checkbox', { name: 'Cone of vision' }).isDisabled());
			})(),
			(async () => {
				const page = await open((s) => {
					s.cone = true;
					s.adjust({ lens: 28, zoom: 2 });
				});
				await page.screenshot({ path: `${OUT}/case-outside.png` });
				console.log('outside:', await page.getByText('lies inside the 60').textContent());
			})(),
			(async () => {
				const page = await open((s) => {
					s.cone = true;
					s.adjust({ lens: 50, zoom: 0.8, shiftRight: 0.4 });
				}, 'variant=B');
				const waits = page.waitForEvent('download');
				await page.getByRole('button', { name: 'Save PNG' }).click();
				await (await waits).saveAs(`${OUT}/case-saved.png`);
				await page.getByRole('button', { name: 'Reset view' }).click();
				console.log('after Reset view: on', await page.getByRole('checkbox', { name: 'Cone of vision' }).isChecked());
				await page.getByRole('button', { name: 'Compare lenses' }).click();
				await page.waitForTimeout(400);
				await page.screenshot({ path: `${OUT}/case-compare.png` });
			})()
		]);
	} else {
		const { shape } = STARTING_POINTS.find(({ id }) => id === what)!;
		const { alone } = { alone: HEAD_MODEL.resolve({ ...NEUTRAL }) };
		const views = {
			front: { yaw: 0, up: 0 },
			turned: { yaw: 40, up: 0 },
			side: { yaw: 90, up: 0 }
		};
		const jobs = Object.entries(views).flatMap(([view, pose]) =>
			[-1, 0, 1].flatMap((cheekbones) =>
				[-0.13, -0.09, -0.05, 0, 0.05, 0.1, 0.15].map((cheeks): Job => ({
					row: `${what}, ${view}, Cheekbones ${cheekbones * 100}%`,
					label: cheeks === 0 ? 'today' : `${cheeks < 0 ? 'hollow' : 'full'} ${Math.abs(cheeks)} R`,
					items: saved((s) => {
						s.startFrom(what as 'neutral');
						s.reshape({ ...shape, cheekbones, cheeks });
						s.adjust({ ...pose, zoom: 1.2 });
						for (const id of Object.keys(alone.free.show)) s.setLayer(id, false, true);
					})
				}))
			)
		);
		await sheet(`cheeks-${what}`, jobs, 7, 2400);
	}
} finally {
	await browser.close();
	await server.close();
}
