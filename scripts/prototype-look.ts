// PROTOTYPE: node scripts/prototype-look.ts <out.png> <columns> <query>|<yaw>|<up>|<zoom> ...
import { chromium } from '@playwright/test';
const [out, columns, ...jobs] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'] });
const pngs: string[] = Array(jobs.length);
const queue = jobs.map((job, i) => [job, i] as const);
await Promise.all(
	Array.from({ length: 4 }, async () => {
		for (let next = queue.shift(); next; next = queue.shift()) {
			const [query, yaw = '35', up = '-5', zoom = '1', path = ''] = next[0].split('|');
			const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
			page.on('console', (m) => m.type() === 'error' && console.log(query, m.text()));
			page.on('pageerror', (e) => console.log(query, e.message));
			await page.addInitScript(
				([yaw, up, zoom]) =>
					localStorage.setItem(
						'headstart:v2:head',
						JSON.stringify({ yaw, up, roll: 0, lens: 0, zoom, stored: null, chords: 'wrap', box: false, layers: {} })
					),
				[+yaw, +up, +zoom]
			);
			await page.goto(`http://localhost:5173/head/${path}?${query}`);
			await page.locator('.look[data-ready=true]').waitFor({ timeout: 60000 });
			await page.locator('[aria-label="Stage"][aria-busy="false"]').waitFor({ timeout: 60000 });
			await page.waitForTimeout(500);
			pngs[next[1]] = (await page.getByRole('region', { name: 'Stage' }).screenshot({ style: '.look, .note, [role=toolbar], [aria-label="Stage"] ~ * { display: none !important }' })).toString('base64');
			await page.close();
		}
	})
);
const sheet = await browser.newPage({ viewport: { width: 1500, height: 600 } });
await sheet.setContent(
	`<style>body{margin:4px;font:13px sans-serif}main{display:grid;grid-template-columns:repeat(${columns},1fr);gap:4px}figure{margin:0}img{width:100%}</style><main>${jobs.map((job, i) => `<figure>${job}<img src="data:image/png;base64,${pngs[i]}"></figure>`).join('')}</main>`
);
await sheet.screenshot({ path: out!, fullPage: true });
await browser.close();
