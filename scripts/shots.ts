import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Page } from '@playwright/test';
import { createServer } from 'vite';
import { framesOf, isLinedUp, sameBend, withinLimits, BEND_LIMITS } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { FIGURE_ZOOM, framed } from '#lib/guides/head/framing.ts';
import { neckOf, type Neck } from '#lib/guides/head/form/neck.ts';
import { LONGER_SIDE } from '#lib/guides/head/reference-image.ts';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import { GAZE_REACH } from '#lib/guides/head/gaze.ts';
import { cameraOf, LENSES } from '#lib/guides/head/lens.ts';
import { facingSide, shiftTo } from '#lib/guides/head/projection.ts';
import { HAIR_COLOURS, HAIRSTYLES, SKIN_TONES, showsLook } from '#lib/guides/head/look.ts';
import { NEUTRAL, STARTING_POINTS } from '#lib/guides/head/shape.ts';
import { defaultValues, type SettingValues, type Vec3 } from '#lib/guides/lesson.ts';
import { addressesOf } from '#lib/guides/route.ts';
import type { HeadView } from '#lib/state/head.svelte.ts';
import { shapeNamed, stop } from './settings.ts';

const OUT = 'shots';
const MAX_PAGES = 4;
const FREE = 'free';
const USAGE = `usage: pnpm shots [options] <lesson>/<step> | ${FREE} ...
  --neck             the neck and shoulders too, in the Free view
  --turn <degrees>   the head turned against the body, -60 to 60, in the Free view (with the neck) or the Neck Lesson
  --lean <degrees>   the head leaned against the body, -30 to 30, in the same places
  --nod <degrees>    the head nodded against the body, -45 (down) to 45 (back), in the same places
                     write a negative number as --lean=-30
  --look             the Finished look, in the Free view or on the Step Outline
  --skin <tone>      its skin tone: ${SKIN_TONES.map(({ id }) => id).join(', ')}; give it again to compare tones
  --hair <style>     its hairstyle: ${HAIRSTYLES.map(({ id }) => id).join(', ')}; give it again to compare styles
  --hair-colour <c>  its hair colour: ${HAIR_COLOURS.map(({ id }) => id).join(', ')}; give it again to compare colours
  --gaze <r>,<u>     the eyes this many degrees to the right and up, or "viewer"
  --image <file>     this Reference image behind the head
  --image-size <n>   its size, 20 to 400
  --image-at <r>,<u>  its middle this many R to the right and up from the middle of the ball, as far as it can go
  --image-flip       it is flipped
  --image-opacity <n>  how strong the image is, 0 to 100
  --see-through <n>  how see-through the figure is, 0 to 100
  --back             the view from the back too
  --mild, --strong   these lenses too
  --shape <shape>    low, neutral, high, man, woman or <setting>=<value>,...; give it again to compare shapes
  --zoom <part>      a close-up of this part of the head
  --pages            the whole page at 1280x800 and 390x844, in the default pose
  --out <name>       the name of the picture, for one Step`;
const VIEWS: Record<string, Partial<HeadView>> = {
	'default pose': {},
	front: { yaw: 0, up: 0 },
	side: { yaw: 90, up: 0 },
	'other side': { yaw: -45, up: 0 },
	'from above': { up: -40 },
	'from below': { up: 40 }
};
const PAGES = { '1280x800': [1280, 800], '390x844': [390, 844] } as const;
const FROM_BEHIND: typeof VIEWS = {
	back: { yaw: 180, up: 0 },
	'three-quarter back': { yaw: 145 },
	'other side': { yaw: -145 },
	side: { yaw: 90, up: 0 },
	'from above': { yaw: 180, up: -40 },
	'from below': { yaw: 180, up: 40 }
};
// the Points in the middle of each part
const PARTS: Record<string, readonly string[]> = {
	brow: ['brow-peak'],
	eye: ['pupil'],
	nose: ['nose-tip'],
	mouth: ['mouth-front'],
	chin: ['chin-point'],
	jaw: ['jaw-corner'],
	cheek: ['cheek-point'],
	ear: ['ear-corner', 'ear-lobe']
};
const NECK_PARTS: Record<string, (places: Neck['places']) => Vec3> = {
	pit: ({ PIT }) => PIT,
	nape: ({ KNOB: [x, y, z] }) => [x, y + 0.3, z],
	shoulder: ({ SHOULDER: [x, y] }) => [0.7 * x, y, -0.2]
};
const ALL_PARTS = [...Object.keys(PARTS), ...Object.keys(NECK_PARTS)];

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		neck: { type: 'boolean' },
		turn: { type: 'string', default: '0' },
		lean: { type: 'string', default: '0' },
		nod: { type: 'string', default: '0' },
		look: { type: 'boolean' },
		skin: { type: 'string', multiple: true },
		hair: { type: 'string', multiple: true },
		'hair-colour': { type: 'string', multiple: true },
		gaze: { type: 'string', default: '0,0' },
		image: { type: 'string' },
		'image-size': { type: 'string' },
		'image-at': { type: 'string' },
		'image-flip': { type: 'boolean' },
		'image-opacity': { type: 'string' },
		'see-through': { type: 'string' },
		back: { type: 'boolean' },
		mild: { type: 'boolean' },
		strong: { type: 'boolean' },
		shape: { type: 'string', multiple: true, default: ['neutral'] },
		zoom: { type: 'string' },
		pages: { type: 'boolean' },
		out: { type: 'string' }
	}
});
const addresses = [...new Set(positionals)];
// shortcut: head-only, as Stage.svelte is; take the guide from the address when a second guide gets a Stage.
const known = [
	FREE,
	...addressesOf(HEAD_MODEL.resolve(defaultValues(HEAD_MODEL.settings)).lessons)
];
const unknown = addresses.filter((address) => !known.includes(address));
if (unknown.length > 0) stop(`shots: no Step ${unknown.join(', ')}`);
if (addresses.length === 0) stop(USAGE);
if (values.out && addresses.length > 1) stop('shots: --out names one picture, so give one Step');
if (values.zoom && !ALL_PARTS.includes(values.zoom))
	stop(`shots: no part "${values.zoom}"; the parts are ${ALL_PARTS.join(', ')}`);
const bend = {
	turn: Number(values.turn),
	lean: Number(values.lean),
	nod: Number(values.nod)
};
for (const name of ['turn', 'lean', 'nod'] as const)
	if (!(values[name].trim() && Math.abs(bend[name]) <= BEND_LIMITS[name]))
		stop(
			`shots: --${name} goes from ${-BEND_LIMITS[name]} to ${BEND_LIMITS[name]}, not "${values[name]}"`
		);
if (!sameBend(bend, withinLimits(bend)))
	stop(
		`shots: turned and leaned like that, the head nods from ${withinLimits({ ...bend, nod: -90 }).nod} to ${withinLimits({ ...bend, nod: 90 }).nod}`
	);
const stepOf = (address: string) =>
	address === FREE ? undefined : { slug: address.split('/')[1]! };
const onFigure = (address: string) => address === FREE || address.startsWith('neck/');
const neck =
	values.neck ||
	!isLinedUp(bend) ||
	Object.hasOwn(NECK_PARTS, values.zoom ?? '') ||
	addresses.some((address) => address !== FREE && onFigure(address));
if (neck && !addresses.every(onFigure))
	stop(
		`shots: the body is in the Free view and the Neck Lesson only, so ask for ${FREE} or neck/<Step>`
	);
const chosen = <Option extends { id: string }>(
	what: string,
	options: readonly Option[],
	names: readonly string[]
) =>
	names.map(
		(name) =>
			options.find(({ id }) => id === name) ??
			stop(`shots: no ${what} "${name}"; choose from ${options.map(({ id }) => id).join(', ')}`)
	);
const looks = chosen('skin tone', SKIN_TONES, values.skin ?? ['light']).flatMap((tone) =>
	chosen('hairstyle', HAIRSTYLES, values.hair ?? ['none']).flatMap((style) =>
		chosen('hair colour', HAIR_COLOURS, values['hair-colour'] ?? ['brown']).map((colour) => ({
			tone,
			style,
			colour
		}))
	)
);
const look = values.look || !!(values.skin ?? values.hair ?? values['hair-colour']);
if (look && !addresses.every((address) => showsLook(stepOf(address))))
	stop(`shots: the Finished look shows on ${FREE} and the Step outline only`);
const [right = NaN, up = NaN] = values.gaze.split(',').map(Number);
const atViewer = values.gaze === 'viewer';
if (!atViewer && !(Math.hypot(right, up) <= GAZE_REACH))
	stop(
		`shots: --gaze is "viewer" or <right>,<up>, at most ${GAZE_REACH}° together, not "${values.gaze}"`
	);
if (values.image && !existsSync(values.image)) stop(`shots: no file ${values.image}`);
const imageSliders = (
	[
		['image-size', 'Image size', 20, 400],
		// see-through first: at 0% opacity it is disabled
		['see-through', 'Head see-through', 0, 100],
		['image-opacity', 'Image opacity', 0, 100]
	] as const
).flatMap(([option, label, min, max]) => {
	const value = values[option];
	if (value === undefined) return [];
	if (!values.image) stop(`shots: --${option} needs --image <file>`);
	if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max)
		stop(`shots: --${option} goes from ${min} to ${max}, not "${value}"`);
	return [{ label, value }];
});
for (const option of ['image-at', 'image-flip'] as const)
	if (values[option] !== undefined && !values.image)
		stop(`shots: --${option} needs --image <file>`);
const imageAt = values['image-at']?.split(',').map((each) => (each.trim() ? Number(each) : NaN));
if (imageAt && !(imageAt.length === 2 && imageAt.every(Number.isFinite)))
	stop(`shots: --image-at is <right>,<up>, not "${values['image-at']}"`);
// hair has a back too
const views =
	values.zoom === 'nape'
		? FROM_BEHIND
		: look || values.back
			? { ...VIEWS, back: { yaw: 180, up: 0 } }
			: VIEWS;
const shapes = values.shape.map((name) => ({ name, shape: shapeNamed(name) }));

const lenses = LENSES.filter(
	({ label }) =>
		label === 'Flat' || (label === 'Mild' && values.mild) || (label === 'Strong' && values.strong)
);
const shots = lenses.flatMap(({ label, fov }) =>
	Object.entries(values.pages ? { 'default pose': {} } : views).flatMap(([name, view]) =>
		(values.pages ? Object.entries(PAGES) : [['', [1280, 1200]] as const]).flatMap(
			([size, [width, height]]) =>
				looks.flatMap(({ tone, style, colour }) =>
					shapes.map(({ name: shapeName, shape }) => ({
						skin: tone.id,
						hairstyle: style.id,
						hairColour: colour.id,
						start: STARTING_POINTS.find(({ id }) => id === shapeName)?.id ?? 'neutral',
						label: [
							name,
							`${label} lens`,
							size,
							shapeName,
							...(look ? [tone.label, style.label, colour.label] : [])
						]
							.filter(Boolean)
							.join(', '),
						view: { ...view, lens: fov },
						viewport: { width, height },
						shape
					}))
				)
		)
	)
);
type Shot = (typeof shots)[number];

const server = await createServer({ logLevel: 'warn', server: { port: 0, watch: null } });
const browser = await chromium.launch();
try {
	await server.listen();
	const base = server.resolvedUrls!.local[0]!;
	const { HeadSettings, VIEW_RANGES } = (await server.ssrLoadModule(
		'/src/lib/state/head.svelte.ts'
	)) as typeof import('#lib/state/head.svelte.ts');

	const partShift = (part: string, view: HeadView, shape: SettingValues) => {
		const { points } = HEAD_MODEL.resolve(shape).records;
		const ofNeck = NECK_PARTS[part];
		const places = ofNeck
			? [framesOf(bend).toHead(ofNeck(neckOf({ ...NEUTRAL, ...shape }).places))]
			: PARTS[part]!.map((id) => points.find((point) => point.id === id)!.at);
		const near = places.map(([x, y, z]): Vec3 => [facingSide(view) * x, y, z]);
		const to = shiftTo(near, view, cameraOf(view.lens));
		if (!neck) return to;
		// from the middle of the figure, where its picture stands
		const size = { width: 2, height: 2 };
		const onBody = { head: headOf({ ...NEUTRAL, ...shape }), bend };
		const middle = framed(onBody, view, cameraOf(view.lens), size, 1, { right: 0, up: 0 });
		const smaller = middle.zoom / FIGURE_ZOOM;
		return {
			right: smaller * (to.right - middle.shift.right),
			up: smaller * (to.up - middle.shift.up)
		};
	};

	const stored = ({ view, shape, start, skin, hairstyle, hairColour }: Shot) => {
		const items: [string, string][] = [];
		const storage = {
			getItem: () => null,
			setItem: (key: string, value: string) => void items.push([key, value])
		};
		const settings = new HeadSettings({ storage, target: new EventTarget() });
		settings.startFrom(start);
		settings.reshape(shape);
		// the views are of the body, and the head moves on it
		settings.bodyShown = !isLinedUp(bend);
		if (settings.bodyShown) settings.bendTo(bend);
		settings.adjust(view);
		settings.neck = neck;
		settings.look = look;
		Object.assign(settings, { skin, hairstyle, hairColour });
		if (atViewer) settings.lookAtViewer = true;
		else settings.gaze = { right, up };
		if (values.zoom) {
			settings.adjust({ zoom: VIEW_RANGES.zoom.max / (neck ? FIGURE_ZOOM : 1) });
			const { right, up } = partShift(values.zoom, settings.view, shape);
			settings.adjust({ shiftRight: right, shiftUp: up });
		}
		return items;
	};

	// Move image is on after a choice
	const moveImage = async (page: Page, right: number, up: number) => {
		const stage = page.getByRole('region', { name: 'Stage' });
		await stage.scrollIntoViewIfNeeded();
		const image = (await stage.getByRole('img', { name: 'behind the head' }).boundingBox())!;
		const canvas = (await stage.locator('canvas').boundingBox())!;
		const sized = Number(values['image-size'] ?? 100) / 100;
		const scale = Math.max(image.width, image.height) / (LONGER_SIDE * sized);
		const [x, y] = [canvas.x + canvas.width / 2, canvas.y + canvas.height / 2];
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x + right * scale, y - up * scale);
		await page.mouse.up();
	};

	const shoot = async (address: string, shot: Shot) => {
		const page = await browser.newPage({ viewport: shot.viewport });
		await page.addInitScript((items) => {
			for (const [key, value] of items) localStorage.setItem(key, value);
		}, stored(shot));
		await page.goto(address === FREE ? `${base}head/` : `${base}head/${address}/`);
		const stage = page.getByRole('region', { name: 'Stage' });
		await stage.and(page.locator('[aria-busy="false"]')).waitFor();
		if (values.image) {
			await page.getByRole('tab', { name: 'Reference' }).click();
			await page.locator('input[type="file"]').setInputFiles(values.image);
			await page
				.getByRole('button', { name: 'Remove' })
				.or(page.getByRole('alert').filter({ hasText: /\S/ }))
				.first()
				.waitFor();
			const refused = await page.getByRole('alert').textContent();
			if (refused?.trim()) throw new Error(`${values.image}: ${refused.trim()}`);
			if (values['image-flip'])
				await page.getByRole('checkbox', { name: 'Flip the image' }).check();
			const fill = async (sliders: typeof imageSliders) => {
				for (const { label, value } of sliders)
					await page.getByRole('slider', { name: label }).fill(value);
			};
			// the size sets how far the image can go, and at 0% opacity it cannot be moved
			await fill(imageSliders.filter(({ label }) => label === 'Image size'));
			if (imageAt) await moveImage(page, imageAt[0]!, imageAt[1]!);
			await fill(imageSliders.filter(({ label }) => label !== 'Image size'));
		}
		const png = values.pages
			? await page.screenshot({ fullPage: true })
			: await stage.screenshot({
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
				job.png = await shoot(job.address, job);
		})
	);

	const compared = shapes.length * looks.length;
	const columns = compared > 1 ? compared : values.pages ? 2 : 3;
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
				main { display: grid; grid-template-columns: repeat(${columns}, ${values.pages ? 'max-content' : '1fr'}); gap: 16px }
				figure { margin: 0 }
				img { width: ${values.pages ? 'auto' : '100%'} }
			</style><h1>${address}</h1><main>${figures.join('')}</main>`
		);
		const path = join(
			OUT,
			`${(values.out ?? address.replace('/', '-')).replace(/\.png$/, '')}.png`
		);
		mkdirSync(dirname(path), { recursive: true });
		await sheet.screenshot({ path, fullPage: true });
		console.log(path);
	}
} finally {
	await browser.close();
	await server.close();
}
