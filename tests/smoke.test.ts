import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const pages = readdirSync('.svelte-kit/output/prerendered/pages', {
	recursive: true,
	encoding: 'utf8'
})
	.filter((file) => file.endsWith('.html'))
	.map(
		(file) =>
			'/' +
			file
				.replaceAll('\\', '/')
				.replace(/(^|\/)index\.html$/, '$1')
				.replace(/\.html$/, '')
	);

const STEPS = ['ball', 'face-point', 'middle-plane', 'up-down-axis'];

test('the build prerenders Home, the head Free view and every head Step', () => {
	expect(pages).toEqual(
		expect.arrayContaining(['/', '/head/', ...STEPS.map((slug) => `/head/construction/${slug}/`)])
	);
});

for (const path of pages) {
	test(`page ${path} loads without errors`, async ({ page }, testInfo) => {
		const errors: string[] = [];
		page.on('console', (message) => {
			if (message.type() === 'error') errors.push(message.text());
		});
		page.on('pageerror', (error) => errors.push(error.message));

		const response = await page.goto(path, { waitUntil: 'networkidle' });
		expect(response?.ok()).toBe(true);
		await page.screenshot({ path: testInfo.outputPath('page.png'), fullPage: true });
		expect(errors).toEqual([]);
	});
}

test('headless Chromium can create a WebGL2 context', async ({ page }) => {
	await page.goto('/');
	const hasWebGL2 = await page.evaluate(
		() => document.createElement('canvas').getContext('webgl2') !== null
	);
	expect(hasWebGL2).toBe(true);
});

for (const path of [
	'/head-guide.html',
	'/no-such-page/',
	'/resources/',
	'/head/construction/no-such-step/',
	'/head/no-such-lesson/ball/',
	'/head/construction/ball/extra/'
]) {
	test(`unknown URL ${path} ends on Home`, async ({ page }) => {
		await page.goto(path);
		await expect(page).toHaveURL('/');
	});
}

test('/design is not served by the production build', async ({ page }) => {
	await page.goto('/design/');
	await expect(page).toHaveURL('/');
	await expect(page.getByText('headstart design system')).toHaveCount(0);
});

test('the theme toggle switches the theme and keeps it after a reload', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/');
	const html = page.locator('html');
	await expect(html).toHaveAttribute('data-theme', 'light');

	await page.getByRole('button', { name: 'Switch to dark theme' }).click();
	await expect(html).toHaveAttribute('data-theme', 'dark');

	await page.route('**/_app/**/*.js', (route) => route.abort());
	await page.reload();
	await expect(html).toHaveAttribute('data-theme', 'dark');
});

test('with no stored choice the theme follows a dark system preference', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

for (const [path, name] of [
	['/', 'Home'],
	['/learn/', 'Learn']
] as const) {
	test(`the breadcrumb on ${path} shows the page name`, async ({ page }) => {
		await page.goto(path);
		await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText(name);
	});
}

test('the header links to Learn and Resources and has no Jump or prev/next', async ({ page }) => {
	await page.goto('/');
	const header = page.getByRole('banner');
	await expect(header.getByRole('link', { name: 'Learn' })).toHaveAttribute('href', '/learn/');
	await expect(header.getByRole('link', { name: 'Resources' })).toHaveAttribute(
		'href',
		'/resources/'
	);
	await expect(header.getByText(/Jump|◀|▶/)).toHaveCount(0);
});

test('Guides opens a menu of every Guide by group; only Head is a link', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Guides' }).click();
	const menu = page.getByRole('navigation', { name: 'Guides' });
	await expect(menu.getByRole('heading')).toHaveText([
		'Forms',
		'Light and colour',
		'Face',
		'Body',
		'Beyond'
	]);
	await expect(menu.getByRole('listitem')).toHaveCount(18);
	await expect(menu.getByText('Soon')).toHaveCount(17);
	await menu.getByRole('link', { name: /^Head/ }).click();
	await expect(page).toHaveURL('/head/');
	await expect(menu).toBeHidden();
});

test('Escape closes the Guides menu', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Guides' }).click();
	const menu = page.getByRole('navigation', { name: 'Guides' });
	await expect(menu).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
});

test('Home shows every Guide by group; only the Head card is a link', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveTitle('headstart');
	const main = page.getByRole('main');
	await expect(main.getByRole('heading', { level: 2 })).toHaveText([
		'Made by a beginner',
		'Forms',
		'Light and colour',
		'Face',
		'Body',
		'Beyond'
	]);
	await expect(main.getByRole('heading', { level: 3 })).toHaveCount(18);
	await expect(main.getByText('Soon', { exact: true })).toHaveCount(17);
	await expect(main.getByRole('list').getByRole('link')).toHaveCount(1);
	await expect(main.getByRole('note')).toContainText('beginner in drawing, with a lot of AI help');
	await main.getByRole('link', { name: /^Head/ }).click();
	await expect(page).toHaveURL('/head/');
});

test('Learn lists every Guide in path order with a heading where the group changes', async ({
	page
}) => {
	await page.goto('/learn/');
	const path = page.getByRole('main').getByRole('list');
	await expect(path.getByRole('heading', { level: 2 })).toHaveText([
		'Forms',
		'Light and colour',
		'Face',
		'Body',
		'Beyond'
	]);
	await expect(
		path
			.getByRole('listitem')
			.filter({ has: page.getByRole('heading', { level: 2 }) })
			.getByRole('heading', { level: 3 })
	).toHaveText(['Perspective Soon', 'Light and shadow Soon', 'Head', 'Torso Soon', 'Animals Soon']);
	const items = path.getByRole('heading', { level: 3 });
	await expect(items).toHaveCount(18);
	await expect(items.first()).toHaveText('Perspective Soon');
	await expect(items.nth(7)).toHaveText('Head');
	await expect(items.last()).toHaveText('Items Soon');
	await expect(path.getByText('Soon', { exact: true })).toHaveCount(17);
	await expect(path.getByRole('link')).toHaveCount(1);
	await path.getByRole('link', { name: 'Head' }).click();
	await expect(page).toHaveURL('/head/');
});

test('the head Free view shows Start lesson beside an empty Stage', async ({ page }) => {
	await page.goto('/head/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Head');
	await expect(page.getByRole('region', { name: 'Stage' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
	await expect(page.getByRole('button', { name: /^(Back|Next|Close)$/ })).toHaveCount(0);
});

test('Start lesson opens Step 1 of the construction', async ({ page }) => {
	await page.goto('/head/');
	await page.getByRole('button', { name: 'Start lesson' }).click();
	await expect(page).toHaveURL(`/head/construction/${STEPS[0]}/`);
	const bar = page.getByRole('region', { name: 'Lesson' });
	await expect(bar).toContainText(`Step 1 of ${STEPS.length}`);
	await expect(bar.getByRole('heading')).toHaveText('Ball and R');
	await expect(bar).toContainText('On paper');
});

test('Next and Back walk every Step slug in order', async ({ page }) => {
	await page.goto(`/head/construction/${STEPS[0]}/`);
	await expect(page.getByRole('button', { name: 'Back' })).toBeDisabled();
	for (const slug of STEPS.slice(1)) {
		await page.getByRole('button', { name: 'Next' }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
	}
	await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
	for (const slug of STEPS.slice(0, -1).reverse()) {
		await page.getByRole('button', { name: 'Back' }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
	}
});

test('Close returns to the head Free view', async ({ page }) => {
	await page.goto(`/head/construction/${STEPS[2]}/`);
	await page.getByRole('button', { name: 'Close' }).click();
	await expect(page).toHaveURL('/head/');
	await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
});
