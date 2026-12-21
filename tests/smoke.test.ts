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

test('the build prerenders at least one page', () => {
	expect(pages).toContain('/');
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

for (const path of ['/head-guide.html', '/no-such-page/', '/head/', '/resources/']) {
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

test('Guides opens a menu of every Guide by group; Soon Guides are not links', async ({ page }) => {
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
	await expect(menu.getByText('Soon')).toHaveCount(18);
	await expect(menu.getByRole('link')).toHaveCount(0);

	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
});

test('Home shows every Guide by group as Soon, with no Guide links', async ({ page }) => {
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
	await expect(main.getByText('Soon', { exact: true })).toHaveCount(18);
	await expect(main.getByRole('list').getByRole('link')).toHaveCount(0);
	await expect(main.getByRole('note')).toContainText('beginner in drawing, with a lot of AI help');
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
	).toHaveText([
		'Perspective Soon',
		'Light and shadow Soon',
		'Head Soon',
		'Torso Soon',
		'Animals Soon'
	]);
	const items = path.getByRole('heading', { level: 3 });
	await expect(items).toHaveCount(18);
	await expect(items.first()).toHaveText('Perspective Soon');
	await expect(items.nth(7)).toHaveText('Head Soon');
	await expect(items.last()).toHaveText('Items Soon');
	await expect(path.getByText('Soon', { exact: true })).toHaveCount(18);
	await expect(path.getByRole('link')).toHaveCount(0);
});
