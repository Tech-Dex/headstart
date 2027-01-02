import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { COVERED_LABELS, exceptedAt } from '#lib/guides/head/exceptions.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { pitUnder } from '#lib/guides/head/form/ball.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { framed } from '#lib/guides/head/framing.ts';
import { paperLines, placed, project, slideOf, type Shift } from '#lib/guides/head/projection.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { stepAt } from '#lib/guides/route.ts';
import { readStack, readZip } from '#lib/ora/spec-read.ts';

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

const STEPS = [
	'circle',
	'centre-cross',
	'face-point',
	'radius-to-f',
	'brow-line',
	'ear-to-ear-axis',
	'centre-line',
	'slice-centre',
	'slice-long-axis',
	'slice-short-axis',
	'side-slices',
	'levels',
	'chin-point',
	'jaw-near-side',
	'jaw-far-side',
	'jaw-side',
	'jaw-turn',
	'chin-shape',
	'chin-under',
	'soft-side',
	'cheekbone',
	'cheek-line',
	'face-rules',
	'face-dots',
	'corner-line',
	'eyeballs',
	'eye-heights',
	'eye-hollows',
	'eyelids',
	'lid-thickness',
	'brows',
	'nose',
	'nose-shape',
	'mouth-width',
	'mouth-depth',
	'mouth',
	'ears',
	'ear-inside',
	'outline'
];
const SIMPLE_STEPS = [
	...STEPS.slice(0, 7),
	'flat-sides',
	'heights',
	'jaw',
	'jaw-side',
	'round-sides',
	'face-rules',
	'eyes',
	'brows',
	'nose',
	'mouth',
	'ears',
	'outline'
];
const NECK_STEPS = [
	...['pit', 'shoulder-line', 'knob', 'neck-base', 'neck-sides', 'bone-gap', 'collarbones'],
	...[
		'bone-cylinder',
		'bone-contours',
		'side-muscle',
		'side-muscle-end',
		'muscle-contours',
		'slope-start',
		'trapezius',
		'trapezius-edge',
		'throat',
		'vein',
		'outline',
		'turn-body'
	]
];
const HEAD_SETTINGS = 'headstart:v2:head';
// CI draws the Stage without a GPU, so a test that walks every Step needs time for each of them
const WALK_MS = 10_000 + STEPS.length * 3_000;

async function stageInk(page: Page) {
	const stage = page.getByRole('region', { name: 'Stage' });
	await expect(stage).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 });
	const canvas = stage.locator('canvas');
	expect(
		await canvas.evaluate((el: HTMLCanvasElement) => el.getContext('2d') === null),
		'a canvas that already holds a WebGL context refuses a 2d one'
	).toBe(true);
	const png = (await canvas.screenshot()).toString('base64');
	return page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
		context.drawImage(image, 0, 0);
		const pixels = context.getImageData(0, 0, image.width, image.height).data;
		let inked = 0;
		for (let i = 0; i < pixels.length; i += 4)
			if (pixels[i]! < 235 || pixels[i + 2]! < 235) inked++;
		return inked / (pixels.length / 4);
	}, png);
}

// the blank part of a line box, above and below its letters
const LABEL_TOLERANCE = 3;
type Box = Record<'left' | 'top' | 'right' | 'bottom', number>;
const overlaps = (a: Box, b: Box, tolerance = 0) =>
	Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
	Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > tolerance;

async function coveredLabels(page: Page, isBold: (id: string) => boolean) {
	const { stage, covers, labels } = await page.evaluate(async () => {
		await document.fonts.ready;
		const boxed = (el: Element, name: string | null | undefined) => {
			const { left, top, right, bottom } = el.getBoundingClientRect();
			return { name: name ?? '', left, top, right, bottom };
		};
		const frame = document.querySelector('[aria-label="Stage"]')!;
		return {
			stage: boxed(frame.querySelector('canvas')!, 'Stage'),
			covers: [...frame.parentElement!.querySelectorAll('aside, [role="toolbar"]')].map((el) =>
				boxed(el, el.getAttribute('aria-label'))
			),
			labels: [...frame.querySelectorAll<HTMLElement>('[data-mark]')]
				.filter((el) => !el.hidden)
				.map((el) => boxed(el, el.dataset.mark))
		};
	});
	return labels
		.flatMap((label, i) => {
			if (!isBold(label.name)) return [];
			const off =
				label.left < stage.left ||
				label.top < stage.top ||
				label.right > stage.right ||
				label.bottom > stage.bottom;
			return [
				...(off ? [`${label.name} leaves the Stage`] : []),
				...covers
					.filter((cover) => overlaps(label, cover))
					.map((cover) => `${label.name} lies under ${cover.name}`),
				...labels
					.filter((other, j) => i !== j && !(isBold(other.name) && j < i))
					.filter((other) => overlaps(label, other, LABEL_TOLERANCE))
					.map((other) => `${label.name} overlaps ${other.name}`)
			];
		})
		.sort();
}

const LESSONS = resolveHead(NEUTRAL).lessons;

const storedPose = (page: Page) => page.evaluate((key) => localStorage.getItem(key), HEAD_SETTINGS);

test('the build prerenders Home, the head Free view and every head Step', () => {
	expect(pages).toEqual(
		expect.arrayContaining([
			'/',
			'/head/',
			...STEPS.map((slug) => `/head/construction/${slug}/`),
			...SIMPLE_STEPS.map((slug) => `/head/simple/${slug}/`),
			...NECK_STEPS.map((slug) => `/head/neck/${slug}/`)
		])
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
		const onlyCircle = path.endsWith(`/${STEPS[0]}/`);
		if (path.startsWith('/head/'))
			expect(await stageInk(page)).toBeGreaterThan(onlyCircle ? 0.002 : 0.05);
		await page.screenshot({ path: testInfo.outputPath('page.png'), fullPage: true });
		const address = path.slice('/head/'.length, -1);
		const step = stepAt(LESSONS, address)?.step;
		// shortcut: labels are checked at 1280x800 only, check the narrow size too when the mobile layout is decided
		if (step && testInfo.project.name === 'wide')
			expect(await coveredLabels(page, (id) => step.show[id] === 'bold')).toEqual(
				exceptedAt(COVERED_LABELS, address)
			);
		expect(errors).toEqual([]);
	});
}

test('a long caption scrolls in the lesson bar, and the next Step starts at its top', async ({
	page
}, testInfo) => {
	test.skip(testInfo.project.name !== 'wide');
	await page.goto('/head/construction/levels/', { waitUntil: 'networkidle' });
	const bar = page.getByRole('region', { name: 'Lesson' }).locator('..');
	await bar.evaluate((el) => el.scrollTo(0, el.scrollHeight));
	expect(await bar.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
	await page.getByRole('button', { name: /next/i }).first().click();
	await expect(page).toHaveURL('/head/construction/chin-point/');
	await expect(bar.getByRole('heading')).toHaveText('Chin point');
	expect(await bar.evaluate((el) => el.scrollTop)).toBe(0);
});

test('the label check finds a label at the edge', async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== 'wide');
	await page.goto('/head/simple/face-point/');
	await stageInk(page);
	const label = page.locator('[data-mark="face-point"]');
	await label.evaluate((el) => (el.style.left = '-12px'));
	expect(await coveredLabels(page, (id) => id === 'face-point')).toEqual([
		'face-point leaves the Stage'
	]);
});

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
	await page.goto('/', { waitUntil: 'networkidle' });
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
	['/learn/', 'Learn'],
	['/resources/', 'Resources']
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

test('the breadcrumb on the head shows its group, the Guide and the Lesson', async ({ page }) => {
	await page.goto('/head/');
	const crumb = page.getByRole('navigation', { name: 'Breadcrumb' });
	await expect(crumb).toHaveText(/^\s*Face\s*\/\s*Head\s*$/);
	await expect(crumb.getByRole('link')).toHaveCount(0);

	await page.goto(`/head/construction/${STEPS[4]}/`, { waitUntil: 'networkidle' });
	await expect(crumb).toHaveText(/^\s*Face\s*\/\s*Head\s*\/\s*Full construction\s*$/);
	await crumb.getByRole('link', { name: 'Head' }).click();
	await expect(page).toHaveURL('/head/');
	await expect(crumb).toHaveText(/^\s*Face\s*\/\s*Head\s*$/);
});

test('the header of the only ready Guide has no Jump or prev/next', async ({ page }) => {
	await page.goto('/head/');
	await expect(page.getByRole('banner').getByText(/Jump|◀|▶/)).toHaveCount(0);
});

test('the head Free view lists its sources, Loomis first, then Proko', async ({ page }) => {
	await page.goto('/head/');
	const sources = page.getByRole('list', { name: 'Drawing sources' }).getByRole('listitem');
	await expect(sources).toHaveCount(18);
	await expect(sources.filter({ hasText: 'Paul Richer, Artistic Anatomy' })).toHaveCount(1);
	await expect(sources.nth(0)).toHaveText('Andrew Loomis, Drawing the Head and Hands');
	await expect(sources.nth(1)).toHaveText('Proko, How to Draw the Head from Any Angle');
	await expect(
		page.getByRole('list', { name: 'Technical sources and 3D model' }).getByRole('listitem')
	).toHaveCount(9);
	await expect(sources.nth(0).getByRole('link')).toHaveAttribute(
		'href',
		'https://archive.org/details/andrew-loomis-drawing-the-head-hands'
	);
});

test('Guides opens a menu of every Guide by group; only Head is a link', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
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
	await page.goto('/', { waitUntil: 'networkidle' });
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
		'Not sure where to start?',
		'Forms',
		'Light and colour',
		'Face',
		'Body',
		'Beyond'
	]);
	await expect(main.getByRole('heading', { level: 3 })).toHaveCount(18);
	await expect(main.getByText('Soon', { exact: true })).toHaveCount(17);
	await expect(main.getByRole('list').getByRole('link')).toHaveCount(1);
	await expect(main.getByRole('note', { name: 'Made by a beginner' })).toContainText(
		'beginner in drawing, with a lot of AI help'
	);
	await main.getByRole('link', { name: /^Head/ }).click();
	await expect(page).toHaveURL('/head/');

	await page.goto('/');
	await main
		.getByRole('note', { name: 'Not sure where to start?' })
		.getByRole('link', { name: 'head' })
		.click();
	await expect(page).toHaveURL('/head/');

	await page.goto('/');
	await main
		.getByRole('note', { name: 'Not sure where to start?' })
		.getByRole('link', { name: 'Learn page' })
		.click();
	await expect(page).toHaveURL('/learn/');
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

test('Resources offers every template file, shows the how-to images and says what PhotoCraft is', async ({
	page
}) => {
	await page.goto('/resources/', { waitUntil: 'networkidle' });
	await expect(page).toHaveURL('/resources/');
	const main = page.getByRole('main');
	await expect(main.getByRole('heading', { level: 1 })).toHaveText('Resources');
	await expect(main.getByRole('note', { name: 'What PhotoCraft is' })).toContainText(
		'free, open-source image editor'
	);

	for (const file of [
		'DrawingTemplate-landscape.pcraft',
		'DrawingTemplate.pcraft',
		'DrawingBrushes.json',
		'WarmupSheet.png',
		'ConeOfVision-howto.png'
	]) {
		const link = main.getByRole('link', { name: file });
		await expect(link).toHaveAttribute('download');
		const response = await page.request.get((await link.getAttribute('href'))!);
		expect(response.ok(), file).toBe(true);
		expect(await response.body(), file).toEqual(readFileSync(`static/templates/${file}`));
	}

	const images = main.getByRole('img');
	await expect(images).toHaveCount(2);
	for (const image of await images.all())
		expect(await image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
});

test('the head Free view offers its three Lessons, the simplified one first and the neck last', async ({
	page
}) => {
	await page.goto('/head/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Head');
	await expect(page.getByRole('region', { name: 'Stage' })).toBeVisible();
	const starts = page.getByRole('button', { name: /^Start/ });
	await expect(starts).toHaveText(['Start simplified lesson', 'Start lesson', 'Start neck lesson']);
	await expect(starts.nth(0)).toHaveAccessibleDescription(/^19 Steps\. The whole head/);
	await expect(starts.nth(1)).toHaveAccessibleDescription(/^39 Steps\. The same head/);
	await expect(starts.nth(2)).toHaveAccessibleDescription(
		/^19 Steps\. The neck under your finished head/
	);
	const howTo = rail(page).getByRole('note', { name: 'How to use these lessons' });
	await expect(howTo).toBeVisible();
	if (page.viewportSize()!.width >= 1280) await expect(howTo).toBeInViewport();
	const text = howTo.getByText('develop your own way');
	await expect(text).toBeHidden();
	await howTo.getByRole('heading').click();
	await expect(text).toBeVisible();
	expect((await howTo.boundingBox())!.y).toBeLessThan((await starts.nth(0).boundingBox())!.y);
	await expect(page.getByRole('button', { name: /^(Back|Next|Close)$/ })).toHaveCount(0);
});

for (const [button, id, steps, title] of [
	['Start simplified lesson', 'simple', SIMPLE_STEPS, 'Circle'],
	['Start lesson', 'construction', STEPS, 'Circle'],
	['Start neck lesson', 'neck', NECK_STEPS, 'Pit of the neck']
] as const) {
	test(`${button} opens Step 1 of its Lesson with the pose kept, and Close returns`, async ({
		page
	}) => {
		await page.goto('/head/');
		await stageInk(page);
		await rail(page).getByRole('slider', { name: 'Yaw' }).fill('-50');
		const pose = await storedPose(page);
		await page.getByRole('button', { name: button }).click();
		await expect(page).toHaveURL(`/head/${id}/${steps[0]}/`);
		const bar = page.getByRole('region', { name: 'Lesson' });
		await expect(bar).toContainText(`Step 1 of ${steps.length}`);
		await expect(bar.getByRole('heading')).toHaveText(title);
		await expect(bar).toContainText('On paper');
		expect(await storedPose(page)).toBe(pose);
		await page.getByRole('button', { name: 'Close' }).click();
		await expect(page).toHaveURL('/head/');
	});
}

test('the simplified Lesson walks its own Steps, with the Proportion note from Step 8 on', async ({
	page
}) => {
	test.setTimeout(WALK_MS);
	await page.goto(`/head/simple/${SIMPLE_STEPS[0]}/`);
	await stageInk(page);
	const proportions = page.getByRole('complementary', { name: 'Proportion note' });
	for (const [index, slug] of SIMPLE_STEPS.entries()) {
		if (index > 0) await page.getByRole('button', { name: 'Next' }).click();
		await expect(page).toHaveURL(`/head/simple/${slug}/`);
		await expect(proportions, slug).toHaveCount(index >= 7 ? 1 : 0);
	}
	await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
});

test('Step 1 of the Full Lesson says that it is long and links to the simplified one', async ({
	page
}) => {
	const note = page.getByRole('complementary', { name: 'Long lesson note' });
	await page.goto(`/head/construction/${STEPS[1]}/`);
	await stageInk(page);
	await expect(note).toHaveCount(0);
	await page.getByRole('button', { name: 'Back', exact: true }).click();
	await expect(note.getByRole('listitem')).toHaveCount(6);
	await note.getByRole('link', { name: 'the simplified lesson' }).click();
	await expect(page).toHaveURL(`/head/simple/${SIMPLE_STEPS[0]}/`);
	await expect(note).toHaveCount(0);
});

test('Next and Back walk every Step slug in order', async ({ page }) => {
	test.setTimeout(WALK_MS);
	await page.goto(`/head/construction/${STEPS[0]}/`);
	await stageInk(page);
	await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
	for (const slug of STEPS.slice(1)) {
		await page.getByRole('button', { name: 'Next' }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
	}
	await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
	for (const slug of STEPS.slice(0, -1).reverse()) {
		await page.getByRole('button', { name: 'Back', exact: true }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
	}
});

for (const [id, steps] of [
	['simple', SIMPLE_STEPS],
	['construction', STEPS]
] as const)
	test(`the last Step of ${id} links to the Neck Lesson, and no Step before it does`, async ({
		page
	}) => {
		const link = page.getByRole('region', { name: 'Lesson' }).getByRole('link', { name: 'Neck' });
		await page.goto(`/head/${id}/${steps.at(-2)}/`);
		await stageInk(page);
		await expect(link).toHaveCount(0);
		await page.getByRole('button', { name: 'Next' }).click();
		if (page.viewportSize()!.width >= 1280) await expect(link).toBeInViewport({ ratio: 1 });
		await link.click();
		await expect(page).toHaveURL(`/head/neck/${NECK_STEPS[0]}/`);
		await expect(link).toHaveCount(0);
	});

test('Close returns to the head Free view', async ({ page }) => {
	await page.goto(`/head/construction/${STEPS[2]}/`);
	await stageInk(page);
	await page.getByRole('button', { name: 'Close' }).click();
	await expect(page).toHaveURL('/head/');
	await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
});

test('dragging the Stage turns the head; Start lesson, every Step, Close and a reload keep the pose', async ({
	page
}) => {
	test.setTimeout(WALK_MS);
	await page.goto('/head/');
	await stageInk(page);
	const box = (await page.getByRole('region', { name: 'Stage' }).boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + 60, y + 20, { steps: 5 });
	await page.mouse.up();
	const pose = await storedPose(page);
	expect(pose).not.toBeNull();

	await page.getByRole('button', { name: 'Start lesson' }).click();
	await expect(page).toHaveURL(`/head/construction/${STEPS[0]}/`);
	for (const slug of STEPS.slice(1)) {
		await page.getByRole('button', { name: 'Next' }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
	}
	expect(await storedPose(page)).toBe(pose);
	await page.getByRole('button', { name: 'Close' }).click();
	await expect(page).toHaveURL('/head/');
	await page.reload();
	await stageInk(page);
	expect(await storedPose(page)).toBe(pose);
});

test('the arrow keys turn the head on a focused Stage', async ({ page }) => {
	await page.goto('/head/');
	await stageInk(page);
	await page.getByRole('region', { name: 'Stage' }).locator('canvas').focus();
	await page.keyboard.press('ArrowRight');
	expect(await storedPose(page)).not.toBeNull();
});

test('a locked head stays still for a drag, a key and Reset view, also after a reload', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	const controls = rail(page);
	const yaw = controls.getByRole('slider', { name: 'Yaw' });
	const zoom = controls.getByRole('slider', { name: 'Zoom' });
	await yaw.fill('-50');
	await controls.getByRole('checkbox', { name: 'Lock head' }).check();
	for (const name of ['Yaw', 'Up', 'Roll']) {
		const slider = controls.getByRole('slider', { name });
		await expect(slider).toBeDisabled();
		await expect(slider).toHaveAccessibleDescription(/Untick Lock head/);
	}
	await zoom.fill('1.5');

	await page.reload();
	await stageInk(page);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const box = (await canvas.boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + 60, y + 20, { steps: 5 });
	await page.mouse.up();
	await canvas.press('ArrowRight');
	await expect(zoom).toHaveValue('1.5');
	await controls.getByRole('button', { name: 'Reset view' }).click();
	await expect(zoom).toHaveValue('1');
	await expect(yaw).toHaveValue('-50');

	await controls.getByRole('checkbox', { name: 'Lock head' }).uncheck();
	await canvas.press('ArrowRight');
	await expect(yaw).toHaveValue('-45');
});

async function watchDrawIn(page: Page) {
	await page.getByRole('region', { name: 'Stage' }).evaluate((stage) => {
		const seen = window as unknown as { drewIn: boolean };
		seen.drewIn = false;
		new MutationObserver(() => {
			if (stage.getAttribute('aria-busy') === 'true') seen.drewIn = true;
		}).observe(stage, { attributes: true, attributeFilter: ['aria-busy'] });
	});
	return async () => {
		await expect(page.getByRole('region', { name: 'Stage' })).toHaveAttribute('aria-busy', 'false');
		return page.evaluate(() => (window as unknown as { drewIn: boolean }).drewIn);
	};
}

test('Next and Replay draw the new lines in; Back shows the Step at once', async ({ page }) => {
	await page.goto(`/head/construction/${STEPS[2]}/`);
	await stageInk(page);

	let drewIn = await watchDrawIn(page);
	await page.getByRole('button', { name: 'Back', exact: true }).click();
	await expect(page).toHaveURL(`/head/construction/${STEPS[1]}/`);
	expect(await drewIn()).toBe(false);

	drewIn = await watchDrawIn(page);
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page).toHaveURL(`/head/construction/${STEPS[2]}/`);
	expect(await drewIn()).toBe(true);

	drewIn = await watchDrawIn(page);
	await page
		.getByRole('toolbar', { name: 'Stage tools' })
		.getByRole('button', { name: 'Replay' })
		.click();
	expect(await drewIn()).toBe(true);
});

const rail = (page: Page) => page.getByRole('complementary', { name: 'Controls' });

async function openPart(page: Page, name: 'Face' | 'Eyes' | 'Nose' | 'Ears' | 'Mouth') {
	await rail(page).getByRole('tab', { name: 'Shape' }).click();
	await rail(page).getByRole('radio', { name }).check();
}

test('the Rail settings survive a reload and no Step changes them', async ({ page }) => {
	test.setTimeout(WALK_MS);
	await page.goto('/head/');
	await stageInk(page);
	const controls = rail(page);
	await expect(controls.getByRole('tab')).toHaveText(['Pose', 'Shape', 'Layers', 'Reference']);
	await controls.getByRole('slider', { name: 'Yaw' }).fill('-50');
	await controls.getByRole('slider', { name: 'Roll' }).fill('15');
	await controls.getByRole('slider', { name: 'Zoom' }).fill('1.5');
	await controls.getByRole('button', { name: 'Store view' }).click();
	await controls.getByRole('button', { name: 'Strong' }).click();
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await controls.getByRole('checkbox', { name: 'Brow line', exact: true }).uncheck();
	await controls.getByRole('checkbox', { name: 'Box round the head' }).check();
	const saved = await storedPose(page);

	await page.getByRole('button', { name: 'Start lesson' }).click();
	for (const slug of STEPS.slice(1)) {
		await page.getByRole('button', { name: 'Next' }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
	}
	expect(await storedPose(page)).toBe(saved);

	await page.reload();
	await stageInk(page);
	expect(await storedPose(page)).toBe(saved);
	await expect(controls.getByRole('checkbox', { name: 'Box round the head' })).toBeChecked();
	await controls.getByRole('tab', { name: 'Pose' }).click();
	await expect(controls.getByRole('slider', { name: 'Yaw' })).toHaveValue('-50');
	await expect(controls.getByRole('slider', { name: 'Roll' })).toHaveValue('15');
	await expect(controls.getByRole('slider', { name: 'Zoom' })).toHaveValue('1.5');
	await expect(controls.getByRole('slider', { name: 'Lens' })).toHaveAttribute(
		'aria-valuetext',
		'50°'
	);

	await controls.getByRole('button', { name: 'Reset view' }).click();
	await expect(controls.getByRole('slider', { name: 'Yaw' })).toHaveValue('35');
	await controls.getByRole('button', { name: 'Back to stored view' }).click();
	await expect(controls.getByRole('slider', { name: 'Yaw' })).toHaveValue('-50');
	await expect(controls.getByRole('slider', { name: 'Lens' })).toHaveValue('0');
});

// how many pixels of the Stage clearly differ from this picture of it
async function changedPixels(page: Page, before: Buffer, clearly = 60) {
	const now = await page.getByRole('region', { name: 'Stage' }).locator('canvas').screenshot();
	return page.evaluate(
		async ([pictures, clearly]) => {
			const [a, b] = await Promise.all(
				pictures.map(async (data) => {
					const image = new Image();
					image.src = `data:image/png;base64,${data}`;
					await image.decode();
					const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
					context.drawImage(image, 0, 0);
					return context.getImageData(0, 0, image.width, image.height).data;
				})
			);
			return a!.filter((value, i) => Math.abs(value - b![i]!) > clearly).length;
		},
		[[before, now].map((png) => png.toString('base64')), clearly] as const
	);
}

test('a longer ear stays through the Lesson and a reload, with the Shape tab open', async ({
	page
}) => {
	test.setTimeout(90_000);
	const SAME = 100;
	const settled = { timeout: 15_000 };
	const picture = () => page.getByRole('region', { name: 'Stage' }).locator('canvas').screenshot();
	const controls = rail(page);
	const ear = controls.getByRole('slider', { name: 'Ear length' });
	const shapeTab = controls.getByRole('tab', { name: 'Shape' });
	const dot = shapeTab.getByRole('img', { name: 'changed' });
	const note = page.getByRole('complementary', { name: 'Shape note' });
	const stageBox = () => page.getByRole('region', { name: 'Stage' }).boundingBox();

	await page.goto('/head/simple/ears/');
	await stageInk(page);
	await page.evaluate(() => document.fonts.ready);
	const neutral = await picture();
	await openPart(page, 'Ears');
	await expect(ear).toHaveAttribute('aria-valuetext', '0%');
	await expect(dot).toHaveCount(0);
	await expect(note).toHaveCount(0);
	const { width, height } = (await stageBox())!;

	await ear.scrollIntoViewIfNeeded();
	const track = (await ear.boundingBox())!;
	const y = track.y + track.height / 2;
	await page.mouse.move(track.x + track.width / 2, y);
	await page.mouse.down();
	await page.mouse.move(track.x + track.width - 1, y, { steps: 8 });
	await expect
		.poll(() => changedPixels(page, neutral), { ...settled, message: 'follows a held slider' })
		.toBeGreaterThan(SAME);
	await page.mouse.up();
	await expect(ear).toHaveAttribute('aria-valuetext', '+15%');
	await expect(dot).toBeVisible();
	await expect(note.getByRole('listitem')).toHaveText([
		'Lobe: 0.1 R lower than the standard place.'
	]);
	expect(await stageBox()).toMatchObject({ width, height });

	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page).toHaveURL('/head/simple/outline/');
	await expect(ear).toHaveAttribute('aria-valuetext', '+15%');
	await expect(note).toHaveCount(0);
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page).toHaveURL('/head/simple/ears/');
	await page.reload();
	await stageInk(page);
	await expect(ear).toHaveAttribute('aria-valuetext', '+15%');
	await page.evaluate(() => document.fonts.ready);
	expect(await changedPixels(page, neutral)).toBeGreaterThan(SAME);
	const longer = await picture();

	await controls.getByRole('button', { name: 'Reset Ear length' }).click();
	await expect.poll(() => changedPixels(page, neutral), settled).toBeLessThan(SAME);
	await expect(dot).toHaveCount(0);
	await expect(note).toHaveCount(0);
	await ear.press('End');
	await expect.poll(() => changedPixels(page, longer), settled).toBeLessThan(SAME);
});

test('a hollow cheek has its line in the Shape note of the cheekbone Step, and stays after a reload', async ({
	page
}) => {
	const cheeks = rail(page).getByRole('slider', { name: 'Cheeks' });
	const note = page.getByRole('complementary', { name: 'Shape note' });
	await page.goto('/head/');
	await stageInk(page);
	await openPart(page, 'Face');
	await cheeks.press('Home');
	await expect(cheeks).toHaveAttribute('aria-valuetext', '-0.14 R');
	await page.goto('/head/construction/cheekbone/');
	await stageInk(page);
	const line =
		'Lower mark and its two lines: they keep their standard place. Your cheek is hollow, so they stand off the skin.';
	await expect(note.getByRole('listitem')).toHaveText([line]);
	await page.reload();
	await stageInk(page);
	await expect(cheeks).toHaveAttribute('aria-valuetext', '-0.14 R');
	await expect(note.getByRole('listitem')).toHaveText([line]);
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page).toHaveURL('/head/construction/cheek-line/');
	await expect(note).toHaveCount(0);
});

test('the dial and the box aim the eyes in the Free view, on no earlier Step, and stay after a reload', async ({
	page
}) => {
	test.setTimeout(90_000);
	const SAME = 100;
	const stage = page.getByRole('region', { name: 'Stage' });
	const picture = () => stage.locator('canvas').screenshot();
	const controls = rail(page);
	const dial = controls.getByRole('slider', { name: 'Gaze' });
	const box = controls.getByRole('checkbox', { name: 'Look at the viewer' });
	const dots = controls.getByRole('tabpanel').getByRole('img', { name: 'changed' });
	const tabDot = controls.getByRole('tab', { name: 'Shape' }).getByRole('img', { name: 'changed' });
	const meshes = () =>
		page.evaluate(
			() =>
				performance.getEntriesByType('measure').filter(({ name }) => /mesh|rough/.test(name)).length
		);

	await page.goto('/head/');
	await stageInk(page);
	await page.evaluate(() => document.fonts.ready);
	await controls.getByRole('slider', { name: 'Zoom' }).fill('2');
	await openPart(page, 'Eyes');
	await expect(dial).toHaveAttribute('aria-valuetext', 'straight ahead');
	await expect(tabDot).toHaveCount(0);
	const straight = await picture();

	await dial.scrollIntoViewIfNeeded();
	const { width, height } = (await dial.boundingBox())!;
	await dial.click({ position: { x: width / 4, y: height / 2 } });
	await expect(dial).toHaveAttribute('aria-valuetext', /^left 1\d°/);
	for (let i = 0; i < 3; i++) await dial.press('ArrowUp');
	await expect(dial).toHaveAttribute('aria-valuetext', /^left 1\d°, up [2-4]°$/);
	const aim = (await dial.getAttribute('aria-valuetext'))!;
	expect(await changedPixels(page, straight)).toBeGreaterThan(SAME);
	await expect(dots).toHaveCount(1);
	await expect(tabDot).toBeVisible();

	await page.goto('/head/simple/ears/');
	await stageInk(page);
	await page.evaluate(() => document.fonts.ready);
	await expect(dial).toHaveAttribute('aria-valuetext', aim);
	const aimedStep = await picture();
	await controls.getByRole('button', { name: 'Reset Gaze' }).click();
	await expect(dial).toHaveAttribute('aria-valuetext', 'straight ahead');
	expect(await changedPixels(page, aimedStep)).toBe(0);

	await page.goto('/head/');
	await stageInk(page);
	await dial.press('ArrowRight');
	await box.check();
	await expect(dial).toBeDisabled();
	// the head is turned to the right and tipped down
	await expect(dial).toHaveAttribute('aria-valuetext', /^left \d+°, up \d+°$/);
	const built = await meshes();
	const before = await dial.getAttribute('aria-valuetext');
	await stage.locator('canvas').press('ArrowLeft');
	await stage.locator('canvas').press('ArrowLeft');
	await expect(dial).not.toHaveAttribute('aria-valuetext', before!);
	expect(await meshes()).toBe(built);
	const turned = (await dial.getAttribute('aria-valuetext'))!;

	await page.reload();
	await stageInk(page);
	await expect(box).toBeChecked();
	await expect(dial).toHaveAttribute('aria-valuetext', turned);
	await box.uncheck();
	await expect(dial).toHaveAttribute('aria-valuetext', 'right 1°');
});

test('the Starting point stays through Steps and a reload, and its change can be undone', async ({
	page
}) => {
	test.setTimeout(90_000);
	const controls = rail(page);
	const note = page.getByRole('complementary', { name: 'Shape note' });
	const start = (name: string) =>
		controls
			.getByRole('radiogroup', { name: 'Starting point' })
			.getByRole('radio', { name, exact: true });
	const readout = (name: string, text: string) =>
		expect(controls.getByRole('slider', { name })).toHaveAttribute('aria-valuetext', text);
	const undo = controls.getByRole('button', { name: 'Undo' });
	const part = controls.getByRole('radio', { name: 'Ears' });
	const tabDot = controls.getByRole('tab', { name: 'Shape' }).getByRole('img', { name: 'changed' });

	await page.goto('/head/simple/ears/');
	await stageInk(page);
	await openPart(page, 'Ears');
	await expect(start('Neutral')).toBeChecked();
	await expect(controls.getByRole('button', { name: 'Reset sliders to Neutral' })).toBeDisabled();
	await expect(undo).toHaveCount(0);

	await start('Man').check();
	await readout('Ear length', '+3%');
	await expect(tabDot).toBeVisible();
	await expect(part).toHaveAccessibleName('Ears');
	await expect(controls.getByRole('button', { name: 'Reset Ear length' })).toHaveCount(0);
	const row = (await undo.boundingBox())!;
	const railBox = (await controls.boundingBox())!;
	expect(row.x + row.width).toBeLessThanOrEqual(railBox.x + railBox.width);
	await undo.click();
	await expect(start('Neutral')).toBeChecked();
	await readout('Ear length', '0%');
	await expect(undo).toHaveCount(0);

	await start('Man').check();
	await controls.getByRole('slider', { name: 'Ear length' }).press('End');
	await expect(start('Man')).toBeChecked();
	await expect(undo).toHaveCount(0);
	await expect(part).toHaveAccessibleName('Ears changed');
	await expect(note).toContainText('Lobe: 0.1 R lower than the standard place.');

	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page).toHaveURL('/head/simple/outline/');
	await stageInk(page);
	await expect(note).toHaveCount(0);
	await page.reload();
	await stageInk(page);
	await expect(controls.getByRole('tab', { name: 'Shape' })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await expect(part).toBeChecked();
	await expect(start('Man')).toBeChecked();
	await readout('Ear length', '+15%');
	await readout('Ears stand out', '+12%');

	await controls.getByRole('button', { name: 'Reset Ear length' }).click();
	await readout('Ear length', '+3%');
	await controls.getByRole('slider', { name: 'Ears stand out' }).press('Home');
	await controls.getByRole('button', { name: 'Reset sliders to Man' }).click();
	await readout('Ears stand out', '+12%');
	await expect(controls.getByRole('button', { name: 'Reset sliders to Man' })).toBeDisabled();
});

test('a longer chin shows its Standard mark on the Steps that place it, and its part stays open', async ({
	page
}) => {
	test.setTimeout(60_000);
	const controls = rail(page);
	const note = page.getByRole('complementary', { name: 'Shape note' }).getByRole('listitem');
	const mark = (id: string) =>
		page.getByRole('region', { name: 'Stage' }).locator(`[data-mark="${id}"]`);
	const part = (name: string) => controls.getByRole('radio', { name });

	await page.goto('/head/construction/levels/');
	await stageInk(page);
	await openPart(page, 'Ears');
	await expect(controls.getByRole('slider', { name: 'Chin length' })).toHaveCount(0);
	await openPart(page, 'Face');
	await controls.getByRole('slider', { name: 'Chin length' }).press('End');
	await expect(note).toHaveText(['Chin: 0.07 R lower than the standard place.']);
	await expect(mark('tick-chin')).toHaveText('Chin: 0.07 R lower');
	const wide = page.viewportSize()!.width >= 1280;
	if (wide) expect(await coveredLabels(page, (id) => id === 'tick-chin')).toEqual([]);
	await expect(part('Face')).toHaveAccessibleName('Face changed');
	await expect(part('Ears')).toHaveAccessibleName('Ears');

	await page.goto('/head/construction/face-rules/');
	await stageInk(page);
	await expect(part('Face')).toBeChecked();
	await expect(note).toHaveText(['Eyes: 0.03 R higher than the standard place.']);
	await expect(mark('tick-eyes')).toHaveText('Eyes: 0.03 R higher');
	// as for "Nose base", the ruler has no free place for the label and the learner can hide the drawer
	if (wide)
		expect(await coveredLabels(page, (id) => id === 'tick-eyes')).toEqual([
			'tick-eyes lies under Where the eye is'
		]);

	for (const [end, eyes] of [
		['End', 'higher'],
		['Home', 'lower']
	] as const) {
		await controls.getByRole('slider', { name: 'Chin length' }).press(end);
		await expect(mark('tick-eyes')).toHaveText(`Eyes: 0.03 R ${eyes}`);
		const overMouth = await coveredLabels(page, (id) => id === 'tick-mouth');
		expect(overMouth.filter((found) => found.includes('overlaps'))).toEqual([]);
	}

	await page.goto('/head/construction/face-dots/');
	await stageInk(page);
	await controls.getByRole('slider', { name: 'Chin length' }).press('End');
	await expect(note).toHaveText([
		'Corner of the mouth: 0.01 R further out than the standard place.'
	]);
	if (wide) expect(await coveredLabels(page, (id) => /^(far-)?mouth-corner$/.test(id))).toEqual([]);

	await page.goto('/head/construction/jaw-near-side/');
	await stageInk(page);
	await expect(note).toHaveCount(0);
	await expect(mark('tick-chin')).toHaveText('Chin');
	for (const name of ['Chin width', 'Jaw width', 'Cheekbones'])
		await controls.getByRole('slider', { name }).press('End');
	await expect(note).toHaveText(['Jaw corner: 0.06 R further out than the standard place.']);
	const near = (id: string) =>
		mark(id)
			.or(mark(`far-${id}`))
			.filter({ visible: true });
	await expect(near('jaw-corner')).toHaveText('Jaw corner: 0.06 R out');
	await page.goto('/head/construction/chin-point/');
	await stageInk(page);
	await expect(note).toHaveText(['End of the chin: 0.05 R further out than the standard place.']);
	await expect(near('chin-end')).toHaveText('End of the chin: 0.05 R out');
	await controls.getByRole('slider', { name: 'Chin comes forward' }).press('End');
	await expect(mark('chin-point')).toHaveText('Chin, C: 0.1 R forward');
	await expect(near('chin-end')).toHaveText('End of the chin: 0.05 R out, 0.1 R forward');
	const bottomOf = async (locator: Locator) => {
		const box = (await locator.boundingBox())!;
		return box.y + box.height;
	};
	expect(await bottomOf(near('chin-end'))).toBeLessThanOrEqual(
		(await bottomOf(page.getByRole('region', { name: 'Stage' }).locator('canvas').first())) + 0.5
	);
	if (wide)
		expect(await coveredLabels(page, (id) => /^((far-)?chin-end|chin-point)$/.test(id))).toEqual(
			[]
		);
	await openPart(page, 'Ears');
	await page.reload();
	await expect(part('Ears')).toBeChecked();
});

test('the eye sliders move the marks of the eyes, each with its own label', async ({ page }) => {
	const controls = rail(page);
	const note = page.getByRole('complementary', { name: 'Shape note' }).getByRole('listitem');
	const near = (id: string) =>
		page
			.getByRole('region', { name: 'Stage' })
			.locator(`[data-mark="${id}"], [data-mark="far-${id}"]`)
			.filter({ visible: true });
	const overlaps = async (ids: RegExp) =>
		(await coveredLabels(page, (id) => ids.test(id))).filter((found) => found.includes('overlaps'));

	await page.goto('/head/construction/eye-hollows/');
	await stageInk(page);
	await openPart(page, 'Eyes');
	await expect(note).toHaveCount(0);
	await controls.getByRole('slider', { name: 'Hollow size' }).press('End');
	await expect(note).toHaveText([
		'Inner side: 0.03 R further in than the standard place.',
		'Outer side: 0.03 R further out than the standard place.',
		'Bottom: 0.03 R lower than the standard place.'
	]);
	await expect(near('hollow-in-mark')).toHaveText('Inner side: 0.03 R in');
	const wide = page.viewportSize()!.width >= 1280;
	// shortcut: the label touches S′, which this Step does not use; give it another place when one is free
	if (wide)
		expect(await overlaps(/hollow-/)).toEqual(['far-hollow-in-mark overlaps far-slice-centre']);

	await controls.getByRole('slider', { name: 'Eye opening' }).press('End');
	await page.goto('/head/construction/eyelids/');
	await stageInk(page);
	await expect(note).toHaveText([
		'Upper lid: 0.02 R higher than the standard place.',
		'Lower lid: 0.01 R lower than the standard place.'
	]);
	if (wide) expect(await overlaps(/-lid-height$/)).toEqual([]);

	await controls.getByRole('slider', { name: 'Eye spacing' }).press('End');
	await page.goto('/head/construction/face-dots/');
	await stageInk(page);
	await expect(note).toHaveText(['Eyes: 0.04 R further out than the standard place.']);
	await expect(near('eye-pupil')).toHaveText('Eyes: 0.04 R out');
	await expect(near('tick-eyes')).toHaveText('Eyes');
});

test('the brow sliders move the three marks of the brow, each with its own label', async ({
	page
}) => {
	const controls = rail(page);
	const note = page.getByRole('complementary', { name: 'Shape note' }).getByRole('listitem');
	await page.goto('/head/construction/brows/');
	await stageInk(page);
	await openPart(page, 'Eyes');
	await controls.getByRole('slider', { name: 'Brow thickness' }).press('End');
	await expect(note).toHaveCount(0);
	await controls.getByRole('slider', { name: 'Brow arch' }).press('End');
	await expect(note).toHaveText(['Peak: 0.04 R higher than the standard place.']);
	for (const [key, way] of [
		['End', 'higher'],
		['Home', 'lower']
	] as const) {
		for (const name of ['Brow height', 'Brow arch'])
			await controls.getByRole('slider', { name }).press(key);
		await expect(note).toHaveText([
			`Start: 0.04 R ${way} than the standard place.`,
			`Peak: 0.08 R ${way} than the standard place.`,
			`Tail: 0.04 R ${way} than the standard place.`
		]);
		await stageInk(page);
		// shortcut: they touch S′ and E′, which this Step does not use; give them another place when one is free
		if (page.viewportSize()!.width >= 1280)
			expect(
				(await coveredLabels(page, (id) => /brow-(start|peak|tail)$/.test(id))).filter((found) =>
					/overlaps .*brow-/.test(found)
				)
			).toEqual([]);
	}
});

test('the nose sliders move the tip, the wings and the front of the mouth', async ({ page }) => {
	test.setTimeout(60_000);
	const controls = rail(page);
	const slider = (name: string) => controls.getByRole('slider', { name });
	const note = page.getByRole('complementary', { name: 'Shape note' }).getByRole('listitem');
	const mark = (id: string) =>
		page.getByRole('region', { name: 'Stage' }).locator(`[data-mark="${id}"]`);
	const wide = page.viewportSize()!.width >= 1280;

	await page.goto('/head/construction/nose/');
	await stageInk(page);
	await openPart(page, 'Nose');
	await slider('Nose bridge').press('End');
	await expect(slider('Nose bridge')).toHaveAttribute('aria-valuetext', '+0.04 R');
	await expect(controls.getByText('dip', { exact: true })).toBeVisible();
	await expect(controls.getByText('bump', { exact: true })).toBeVisible();
	await expect(note).toHaveCount(0);
	await slider('Nose stands out').press('End');
	await slider('Nose tip').press('Home');
	await expect(slider('Nose tip')).toHaveAttribute('aria-valuetext', '-15°');
	await expect(note).toHaveText([
		'Tip: 0.07 R lower and 0.03 R further forward than the standard place.'
	]);
	await expect(mark('nose-tip')).toHaveText('Tip: 0.07 R lower, 0.03 R forward');
	await expect(mark('nose-tip')).toBeVisible();
	const tipIsClear = async () => {
		if (wide) expect(await coveredLabels(page, (id) => id === 'nose-tip')).toEqual([]);
	};
	await tipIsClear();
	await slider('Nose tip').press('End');
	await expect(mark('nose-tip')).toHaveText('Tip: 0.07 R higher, 0.03 R forward');
	await stageInk(page);
	await tipIsClear();
	await slider('Nose tip').press('Home');

	await slider('Nose width').press('End');
	await page.goto('/head/construction/mouth-depth/');
	await stageInk(page);
	await expect(note).toHaveText(['Front: 0.01 R further back than the standard place.']);
	await expect(mark('mouth-front')).toBeVisible();
	if (wide) expect(await coveredLabels(page, (id) => id === 'mouth-front')).toEqual([]);

	await page.goto('/head/simple/nose/');
	await stageInk(page);
	await expect(note).toHaveText([
		'Tip: 0.07 R lower and 0.03 R further forward than the standard place.',
		'Wing of the nose: 0.03 R further out than the standard place.'
	]);
	if (wide)
		expect(await coveredLabels(page, (id) => /^(nose-tip|(far-)?wing)$/.test(id))).toEqual([]);
});

for (const [address, placesFront] of [
	['construction/mouth', false],
	['simple/mouth', true]
] as const)
	test(`the mouth sliders move the marks of ${address}, each with its own label`, async ({
		page
	}) => {
		const controls = rail(page);
		const note = page.getByRole('complementary', { name: 'Shape note' }).getByRole('listitem');
		const upper = page
			.getByRole('region', { name: 'Stage' })
			.locator('[data-mark="upper-lip-height"]');
		await page.goto(`/head/${address}/`);
		await stageInk(page);
		await openPart(page, 'Mouth');
		await expect(note).toHaveCount(0);
		for (const [key, up, down, way] of [
			['Home', 'lower', 'higher', 'back'],
			['End', 'higher', 'lower', 'forward']
		] as const) {
			for (const name of ['Mouth width', 'Upper lip', 'Lower lip', 'Mouth comes forward'])
				await controls.getByRole('slider', { name }).press(key);
			await expect(note).toHaveText([
				`Upper lip: 0.03 R ${up} than the standard place.`,
				...(placesFront ? [`Front: 0.02 R further ${way} than the standard place.`] : []),
				`Lower lip: 0.03 R ${down} than the standard place.`
			]);
			await expect(upper).toHaveText(`Upper lip: 0.03 R ${up}`);
			await stageInk(page);
			if (page.viewportSize()!.width >= 1280)
				expect(
					await coveredLabels(page, (id) => /^((upper|lower)-lip-height|mouth-front)$/.test(id))
				).toEqual([]);
		}
	});

test('the proportion line stands behind the head, with its names on the outside', async ({
	page
}) => {
	await page.goto('/head/construction/outline/');
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const yaw = rail(page).getByRole('slider', { name: 'Yaw' });
	const edges = async () => {
		const [name, gap] = await Promise.all(
			['tick-chin', 'gap-chin'].map((id) => stage.locator(`[data-mark="${id}"]`).boundingBox())
		);
		const { x, width } = (await stage.boundingBox())!;
		return { middle: x + width / 2, name: name!, gap: gap! };
	};

	await yaw.press('Home');
	await expect(async () => {
		const { middle, name, gap } = await edges();
		expect(Math.min(name.x, gap.x)).toBeGreaterThan(middle);
	}).toPass();
	await yaw.press('End');
	await expect(async () => {
		const { middle, name, gap } = await edges();
		// the names end at their ticks, so they stay off the line
		expect(Math.max(name.x + name.width, gap.x + gap.width)).toBeLessThan(middle);
		expect(Math.abs(name.x + name.width - gap.x - gap.width)).toBeLessThan(12);
	}).toPass();
});

test('Next still draws the new lines in while a new shape is being built', async ({ page }) => {
	await page.goto('/head/simple/nose/');
	await stageInk(page);
	await openPart(page, 'Ears');
	await page.getByRole('region', { name: 'Stage' }).evaluate((stage) => {
		const seen = window as unknown as { shownAt: number };
		new MutationObserver(() => {
			if (stage.getAttribute('aria-busy') === 'false') seen.shownAt = performance.now();
		}).observe(stage, { attributes: true, attributeFilter: ['aria-busy'] });
	});
	const url = page.url();
	const next = await page.getByRole('button', { name: 'Next' }).elementHandle();
	await rail(page)
		.getByRole('slider', { name: 'Ear length' })
		.evaluate((slider: HTMLInputElement, button) => {
			slider.value = slider.max;
			slider.dispatchEvent(new Event('input', { bubbles: true }));
			(button as HTMLElement).click();
		}, next);
	await expect(page).not.toHaveURL(url);
	const drawnFor = () =>
		page.evaluate(() => {
			const [shape] = performance.getEntriesByName('shape on the Stage').slice(-1);
			const { shownAt } = window as unknown as { shownAt: number };
			return shape ? shownAt - (shape.startTime + shape.duration) : 0;
		});
	await expect.poll(drawnFor, { timeout: 15_000 }).toBeGreaterThan(200);
});

test('a slider moved during the draw-in ends it with the Step complete', async ({ page }) => {
	await page.goto('/head/construction/ears/');
	await stageInk(page);
	await openPart(page, 'Ears');
	const stage = page.getByRole('region', { name: 'Stage' });
	await page.getByRole('button', { name: 'Replay' }).click();
	await expect(stage).toHaveAttribute('aria-busy', 'true');
	await rail(page).getByRole('slider', { name: 'Ears stand out' }).press('End');
	await expect(stage.locator('[data-mark="ear-corner"], [data-mark="far-ear-corner"]')).toHaveText([
		/^Back corner: 0.06 R out/,
		/^Back corner: 0.06 R out/
	]);
	// the whole draw-in would take 4 s more
	await expect(stage).toHaveAttribute('aria-busy', 'false', { timeout: 1000 });
});

test('the Layers tab puts the lines of this Step first and hides or shows a line', async ({
	page
}) => {
	await page.goto(`/head/construction/${STEPS[0]}/`);
	const inked = await stageInk(page);
	const controls = rail(page);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	const show = controls.getByRole('group', { name: 'Show' });
	await expect(show.getByRole('checkbox')).toHaveCount(1);
	const circle = show.getByRole('checkbox', { name: 'Circle' });
	await expect(circle).toBeChecked();
	await circle.uncheck();
	expect(await stageInk(page)).toBeLessThan(inked - 0.002);
	await show.getByRole('button', { name: 'Reset Show' }).click();
	expect(await stageInk(page)).toBeCloseTo(inked, 4);

	await show.getByText('All layers').click();
	await show.getByRole('checkbox', { name: 'Middle plane' }).check();
	expect(await stageInk(page)).toBeGreaterThan(inked);
});

test('the Layers tab shows Box without scrolling, and on a Step Face chords too', async ({
	page
}) => {
	test.skip(page.viewportSize()!.width < 1280, 'the mobile layout is not decided yet');
	for (const path of ['/head/', '/head/construction/circle/', '/head/construction/centre-line/']) {
		await page.goto(path);
		await stageInk(page);
		const controls = rail(page);
		await controls.getByRole('tab', { name: 'Layers' }).click();
		const points = controls.getByRole('heading', { name: 'Points' });
		const inOrder = [
			controls.getByRole('checkbox', { name: 'Box round the head' }),
			controls.getByRole('radio', { name: 'Straight' }),
			points
		];
		// the buttons that start a Lesson take the room of Face chords in the Free view
		for (const control of inOrder.slice(0, path === '/head/' ? 1 : 2))
			await expect(control).toBeInViewport({ ratio: 1 });
		const tops = await Promise.all(
			[...inOrder, controls.getByRole('group', { name: 'Show' })].map(
				async (control) => (await control.boundingBox())!.y
			)
		);
		expect(tops).toEqual(tops.toSorted((a, b) => a - b));

		const facePoint = controls.getByRole('definition').filter({ hasText: /^Face point$/ });
		await expect(facePoint).toBeHidden();
		await points.click();
		await expect(facePoint).toBeVisible();
	}
});

test('Neck and shoulders joins the head in the Free view only, and stays after a reload', async ({
	page
}) => {
	test.setTimeout(60_000);
	const controls = rail(page);
	const box = controls.getByRole('checkbox', { name: 'Neck and shoulders' });
	const headMeshes = () =>
		page.evaluate(
			() => performance.getEntriesByType('measure').filter(({ name }) => /^mesh /.test(name)).length
		);
	await page.goto('/head/');
	const alone = await stageInk(page);
	const built = await headMeshes();
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await expect(box).not.toBeChecked();
	expect(page.workers()).toHaveLength(1);

	await box.check();
	const withNeck = await stageInk(page);
	expect(Math.abs(withNeck - alone)).toBeGreaterThan(0.005);
	expect(await headMeshes()).toBe(built);
	expect(page.workers()).toHaveLength(2);
	// a rough neck comes first, and the Stage is busy until the full one takes its place
	const necks = await page.evaluate(() =>
		performance
			.getEntries()
			.filter(({ name }) => /^neck (rough|full|on the Stage)/.test(name))
			.sort((a, b) => a.startTime + a.duration - b.startTime - b.duration)
			.map(({ name }) => name)
	);
	expect(necks).toEqual(['neck rough', 'neck on the Stage', 'neck full']);
	await box.uncheck();
	expect(await stageInk(page)).toBeCloseTo(alone, 4);
	await box.check();
	expect(await stageInk(page)).toBeCloseTo(withNeck, 4);

	await page.reload();
	expect(await stageInk(page)).toBeCloseTo(withNeck, 4);
	await expect(box).toBeChecked();

	// a neck still being built for another chin is not the first one to show
	await controls.getByRole('button', { name: 'Reset Neck' }).click();
	await controls.getByRole('tab', { name: 'Shape' }).click();
	await controls.getByRole('slider', { name: 'Chin length' }).fill('0.1');
	await stageInk(page);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await box.check();
	await box.uncheck();
	await controls.getByRole('tab', { name: 'Shape' }).click();
	await controls.getByRole('slider', { name: 'Chin length' }).fill('0');
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await box.check();
	await expect.poll(() => stageInk(page)).toBeCloseTo(withNeck, 4);

	for (const lesson of ['construction', 'simple']) {
		await page.goto(`/head/${lesson}/circle/`);
		await stageInk(page);
		await expect(box).toBeDisabled();
		await expect(box).toHaveAccessibleDescription(/builds the head alone/);
		expect(page.workers()).toHaveLength(1);
	}
});

test('the Neck Lesson goes on from the finished head, and its marks turn with the body', async ({
	page
}) => {
	const controls = rail(page);
	const tab = (name: string) => controls.getByRole('tab', { name }).click();
	const placeOf = async (mark: string) => {
		const label = page.locator(`[data-mark="${mark}"]`).first();
		await expect(label).toBeVisible();
		// against the Stage, because the page can scroll
		return label.evaluate((el) => {
			const stage = document.querySelector('canvas')!.getBoundingClientRect();
			const { x, y } = el.getBoundingClientRect();
			return [Math.round(x - stage.x), Math.round(y - stage.y)];
		});
	};

	await page.goto('/head/');
	await stageInk(page);
	await tab('Shape');
	await controls.getByRole('radio', { name: 'Eyes' }).check();
	await controls.getByRole('checkbox', { name: 'Look at the viewer' }).check();
	await page.getByRole('button', { name: 'Start neck lesson' }).click();
	await stageInk(page);
	await expect(page.getByRole('complementary', { name: 'Proportion note' })).toBeVisible();
	await expect(controls.getByRole('checkbox', { name: 'Look at the viewer' })).toBeChecked();
	await expect(controls.getByText('in the Neck Lesson and on the last Step')).toBeVisible();

	await tab('Layers');
	await expect(controls.getByRole('checkbox', { name: 'Neck and shoulders' })).toHaveCount(0);
	const box = controls.getByRole('checkbox', { name: 'Box round the head' });
	const withoutBox = await stageInk(page);
	await box.check();
	await expect.poll(() => stageInk(page)).toBeGreaterThan(withoutBox);
	await box.uncheck();

	await tab('Pose');
	const [chin, pit] = [await placeOf('chin-point'), await placeOf('pit')];
	const lockHead = controls.getByRole('checkbox', { name: 'Lock head' });
	await lockHead.check();
	await controls.getByRole('slider', { name: 'Turn' }).fill('50');
	expect(await placeOf('pit')).not.toEqual(pit);
	await controls.getByRole('button', { name: 'Straight' }).click();
	await expect.poll(() => placeOf('pit')).toEqual(pit);
	expect(await placeOf('chin-point')).toEqual(chin);
	expect(page.workers()).toHaveLength(1);
	expect(await page.locator('[data-mark="pit"]').count()).toBe(1);
});

test('the Pose tab never scrolls sideways, also beside a wide scrollbar', async ({ page }) => {
	const controls = rail(page);
	await page.goto('/head/neck/pit/');
	await stageInk(page);
	// the scrollbar of the page is 12 px wide, that of another browser up to 20
	await page.addStyleTag({ content: '.rail .body { padding-right: 24px !important; }' });
	const over = () =>
		controls.getByRole('slider', { name: 'Nod' }).evaluate((slider) => {
			const body = slider.closest('.body')!;
			return body.scrollWidth - body.clientWidth;
		});
	expect(await over()).toBe(0);
	await controls.getByRole('button', { name: 'Store body position' }).click();
	await controls.getByRole('button', { name: 'Store view' }).click();
	await controls.getByRole('checkbox', { name: 'Lock head' }).check();
	await controls.getByRole('checkbox', { name: 'Lock body' }).check();
	expect(await over()).toBe(0);
});

test('the last Neck Step turns nothing itself; its note turns the body and leaves the head', async ({
	page
}) => {
	const controls = rail(page);
	await page.goto('/head/neck/outline/');
	await stageInk(page);
	await controls.getByRole('slider', { name: 'Lean' }).fill('-10');
	const before = await storedPose(page);
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page).toHaveURL('/head/neck/turn-body/');
	await stageInk(page);
	expect(await storedPose(page)).toBe(before);
	await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();

	const note = page.getByRole('complementary', { name: 'Turn note' });
	const button = (name: string) => note.getByRole('button', { name });
	const pressed = note.getByRole('button', { pressed: true });
	const [turned, leaned] = ['Turn', 'Lean'].map((name) => controls.getByRole('slider', { name }));
	await expect(pressed).toHaveCount(0);
	const headYaw = async () => (JSON.parse((await storedPose(page))!) as { yaw: number }).yaw;
	const head = await headYaw();
	for (const [name, turn] of [
		['Left', '45'],
		['Right', '-45']
	] as const) {
		await button(name).click();
		await expect(pressed).toHaveText(name);
		await expect(turned!).toHaveValue(turn);
		await expect(leaned!).toHaveValue('-10');
		expect(await headYaw()).toBe(head);
	}

	await controls.getByRole('checkbox', { name: 'Lock body' }).check();
	for (const name of ['Left', 'Straight', 'Right']) {
		await expect(button(name)).toBeDisabled();
		await expect(button(name)).toHaveAccessibleDescription(/Untick Lock body/);
	}
	await expect(pressed).toHaveText('Right');
	await controls.getByRole('checkbox', { name: 'Lock body' }).uncheck();
	await button('Straight').click();
	await expect(pressed).toHaveText('Straight');
	await expect(turned!).toHaveValue('0');
	await expect(leaned!).toHaveValue('0');
	expect(await headYaw()).toBe(head);
});

test('the Adam’s apple is marked on the throat of Man only', async ({ page }) => {
	await page.goto('/head/neck/throat/');
	await stageInk(page);
	const mark = page.locator('[data-mark="adams-apple-mark"]');
	await expect(page.locator('[data-mark="throat-corner"]')).toHaveCount(1);
	await expect(mark).toHaveCount(0);
	await rail(page).getByRole('tab', { name: 'Shape' }).click();
	await rail(page).getByRole('radio', { name: 'Man', exact: true }).check();
	await expect(mark).toHaveCount(1);
	await rail(page).getByRole('radio', { name: 'Woman', exact: true }).check();
	await expect(mark).toHaveCount(0);
});

test('Neck width moves the sides of the base off their standard place on that Step only', async ({
	page
}) => {
	const controls = rail(page);
	await page.goto('/head/neck/neck-base/');
	await stageInk(page);
	const note = 'Side of the neck: 0.09 R further out than the standard place.';
	const tag = page.locator('[data-mark="neck-side"], [data-mark="far-neck-side"]');
	await expect(page.getByText(note)).toHaveCount(0);
	await controls.getByRole('tab', { name: 'Shape' }).click();
	await controls.getByRole('slider', { name: 'Neck width' }).fill('0.15');
	await expect(page.getByText(note)).toBeVisible();
	await expect(tag.filter({ hasText: '0.09 R out', visible: true })).toHaveCount(1);

	await controls.getByRole('tab', { name: 'Pose' }).click();
	await controls.getByRole('checkbox', { name: 'Lock head' }).check();
	await controls.getByRole('slider', { name: 'Turn' }).fill('40');
	await expect(tag.filter({ hasText: '0.09 R out', visible: true })).toHaveCount(1);
	await expect(tag).toHaveCount(2);

	await page.getByRole('button', { name: 'Back', exact: true }).click();
	await expect(page).toHaveURL('/head/neck/knob/');
	await expect(page.getByText(note)).toHaveCount(0);
});

test('Neck width shows with the neck, changes the neck and never the head, and stays after a reload', async ({
	page
}) => {
	test.setTimeout(90_000);
	const controls = rail(page);
	const box = controls.getByRole('checkbox', { name: 'Neck and shoulders' });
	const width = controls.getByRole('slider', { name: 'Neck width' });
	const picture = () => page.getByRole('region', { name: 'Stage' }).locator('canvas').screenshot();
	const headBuilds = () =>
		page.evaluate(
			() =>
				performance
					.getEntriesByType('measure')
					.filter(({ name }) => /^(mesh|rough|lines)\b/.test(name)).length
		);
	await page.goto('/head/');
	await stageInk(page);
	await openPart(page, 'Face');
	await expect(controls.getByRole('slider')).toHaveCount(6);
	await expect(width).toHaveCount(0);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await box.check();
	await stageInk(page);

	await openPart(page, 'Face');
	await expect(controls.getByRole('slider')).toHaveCount(7);
	const built = await headBuilds();
	const plain = await picture();
	await width.press('End');
	await expect(width).toHaveAttribute('aria-valuetext', '+15%');
	await expect.poll(() => changedPixels(page, plain)).toBeGreaterThan(100);
	expect(await headBuilds()).toBe(built);
	await controls.getByRole('button', { name: 'Reset Neck width' }).click();
	await expect.poll(() => changedPixels(page, plain)).toBe(0);

	// an order that waits behind another neck still gets the torso of its own width
	await controls.getByRole('slider', { name: 'Chin length' }).press('End');
	await expect.poll(() => changedPixels(page, plain)).toBeGreaterThan(100);
	await width.press('End');
	await controls.getByRole('button', { name: 'Reset sliders to Neutral' }).click();
	await expect.poll(() => changedPixels(page, plain), { timeout: 15_000 }).toBe(0);

	await controls.getByRole('radio', { name: 'Man', exact: true }).check();
	await expect(width).toHaveAttribute('aria-valuetext', '+6%');
	await width.press('ArrowRight');
	await page.reload();
	await stageInk(page);
	await expect(width).toHaveAttribute('aria-valuetext', '+7%');

	await controls.getByRole('tab', { name: 'Layers' }).click();
	await box.uncheck();
	await openPart(page, 'Face');
	await expect(width).toHaveCount(0);
});

// the edges of the drawing in a saved picture, as parts of its size, and how much of its lowest third is inked
async function inkIn(page: Page, png: Buffer) {
	return page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const { width, height } = image;
		const context = new OffscreenCanvas(width, height).getContext('2d')!;
		context.drawImage(image, 0, 0);
		const pixels = context.getImageData(0, 0, width, height).data;
		let [left, top, right, bottom, low] = [1, 1, 0, 0, 0];
		for (let i = 0; i < pixels.length; i += 4) {
			if (pixels[i]! >= 235) continue;
			const [x, y] = [((i / 4) % width) / width, Math.floor(i / 4 / width) / height];
			[top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
			if (y <= 2 / 3) continue;
			// the shoulders, the widest part of the figure, where no name stands
			[left, right] = [Math.min(left, x), Math.max(right, x)];
			low += 3 / (width * height);
		}
		return { left, top, right, bottom, low };
	}, png.toString('base64'));
}

// where a place in the frame of the head is on the page, with the body on the Stage
async function onFigureAt(
	canvas: Locator,
	point: Vec3,
	{ zoom = 1, shift = { right: 0, up: 0 }, bend = LINED_UP, pose = DEFAULT_POSE } = {}
) {
	const flat = { kind: 'orthographic' } as const;
	const box = (await canvas.boundingBox())!;
	const picture = framed({ head: headOf(NEUTRAL), bend }, pose, flat, box, zoom, shift);
	const [right, down] = slideOf(picture.shift, flat, box, picture.zoom);
	const [x, y] = project(point, pose, flat, box, picture.zoom);
	return [box.x + x + right, box.y + y + down] as const;
}

test('the shoulder line stands without a torso, and its card gives the angle of a turned body', async ({
	page
}) => {
	test.setTimeout(90_000);
	const controls = rail(page);
	const tab = (name: string) => controls.getByRole('tab', { name }).click();
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	await page.goto('/head/');
	await stageInk(page);
	await tab('Layers');
	await controls.getByRole('checkbox', { name: 'Neck and shoulders' }).check();
	await stageInk(page);
	const finished = await canvas.screenshot();

	await page.getByRole('button', { name: 'Start neck lesson' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page).toHaveURL('/head/neck/shoulder-line/');
	await stageInk(page);
	await expect(page.locator('[data-mark="shoulder"]')).toBeHidden();
	await expect(page.locator('[data-mark="far-shoulder"]')).toBeVisible();
	const card = controls.getByRole('region', { name: 'Highlighted line' });
	const clickLine = async (bend: Bend) => {
		const { lines } = resolveHead(NEUTRAL, bend).lessons.at(-1)!;
		const [far, near] = lines.find(({ id }) => id === 'shoulder-line')!.points!;
		await canvas.scrollIntoViewIfNeeded();
		// clear of every mark on the line
		const at = far!.map((from, i) => from + 0.15 * (near![i]! - from)) as unknown as Vec3;
		await page.mouse.click(...(await onFigureAt(canvas, at, { bend })));
		await expect(card.getByRole('heading')).toHaveText('Shoulder line');
	};
	await clickLine(LINED_UP);
	await expect(card).toContainText('Parallel to Ear-to-ear axis');
	await expect(card).not.toContainText('Not parallel now');

	const bodyBuilds = () =>
		page.evaluate(
			() =>
				performance
					.getEntriesByType('measure')
					.filter(({ name }) => /^neck (bend|rough|full)|^torso/.test(name)).length
		);
	const built = await bodyBuilds();
	await tab('Pose');
	await controls.getByRole('checkbox', { name: 'Lock head' }).check();
	await controls.getByRole('slider', { name: 'Turn' }).fill('40');
	await clickLine({ turn: 40, lean: 0, nod: 0 });
	await expect(card).toContainText('Not parallel now. Its angle 40° to Ear-to-ear axis');
	expect(await bodyBuilds()).toBe(built);

	await page.getByRole('button', { name: 'Close' }).click();
	await stageInk(page);
	await controls.getByRole('button', { name: 'Straight' }).click();
	await expect.poll(() => changedPixels(page, finished)).toBe(0);
});

test('the tube stands without a torso, which comes with the collarbones, and their lines follow a drag', async ({
	page
}) => {
	test.setTimeout(90_000);
	const controls = rail(page);
	const builds = (name: string) =>
		page.evaluate(
			(start) =>
				performance.getEntriesByType('measure').filter(({ name }) => name.startsWith(start)).length,
			name
		);
	await page.goto('/head/neck/neck-sides/');
	await stageInk(page);
	expect(await builds('neck full')).toBeGreaterThan(0);
	expect(await builds('torso')).toBe(0);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const plain = await canvas.screenshot();

	await controls.getByRole('tab', { name: 'Pose' }).click();
	await controls.getByRole('checkbox', { name: 'Lock head' }).check();
	await controls.getByRole('slider', { name: 'Turn' }).fill('40');
	await expect.poll(() => changedPixels(page, plain)).toBeGreaterThan(100);
	expect(await builds('neck bend')).toBeGreaterThan(0);
	expect(await builds('neck lines')).toBeGreaterThan(0);

	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page).toHaveURL('/head/neck/bone-gap/');
	await stageInk(page);
	expect(await builds('torso')).toBeGreaterThan(0);
	const widths = page.locator('[data-mark="eye-wide"], [data-mark="far-eye-wide"]');
	await expect(widths).toHaveCount(2);
	await expect(widths.filter({ visible: true })).toHaveCount(1);

	// back to the tube: the torso goes again
	await controls.getByRole('button', { name: 'Straight' }).click();
	await page.getByRole('button', { name: 'Back', exact: true }).click();
	await expect(page).toHaveURL('/head/neck/neck-sides/');
	await stageInk(page);
	await expect.poll(() => changedPixels(page, plain), { timeout: 15_000 }).toBe(0);
});

test('the lines of a muscle are those of the neck on the Stage when a draw-in ends', async ({
	page
}) => {
	test.setTimeout(90_000);
	const controls = rail(page);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	await page.goto('/head/neck/side-muscle-end/');
	await stageInk(page);
	await controls.getByRole('checkbox', { name: 'Lock head' }).check();
	await controls.getByRole('slider', { name: 'Turn' }).fill('40');
	await page.getByRole('button', { name: 'Replay' }).click();
	await stageInk(page);
	const ended = await canvas.screenshot();
	// another size and back draws the Stage again
	const { width, height } = page.viewportSize()!;
	await page.setViewportSize({ width: width + 40, height });
	await expect.poll(async () => (await canvas.screenshot()).equals(ended)).toBe(false);
	await page.setViewportSize({ width, height });
	await expect.poll(() => changedPixels(page, ended)).toBe(0);
});

test('the card of a point has no row for the lines that make it when none is drawn', async ({
	page
}) => {
	const card = rail(page).getByRole('region', { name: 'Highlighted point' });
	const row = card.getByText('Lines that make it');
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const pit = pitUnder(headOf(NEUTRAL).LEVELS.chin);
	for (const [step, shown] of [
		['pit', 1],
		['turn-body', 0]
	] as const) {
		await page.goto(`/head/neck/${step}/`);
		await stageInk(page);
		await page.mouse.click(...(await onFigureAt(canvas, pit)));
		await expect(card.getByRole('heading')).toHaveText('Pit, pit of the neck');
		await expect(row).toHaveCount(shown);
	}
});

test('the shade of the trapezius stays when its top edge is switched off', async ({ page }) => {
	test.setTimeout(90_000);
	const controls = rail(page);
	await page.goto('/head/neck/trapezius/');
	await stageInk(page);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const shaded = await canvas.screenshot();
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await controls
		.getByRole('checkbox', { name: /top edge of the trapezius/i })
		.first()
		.uncheck();
	await expect.poll(() => changedPixels(page, shaded)).toBeGreaterThan(20);
	expect(await changedPixels(page, shaded)).toBeLessThan(2000);
});

test('with the neck on, 100% shows and saves the whole figure, and Move view reaches a shoulder', async ({
	page
}) => {
	test.setTimeout(90_000);
	await page.goto('/head/');
	await stageInk(page);
	const alone = await savedPng(page);
	const controls = rail(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const canvas = stage.locator('canvas');
	await controls.getByRole('tab', { name: 'Layers' }).click();
	const neck = controls.getByRole('checkbox', { name: 'Neck and shoulders' });
	await neck.check();
	await stageInk(page);

	const whole = await inkIn(page, await savedPng(page));
	expect(whole.low).toBeGreaterThan((await inkIn(page, alone)).low + 0.05);
	expect(whole.left).toBeGreaterThan(0.01);
	// the room for hair leaves room for this name too
	await expect(stage.getByText('Top', { exact: true })).toBeVisible();
	expect(
		(await coveredLabels(page, (id) => id === 'tick-top')).filter((found) => /leaves/.test(found))
	).toEqual([]);
	await expect(stage.getByText('Hairline', { exact: true })).toBeVisible();
	expect(whole.right).toBeLessThan(0.99);
	expect(whole.bottom).toBeLessThan(0.99);

	const onFigure = (point: Vec3, zoom: number, shift?: Shift) =>
		onFigureAt(canvas, point, { zoom, shift });
	await canvas.scrollIntoViewIfNeeded();
	await page.mouse.click(...(await onFigure([0, 0, 1], 1)));
	const lit = controls.getByRole('region', { name: 'Highlighted point' }).getByRole('heading');
	await expect(lit).toHaveText('F, face point');

	await controls.getByRole('tab', { name: 'Pose' }).click();
	const zoom = controls.getByRole('slider', { name: 'Zoom' });
	await expect(zoom).toHaveValue('1');
	await zoom.fill('3');
	await stage.getByRole('button', { name: 'Move view' }).click();
	const savedShift = async () => {
		const saved = JSON.parse((await storedPose(page))!) as Record<'shiftRight' | 'shiftUp', number>;
		return { right: saved.shiftRight, up: saved.shiftUp };
	};
	const shoulder = [-2, -2.1, 0.3] as const;
	const box = (await canvas.boundingBox())!;
	const start = await onFigure(shoulder, 3);
	// it stands low on the left, and one press moves the picture 20 pixels
	const right = Math.round((box.x + box.width / 2 - start[0]) / 20);
	const up = Math.round((start[1] - box.y - box.height / 2) / 20);
	for (let i = 0; i < right; i++) await canvas.press('ArrowRight');
	for (let i = 0; i < up; i++) await canvas.press('ArrowUp');
	const far = await savedShift();
	const [x, y] = await onFigure(shoulder, 3, far);
	expect(Math.abs(x - box.x - box.width / 2)).toBeLessThan(box.width / 4);
	expect(Math.abs(y - box.y - box.height / 2)).toBeLessThan(box.height / 4);

	const atShoulder = await savedPng(page);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await neck.uncheck();
	await stageInk(page);
	expect((await inkIn(page, await savedPng(page))).low).toBeGreaterThan(0);
	expect(await savedShift()).toEqual(far);
	await neck.check();
	await stageInk(page);
	expect((await savedPng(page)).equals(atShoulder)).toBe(true);
	await controls.getByRole('tab', { name: 'Pose' }).click();
	await expect(zoom).toHaveValue('3');
});

test('the head turns and nods alone against the body, stops at a locked one, and all of it stays after a reload', async ({
	page
}) => {
	test.setTimeout(90_000);
	await page.goto('/head/');
	await stageInk(page);
	const controls = rail(page);
	const pose = controls.getByRole('tab', { name: 'Pose' });
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const move = controls.getByRole('radiogroup', { name: 'Drag moves' });
	const yaw = controls.getByRole('slider', { name: 'Yaw' });
	const turn = controls.getByRole('slider', { name: 'Turn' });
	const nod = controls.getByRole('slider', { name: 'Nod' });
	const lockBody = controls.getByRole('checkbox', { name: 'Lock body' });
	await expect(controls.getByRole('checkbox', { name: 'Lock head' })).toBeVisible();
	await expect(move).toHaveCount(0);
	await expect(lockBody).toHaveCount(0);
	await expect(turn).toHaveCount(0);

	await controls.getByRole('tab', { name: 'Layers' }).click();
	await controls.getByRole('checkbox', { name: 'Neck and shoulders' }).check();
	await stageInk(page);
	const builds = (names: RegExp) =>
		page.evaluate(
			(source) =>
				performance.getEntriesByType('measure').filter(({ name }) => new RegExp(source).test(name))
					.length,
			names.source
		);
	const [others, necks] = [/^(mesh|rough|lines|torso)\b/, /^neck full/];
	const built = await builds(others);
	const builtNecks = await builds(necks);
	await pose.click();
	await expect(move.getByRole('radio', { name: 'Both' })).toBeChecked();
	const lined = await canvas.screenshot();

	await move.getByRole('radio', { name: 'Head' }).check();
	await expect(turn).toHaveValue('0');
	await expect(turn).toHaveAttribute('max', '60');
	for (let i = 0; i < 4; i++) await canvas.press('ArrowRight');
	await expect(turn).toHaveValue('20');
	await expect(yaw).toHaveValue('35');
	await expect.poll(() => changedPixels(page, lined)).toBeGreaterThan(100);

	// without a lock the head pulls the body along
	for (let i = 0; i < 10; i++) await canvas.press('ArrowRight');
	await expect(turn).toHaveValue('60');
	await expect(yaw).toHaveValue('45');
	await move.getByRole('radio', { name: 'Both' }).check();
	await canvas.press('ArrowRight');
	await expect(turn).toHaveValue('60');
	await expect(yaw).toHaveValue('50');

	await lockBody.check();
	await expect(move.getByRole('radio', { name: 'Head' })).toBeChecked();
	await expect(move.getByRole('radio', { name: 'Both' })).toBeDisabled();
	await expect(move.getByRole('radio', { name: 'Body' })).toBeDisabled();
	await expect(move.getByRole('radio', { name: 'Body' })).toHaveAccessibleDescription(
		/Untick Lock body/
	);
	await expect(yaw).toBeDisabled();
	await expect(yaw).toHaveAccessibleDescription('Locked. Untick Lock body to change it.');
	const stored = async () => {
		const saved = JSON.parse((await storedPose(page))!) as Record<string, number>;
		return { yaw: saved.yaw, turn: saved.turn, nod: saved.nod };
	};
	const atLimit = await stored();
	await canvas.press('ArrowRight');
	expect(await stored()).toEqual(atLimit);
	await canvas.press('ArrowLeft');
	await expect(turn).toHaveValue('55');
	for (let i = 0; i < 10; i++) await canvas.press('ArrowDown');
	await expect(nod).toHaveValue('-23');

	// only the neck is built again, neither the head and its lines nor the torso
	await expect.poll(() => builds(necks)).toBeGreaterThan(builtNecks);
	expect(await builds(others)).toBe(built);

	// while the head is dragged the neck bends with it and a rough one follows; the full one waits for the release
	const [bends, rough] = [/^neck bend/, /^neck rough/];
	const [bentBefore, roughBefore] = [await builds(bends), await builds(rough)];
	const box = (await canvas.boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 10, y);
	await page.mouse.move(x - 60, y);
	await expect(turn).toHaveValue('35');
	await expect.poll(() => builds(bends)).toBeGreaterThan(bentBefore);
	await expect.poll(() => builds(rough)).toBeGreaterThan(roughBefore);
	// a build begun before the drag has ended by now
	const [fullBefore, roughSoFar] = [await builds(necks), await builds(rough)];
	await page.mouse.move(x - 10, y);
	await expect.poll(() => builds(rough)).toBeGreaterThan(roughSoFar);
	expect(await builds(necks)).toBe(fullBefore);
	await page.mouse.up();
	await expect(turn).toHaveValue('55');
	await expect(nod).toHaveValue('-23');
	await expect.poll(() => builds(necks)).toBeGreaterThan(fullBefore);
	expect(await builds(others)).toBe(built);

	// the body goes to its stored position and back in line, and the head stays
	const straight = controls.getByRole('button', { name: 'Straight' });
	const backToBody = controls.getByRole('button', { name: 'Back to body position' });
	await lockBody.uncheck();
	await expect(backToBody).toBeDisabled();
	await expect(backToBody).toHaveAccessibleDescription('No stored body position yet.');
	const { yaw: headYaw } = await stored();
	await controls.getByRole('button', { name: 'Store body position' }).click();
	await straight.click();
	await expect(turn).toHaveValue('0');
	expect(await stored()).toEqual({ yaw: headYaw, turn: 0, nod: 0 });

	await page.reload();
	await stageInk(page);
	await expect(turn).toHaveValue('0');
	await backToBody.click();
	await expect(turn).toHaveValue('55');
	await expect(nod).toHaveValue('-23');
	expect((await stored()).yaw).toBe(headYaw);
	await controls.getByRole('checkbox', { name: 'Lock head' }).check();
	await lockBody.check();
	for (const button of [straight, backToBody]) {
		await expect(button).toBeDisabled();
		await expect(button).toHaveAccessibleDescription(/Untick Lock body/);
	}
	await controls.getByRole('checkbox', { name: 'Lock head' }).uncheck();

	await page.reload();
	await stageInk(page);
	await expect(lockBody).toBeChecked();
	await expect(turn).toHaveValue('55');
	await expect(nod).toHaveValue('-23');

	await controls.getByRole('checkbox', { name: 'Lock head' }).check();
	await expect(turn).toBeDisabled();
	await expect(turn).toHaveAccessibleDescription(
		'Locked. Untick Lock head or Lock body to change it.'
	);
	const bothLocked = await stored();
	await canvas.press('ArrowLeft');
	expect(await stored()).toEqual(bothLocked);
	// neither part moves, so it shows the learner's own choice again
	await expect(move.getByRole('radio', { name: 'Both' })).toBeChecked();

	// the Full Lesson has no neck, and leaves the switch as it was
	const neckSwitch = controls.getByRole('checkbox', { name: 'Neck and shoulders' });
	const pit = page.locator('[data-mark="pit"]');
	await expect(pit).toHaveCount(1);
	await page.getByRole('button', { name: 'Start lesson' }).click();
	await expect(page).toHaveURL(`/head/construction/${STEPS[0]}/`);
	await page.reload();
	await stageInk(page);
	await expect(pit).toHaveCount(0);
	await expect(move).toHaveCount(0);
	await expect(lockBody).toHaveCount(0);
	expect(page.workers()).toHaveLength(1);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await expect(neckSwitch).toBeDisabled();
	await expect(neckSwitch).toHaveAccessibleDescription(/builds the head alone/);
	await page.getByRole('button', { name: 'Close' }).click();
	await stageInk(page);
	await expect(pit).toHaveCount(1);
	await neckSwitch.uncheck();
	await pose.click();
	await expect(lockBody).toHaveCount(0);
	await expect(yaw).toBeDisabled();
	expect((await stored()).yaw).toBe(bothLocked.yaw);
});

test('the Finished look hides every line in the Free view and on Outline, and stays after a reload', async ({
	page
}) => {
	test.setTimeout(90_000);
	// counts the shader programs that the Stage compiles
	await page.addInitScript(() => {
		const { prototype } = WebGL2RenderingContext;
		const link = Reflect.get(prototype, 'linkProgram');
		prototype.linkProgram = function (program) {
			performance.mark('compiled');
			link.call(this, program);
		};
	});
	const count = (name: string) =>
		page.evaluate((name) => performance.getEntriesByName(name).length, name);
	const meshes = () =>
		page.evaluate(
			() =>
				performance.getEntriesByType('measure').filter(({ name }) => /^(mesh|rough)/.test(name))
					.length
		);
	const controls = rail(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const labels = stage.locator('[data-mark]:visible');
	const layers = controls.getByRole('tab', { name: 'Layers' });
	const look = controls.getByRole('checkbox', { name: 'Finished look' });
	const hover = controls.getByRole('checkbox', { name: 'Light a line when I point at it' });
	const hint = 'Switch off Finished look to see the construction lines.';
	const line = controls.getByRole('tabpanel').getByText(hint);
	const lines = controls.getByRole('checkbox', { name: 'Centre line' });

	await page.goto('/head/');
	await stageInk(page);
	const plain = await savedPng(page);
	expect(await labels.count()).toBeGreaterThan(3);
	await layers.click();
	await expect(look).not.toBeChecked();
	await expect(controls.getByRole('radio', { name: 'Light' })).toHaveCount(0);
	await look.check();
	await expect(labels).toHaveCount(0);
	expect((await savedPng(page)).equals(plain)).toBe(false);
	await expect(line).toBeVisible();
	await expect(lines).toHaveCount(0);
	await expect(hover).toBeDisabled();
	await expect(hover).toHaveAccessibleDescription(hint);
	await expect(layers).toHaveAccessibleName('Layers changed');
	await expect(controls.getByRole('radio', { name: 'Light' })).toBeChecked();
	await controls.getByRole('radio', { name: 'Light' }).press('ArrowRight');
	await expect(controls.getByRole('radio', { name: 'Fair' })).toBeChecked();
	await controls.getByRole('radio', { name: 'Deep' }).check();
	await expect(controls.getByRole('radiogroup', { name: 'Skin tone' })).toContainText('Deep');

	// turning the head and dragging a Shape slider change values of the skin and compile nothing
	await controls.getByRole('tab', { name: 'Shape' }).click();
	await openPart(page, 'Eyes');
	await controls.getByRole('checkbox', { name: 'Look at the viewer' }).check();
	await stageInk(page);
	const [compiled, built] = [await count('compiled'), await meshes()];
	for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowRight'])
		await stage.locator('canvas').press(key);
	expect(await meshes()).toBe(built);
	await openPart(page, 'Mouth');
	const wide = controls.getByRole('slider', { name: 'Mouth width' });
	for (const width of ['0.05', '0.1', '0.15']) await wide.fill(width);
	await expect.poll(meshes).toBeGreaterThan(built);
	await stageInk(page);
	expect(await count('compiled')).toBe(compiled);
	await controls.getByRole('button', { name: 'Reset Mouth width' }).click();
	await layers.click();

	await controls.getByRole('checkbox', { name: 'Neck and shoulders' }).check();
	await stageInk(page);
	await expect(labels).toHaveCount(0);
	await page.reload();
	await stageInk(page);
	await expect(look).toBeChecked();
	await expect(controls.getByRole('radio', { name: 'Deep' })).toBeChecked();
	await expect(controls.getByRole('checkbox', { name: 'Neck and shoulders' })).toBeChecked();
	await controls.getByRole('button', { name: 'Reset Neck' }).click();

	await page.goto('/head/simple/mouth/');
	await stageInk(page);
	await expect(look).toBeDisabled();
	await expect(look).toBeChecked();
	await expect(look).toHaveAccessibleDescription(
		'The Finished look hides every line, and this Step needs them. Use it in the Free view or on the Step Outline.'
	);
	await expect(controls.getByRole('button', { name: 'Reset Look' })).toHaveCount(0);
	await expect(layers).toHaveAccessibleName('Layers');
	await expect(line).toHaveCount(0);
	expect(await labels.count()).toBeGreaterThan(0);

	for (const lesson of ['simple', 'construction', 'neck']) {
		await page.goto(`/head/${lesson}/outline/`);
		await stageInk(page);
		await expect(labels).toHaveCount(0);
		await expect(line).toBeVisible();
		await expect(stage.getByRole('button', { name: 'Replay' })).toHaveCount(0);
	}
	const dressed = await stage.locator('canvas').screenshot();
	await controls.getByRole('button', { name: 'Reset Look' }).click();
	await expect(line).toHaveCount(0);
	expect(await changedPixels(page, dressed)).toBeGreaterThan(1000);
	await expect(stage.getByRole('button', { name: 'Replay' })).toBeVisible();
	await page.goto('/head/neck/turn-body/');
	await expect(look).toBeDisabled();
});

test('the Finished look grows hair in a worker of its own, keeps each style, and stays after a reload', async ({
	page
}) => {
	test.setTimeout(60_000);
	const controls = rail(page);
	const loaded: string[] = [];
	page.on('request', (request) => void loaded.push(request.url()));
	const hairLoaded = () => loaded.filter((url) => /hair\.worker/.test(url)).length;
	const builds = (name: string) =>
		page.evaluate((name) => performance.getEntriesByName(name, 'measure').length, name);
	const hairstyle = controls.getByRole('combobox', { name: 'Hairstyle' });
	const picture = async () => {
		await stageInk(page);
		return savedPng(page);
	};

	await page.goto('/head/');
	await stageInk(page);
	expect(hairLoaded()).toBe(0);
	expect(await builds('brow hairs and lashes')).toBe(0);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await controls.getByRole('checkbox', { name: 'Finished look' }).check();
	const bald = await picture();
	expect(hairLoaded()).toBe(1);
	expect(await builds('brow hairs and lashes')).toBe(1);
	expect(await builds('hair')).toBe(0);
	await expect(hairstyle).toHaveValue('none');
	const colours = controls.getByRole('radiogroup', { name: 'Hair colour' });
	await expect(colours.getByRole('radio', { name: 'Brown', exact: true })).toBeChecked();

	await hairstyle.selectOption('Cropped');
	const cropped = await picture();
	expect(cropped.equals(bald)).toBe(false);
	await hairstyle.selectOption('Long');
	const long = await picture();
	expect(long.equals(cropped)).toBe(false);
	await controls.getByRole('radio', { name: 'Grey' }).check();
	expect((await picture()).equals(long)).toBe(false);
	await hairstyle.selectOption('None');
	await hairstyle.selectOption('Cropped');
	await stageInk(page);
	expect(await builds('hair')).toBe(2);

	// with the neck on, the hair follows the head against the body, and the whole figure turns without new hair
	await hairstyle.selectOption('Long');
	await stageInk(page);
	const alone = await builds('hair');
	await controls.getByRole('checkbox', { name: 'Neck and shoulders' }).check();
	await stageInk(page);
	expect(await builds('hair')).toBe(alone + 1);
	await controls.getByRole('tab', { name: 'Pose' }).click();
	await controls.getByRole('slider', { name: 'Yaw' }).fill('90');
	await stageInk(page);
	expect(await builds('hair')).toBe(alone + 1);
	await controls
		.getByRole('radiogroup', { name: 'Drag moves' })
		.getByRole('radio', { name: 'Head' })
		.check();
	await controls.getByRole('slider', { name: 'Turn' }).fill('40');
	await expect.poll(() => builds('hair')).toBeGreaterThan(alone + 1);
	await stageInk(page);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await controls.getByRole('checkbox', { name: 'Neck and shoulders' }).uncheck();
	await hairstyle.selectOption('Cropped');
	await stageInk(page);

	// the hair follows the ears, and the brow hairs and the lashes do not
	await controls.getByRole('tab', { name: 'Shape' }).click();
	await openPart(page, 'Ears');
	await controls.getByRole('slider', { name: 'Ears stand out' }).fill('0.5');
	await expect.poll(() => builds('hair')).toBeGreaterThan(2);
	await stageInk(page);
	expect(await builds('brow hairs and lashes')).toBe(1);

	await page.reload();
	await stageInk(page);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await expect(hairstyle).toHaveValue('cropped');
	await expect(controls.getByRole('radio', { name: 'Grey' })).toBeChecked();
	expect(await builds('hair')).toBe(1);
	await controls.getByRole('button', { name: 'Reset Hairstyle' }).click();
	await expect(hairstyle).toHaveValue('none');
});

test('the Finished look waits for a form that has a mouth and eyes', async ({ page }) => {
	// holds the orders to the mesh worker while the test looks at the form of the Step before
	await page.addInitScript((key) => {
		localStorage.setItem(
			key,
			JSON.stringify({ stored: null, chords: 'wrap', box: false, layers: {}, look: true })
		);
		const w = window as unknown as { held?: (() => void)[] };
		const post = Reflect.get(Worker.prototype, 'postMessage') as (
			this: Worker,
			message: unknown
		) => void;
		Worker.prototype.postMessage = function (message: unknown) {
			const send = () => post.call(this, message);
			if (w.held) w.held.push(send);
			else send();
		};
	}, HEAD_SETTINGS);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	// the grey form is a little blue, the skin is not
	const skin = async () => {
		const png = (await canvas.screenshot()).toString('base64');
		return page.evaluate(async (data) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
			context.drawImage(image, 0, 0);
			const pixels = context.getImageData(0, 0, image.width, image.height).data;
			let count = 0;
			for (let i = 0; i < pixels.length; i += 4) if (pixels[i]! - pixels[i + 2]! > 25) count++;
			return count;
		}, png);
	};
	await page.goto('/head/simple/jaw/');
	await stageInk(page);
	await page.evaluate(() => void Object.assign(window, { held: [] }));
	await rail(page).getByRole('button', { name: 'Close' }).click();
	await expect(page).toHaveURL('/head/');
	await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
	expect(await skin()).toBeLessThan(100);
	await page.evaluate(() => {
		const w = window as unknown as { held?: (() => void)[] };
		const held = w.held!;
		delete w.held;
		for (const send of held) send();
	});
	await expect.poll(skin).toBeGreaterThan(5000);
});

test('the Finished look clears a kept highlight, lights nothing, and gives the lines back as they were', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	const controls = rail(page);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const look = controls.getByRole('checkbox', { name: 'Finished look' });
	const card = controls.getByRole('region', { name: /^Highlighted/ });
	await controls.getByRole('tab', { name: 'Layers' }).click();
	await controls.getByRole('checkbox', { name: 'Box round the head' }).check();
	await controls.getByRole('radio', { name: 'Straight' }).check();
	await page.evaluate(() => document.fonts.ready);
	const before = await canvas.screenshot();
	const clickLine = async () => {
		await canvas.scrollIntoViewIfNeeded();
		await page.mouse.click(...(await onStage(page, [Math.SQRT1_2, 0, Math.SQRT1_2])));
	};
	await clickLine();
	await expect(card).toBeVisible();
	await look.check();
	await expect(card).toHaveCount(0);
	expect(await changedPixels(page, before)).toBeGreaterThan(1000);
	await clickLine();
	await expect(card).toHaveCount(0);

	await look.uncheck();
	await expect(card).toHaveCount(0);
	await expect(controls.getByRole('checkbox', { name: 'Box round the head' })).toBeChecked();
	await expect(controls.getByRole('radio', { name: 'Straight' })).toBeChecked();
	expect(await changedPixels(page, before)).toBe(0);
});

test('Box and Face chords each show a dot on the Layers tab and reset', async ({ page }) => {
	await page.goto('/head/');
	await stageInk(page);
	const controls = rail(page);
	const tab = controls.getByRole('tab', { name: 'Layers' });
	await tab.click();
	const box = controls.getByRole('checkbox', { name: 'Box round the head' });
	await box.check();
	await expect(tab).toHaveAccessibleName('Layers changed');
	await controls.getByRole('button', { name: 'Reset Box' }).click();
	await expect(box).not.toBeChecked();
	await expect(tab).toHaveAccessibleName('Layers');

	await controls.getByRole('radio', { name: 'Straight' }).check();
	await expect(tab).toHaveAccessibleName('Layers changed');
	await controls.getByRole('button', { name: 'Reset Face chords' }).click();
	await expect(controls.getByRole('radio', { name: 'Wrap' })).toBeChecked();
	await expect(tab).toHaveAccessibleName('Layers');
});

const saveButton = (page: Page) => rail(page).getByRole('button', { name: /^(Save|Saving…)$/ });

async function savedPng(page: Page) {
	const waiting = page.waitForEvent('download');
	await saveButton(page).click();
	await rail(page).getByRole('menuitem', { name: 'PNG' }).click();
	const download = await waiting;
	expect(download.suggestedFilename()).toBe('head.png');
	return readFileSync(await download.path());
}

test('Save PNG downloads the drawing', async ({ page }) => {
	await page.goto('/head/');
	await stageInk(page);
	const png = (await savedPng(page)).toString('base64');
	const [corner, inked] = await page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
		context.drawImage(image, 0, 0);
		const pixels = context.getImageData(0, 0, image.width, image.height).data;
		let dark = 0;
		for (let i = 0; i < pixels.length; i += 4) if (pixels[i]! < 235) dark++;
		return [[...pixels.slice(0, 4)], dark / (pixels.length / 4)] as const;
	}, png);
	expect(corner).toEqual([255, 255, 255, 255]);
	expect(inked).toBeGreaterThan(0.05);
});

test('the Save menu works with the keyboard, says that it is saving, and says when a save failed', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	const save = saveButton(page);
	const entry = rail(page).getByRole('menuitem', { name: 'PNG' });
	const alert = rail(page).getByRole('alert');
	await save.press('Enter');
	await expect(entry).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(entry).toHaveCount(0);
	await expect(save).toBeFocused();

	// the browser makes the PNG only when the test says so
	await page.evaluate(() => {
		const real = window.createImageBitmap.bind(window);
		window.createImageBitmap = (sheet: ImageBitmapSource) =>
			new Promise((done, fail) =>
				Object.assign(window, {
					finish: (works: boolean) =>
						works ? real(sheet).then(done, fail) : fail(new Error('no picture'))
				})
			);
	});
	const finish = (works: boolean) =>
		page.evaluate(
			(works) => (window as unknown as { finish: (works: boolean) => void }).finish(works),
			works
		);
	await save.press('Enter');
	await entry.press('Enter');
	await expect(save).toHaveText('Saving…');
	await expect(save).toBeDisabled();
	await finish(false);
	await expect(alert).toHaveText('The file could not be saved.');
	await expect(save).toBeEnabled();
	await expect(save).toBeFocused();

	const waiting = page.waitForEvent('download');
	await save.press('Enter');
	await entry.press('Enter');
	await expect(alert).toHaveCount(0);
	await finish(true);
	await waiting;
	await expect(save).toHaveAccessibleName('Save');

	await page
		.getByRole('region', { name: 'Stage' })
		.locator('canvas')
		.evaluate((el: HTMLCanvasElement) =>
			el.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext()
		);
	await save.click();
	await entry.click();
	await expect(alert).toHaveText(
		'The file could not be saved. The graphics card stopped drawing. Reload the page and save again.'
	);
	await expect(save).toBeEnabled();
});

test('Save waits for the neck and for the hair', async ({ page }) => {
	await page.goto('/head/');
	await stageInk(page);
	await rail(page).getByRole('tab', { name: 'Layers' }).click();
	for (const name of ['Neck and shoulders', 'Finished look']) {
		await expect(saveButton(page)).toBeEnabled();
		await rail(page).getByRole('checkbox', { name }).check();
		await expect(saveButton(page)).toBeDisabled();
		await stageInk(page);
	}
	await expect(saveButton(page)).toBeEnabled();
});

test('Save waits for the full neck of the pose after a key and after a short drag', async ({
	page
}) => {
	test.setTimeout(60_000);
	await page.goto('/head/');
	await stageInk(page);
	await rail(page).getByRole('tab', { name: 'Layers' }).click();
	await rail(page).getByRole('checkbox', { name: 'Neck and shoulders' }).check();
	await stageInk(page);
	await rail(page).getByRole('tab', { name: 'Pose' }).click();
	const turn = rail(page).getByRole('slider', { name: 'Turn', exact: true });
	// how many full necks were built when Save came back
	const fullNecks = () =>
		page.evaluate(() => performance.getEntriesByName('neck full', 'measure').length);
	const backWithAFullNeck = async (change: () => Promise<void>) => {
		const before = await fullNecks();
		await change();
		await expect(saveButton(page)).toBeDisabled();
		await expect(saveButton(page)).toBeEnabled({ timeout: 15_000 });
		expect(await fullNecks()).toBeGreaterThan(before);
	};
	await backWithAFullNeck(() => turn.press('ArrowRight'));
	await turn.scrollIntoViewIfNeeded();
	const box = (await turn.boundingBox())!;
	await backWithAFullNeck(async () => {
		await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2);
		await page.mouse.up();
	});
});

test('Save comes back when the neck cannot be built', async ({ page }) => {
	await page.route(/neck\.worker/, (route) => route.abort());
	await page.goto('/head/');
	await stageInk(page);
	await rail(page).getByRole('tab', { name: 'Layers' }).click();
	const failed = page.waitForEvent('console', (message) => message.text().startsWith('neck:'));
	await rail(page).getByRole('checkbox', { name: 'Neck and shoulders' }).check();
	await failed;
	await expect(saveButton(page)).toBeEnabled();
});

test('Save PNG saves the picture where the learner moved it', async ({ page }) => {
	await page.goto('/head/');
	await stageInk(page);
	const middle = await savedPng(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	await stage.getByRole('button', { name: 'Move view' }).click();
	await stage.locator('canvas').press('ArrowRight');
	expect((await savedPng(page)).equals(middle)).toBe(false);
	await stage.locator('canvas').press('ArrowLeft');
	expect((await savedPng(page)).equals(middle)).toBe(true);
});

test('the cone of vision waits for a lens, lets a drag through, stays after a reload and is in the saved PNG', async ({
	page
}) => {
	const box = rail(page).getByRole('checkbox', { name: 'Cone of vision' });
	const stage = page.getByRole('region', { name: 'Stage' });
	const cone = stage.getByRole('group', { name: 'Cone of vision' });
	const yaw = rail(page).getByRole('slider', { name: 'Yaw' });
	await page.goto('/head/');
	await stageInk(page);
	await expect(box).toBeDisabled();
	await expect(box).toHaveAccessibleDescription(
		'The Flat view has no cone: the eye is endlessly far away.'
	);
	await rail(page).getByRole('button', { name: 'Strong' }).click();
	await rail(page).getByRole('slider', { name: 'Zoom' }).fill('0.6');
	await box.check();
	await expect(box).toHaveAccessibleDescription(/^Solid circle: 60°\. Dashed circle: 90°\./);
	for (const name of ['60°', '90°']) await expect(cone.getByText(name)).toBeVisible();

	const before = Number(await yaw.inputValue());
	await stage.scrollIntoViewIfNeeded();
	const circle = () =>
		cone
			.locator('circle')
			.first()
			.evaluate((el) => ['cx', 'cy', 'r'].map((name) => Number(el.getAttribute(name))));
	const still = await circle();
	const { x, y } = (await cone.getByText('60°').boundingBox())!;
	await page.mouse.move(x + 4, y + 4);
	await page.mouse.down();
	await page.mouse.move(x + 24, y + 4, { steps: 2 });
	await page.mouse.move(x + 64, y + 4, { steps: 4 });
	await page.mouse.up();
	expect(Number(await yaw.inputValue())).toBeGreaterThan(before);
	expect(await circle()).toEqual(still);

	await rail(page).getByRole('tab', { name: 'Layers' }).click();
	const neck = rail(page).getByRole('checkbox', { name: 'Neck and shoulders' });
	await neck.check();
	await expect.poll(async () => (await circle())[2]! / still[2]!).toBeLessThan(0.73);
	await neck.uncheck();
	await expect.poll(circle).toEqual(still);
	await rail(page).getByRole('tab', { name: 'Pose' }).click();

	await page.reload();
	await stageInk(page);
	await expect(box).toBeChecked();
	await expect(cone.getByText('60°')).toBeVisible();
	const withCone = await savedPng(page);
	await rail(page).getByRole('button', { name: 'Reset Cone' }).click();
	await expect(cone).toHaveCount(0);
	expect((await savedPng(page)).equals(withCone)).toBe(false);
});

test('the cone of vision is in the Lens drawer, with its sentences, and in Compare lenses', async ({
	page
}) => {
	const box = rail(page).getByRole('checkbox', { name: 'Cone of vision' });
	const zoom = rail(page).getByRole('slider', { name: 'Zoom' });
	const sentence = drawer(page).getByRole('status');
	const withCone = { name: /with the cone of vision at 60° and 90°$/ };
	await page.goto('/head/');
	await stageInk(page);
	const height = (await drawer(page).boundingBox())!.height;
	await rail(page).getByRole('button', { name: 'Strong' }).click();
	await zoom.fill('3');
	await expect(drawer(page).getByRole('img', withCone)).toHaveCount(0);
	await expect(sentence).toBeEmpty();

	await box.check();
	await expect(drawer(page).getByRole('img', withCone)).toBeVisible();
	await expect(sentence).toHaveText(
		'The whole picture lies inside the 60° cone. Zoom out or use a stronger lens to see its edge.'
	);
	expect((await drawer(page).boundingBox())!.height).toBe(height);
	await zoom.fill('1.35');
	await expect(sentence).toHaveText('The 90° circle lies outside the picture.');
	expect((await drawer(page).boundingBox())!.height).toBe(height);
	await zoom.fill('0.6');
	await expect(sentence).toBeEmpty();
	expect((await drawer(page).boundingBox())!.height).toBe(height);

	await page.getByRole('button', { name: 'Compare lenses' }).click();
	const panel = page.getByRole('dialog', { name: 'Compare lenses' });
	await expect(panel.getByRole('img')).toHaveCount(3);
	await expect(panel.getByRole('img', withCone)).toHaveCount(2);
	await panel.getByRole('button', { name: 'Flat' }).click();
	await expect(drawer(page).getByRole('img', withCone)).toHaveCount(0);
	await expect(sentence).toBeEmpty();
});

test("Save PNG saves the head with the learner's shape", async ({ page }) => {
	await page.goto('/head/');
	await stageInk(page);
	const neutral = await savedPng(page);
	expect((await savedPng(page)).equals(neutral)).toBe(true);
	await openPart(page, 'Face');
	await rail(page).getByRole('radio', { name: 'Man', exact: true }).check();
	await expect
		.poll(async () => (await savedPng(page)).equals(neutral), { timeout: 15_000 })
		.toBe(false);
	await rail(page).getByRole('radio', { name: 'Neutral' }).check();
	await expect
		.poll(async () => (await savedPng(page)).equals(neutral), { timeout: 15_000 })
		.toBe(true);
});

test('the Stage keeps one size in the Free view and in every Step', async ({ page }) => {
	test.setTimeout(WALK_MS);
	await page.goto('/head/');
	await stageInk(page);
	const size = async () => {
		const box = (await page.getByRole('region', { name: 'Stage' }).boundingBox())!;
		return [box.width, box.height];
	};
	const free = await size();
	await page.getByRole('button', { name: 'Start lesson' }).click();
	for (const slug of STEPS) {
		if (slug !== STEPS[0]) await page.getByRole('button', { name: 'Next' }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
		expect(await size(), slug).toEqual(free);
	}
});

test("the notes show on their Steps only and the lens note's buttons change the lens in the Pose tab", async ({
	page
}) => {
	test.setTimeout(WALK_MS);
	const note = page.getByRole('complementary', { name: 'Lens note' });
	const proportions = page.getByRole('complementary', { name: 'Proportion note' });
	const lens = rail(page).getByRole('slider', { name: 'Lens' });
	const pressed = rail(page).getByRole('button', { pressed: true });

	await page.goto('/head/');
	await stageInk(page);
	await expect(note).toHaveCount(0);
	await expect(proportions).toHaveCount(0);
	await page.getByRole('button', { name: 'Start lesson' }).click();
	for (const slug of STEPS) {
		if (slug !== STEPS[0]) await page.getByRole('button', { name: 'Next' }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
		const has = ['brow-line', 'ear-to-ear-axis', 'centre-line'].includes(slug);
		await expect(note, slug).toHaveCount(has ? 1 : 0);
		const sets = ['slice-centre', ...STEPS.slice(STEPS.indexOf('levels'))];
		await expect(proportions, slug).toHaveCount(sets.includes(slug) ? 1 : 0);
	}

	await expect(proportions).toContainText('not hard rules');

	for (const slug of STEPS.slice(STEPS.indexOf('ear-to-ear-axis'), -1).reverse()) {
		await page.getByRole('button', { name: 'Back', exact: true }).click();
		await expect(page).toHaveURL(`/head/construction/${slug}/`);
	}
	await expect(note).toContainText('the middle you measure on paper is exactly M');
	await expect(note).not.toContainText('Careful');
	await note.getByRole('button', { name: 'Strong' }).click();
	await expect(lens).toHaveValue('50');
	await expect(pressed).toHaveText('Strong');
	await expect(note).toContainText('Careful: the lens tricks your eye');
	await note.getByRole('button', { name: 'Mild' }).click();
	await expect(lens).toHaveValue('28');
	await note.getByRole('button', { name: 'Switch to flat view' }).click();
	await expect(lens).toHaveValue('0');
	await expect(note.getByRole('button', { name: 'Flat' })).toBeFocused();
	await expect(note).not.toContainText('Careful');
});

const drawer = (page: Page) => page.getByRole('complementary', { name: 'Where the eye is' });

test('the lens drawer moves the eye with the lens and keeps one size', async ({ page }) => {
	await page.goto('/head/');
	await stageInk(page);
	const lens = rail(page).getByRole('slider', { name: 'Lens' });
	await expect(drawer(page)).toContainText('Flat: side view');
	await expect(drawer(page)).toContainText('eye endlessly far away');
	const height = (await drawer(page).boundingBox())!.height;

	for (const [fov, title, distance] of [
		['28', 'Mild: side view', '5.6 R'],
		['50', 'Strong: side view', '3.2 R'],
		['60', 'Lens 60°: side view', '2.7 R'],
		['35', 'Lens 35°: side view', '4.5 R'],
		['5', 'Lens 5°: side view', '30.9 R']
	] as const) {
		await lens.fill(fov);
		await expect(drawer(page)).toContainText(title);
		await expect(drawer(page).getByRole('img')).toHaveAccessibleName(
			`Side view: the eye is ${distance} from the middle of the ball`
		);
		expect((await drawer(page).boundingBox())!.height, title).toBe(height);
	}
	await page.reload();
	await expect(drawer(page).getByRole('img')).toHaveAccessibleName(/30\.9 R/);
});

test('the lens drawer hides, stays hidden while the head turns and reopens on a lens change', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	const compare = page.getByRole('button', { name: 'Compare lenses' });
	const hide = page.getByRole('button', { name: 'Hide the lens drawing' });
	const show = page.getByRole('button', { name: 'Show the lens drawing' });

	const place = await hide.boundingBox();
	await hide.click();
	await expect(compare).toBeHidden();
	expect((await show.boundingBox())!.x).toBe(place!.x);
	expect((await show.boundingBox())!.width).toBe(place!.width);
	await rail(page).getByRole('slider', { name: 'Yaw' }).fill('-50');
	await page.getByRole('button', { name: 'Start lesson' }).click();
	await expect(page).toHaveURL(`/head/construction/${STEPS[0]}/`);
	await expect(compare).toBeHidden();

	await rail(page).getByRole('button', { name: 'Strong' }).click();
	await expect(compare).toBeVisible();
	await hide.click();
	await show.click();
	await expect(compare).toBeVisible();
});

test('Compare lenses shows the three lenses, sets the one pressed and gives the focus back', async ({
	page
}) => {
	await page.goto('/head/construction/ear-to-ear-axis/');
	await stageInk(page);
	const compare = page.getByRole('button', { name: 'Compare lenses' });
	const panel = page.getByRole('dialog', { name: 'Compare lenses' });

	await compare.click();
	await expect(panel).toBeFocused();
	await expect(panel.getByRole('img')).toHaveCount(3);
	await expect(panel.getByRole('button', { pressed: true })).toHaveText('Flat');
	await page.keyboard.press('Escape');
	await expect(panel).toHaveCount(0);
	await expect(compare).toBeFocused();

	await compare.click();
	await rail(page).getByRole('slider', { name: 'Yaw' }).focus();
	await page.keyboard.press('Escape');
	await expect(panel).toHaveCount(0);

	await compare.click();
	await panel.getByRole('button', { name: 'Strong' }).click();
	await expect(panel).toHaveCount(0);
	await expect(compare).toBeFocused();
	await expect(rail(page).getByRole('slider', { name: 'Lens' })).toHaveValue('50');
	await expect(drawer(page)).toContainText('Strong: side view');
});

const DEFAULT_POSE = { yaw: 35, up: -12, roll: 0 };

async function onStage(page: Page, point: Vec3, fov = 0, zoom = 1) {
	const box = (await page.getByRole('region', { name: 'Stage' }).locator('canvas').boundingBox())!;
	const [x, y] = project(
		point,
		DEFAULT_POSE,
		fov ? { kind: 'perspective', fov } : { kind: 'orthographic' },
		box,
		zoom
	);
	return [box.x + x, box.y + y] as const;
}

const hoverSwitch = (page: Page) =>
	rail(page).getByRole('checkbox', { name: 'Light a line when I point at it' });

test('hover lights nothing until the learner switches it on; a click always does', async ({
	page
}) => {
	await page.goto('/head/construction/ear-to-ear-axis/');
	await stageInk(page);
	const card = rail(page).getByRole('region', { name: 'Highlighted line' });
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const chord = [-0.6, 0, 0.5] as const;
	await expect(hoverSwitch(page)).not.toBeChecked();
	await expect(hoverSwitch(page)).toHaveAccessibleDescription(/Switch it on/);

	await page.mouse.move(...(await onStage(page, chord)));
	await expect(canvas).toHaveCSS('cursor', 'grab');
	await expect(card).toHaveCount(0);
	await page.mouse.click(...(await onStage(page, chord)));
	await expect(card.getByRole('heading')).toHaveText('Chord');
	await page.mouse.click(...(await onStage(page, [0, -1.25, 0])));
	await expect(card).toHaveCount(0);

	await hoverSwitch(page).check();
	await page.reload();
	await stageInk(page);
	await expect(hoverSwitch(page)).toBeChecked();
	await canvas.scrollIntoViewIfNeeded();
	await page.mouse.move(...(await onStage(page, chord)));
	await expect(card.getByRole('heading')).toHaveText('Chord');
	await expect(canvas).toHaveCSS('cursor', 'pointer');
});

test('the wheel zooms on the canvas only, and the middle button moves the picture while it is held', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const moveView = stage.getByRole('button', { name: 'Move view' });
	const controls = rail(page);
	const zoom = controls.getByRole('slider', { name: 'Zoom' });
	const yaw = controls.getByRole('slider', { name: 'Yaw' });
	await stage.scrollIntoViewIfNeeded();
	const box = (await stage.locator('canvas').boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];

	await page.mouse.move(x, y);
	await page.mouse.wheel(0, -400);
	await expect(zoom).toHaveValue('1.5');
	await page.mouse.wheel(0, 400);
	await expect(zoom).toHaveValue('1');
	await page.mouse.wheel(0, -5000);
	await expect(zoom).toHaveValue('3');

	await moveView.hover();
	await page.mouse.wheel(0, 100);
	await controls.getByRole('heading', { name: 'Head', exact: true }).hover();
	await page.mouse.wheel(0, 100);
	await expect(zoom).toHaveValue('3');

	await stage.scrollIntoViewIfNeeded();
	const now = (await stage.locator('canvas').boundingBox())!;
	const [left, top] = [now.x + now.width / 2, now.y + now.height / 2];
	await page.mouse.move(left, top);
	await page.mouse.down({ button: 'middle' });
	await expect(moveView).toHaveAttribute('aria-pressed', 'true');
	await page.mouse.move(left + 60, top + 20, { steps: 4 });
	await page.mouse.up({ button: 'middle' });
	await expect(moveView).toHaveAttribute('aria-pressed', 'false');
	await expect(stage.getByRole('button', { name: 'Centre' })).toBeVisible();
	await expect(yaw).toHaveValue('35');
});

test('Move view moves the zoomed picture, not the head; a moved line still lights, and Reset view brings all back', async ({
	page
}) => {
	await page.goto('/head/construction/ear-to-ear-axis/');
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const canvas = stage.locator('canvas');
	const moveView = stage.getByRole('button', { name: 'Move view' });
	const controls = rail(page);
	const yaw = controls.getByRole('slider', { name: 'Yaw' });
	const lit = controls.getByRole('region', { name: 'Highlighted line' }).getByRole('heading');
	const placeOf = async (text: string) => {
		const { x, y } = (await stage.getByText(text, { exact: true }).boundingBox())!;
		return [x, y] as const;
	};
	const labels = async () => [
		await placeOf('F'),
		await placeOf('M'),
		await placeOf('vanishing point')
	];
	const drag = async (right: number, down: number) => {
		const box = (await canvas.boundingBox())!;
		const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x + right, y + down, { steps: 4 });
		await page.mouse.up();
	};

	await controls.getByRole('button', { name: 'Strong' }).click();
	await controls.getByRole('slider', { name: 'Zoom' }).fill('2');
	await expect(moveView).toHaveAttribute('aria-pressed', 'false');
	await moveView.click();
	await expect(moveView).toHaveAttribute('aria-pressed', 'true');
	await stage.scrollIntoViewIfNeeded();

	const chord = [-0.6, 0, 0.5] as const;
	const [x, y] = await onStage(page, chord, 50, 2);
	await page.mouse.click(x, y);
	await expect(lit).toHaveText('Chord');
	const before = await labels();
	await drag(70, 40);
	const after = await labels();
	for (const [i, [left, top]] of before.entries()) {
		expect(after[i]![0] - left).toBeCloseTo(70, 0);
		expect(after[i]![1] - top).toBeCloseTo(40, 0);
	}
	await expect(yaw).toHaveValue('35');
	await expect(controls.getByRole('slider', { name: 'Zoom' })).toHaveValue('2');

	const box = (await canvas.boundingBox())!;
	await page.mouse.click(box.x + 6, box.y + box.height - 6);
	await expect(lit).toHaveCount(0);
	await page.mouse.click(x + 70, y + 40);
	await expect(lit).toHaveText('Chord');

	await canvas.press('ArrowLeft');
	expect((await placeOf('F'))[0] - after[0]![0]).toBeCloseTo(-20, 0);
	await expect(yaw).toHaveValue('35');

	const centre = stage.getByRole('button', { name: 'Centre' });
	await centre.click();
	await expect(centre).toHaveCount(0);
	await expect(canvas).toBeFocused();
	expect((await placeOf('F'))[0]).toBeCloseTo(before[0]![0], 0);
	expect((await placeOf('F'))[1]).toBeCloseTo(before[0]![1], 0);
	await expect(controls.getByRole('slider', { name: 'Zoom' })).toHaveValue('2');
	await expect(yaw).toHaveValue('35');
	await canvas.press('ArrowLeft');

	await moveView.click();
	await drag(30, 0);
	await expect(yaw).not.toHaveValue('35');
	await controls.getByRole('button', { name: 'Reset view' }).click();
	const [fx, fy] = await onStage(page, [0, 0, 1]);
	const [left, top] = await placeOf('F');
	expect(Math.hypot(left - fx, top - fy)).toBeLessThan(40);
	await expect(yaw).toHaveValue('35');
	await expect(controls.getByRole('button', { name: 'Reset view' })).toBeDisabled();
});

for (const [where, step, slider, name] of [
	['proportion line', 'levels', 'Chin length', 'Chin'],
	['head', 'jaw-near-side', 'Jaw width', 'Jaw corner']
] as const)
	test(`the label of a Standard mark on the ${where} goes when its mark leaves the Stage, and comes back with it`, async ({
		page
	}) => {
		await page.goto(`/head/construction/${step}/`);
		await stageInk(page);
		const stage = page.getByRole('region', { name: 'Stage' });
		const label = stage
			.locator('[data-mark]')
			.filter({ hasText: new RegExp(`^${name}: `), visible: true });
		const isWhole = async () => {
			await expect(label).toHaveCount(1);
			const id = await label.getAttribute('data-mark');
			const found = await coveredLabels(page, (each) => each === id);
			expect(found.filter((each) => each.includes('leaves'))).toEqual([]);
		};
		const drag = async (right: number, down: number) => {
			const box = (await stage.locator('canvas').boundingBox())!;
			const [x, y] = [box.x + box.width / 2, box.y + box.height / 3];
			await page.mouse.move(x, y);
			await page.mouse.down();
			await page.mouse.move(x + right * box.width, y + down * box.height, { steps: 4 });
			await page.mouse.up();
		};
		await openPart(page, 'Face');
		await rail(page).getByRole('slider', { name: slider }).press('End');
		await isWhole();

		await rail(page).getByRole('tab', { name: 'Pose' }).click();
		const zoom = rail(page).getByRole('slider', { name: 'Zoom' });
		await zoom.fill('3');
		await stage.getByRole('button', { name: 'Move view' }).click();
		await stage.scrollIntoViewIfNeeded();
		await drag(0, 0.6);
		await expect(label).toHaveCount(0);
		await stage.getByRole('button', { name: 'Centre' }).click();
		await zoom.fill('1');
		await isWhole();
	});

test('one finger moves the picture while Move view is on, and a second one does not disturb it', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	await stage.getByRole('button', { name: 'Move view' }).click();
	await stage.scrollIntoViewIfNeeded();
	const label = stage.getByText('F', { exact: true });
	const before = (await label.boundingBox())!;
	const box = (await stage.boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	const touch = await page.context().newCDPSession(page);
	const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at: { x: number; y: number }[]) =>
		touch.send('Input.dispatchTouchEvent', { type, touchPoints: at });
	await send('touchStart', [{ x, y }]);
	await send('touchMove', [{ x: x - 30, y: y + 15 }]);
	const second = { x: x + 80, y: y + 60 };
	await send('touchStart', [{ x: x - 30, y: y + 15 }, second]);
	await send('touchMove', [
		{ x: x - 60, y: y + 30 },
		{ ...second, x: x + 90 }
	]);
	await send('touchEnd', []);
	await expect.poll(async () => Math.round((await label.boundingBox())!.x - before.x)).toBe(-60);
	expect((await label.boundingBox())!.y - before.y).toBeCloseTo(30, 0);
	await expect(rail(page).getByRole('slider', { name: 'Yaw' })).toHaveValue('35');
});

test('a click on R names its parallels on the paper', async ({ page }) => {
	await page.goto('/head/construction/slice-long-axis/');
	await stageInk(page);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	await canvas.scrollIntoViewIfNeeded();
	const box = (await canvas.boundingBox())!;
	const [from, to] = paperLines(DEFAULT_POSE, { kind: 'orthographic' }, box, 1).thirds!;
	await page.mouse.click(
		box.x + from[0] + 0.8 * (to[0] - from[0]),
		box.y + from[1] + 0.8 * (to[1] - from[1])
	);
	const card = rail(page).getByRole('region', { name: 'Highlighted line' });
	await expect(card.getByRole('heading')).toHaveText('R in three parts');
	await expect(card).toContainText('Parallel on the paper to Square line, Side slice major axis');
	await expect(card).toContainText('At a right angle on the paper to Ear-to-ear axis');
});

test('hovering a line shows the rail card, a click keeps it and empty paper clears it', async ({
	page
}) => {
	await page.goto('/head/construction/ear-to-ear-axis/');
	await stageInk(page);
	await hoverSwitch(page).check();
	const card = rail(page).getByRole('region', { name: 'Highlighted line' });
	const stage = page.getByRole('region', { name: 'Stage' });
	await stage.scrollIntoViewIfNeeded();
	const chord = await onStage(page, [-0.6, 0, 0.5]);
	const paper = await onStage(page, [0, -1.25, 0]);
	const yaw = rail(page).getByRole('slider', { name: 'Yaw' });

	await expect(card).toHaveCount(0);
	await page.mouse.move(...chord);
	await expect(card.getByRole('heading')).toHaveText('Chord');
	await expect(card).toContainText('Parallel to Radius to F');
	await expect(card).toContainText('0° to Radius to F');
	await expect(stage).toContainText('Front-back lines: parallel on screen');
	await page.mouse.move(...paper);
	await expect(card).toHaveCount(0);

	await page.mouse.click(...chord);
	await page.mouse.move(...paper);
	await expect(card.getByRole('heading')).toHaveText('Chord');
	await page.mouse.click(...paper, { button: 'right' });
	await expect(card.getByRole('heading')).toHaveText('Chord');
	await rail(page).getByRole('button', { name: 'Strong' }).click();
	await expect(stage).toContainText('Front-back lines: they meet at a vanishing point');
	await rail(page).getByRole('slider', { name: 'Yaw' }).fill('90');
	await expect(stage).toContainText('Front-back lines: almost parallel on screen');
	await rail(page).getByRole('button', { name: 'Flat' }).click();
	await expect(stage).toContainText('Front-back lines: parallel on screen');
	await rail(page).getByRole('slider', { name: 'Yaw' }).fill('0');
	await rail(page).getByRole('slider', { name: 'Up' }).fill('0');
	await expect(stage).not.toContainText('Front-back lines');
	await rail(page).getByRole('button', { name: 'Reset view' }).click();
	await stage.scrollIntoViewIfNeeded();
	await page.mouse.click(...(await onStage(page, [0, -1.25, 0])));
	await expect(card).toHaveCount(0);
	await expect(yaw).toHaveValue('35');
});

test('the Free view lights a point and a curve; Start lesson clears a kept highlight', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	await hoverSwitch(page).check();
	await page.getByRole('region', { name: 'Stage' }).scrollIntoViewIfNeeded();
	await page.mouse.move(...(await onStage(page, [0, 0, 1])));
	const point = rail(page).getByRole('region', { name: 'Highlighted point' });
	await expect(point.getByRole('heading')).toHaveText('F, face point');
	await expect(point).toContainText('Brow line, Centre line');

	await page.mouse.click(...(await onStage(page, [Math.SQRT1_2, 0, Math.SQRT1_2])));
	const line = rail(page).getByRole('region', { name: 'Highlighted line' });
	await expect(line).toContainText('A curve: follow it round the form.');
	await expect(line).not.toContainText(/parallel/i);
	await page.getByRole('button', { name: 'Start lesson' }).click();
	await expect(page).toHaveURL(`/head/construction/${STEPS[0]}/`);
	await expect(line).toHaveCount(0);
});

test('the lines of the neck join those of the head in the Free view: a click lights one, Layers hides it', async ({
	page
}) => {
	const controls = rail(page);
	const layers = controls.getByRole('group', { name: 'Show' }).getByRole('checkbox');
	const inKey = (name: string) =>
		controls.getByRole('definition', { includeHidden: true }).filter({ hasText: name });
	const bone = layers.and(page.getByLabel('Collarbone, on the side of E', { exact: true }));
	await page.goto('/head/');
	await stageInk(page);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	const ofHead = await layers.count();
	await expect(bone).toHaveCount(0);
	await expect(inKey('Pit of the neck')).toHaveCount(0);

	const neck = controls.getByRole('checkbox', { name: 'Neck and shoulders' });
	await neck.check();
	await stageInk(page);
	await expect(bone).toBeChecked();
	await expect(inKey('Pit of the neck')).toHaveCount(1);
	await expect(layers.nth(ofHead)).toHaveAccessibleName('Shoulder line');

	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const { lines } = resolveHead(NEUTRAL).figure.free;
	const points = lines.find(({ id }) => id === 'collarbone')!.points!;
	const clickBone = async () => {
		await canvas.scrollIntoViewIfNeeded();
		await page.mouse.click(...(await onFigureAt(canvas, points[Math.floor(points.length / 2)]!)));
	};
	const card = controls.getByRole('region', { name: 'Highlighted line' });
	await clickBone();
	await expect(card.getByRole('heading')).toHaveText('Collarbone, on the side of E');
	const shoulderLine = lines.find(({ id }) => id === 'shoulder-line')!.points!;
	await hoverSwitch(page).check();
	await canvas.scrollIntoViewIfNeeded();
	const [far, near] = shoulderLine as readonly [Vec3, Vec3];
	const onLine = far.map((from, i) => from + 0.15 * (near[i]! - from)) as unknown as Vec3;
	await page.mouse.move(...(await onFigureAt(canvas, onLine)));
	await expect(card.getByRole('heading')).toHaveText('Shoulder line');
	// the card changes its height when the pointer leaves the Stage, so the list below would move under a click
	await page.mouse.move(0, 0);
	await expect(card.getByRole('heading')).toHaveText('Collarbone, on the side of E');
	await hoverSwitch(page).uncheck();
	await bone.uncheck();
	await expect(card).toHaveCount(0);
	await clickBone();
	await expect(
		card.getByRole('heading', { name: 'Collarbone, on the side of E', exact: true })
	).toHaveCount(0);

	const without = await stageInk(page);
	const boxes = controls.getByRole('checkbox', { name: /^Box round/ });
	await expect(boxes).toHaveCount(3);
	await controls.getByRole('checkbox', { name: 'Box round the upper torso' }).check();
	expect(await stageInk(page)).toBeGreaterThan(without);
	await expect(controls.getByRole('checkbox', { name: 'Box round the head' })).not.toBeChecked();
	await expect(controls.getByRole('checkbox', { name: 'Box round the neck' })).not.toBeChecked();
	await expect(controls.getByRole('checkbox', { name: /box edge/ })).toHaveCount(0);

	await neck.uncheck();
	await expect(boxes).toHaveCount(1);
	await expect(layers).toHaveCount(ofHead);
	await expect(inKey('Pit of the neck')).toHaveCount(0);
});

test('the box waits for Step 7; its edges light their family', async ({ page }) => {
	await page.goto('/head/construction/ear-to-ear-axis/');
	await stageInk(page);
	const controls = rail(page);
	await controls.getByRole('tab', { name: 'Layers' }).click();
	const toggle = controls.getByRole('checkbox', { name: 'Box round the head' });
	await expect(toggle).toBeDisabled();
	await expect(toggle).toHaveAccessibleDescription(/needs all three head axes/);

	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page).toHaveURL('/head/construction/centre-line/');
	const without = await stageInk(page);
	await expect(toggle).toBeEnabled();
	await expect(toggle).toHaveAccessibleDescription('');
	await toggle.check();
	expect(await stageInk(page)).toBeGreaterThan(without);
	await expect(controls.getByRole('checkbox', { name: /box edge/ })).toHaveCount(0);

	const stage = page.getByRole('region', { name: 'Stage' });
	const card = controls.getByRole('region', { name: 'Highlighted line' });
	await stage.scrollIntoViewIfNeeded();
	const [x, y] = await onStage(page, [0.5, 1, 1]);
	await page.mouse.click(x, y);
	await page.mouse.move(1, 1);
	await expect(card.getByRole('heading')).toHaveText('Front top box edge');
	await expect(card).toContainText('0° to Ear-to-ear axis');
	await expect(stage).toContainText('Left-right lines: parallel on screen');

	await page.reload();
	expect(await stageInk(page)).toBeGreaterThan(without);
	await page.getByRole('button', { name: 'Back', exact: true }).click();
	await stageInk(page);
	await stage.scrollIntoViewIfNeeded();
	await page.mouse.move(...(await onStage(page, [0.5, 1, 1])));
	await expect(card).toHaveCount(0);
});

test('pointing at a tick lights its level and the gap above it', async ({ page }) => {
	await page.goto('/head/construction/levels/');
	await stageInk(page);
	await hoverSwitch(page).check();
	await page.getByRole('region', { name: 'Stage' }).scrollIntoViewIfNeeded();
	const beside = placed([1.2, -Math.sqrt(7) / 4, 0], { beside: true }, DEFAULT_POSE);
	await page.mouse.move(...(await onStage(page, beside)));
	const card = rail(page).getByRole('region', { name: 'Highlighted point' });
	await expect(card.getByRole('heading')).toHaveText('Nose base, bottoms of the side slices');
	await expect(card).toContainText('Nose base level, Gap from brow to nose base');
});

const TEST_IMAGE = 'src/lib/design/test-image.png';
const pictureBehind = (page: Page) =>
	page.getByRole('region', { name: 'Stage' }).getByRole('img', { name: 'behind the head' });
const choose = (page: Page, file: Parameters<Locator['setInputFiles']>[0]) =>
	rail(page).locator('input[type="file"]').setInputFiles(file);

// the colour of the Stage at a place of the image, from 0 to 1 across it and down it
async function colourAt(page: Page, across: number, down: number) {
	await pictureBehind(page).scrollIntoViewIfNeeded();
	const box = (await pictureBehind(page).boundingBox())!;
	const clip = {
		x: Math.round(box.x + across * box.width),
		y: Math.round(box.y + down * box.height),
		width: 1,
		height: 1
	};
	const png = (await page.screenshot({ clip })).toString('base64');
	return page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const context = new OffscreenCanvas(1, 1).getContext('2d')!;
		context.drawImage(image, 0, 0);
		return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
	}, png);
}

test('a Reference image lies behind a see-through head, stays through a bad file, and goes without a trace', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	const sent: string[] = [];
	page.on('request', (request) => {
		if (!/^(blob|data):/.test(request.url())) sent.push(`${request.method()} ${request.url()}`);
	});
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const tab = rail(page).getByRole('tab', { name: 'Reference' });
	await tab.click();
	const start = await canvas.screenshot();
	await expect(rail(page).getByRole('slider')).toHaveCount(0);

	await choose(page, TEST_IMAGE);
	await expect(pictureBehind(page)).toBeVisible();
	await expect(tab).toHaveAccessibleName('Reference changed');
	// red corner, and the paper through the hole in the middle of the top edge
	expect(await colourAt(page, 0.03, 0.03)).toEqual([214, 40, 40]);
	expect(await colourAt(page, 0.5, 0.03)).toEqual([255, 255, 255]);
	// on the bare skin of the forehead: the image alone, then mixed with the grey head, then the head alone
	const opacity = rail(page).getByRole('slider', { name: 'Image opacity' });
	const seeThrough = rail(page).getByRole('slider', { name: 'Head see-through' });
	const bluer = async (percent: string) => {
		await seeThrough.fill(percent);
		const [red, , blue] = await colourAt(page, 0.79, 0.4);
		return blue! - red!;
	};
	expect(await bluer('100')).toBe(20);
	const solid = await bluer('0');
	expect(solid).toBeLessThan(12);
	const mixed = await bluer('70');
	expect(mixed).toBeGreaterThan(solid + 4);
	expect(mixed).toBeLessThan(19);

	const withImage = await canvas.screenshot();
	await choose(page, { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('no image') });
	await expect(rail(page).getByRole('alert')).toHaveText(
		'This browser cannot show that file. Choose a JPEG, PNG or WebP image.'
	);
	expect((await canvas.screenshot()).equals(withImage)).toBe(true);

	await opacity.fill('0');
	await expect(pictureBehind(page)).toHaveCount(0);
	await expect(seeThrough).toBeDisabled();
	await expect(seeThrough).toHaveAccessibleDescription(
		'The image is at 0%. Raise Image opacity to use this.'
	);
	expect((await canvas.screenshot()).equals(start)).toBe(true);
	await rail(page).getByRole('button', { name: 'Reset Image opacity' }).click();
	await expect(pictureBehind(page)).toBeVisible();

	await rail(page).getByRole('button', { name: 'Remove' }).press('Enter');
	await expect(pictureBehind(page)).toHaveCount(0);
	await expect(rail(page).getByRole('button', { name: 'Choose image' })).toBeVisible();
	await expect(rail(page).getByRole('alert')).toBeEmpty();
	// the focus stays in the tab when its button goes
	await page.keyboard.press('Tab');
	await expect(rail(page).getByRole('button', { name: 'Choose image' })).toBeFocused();
	expect((await canvas.screenshot()).equals(start)).toBe(true);
	expect(sent).toEqual([]);
});

// the colours of a PNG at places from 0 to 1 across it and down it
const coloursIn = (page: Page, png: Buffer, places: readonly (readonly [number, number])[]) =>
	page.evaluate(
		async ([data, places]) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
			context.drawImage(image, 0, 0);
			return places.map(([across, down]) => [
				...context
					.getImageData(Math.floor(across * image.width), Math.floor(down * image.height), 1, 1)
					.data.slice(0, 3)
			]);
		},
		[png.toString('base64'), places] as const
	);

test('the saved PNG has the Reference image as the Stage shows it, unless the box is unticked or the image is at 0%', async ({
	page
}) => {
	test.setTimeout(60_000);
	await page.goto('/head/');
	await stageInk(page);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const alone = await savedPng(page);
	await rail(page).getByRole('tab', { name: 'Reference' }).click();
	const box = rail(page).getByRole('checkbox', { name: 'Include the image in Save PNG' });
	const opacity = rail(page).getByRole('slider', { name: 'Image opacity' });
	await expect(box).toHaveCount(0);
	await choose(page, TEST_IMAGE);
	await expect(pictureBehind(page)).toBeVisible();
	await expect(box).toBeChecked();

	await rail(page).getByRole('slider', { name: 'Image size' }).fill('70');
	await rail(page).getByRole('checkbox', { name: 'Flip the image' }).check();
	await opacity.fill('60');
	await canvas.press('ArrowRight');
	// without the ring of the focus
	await canvas.blur();
	// the buttons over the Stage and their shadow are not in the PNG
	const shown = () => canvas.screenshot({ style: 'div:has(> button) { visibility: hidden }' });
	const before = await shown();
	const withImage = await savedPng(page);
	expect((await shown()).equals(before)).toBe(true);
	const stage = (await canvas.boundingBox())!;
	const image = (await pictureBehind(page).boundingBox())!;
	// clear of lines and buttons: the four corners, the hole in the upper edge, and the face, where the image shows through the head
	const places = [
		[0.04, 0.04],
		[0.96, 0.04],
		[0.04, 0.96],
		[0.96, 0.96],
		[0.5, 0.03],
		[0.3, 0.4],
		[0.7, 0.45]
	].map(
		([across, down]) =>
			[
				(image.x - stage.x + across! * image.width) / stage.width,
				(image.y - stage.y + down! * image.height) / stage.height
			] as const
	);
	const [saved, seen] = [
		await coloursIn(page, withImage, places),
		await coloursIn(page, before, places)
	];
	for (const [i, colour] of saved.entries())
		for (const [part, value] of colour.entries())
			expect(Math.abs(value - seen[i]![part]!), `place ${i}`).toBeLessThan(8);
	expect(new Set(saved.slice(0, 4).map(String)).size).toBe(4);

	await box.uncheck();
	expect((await savedPng(page)).equals(alone)).toBe(true);
	expect((await shown()).equals(before)).toBe(true);
	await page.reload();
	await stageInk(page);
	await expect(pictureBehind(page)).toBeVisible();
	await expect(box).not.toBeChecked();
	await rail(page).getByRole('button', { name: 'Reset Image in the PNG' }).click();
	await expect(box).toBeChecked();
	expect((await savedPng(page)).equals(withImage)).toBe(true);
	await opacity.fill('0');
	expect((await savedPng(page)).equals(alone)).toBe(true);
});

async function savedOra(page: Page, entry: 'ORA, A4 upright' | 'ORA, A4 wide') {
	const waiting = page.waitForEvent('download', { timeout: 60_000 });
	await saveButton(page).click();
	await rail(page).getByRole('menuitem', { name: entry }).click();
	const download = await waiting;
	expect(download.suggestedFilename()).toBe('head.ora');
	const entries = readZip(readFileSync(await download.path()));
	expect(entries.filter(({ sound }) => !sound)).toEqual([]);
	const dataOf = (name: unknown) => entries.find((each) => each.name === name)!.data;
	const [image, , ...tags] = readStack(dataOf('stack.xml').toString());
	const layer = (name: string) => {
		const tag = tags.find((each) => each.name === name)!;
		const png = dataOf(tag.src);
		const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
		const { opacity, visibility } = tag;
		return { opacity, visibility, x: Number(tag.x), y: Number(tag.y), width, height, png };
	};
	return { image: image!, names: tags.map(({ name }) => name), tags, layer };
}

test('an upright ORA file of a Step has every group and layer of the template, and the Reference image where the Stage shows it', async ({
	page
}) => {
	test.setTimeout(150_000);
	await page.goto('/head/construction/centre-line/');
	await stageInk(page);
	await expect(page.getByRole('button', { name: 'Replay' })).toBeEnabled();
	await rail(page).getByRole('tab', { name: 'Layers' }).click();
	await rail(page).getByRole('checkbox', { name: 'Box round the head' }).check();
	await rail(page).getByRole('tab', { name: 'Pose' }).click();
	const loaded: string[] = [];
	page.on('request', (request) => loaded.push(request.url()));
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	await rail(page).getByRole('button', { name: 'Strong' }).click();
	// with the Box in the same layer it once crashed the graphics card
	await rail(page).getByRole('checkbox', { name: 'Cone of vision' }).check();
	await rail(page).getByRole('tab', { name: 'Reference' }).click();
	await choose(page, TEST_IMAGE);
	await expect(pictureBehind(page)).toBeVisible();
	await rail(page).getByRole('slider', { name: 'Image size' }).fill('70');
	await rail(page).getByRole('checkbox', { name: 'Flip the image' }).check();
	await rail(page).getByRole('slider', { name: 'Image opacity' }).fill('60');
	// the box is for the PNG only
	await rail(page).getByRole('checkbox', { name: 'Include the image in Save PNG' }).uncheck();
	await canvas.press('ArrowRight');
	await canvas.blur();
	const before = await canvas.screenshot();
	const scripts = () => loaded.filter((url) => /\.js$/.test(url)).length;
	const scriptsBefore = scripts();
	const ora = await savedOra(page, 'ORA, A4 upright');
	expect(scripts(), 'the ORA modules load with the first save').toBeGreaterThan(scriptsBefore);
	expect((await canvas.screenshot()).equals(before)).toBe(true);

	expect(ora.image).toMatchObject({ w: '2480', h: '3508', xres: '300', yres: '300' });
	expect(ora.names).toEqual([
		...['4 Sketch (use blue)', 'Clean sketch', 'Rough sketch'],
		...['3 Line art (use black)', 'Lines'],
		...['2 Color', 'Shadows', 'Flat color'],
		...['5 Guides (hide when done)', 'Perspective', 'Labels', 'Construction', 'Hidden lines'],
		...['Model', 'My guide lines'],
		...['6 Reference', 'Paste references here', 'Reference image'],
		'Background'
	]);
	expect(ora.tags.filter(({ selected }) => selected).map(({ name }) => name)).toEqual([
		'Rough sketch'
	]);
	expect(ora.layer('Model')).toMatchObject({ opacity: '0.4', visibility: 'visible' });
	expect(ora.layer('Model').width).toBeGreaterThan(1000);

	const layer = ora.layer('Reference image');
	expect(layer.opacity).toBe('0.6');
	const stage = (await canvas.boundingBox())!;
	const image = (await pictureBehind(page).boundingBox())!;
	const scale = 2480 / Math.min(stage.width, stage.height);
	const onPage = {
		x: 2480 / 2 + (image.x - stage.x - stage.width / 2) * scale,
		y: 3508 / 2 + (image.y - stage.y - stage.height / 2) * scale,
		width: image.width * scale,
		height: image.height * scale
	};
	for (const side of ['x', 'y', 'width', 'height'] as const)
		expect(Math.abs(layer[side] - onPage[side]), side).toBeLessThan(3);
	const corners = [
		[0.04, 0.04],
		[0.96, 0.04],
		[0.04, 0.96],
		[0.96, 0.96]
	] as const;
	const mirrored = corners.map(([across, down]) => [1 - across, down] as const);
	expect(await coloursIn(page, layer.png, corners)).toEqual(
		await coloursIn(page, readFileSync(TEST_IMAGE), mirrored)
	);
});

type OraLayer = ReturnType<Awaited<ReturnType<typeof savedOra>>['layer']>;

// how strong a layer is round each place on the page, from 0 to 255, and how many pixels it has ink above and below it
const inkAround = (page: Page, { png, x, y }: OraLayer, places: readonly (readonly number[])[]) =>
	page.evaluate(
		async ([data, places]) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
			context.drawImage(image, 0, 0);
			const [around, far] = [6, 60];
			return places.map(([across, down]) => {
				const alphas = (left: number, top: number, width: number, height: number) =>
					[...context.getImageData(left, top, width, height).data].filter((_, i) => i % 4 === 3);
				const [left, top] = [Math.round(across!), Math.round(down!)];
				return {
					strength: Math.max(
						...alphas(left - around, top - around, 2 * around + 1, 2 * around + 1)
					),
					tall: alphas(left, top - far, 1, 2 * far + 1).filter((alpha) => alpha > 128).length
				};
			});
		},
		[png.toString('base64'), places.map(([left, top]) => [left! - x, top! - y])] as const
	);

test('an upright ORA file of a Step has its lines in Construction and what the head covers in Hidden lines', async ({
	page
}) => {
	test.setTimeout(150_000);
	await page.goto('/head/construction/centre-line/');
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const canvas = stage.locator('canvas');
	await expect(stage.getByRole('button', { name: 'Replay' })).toBeEnabled();
	await canvas.blur();
	const before = await canvas.screenshot();
	const ora = await savedOra(page, 'ORA, A4 upright');
	expect((await canvas.screenshot()).equals(before)).toBe(true);
	const guides = ora.names.indexOf('5 Guides (hide when done)');
	expect(ora.names.slice(guides + 1, guides + 6), 'no Perspective without a box').toEqual([
		...['Labels', 'Construction', 'Hidden lines'],
		...['Model', 'My guide lines']
	]);

	const box = (await canvas.boundingBox())!;
	const scale = 2480 / Math.min(box.width, box.height);
	const onPage = async (at: Vec3) => {
		const [x, y] = await onStage(page, at);
		return [
			2480 / 2 + (x - box.x - box.width / 2) * scale,
			3508 / 2 + (y - box.y - box.height / 2) * scale
		] as const;
	};
	// the brow line in front of the ball and behind it
	const places = [
		await onPage([-0.259, 0, 0.966]),
		await onPage([0.259, 0, -0.966]),
		// clear of every line, inside the ball
		await onPage([-0.33, 0.6, 0.73])
	];
	const [front, back, empty] = await inkAround(page, ora.layer('Construction'), places);
	const [hiddenFront, hiddenBack] = await inkAround(page, ora.layer('Hidden lines'), places);
	expect(front!.strength).toBeGreaterThan(200);
	expect(front!.tall, 'as thick against the head as on the Stage').toBeGreaterThan(scale);
	expect(front!.tall).toBeLessThan(5 * scale);
	expect(empty!.strength, 'the head itself is in neither layer').toBeLessThan(70);
	expect(hiddenFront!.strength).toBe(0);
	// the plane through the head is there too, much weaker than a line
	expect(back!.strength).toBeLessThan(70);
	expect(hiddenBack!.strength).toBeGreaterThan(80);
	// its strokes overlap where they meet, so it is a little stronger there
	expect(hiddenBack!.strength).toBeLessThan(200);
});

test('the lines and names of an ORA file are complete during the draw-in, the Box is in Perspective alone, and a kept line does not dim the others', async ({
	page
}) => {
	test.setTimeout(150_000);
	await page.goto('/head/construction/centre-line/');
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const canvas = stage.locator('canvas');
	const LINES = ['Labels', 'Construction', 'Hidden lines'] as const;
	const plain = await savedOra(page, 'ORA, A4 upright');
	const sameAs = (ora: typeof plain) =>
		LINES.map((name) => ora.layer(name).png.equals(plain.layer(name).png));

	await stage.getByRole('button', { name: 'Replay' }).click();
	expect(sameAs(await savedOra(page, 'ORA, A4 upright'))).toEqual([true, true, true]);

	await rail(page).getByRole('tab', { name: 'Layers' }).click();
	const box = rail(page).getByRole('checkbox', { name: 'Box round the head' });
	await box.check();
	const boxed = await savedOra(page, 'ORA, A4 upright');
	expect(sameAs(boxed)).toEqual([true, true, true]);
	await box.uncheck();

	const { width, height } = (await canvas.boundingBox())!;
	const scale = 2480 / Math.min(width, height);
	const onPage = (at: Vec3) => {
		const [x, y] = project(at, DEFAULT_POSE, { kind: 'orthographic' }, { width, height }, 1);
		return [2480 / 2 + (x - width / 2) * scale, 3508 / 2 + (y - height / 2) * scale];
	};
	// the upper front edge of the Box, an upright back edge, which the ball covers, and a place on the ball between them
	const edges: Vec3[] = [
		[0.5, 1, 1],
		[1, 0.1, -1],
		[-0.33, 0.6, 0.73]
	];
	const [front, back, between] = await inkAround(
		page,
		boxed.layer('Perspective'),
		edges.map(onPage)
	);
	expect(front!.strength).toBeGreaterThan(200);
	expect(back!.strength, 'pale behind the head, as on the Stage').toBeGreaterThan(80);
	expect(back!.strength).toBeLessThan(200);
	expect(between!.strength, 'neither the head nor its lines').toBe(0);

	const [brow, centre]: Vec3[] = [
		[-0.259, 0, 0.966],
		[0, -0.5, Math.sqrt(0.75)]
	];
	const places = [onPage(brow!), onPage(centre!)];
	await canvas.scrollIntoViewIfNeeded();
	await page.mouse.click(...(await onStage(page, brow!)));
	const kept = await savedOra(page, 'ORA, A4 upright');
	expect(kept.layer('Labels').png.equals(plain.layer('Labels').png)).toBe(true);
	const [browBefore, centreBefore] = await inkAround(page, plain.layer('Construction'), places);
	const [browKept, centreKept] = await inkAround(page, kept.layer('Construction'), places);
	expect(centreKept).toEqual(centreBefore);
	expect(centreKept!.strength).toBeGreaterThan(200);
	expect(browKept!.tall).toBeGreaterThan(browBefore!.tall);
});

// which part of each box on the page has strong ink in a layer
const inkOfBoxes = (
	page: Page,
	{ png, x, y }: OraLayer,
	boxes: readonly Record<'left' | 'top' | 'right' | 'bottom', number>[]
) =>
	page.evaluate(
		async ([data, boxes]) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
			context.drawImage(image, 0, 0);
			return boxes.map(([left, top, width, height]) => {
				const { data } = context.getImageData(left!, top!, width!, height!);
				return data.filter((value, i) => i % 4 === 3 && value > 128).length / (data.length / 4);
			});
		},
		[
			png.toString('base64'),
			boxes.map(({ left, top, right, bottom }) =>
				[left - x, top - y, right - left, bottom - top].map(Math.round)
			)
		] as const
	);

// where a place on the page of the site lies on a page of the ORA file
async function toOra(page: Page, [width, height]: readonly [number, number]) {
	const stage = (await page
		.getByRole('region', { name: 'Stage' })
		.locator('canvas')
		.boundingBox())!;
	const scale = Math.min(width, height) / Math.min(stage.width, stage.height);
	return ([x, y]: readonly [number, number]) =>
		[
			width / 2 + (x - stage.x - stage.width / 2) * scale,
			height / 2 + (y - stage.y - stage.height / 2) * scale
		] as const;
}

test('the names of an ORA file stand in Labels where the Stage has them, and the vanishing point of a kept line is in Perspective', async ({
	page
}) => {
	test.setTimeout(150_000);
	await page.goto('/head/construction/ear-to-ear-axis/');
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	await expect(stage.getByRole('button', { name: 'Replay' })).toBeEnabled();
	const placeOf = async (name: Locator, size: readonly [number, number]) => {
		const onPage = await toOra(page, size);
		const { x, y, width, height } = (await name.boundingBox())!;
		const [[left, top], [right, bottom]] = [onPage([x, y]), onPage([x + width, y + height])];
		return { left, top, right, bottom };
	};
	const names = await stage.locator('[data-mark]:visible').all();
	expect(names.length).toBeGreaterThan(2);
	const places = await Promise.all(names.map((name) => placeOf(name, [2480, 3508])));
	const ora = await savedOra(page, 'ORA, A4 upright');
	const layer = ora.layer('Labels');
	const most = (side: 'left' | 'top' | 'right' | 'bottom', end: 'min' | 'max') =>
		Math[end](...places.map((place) => place[side]));
	const slack = 12;
	expect(layer.x).toBeGreaterThan(Math.max(0, most('left', 'min')) - slack);
	expect(layer.y).toBeGreaterThan(most('top', 'min') - slack);
	expect(layer.x + layer.width).toBeLessThan(Math.min(2480, most('right', 'max')) + slack);
	expect(layer.y + layer.height).toBeLessThan(most('bottom', 'max') + slack);
	const inked = await inkOfBoxes(page, layer, places);
	for (const [i, { left, right }] of places.entries())
		if (left > 0 && right < 2480) expect(inked[i], `name ${i}`).toBeGreaterThan(0.03);

	await rail(page).getByRole('button', { name: 'Strong' }).click();
	await rail(page).getByRole('slider', { name: 'Zoom' }).fill('0.6');
	await stage.scrollIntoViewIfNeeded();
	await page.mouse.click(...(await onStage(page, [-0.6, 0, 0.5], 50, 0.6)));
	const point = stage.getByText('vanishing point', { exact: true });
	await expect(point).toBeVisible();
	const wide = [3508, 2480] as const;
	const pointAt = await placeOf(point, wide);
	const kept = await savedOra(page, 'ORA, A4 wide');
	const perspective = kept.layer('Perspective');
	expect((await inkOfBoxes(page, perspective, [pointAt]))[0]).toBeGreaterThan(0.03);
	expect(perspective.width, 'the dashes that run to it').toBeGreaterThan(
		1.5 * (pointAt.right - pointAt.left)
	);
	const [inLabels] = await inkOfBoxes(page, kept.layer('Labels'), [pointAt]);
	expect(inLabels, 'its name is not there too').toBe(0);
});

const holdFirstPng = (page: Page) =>
	page.evaluate(() => {
		const real = window.createImageBitmap.bind(window);
		window.createImageBitmap = (sheet: ImageBitmapSource) => {
			window.createImageBitmap = real;
			return new Promise((done, fail) =>
				Object.assign(window, { goOn: () => void real(sheet).then(done, fail) })
			);
		};
	});

for (const entry of ['PNG', 'ORA, A4 upright'])
	test(`a save as ${entry} fails in words when the graphics card stops while the file is made, also when it draws again at the end`, async ({
		page
	}) => {
		await page.goto('/head/');
		await stageInk(page);
		const downloads: string[] = [];
		page.on('download', (file) => downloads.push(file.suggestedFilename()));
		await holdFirstPng(page);
		await saveButton(page).click();
		await rail(page).getByRole('menuitem', { name: entry }).click();
		await page.waitForFunction(() => 'goOn' in window);
		await page
			.getByRole('region', { name: 'Stage' })
			.locator('canvas')
			.evaluate(async (el: HTMLCanvasElement) => {
				const card = el.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
				const event = (name: string) =>
					new Promise((done) => el.addEventListener(name, done, { once: true }));
				const lost = event('webglcontextlost');
				card.loseContext();
				await lost;
				const back = event('webglcontextrestored');
				setTimeout(() => card.restoreContext());
				await back;
				(window as unknown as { goOn: () => void }).goOn();
			});
		await expect(rail(page).getByRole('alert')).toHaveText(
			'The file could not be saved. The graphics card stopped drawing. Reload the page and save again.',
			{ timeout: 30_000 }
		);
		await expect(saveButton(page)).toBeEnabled();
		expect(downloads).toEqual([]);
	});

test('an ORA file keeps the Reference image of the moment of the save when it is replaced meanwhile', async ({
	page
}) => {
	test.setTimeout(60_000);
	await page.goto('/head/');
	await stageInk(page);
	await rail(page).getByRole('tab', { name: 'Reference' }).click();
	await choose(page, TEST_IMAGE);
	await expect(pictureBehind(page)).toBeVisible();
	const places = [
		[0.04, 0.04],
		[0.96, 0.96]
	] as const;
	const first = await coloursIn(page, readFileSync(TEST_IMAGE), places);
	// the file waits at its first PNG until the test goes on
	await holdFirstPng(page);
	const saving = savedOra(page, 'ORA, A4 upright');
	await page.waitForFunction(() => 'goOn' in window);
	const old = await pictureBehind(page).getAttribute('src');
	await choose(page, await plainImage(page, 300, 200));
	await expect(pictureBehind(page)).not.toHaveAttribute('src', old!);
	await page.evaluate(() => (window as unknown as { goOn: () => void }).goOn());
	const layer = (await saving).layer('Reference image');
	expect(await coloursIn(page, layer.png, places)).toEqual(first);
});

test('a wide ORA file has the Finished look at the strength of the Stage over a hidden grey Model, and no image at 0%', async ({
	page
}) => {
	test.setTimeout(150_000);
	await page.goto('/head/');
	await stageInk(page);
	const controls = rail(page);
	const tab = (name: string) => controls.getByRole('tab', { name }).click();
	const opacity = controls.getByRole('slider', { name: 'Image opacity' });
	await tab('Reference');
	await choose(page, TEST_IMAGE);
	await opacity.fill('0');
	await tab('Layers');
	const grey = await savedOra(page, 'ORA, A4 wide');
	expect(grey.image).toMatchObject({ w: '3508', h: '2480' });
	expect(grey.names).not.toContain('Reference image');
	expect(grey.names).not.toContain('Finished look');
	expect(grey.layer('Model').visibility).toBe('visible');

	await controls.getByRole('checkbox', { name: 'Finished look' }).check();
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const canvas = stage.locator('canvas');
	const before = await canvas.screenshot();
	const dressed = await savedOra(page, 'ORA, A4 wide');
	expect(dressed.image).toMatchObject({ w: '3508', h: '2480' });
	expect((await canvas.screenshot()).equals(before)).toBe(true);
	expect(grey.names).toContain('Construction');
	const guidesOf = ({ names }: typeof dressed) =>
		names.slice(names.indexOf('5 Guides (hide when done)') + 1, names.indexOf('6 Reference'));
	expect(guidesOf(dressed)).toEqual(['Finished look', 'Model', 'My guide lines']);
	expect(dressed.layer('Model')).toMatchObject({ opacity: '0.4', visibility: 'hidden' });
	expect(dressed.layer('Model').png.equals(grey.layer('Model').png)).toBe(true);
	const look = dressed.layer('Finished look');
	expect(look).toMatchObject({ opacity: '1', visibility: 'visible' });
	// without hair both are the same head, and only the lashes of the far eye stand out to the right
	const bare = dressed.layer('Model');
	for (const side of ['x', 'y', 'height'] as const)
		expect(Math.abs(look[side] - bare[side]), side).toBeLessThan(3);
	expect(look.width).toBeGreaterThanOrEqual(bare.width);
	expect(look.width).toBeLessThan(1.05 * bare.width);

	// forehead, cheek and chin have the colours of the Stage
	const box = (await canvas.boundingBox())!;
	const scale = 2480 / Math.min(box.width, box.height);
	const spots: Vec3[] = [
		[0, 0.4, 0.9],
		[-0.3, -0.6, 0.75],
		[0, -0.95, 0.9]
	];
	const inStage = await Promise.all(
		spots.map(async (spot) => {
			const [x, y] = await onStage(page, spot);
			return [(x - box.x) / box.width, (y - box.y) / box.height] as const;
		})
	);
	const inLayer = inStage.map(
		([across, down]) =>
			[
				(3508 / 2 + (across - 0.5) * box.width * scale - look.x) / look.width,
				(2480 / 2 + (down - 0.5) * box.height * scale - look.y) / look.height
			] as const
	);
	const wanted = await coloursIn(page, await savedPng(page), inStage);
	for (const [i, colour] of (await coloursIn(page, look.png, inLayer)).entries())
		for (const [part, value] of colour.entries())
			expect(Math.abs(value - wanted[i]![part]!), `spot ${i}`).toBeLessThan(12);

	await controls.getByRole('combobox', { name: 'Hairstyle' }).selectOption('Long');
	await controls.getByRole('checkbox', { name: 'Neck and shoulders' }).check();
	await tab('Pose');
	await controls.getByRole('button', { name: 'Strong' }).click();
	await controls.getByRole('checkbox', { name: 'Cone of vision' }).check();
	await tab('Reference');
	await opacity.fill('100');
	await stageInk(page);
	const seeThrough = await canvas.screenshot();
	const full = await savedOra(page, 'ORA, A4 wide');
	// the browser blends the image and the canvas with a rounding of 1 that can change between two frames
	expect(await changedPixels(page, seeThrough, 1)).toBe(0);
	expect(guidesOf(full)).toEqual(['Perspective', 'Finished look', 'Model', 'My guide lines']);
	const cone = stage.getByRole('group', { name: 'Cone of vision' });
	const onWide = await toOra(page, [3508, 2480]);
	const circle = (await cone.locator('circle').first().boundingBox())!;
	const name = (await cone.getByText('60°').boundingBox())!;
	const drawn = await inkAround(page, full.layer('Perspective'), [
		onWide([circle.x + circle.width, circle.y + circle.height / 2]),
		onWide([name.x + name.width / 2, name.y + name.height / 2]),
		onWide([circle.x + circle.width / 2, circle.y + circle.height / 2])
	]);
	expect(drawn.map(({ strength }) => strength > 200)).toEqual([true, true, false]);
	const [hairy, model] = [full.layer('Finished look'), full.layer('Model')];
	expect(hairy.opacity, 'Head see-through starts at 70%').toBe('0.3');
	expect(model).toMatchObject({ opacity: '0.4', visibility: 'hidden' });
	expect(hairy.y, 'hair stands over the head').toBeLessThan(model.y);
	expect(hairy.y + hairy.height, 'the torso is there').toBe(model.y + model.height);
});

test('a graphics card that cannot draw the page fails the save in words, and the Stage stays', async ({
	page
}) => {
	await page.addInitScript(() => {
		const { prototype } = WebGL2RenderingContext;
		const real = Object.getOwnPropertyDescriptor(prototype, 'drawingBufferWidth')!;
		Object.defineProperty(prototype, 'drawingBufferWidth', {
			get(this: WebGL2RenderingContext) {
				return Math.min(2048, real.get!.call(this) as number);
			}
		});
	});
	await page.goto('/head/');
	await stageInk(page);
	const canvas = page.getByRole('region', { name: 'Stage' }).locator('canvas');
	const before = await canvas.screenshot();
	await saveButton(page).click();
	await rail(page).getByRole('menuitem', { name: 'ORA, A4 upright' }).click();
	await expect(rail(page).getByRole('alert')).toHaveText(
		'The file could not be saved. The graphics card cannot draw a page this large.'
	);
	await expect(saveButton(page)).toBeEnabled();
	expect((await canvas.screenshot()).equals(before)).toBe(true);
});

test('a phone photo stands upright behind the head, and a Step has the image too', async ({
	page
}) => {
	await page.goto('/head/');
	await stageInk(page);
	const level = await page.evaluate(() => {
		const sheet = document.createElement('canvas');
		[sheet.width, sheet.height] = [400, 200];
		sheet.getContext('2d')!.fillRect(0, 0, 400, 200);
		return sheet.toDataURL('image/jpeg').split(',')[1]!;
	});
	const jpeg = Buffer.from(level, 'base64');
	// an Exif block that says: turn a quarter to the right
	const turned = Buffer.from(
		'ffe1002245786966000049492a0008000000010012010300010000000600000000000000',
		'hex'
	);
	const photo = Buffer.concat([jpeg.subarray(0, 2), turned, jpeg.subarray(2)]);
	await rail(page).getByRole('tab', { name: 'Reference' }).click();
	await choose(page, { name: 'phone.jpg', mimeType: 'image/jpeg', buffer: photo });
	await expect(pictureBehind(page)).toBeVisible();
	const sides = (await pictureBehind(page).boundingBox())!;
	expect(sides.height / sides.width).toBeCloseTo(2, 1);

	await page.getByRole('button', { name: 'Start lesson' }).click();
	await expect(page.getByText(/^Step 1 of \d+$/)).toBeVisible();
	await expect(pictureBehind(page)).toBeVisible();
});

const NOT_STORED = 'This browser does not store the image. It is gone when you close the page.';
const naturalSize = (page: Page) =>
	pictureBehind(page).evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight]);
const plainImage = async (page: Page, width: number, height: number) => ({
	name: 'plain.png',
	mimeType: 'image/png',
	buffer: Buffer.from(
		await page.evaluate(
			([width, height]) => {
				const sheet = document.createElement('canvas');
				[sheet.width, sheet.height] = [width!, height!];
				sheet.getContext('2d')!.fillRect(0, 0, width!, height!);
				return sheet.toDataURL('image/png').split(',')[1]!;
			},
			[width, height]
		),
		'base64'
	)
});
// how large the kept file is, or 0 without one
const storedBytes = (page: Page) =>
	page.evaluate(async () => {
		// opening a store that is not there would make an empty one
		if (!(await indexedDB.databases()).some(({ name }) => name === 'headstart')) return 0;
		return new Promise<number>((done, fail) => {
			const opening = indexedDB.open('headstart');
			opening.onerror = () => fail(opening.error!);
			opening.onsuccess = () => {
				const database = opening.result;
				const [name] = database.objectStoreNames;
				const all = database.transaction(name!).objectStore(name!).getAll();
				all.onsuccess = () => {
					database.close();
					done((all.result as File[]).reduce((sum, { size }) => sum + size, 0));
				};
			};
		});
	});
const countStoreOpens = (page: Page) =>
	page.addInitScript(() => {
		const open = indexedDB.open.bind(indexedDB);
		const counted = window as unknown as { storeOpens: number };
		counted.storeOpens = 0;
		indexedDB.open = (...given) => {
			counted.storeOpens++;
			return open(...given);
		};
	});
const storeOpens = (page: Page) =>
	page.evaluate(() => (window as unknown as { storeOpens: number }).storeOpens);

test('a Reference image and its settings stay after a reload, until it is replaced or removed', async ({
	page
}) => {
	test.setTimeout(60_000);
	await countStoreOpens(page);
	await page.goto('/head/');
	await stageInk(page);
	expect(await storeOpens(page)).toBe(0);
	await rail(page).getByRole('tab', { name: 'Reference' }).click();
	const opacity = rail(page).getByRole('slider', { name: 'Image opacity' });
	const seeThrough = rail(page).getByRole('slider', { name: 'Head see-through' });
	const reloaded = async () => {
		await page.reload();
		await stageInk(page);
	};

	await rail(page).getByRole('button', { name: 'Choose image' }).focus();
	await choose(page, TEST_IMAGE);
	await expect(pictureBehind(page)).toBeVisible();
	await expect(rail(page).getByRole('button', { name: 'Replace' })).toBeFocused();
	await opacity.fill('60');
	await seeThrough.fill('40');
	const size = await naturalSize(page);
	await expect.poll(() => storedBytes(page)).toBe(readFileSync(TEST_IMAGE).length);
	await reloaded();
	await expect(pictureBehind(page)).toBeVisible();
	expect(await naturalSize(page)).toEqual(size);
	await expect(opacity).toHaveValue('60');
	await expect(seeThrough).toHaveValue('40');
	await expect(rail(page).getByRole('alert')).toBeEmpty();
	const original = readFileSync(TEST_IMAGE).toString('base64');
	const shown = await pictureBehind(page).evaluate(async (el: HTMLImageElement) => {
		const bytes = new Uint8Array(await (await fetch(el.src)).arrayBuffer());
		return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
	});
	expect(shown).toBe(original);

	const plain = await plainImage(page, 30, 20);
	await choose(page, plain);
	await expect.poll(() => naturalSize(page)).toEqual([30, 20]);
	await choose(page, { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('no image') });
	await expect(rail(page).getByRole('alert')).toContainText('cannot show that file');
	await expect.poll(() => storedBytes(page)).toBe(plain.buffer.length);
	await reloaded();
	await expect(pictureBehind(page)).toBeVisible();
	expect(await naturalSize(page)).toEqual([30, 20]);
	await expect(opacity).toHaveValue('60');
	await expect(seeThrough).toHaveValue('40');

	await rail(page).getByRole('button', { name: 'Remove' }).click();
	await expect(pictureBehind(page)).toHaveCount(0);
	await expect.poll(() => storedBytes(page)).toBe(0);
	await reloaded();
	await expect(rail(page).getByRole('button', { name: 'Choose image' })).toBeVisible();
	await expect(pictureBehind(page)).toHaveCount(0);
	expect(await storeOpens(page)).toBe(0);
	await choose(page, TEST_IMAGE);
	await expect(opacity).toHaveValue('100');
	await expect(seeThrough).toHaveValue('70');
});

test('Move image moves and sizes the Reference image, Lock image holds it still, and all of it stays after a reload', async ({
	page
}) => {
	test.setTimeout(60_000);
	await page.goto('/head/');
	await stageInk(page);
	const stage = page.getByRole('region', { name: 'Stage' });
	const canvas = stage.locator('canvas');
	const controls = rail(page);
	const moveView = stage.getByRole('button', { name: 'Move view' });
	const size = controls.getByRole('slider', { name: 'Image size' });
	const flip = controls.getByRole('checkbox', { name: 'Flip the image' });
	const centre = controls.getByRole('button', { name: 'Centre on the head' });
	const lock = controls.getByRole('button', { name: 'Lock image' });
	const unlock = controls.getByRole('button', { name: 'Move image' });
	// its middle from the corner of the Stage, because the narrow page scrolls
	const imageAt = async () => {
		const { x, y, width, height } = (await pictureBehind(page).boundingBox())!;
		const from = (await canvas.boundingBox())!;
		return { x: x - from.x + width / 2, y: y - from.y + height / 2, width, height };
	};
	const expectAt = async (at: Awaited<ReturnType<typeof imageAt>>) => {
		const now = await imageAt();
		for (const side of ['x', 'y', 'width', 'height'] as const)
			expect(now[side], side).toBeCloseTo(at[side], 0);
	};
	const middle = async () => {
		await stage.scrollIntoViewIfNeeded();
		const box = (await canvas.boundingBox())!;
		return [box.x + box.width / 2, box.y + box.height / 2] as const;
	};
	const drag = async (right: number, down: number, button: 'left' | 'middle' = 'left') => {
		const [x, y] = await middle();
		await page.mouse.move(x, y);
		await page.mouse.down({ button });
		await page.mouse.move(x + right, y + down, { steps: 4 });
		await page.mouse.up({ button });
	};

	await controls.getByRole('tab', { name: 'Reference' }).click();
	await choose(page, TEST_IMAGE);
	await expect(lock).toBeVisible();
	await expect(centre).toBeDisabled();
	await expect(canvas).toHaveAccessibleName(
		'Reference image: drag or use the arrow keys to move it'
	);
	await middle();
	const start = await imageAt();
	await drag(60, 25);
	await expectAt({ ...start, x: start.x + 60, y: start.y + 25 });
	await canvas.press('ArrowLeft');
	await canvas.press('ArrowUp');
	const moved = { ...start, x: start.x + 40, y: start.y + 5 };
	await expectAt(moved);
	await page.mouse.move(...(await middle()));
	await page.mouse.wheel(0, 300);
	await expect(size).toHaveAttribute('aria-valuetext', '74%');
	const factor = Math.exp(-0.3);
	const sized = { ...moved, width: start.width * factor, height: start.height * factor };
	await expectAt(sized);
	// the head did not turn or grow
	await expect(controls.getByRole('button', { name: 'Reset view' })).toBeDisabled();

	// the middle button still moves the view, the image with it
	await drag(30, 0, 'middle');
	await expectAt({ ...sized, x: sized.x + 30 });
	await expect(lock).toBeVisible();
	await stage.getByRole('button', { name: 'Centre', exact: true }).click();
	await expectAt(sized);

	await moveView.click();
	await expect(unlock).toBeVisible();
	await unlock.click();
	await expect(moveView).toHaveAttribute('aria-pressed', 'false');

	await middle();
	// a small image blends its pixels a little
	const expectColour = async (across: number, colour: number[]) => {
		const seen = await colourAt(page, across, 0.05);
		for (const [i, part] of seen.entries()) expect(Math.abs(part - colour[i]!)).toBeLessThan(30);
	};
	const [red, green] = [await colourAt(page, 0.05, 0.05), await colourAt(page, 0.95, 0.05)];
	expect(Math.abs(red[0]! - green[0]!)).toBeGreaterThan(60);
	await flip.check();
	await expectAt(sized);
	await expectColour(0.95, red);
	await expectColour(0.05, green);

	await lock.click();
	await expect(canvas).toHaveAccessibleName('Head: drag or use the arrow keys to turn it');
	await drag(50, 0);
	await expectAt(sized);
	await controls.getByRole('tab', { name: 'Pose' }).click();
	await expect(controls.getByRole('slider', { name: 'Yaw' })).not.toHaveValue('35');
	await controls.getByRole('tab', { name: 'Reference' }).click();

	await unlock.click();
	await page.reload();
	await stageInk(page);
	await expect(pictureBehind(page)).toBeVisible();
	await expect(unlock).toBeVisible();
	await middle();
	await expectAt(sized);
	await expect(flip).toBeChecked();
	await expectColour(0.95, red);

	await centre.press('Enter');
	await expect(centre).toBeDisabled();
	await expect(controls.getByRole('group', { name: 'Reference image' })).toBeFocused();
	await expectAt({ ...sized, x: start.x, y: start.y });
	await expect(flip).toBeChecked();
	await controls.getByRole('button', { name: 'Reset Image size' }).click();
	await expectAt(start);

	await controls.getByRole('slider', { name: 'Image opacity' }).fill('0');
	await expect(unlock).toBeDisabled();
	await expect(unlock).toHaveAccessibleDescription(
		'The image is at 0%. Raise Image opacity to use this.'
	);
});

test('a click on a line lights it while Move image is on', async ({ page }) => {
	await page.goto('/head/construction/ear-to-ear-axis/');
	await stageInk(page);
	await rail(page).getByRole('tab', { name: 'Reference' }).click();
	await choose(page, TEST_IMAGE);
	await expect(rail(page).getByRole('button', { name: 'Lock image' })).toBeVisible();
	await page.getByRole('region', { name: 'Stage' }).scrollIntoViewIfNeeded();
	const before = await pictureBehind(page).boundingBox();
	await page.mouse.click(...(await onStage(page, [-0.6, 0, 0.5])));
	const lit = rail(page).getByRole('region', { name: 'Highlighted line' });
	await expect(lit.getByRole('heading')).toHaveText('Chord');
	expect(await pictureBehind(page).boundingBox()).toEqual(before);
});

test('with the settings of an image but no file the tab has no image', async ({ page }) => {
	await page.addInitScript(
		([key, value]) => localStorage.setItem(key!, value!),
		[HEAD_SETTINGS, JSON.stringify({ tab: 'reference', layers: {}, image: true, imageOpacity: 0 })]
	);
	await page.goto('/head/');
	await stageInk(page);
	await expect(rail(page).getByRole('button', { name: 'Choose image' })).toBeVisible();
	await expect(rail(page).getByRole('slider')).toHaveCount(0);
	await expect(rail(page).getByRole('alert')).toBeEmpty();
});

for (const { storage, block } of [
	{
		storage: 'all storage blocked',
		block: () => {
			const blocked = {
				get() {
					throw new DOMException('blocked', 'SecurityError');
				}
			};
			Object.defineProperty(window, 'indexedDB', blocked);
			Object.defineProperty(window, 'localStorage', blocked);
		}
	},
	{
		storage: 'no room for the settings',
		block: () => {
			Storage.prototype.setItem = () => {
				throw new DOMException('full', 'QuotaExceededError');
			};
		}
	},
	{
		storage: 'a full store',
		block: () => {
			IDBObjectStore.prototype.put = () => {
				throw new DOMException('full', 'QuotaExceededError');
			};
		}
	}
]) {
	test(`with ${storage} a Reference image stays until the page closes, and the tab says so`, async ({
		page
	}) => {
		await page.addInitScript(block);
		await page.goto('/head/');
		await stageInk(page);
		const openTab = () => rail(page).getByRole('tab', { name: 'Reference' }).click();
		await openTab();
		await choose(page, TEST_IMAGE);
		await expect(pictureBehind(page)).toBeVisible();
		await expect(rail(page).getByRole('alert')).toHaveText(NOT_STORED);

		await page.getByRole('link', { name: 'headstart' }).click();
		await expect(pictureBehind(page)).toHaveCount(0);
		await page.getByRole('main').getByRole('link', { name: 'Head' }).first().click();
		await stageInk(page);
		await openTab();
		await expect(pictureBehind(page)).toBeVisible();
		await expect(rail(page).getByRole('alert')).toHaveText(NOT_STORED);

		await page.reload();
		await stageInk(page);
		await openTab();
		await expect(rail(page).getByRole('button', { name: 'Choose image' })).toBeVisible();
		await expect(pictureBehind(page)).toHaveCount(0);
	});
}

test('the four tab names fit in the Rail with every dot showing', async ({ page }) => {
	await page.addInitScript(
		([key, value]) => localStorage.setItem(key!, value!),
		[
			HEAD_SETTINGS,
			JSON.stringify({
				stored: null,
				chords: 'straight',
				box: false,
				layers: {},
				tab: 'reference',
				headLocked: true,
				shape: { earLength: 0.1 }
			})
		]
	);
	await page.goto('/head/');
	await stageInk(page);
	await choose(page, TEST_IMAGE);
	const tabs = rail(page).getByRole('tab');
	await expect(tabs).toHaveText(['Pose', 'Shape', 'Layers', 'Reference']);
	await expect(rail(page).getByRole('tab', { name: 'changed' })).toHaveCount(4);
	const list = rail(page).getByRole('tablist');
	expect(await list.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});
