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

for (const path of ['/head-guide.html', '/no-such-page/', '/head/']) {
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
