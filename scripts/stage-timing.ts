import { execFileSync, spawn } from 'node:child_process';
import { cpus, platform, release, totalmem } from 'node:os';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { SHAPE_PARTS } from '#lib/guides/head/shape.ts';
import { LINUX_CARD_ARGS } from './graphics-card.ts';
import { settingNamed } from './settings.ts';

const { values: options, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		slider: { type: 'string', default: 'earLength' },
		look: { type: 'boolean', default: false }
	}
});
const base = positionals[0] ?? 'http://localhost:4173';
const { part, label: sliderName } = settingNamed(options.slider);
const partName = SHAPE_PARTS.find(({ id }) => id === part)!.label;
const CPU_SLOWDOWN = 4;
const HAIRSTYLE = 'Long';

// shortcut: slows the worker on Linux only, pin threads another way when the timing machine is not Linux
const SLOWS_WORKER = platform() === 'linux';

function workerThreads(): string[] {
	const rows = execFileSync('ps', ['-eLo', 'tid=,pid=,ppid=,comm='], { encoding: 'utf8' })
		.trim()
		.split('\n')
		.map((row) => row.trim().split(/\s+/));
	const parents = new Map(rows.map(([, pid, ppid]) => [pid, ppid]));
	const isOurs = (pid?: string): boolean =>
		pid !== undefined && (pid === String(process.pid) || isOurs(parents.get(pid)));
	return rows
		.filter(([, pid, , name]) => name === 'DedicatedWorker' && isOurs(pid))
		.map(([tid]) => tid!);
}

// CDP throttles pages only, so the worker shares one CPU with busy loops.
// shortcut: only the worker thread is slowed, not V8's helper threads, so a cold first mesh is slowed less than a warm one; pin those too when that number must be exact
let workerSlowed = false;
const pinned = new Set<string>();
let started = 0;
async function slowWorker() {
	started++;
	const cpu = String(cpus().length - 1);
	const newThreads = () => workerThreads().filter((thread) => !pinned.has(thread));
	// the browser tells of a worker a moment before its thread has its name
	let threads = newThreads();
	for (let tries = 0; pinned.size + threads.length < started && tries < 100; tries++) {
		await new Promise((done) => setTimeout(done, 20));
		threads = newThreads();
	}
	if (workerThreads().length === 0) throw new Error('found no worker thread');
	for (const thread of threads) {
		execFileSync('taskset', ['-cp', cpu, thread]);
		pinned.add(thread);
	}
	// the neck and the hair have workers of their own, which share that CPU
	if (workerSlowed) return;
	const untilWeExit = `while kill -0 ${process.pid} 2>/dev/null; do :; done`;
	for (let i = 1; i < CPU_SLOWDOWN; i++)
		spawn('taskset', ['-c', cpu, 'sh', '-c', untilWeExit], { stdio: 'ignore' }).unref();
	workerSlowed = true;
}

const browser = await chromium.launch({
	headless: false,
	args: ['--ignore-gpu-blocklist', ...LINUX_CARD_ARGS]
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
if (SLOWS_WORKER) {
	// shortcut: the worker of a PNG ends before it can be slowed, so a saved file is ready sooner here than on a slow machine; keep one worker for a whole save when that time must be exact
	const slowThenRun = async (sessionId: string, { type, url }: { type: string; url: string }) => {
		if (type === 'worker' && !url.includes('png.worker')) await slowWorker();
		const message = JSON.stringify({ id: 1, method: 'Runtime.runIfWaitingForDebugger' });
		await cdp.send('Target.sendMessageToTarget', { sessionId, message });
	};
	cdp.on(
		'Target.attachedToTarget',
		({ sessionId, targetInfo }) => void slowThenRun(sessionId, targetInfo)
	);
	await cdp.send('Target.setAutoAttach', {
		autoAttach: true,
		waitForDebuggerOnStart: true,
		flatten: false
	});
}

if (options.look)
	await page.addInitScript(() => {
		if (localStorage.getItem('headstart:v2:head')) return;
		localStorage.setItem(
			'headstart:v2:head',
			JSON.stringify({ stored: null, chords: 'wrap', box: false, layers: {}, look: true })
		);
	});
const stage = page.getByRole('region', { name: 'Stage' });
await page.goto(`${base}/head/`);
await stage.and(page.locator('[aria-busy="false"]')).waitFor();

const gpu = await page.evaluate(() => {
	const gl = document.createElement('canvas').getContext('webgl2');
	const info = gl?.getExtension('WEBGL_debug_renderer_info');
	return info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'unknown';
});
console.log(
	`machine: ${cpus()[0]?.model.trim() ?? 'unknown CPU'}, ${cpus().length} threads, ${Math.round(totalmem() / 2 ** 30)} GB, ${platform()} ${release()}`
);
console.log(`gpu: ${gpu}`);
console.log(
	`cpu slowdown: ${CPU_SLOWDOWN}x, ${workerSlowed ? 'main thread and mesh worker' : 'main thread only: mesh times are those of this machine'}`
);

await page.getByRole('button', { name: 'Start lesson' }).click();
const bar = page.getByRole('region', { name: 'Lesson' });
const count = Number((await bar.getByText(/^Step 1 of \d+$/).textContent())!.split(' of ')[1]);
for (let n = 2; n <= count; n++) {
	await page.getByRole('button', { name: 'Next' }).click();
	await bar.getByText(`Step ${n} of ${count}`).waitFor();
	await stage.and(page.locator('[aria-busy="false"]')).waitFor();
}

const box = (await stage.boundingBox())!;
const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
async function dragStage() {
	await page.evaluate(() => {
		const w = window as unknown as { stageFrames: number; counting: boolean };
		w.stageFrames = 0;
		w.counting = true;
		const tick = () => {
			w.stageFrames++;
			if (w.counting) requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	});
	const started = Date.now();
	await page.mouse.move(x, y);
	await page.mouse.down();
	for (let i = 0; i < 180; i++)
		await page.mouse.move(x + 200 * Math.sin(i / 20), y + 60 * Math.cos(i / 30));
	await page.mouse.up();
	const seconds = (Date.now() - started) / 1000;
	const frames = await page.evaluate(() => {
		const w = window as unknown as { stageFrames: number; counting: boolean };
		w.counting = false;
		return w.stageFrames;
	});
	return `${(frames / seconds).toFixed(0)} fps over ${seconds.toFixed(1)} s`;
}
const drag = await dragStage();

await page.getByRole('button', { name: 'Strong' }).click();
const strongDrag = await dragStage();
const cone = page.getByRole('checkbox', { name: 'Cone of vision' });
await cone.check();
const coneDrag = await dragStage();
await cone.uncheck();
await page.getByRole('button', { name: 'Flat' }).click();

const measured = () =>
	page.evaluate(() =>
		performance.getEntriesByType('measure').map((m) => [m.name, m.duration] as const)
	);
const measures = await measured();

await page.getByRole('tab', { name: 'Shape' }).click();
await page.getByRole('radio', { name: 'Eyes' }).check();
const atViewer = page.getByRole('checkbox', { name: 'Look at the viewer' });
await atViewer.check();
const gazeDrag = await dragStage();
await atViewer.uncheck();
const built = (await measured()).length - measures.length;

// the last Step shows every line that the Free view has, so it is the slowest one to reshape
await page.getByRole('radio', { name: partName }).check();
// only a build begun after the last release counts, not one that an earlier change asked for
await page.evaluate(() =>
	addEventListener(
		'pointerup',
		({ timeStamp }) => performance.mark('release', { startTime: timeStamp }),
		{ capture: true }
	)
);
async function fullAfterRelease(name: string) {
	const built = await page.waitForFunction((name) => {
		const release = performance.getEntriesByName('release').at(-1)!;
		const full = performance
			.getEntriesByType('measure')
			.find((made) => made.name.startsWith(name) && made.startTime >= release.startTime);
		return (
			full && { wait: full.startTime + full.duration - release.startTime, build: full.duration }
		);
	}, name);
	return (await built.jsonValue())!;
}
const SLIDE = { ms: 6000, every: 50 };
async function holdSlider(name: string) {
	const input = page.getByRole('slider', { name, exact: true });
	await input.scrollIntoViewIfNeeded();
	const box = (await input.boundingBox())!;
	const slideAt = (part: number) =>
		page.mouse.move(box.x + box.width * (0.5 + 0.45 * part), box.y + box.height / 2);
	await slideAt(0);
	await page.mouse.down();
	for (let ms = 0; ms < SLIDE.ms; ms += SLIDE.every) {
		await slideAt(Math.sin(ms / 700));
		await page.waitForTimeout(SLIDE.every);
	}
}
await holdSlider(sliderName);
const whileHeld = (await measured()).slice(measures.length);
await page.mouse.up();
const full = await fullAfterRelease('mesh ');

await page.getByRole('button', { name: 'Close' }).click();
await page.getByRole('tab', { name: 'Layers' }).click();
const lookSwitch = page.getByRole('checkbox', { name: 'Finished look' });
await lookSwitch.check();
await stage.and(page.locator('[aria-busy="false"]')).waitFor();
const askedHair = Date.now();
await page.getByRole('combobox', { name: 'Hairstyle' }).selectOption(HAIRSTYLE);
await page.waitForFunction(() => performance.getEntriesByName('hair').length > 0);
await stage.and(page.locator('[aria-busy="false"]')).waitFor();
const hairWait = Date.now() - askedHair;
const firstHair = (await measured()).filter(([name]) => /hair/.test(name));
const hairDrag = await dragStage();
await page.getByRole('tab', { name: 'Shape' }).click();
await page.getByRole('radio', { name: partName }).check();
const beforeHair = (await measured()).length;
await holdSlider(sliderName);
const hairHeld = (await measured()).slice(beforeHair);
await page.mouse.up();
// hair has no rough form, so the last one can be under way at the release
async function hairAfterRelease() {
	await stage.and(page.locator('[aria-busy="false"]')).waitFor();
	return page.evaluate(() => {
		const release = performance.getEntriesByName('release').at(-1)!;
		const last = performance.getEntriesByName('hair').at(-1)!;
		// the hair does not follow every slider
		if (last.startTime + last.duration < release.startTime) return undefined;
		return { build: last.duration, wait: last.startTime + last.duration - release.startTime };
	});
}
const hairAfter = await hairAfterRelease();
await page.getByRole('tab', { name: 'Layers' }).click();
await page.getByRole('combobox', { name: 'Hairstyle' }).selectOption('None');
if (!options.look) await lookSwitch.uncheck();
const beforeNeck = (await measured()).length;
const asked = Date.now();
await page.getByRole('checkbox', { name: 'Neck and shoulders' }).check();
await page.waitForFunction(() => performance.getEntriesByName('neck on the Stage').length > 0);
const neckWait = Date.now() - asked;
await stage.and(page.locator('[aria-busy="false"]')).waitFor();
const fullNeckWait = Date.now() - asked;
const neckBuilds = (await measured()).slice(beforeNeck).filter(([name]) => name !== 'torso');
const neckDrag = await dragStage();

await page.getByRole('tab', { name: 'Pose' }).click();
const move = page.getByRole('radiogroup', { name: 'Drag moves' });
await move.getByRole('radio', { name: 'Head' }).check();
const beforeBend = (await measured()).length;
const bendDrag = await dragStage();
const whileBent = (await measured()).slice(beforeBend);
const fullNeck = await fullAfterRelease('neck full');

await page.getByRole('tab', { name: 'Shape' }).click();
await page.getByRole('radio', { name: 'Face' }).check();
const beforeWidth = (await measured()).length;
await holdSlider('Neck width');
await page.mouse.up();
const settled = await page.waitForFunction(
	(from) =>
		performance
			.getEntriesByType('measure')
			.slice(from)
			.some(({ name }) => name === 'neck full'),
	beforeWidth
);
await settled.dispose();
const widthBuilds = (await measured()).slice(beforeWidth);

await page.getByRole('tab', { name: 'Layers' }).click();
await lookSwitch.check();
await page.getByRole('combobox', { name: 'Hairstyle' }).selectOption(HAIRSTYLE);
await stage.and(page.locator('[aria-busy="false"]')).waitFor();
// the hair of one drag with the neck on, next to the neck of the same drag
async function hairOnNeck(dragged: string, drag: () => Promise<string | void>) {
	const before = (await measured()).length;
	const fps = await drag();
	const made = (await measured()).slice(before);
	return {
		dragged,
		fps,
		made,
		hair: await hairAfterRelease(),
		// the Stage does not wait for the full neck
		neck: await fullAfterRelease('neck full')
	};
}
const hairsOnNeck = [await hairOnNeck('head against the body', dragStage)];
await page.getByRole('tab', { name: 'Shape' }).click();
for (const name of ['Neck width', 'Chin length'])
	hairsOnNeck.push(
		await hairOnNeck(name, async () => {
			await holdSlider(name);
			await page.mouse.up();
		})
	);

// the usual drag over an image: first with all that the figure can have, then with less
await page.getByRole('tab', { name: 'Pose' }).click();
await move.getByRole('radio', { name: 'Both' }).check();
await page.getByRole('tab', { name: 'Reference' }).click();
await page.locator('input[type="file"]').setInputFiles('src/lib/design/test-image.png');
await page.getByRole('slider', { name: 'Head see-through' }).waitFor();
// Move image is on after the choice, so the first drag moves the image
const imageMoved = await dragStage();
await page.getByRole('button', { name: 'Lock image' }).click();
const imageDrags = [{ on: `neck and ${HAIRSTYLE}`, fps: await dragStage() }];
async function oraTime() {
	await stage.and(page.locator('[aria-busy="false"]')).waitFor();
	const from = Date.now();
	const saved = page.waitForEvent('download', { timeout: 120_000 });
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await page.getByRole('menuitem', { name: 'ORA, A4 upright' }).click();
	await saved;
	return Date.now() - from;
}
const hairyOraTimes = [await oraTime(), await oraTime()];
await page.getByRole('tab', { name: 'Layers' }).click();
await page.getByRole('combobox', { name: 'Hairstyle' }).selectOption('None');
if (!options.look) await lookSwitch.uncheck();
imageDrags.push({ on: 'neck', fps: await dragStage() });
const oraTimes = [await oraTime(), await oraTime()];
const neckSwitch = page.getByRole('checkbox', { name: 'Neck and shoulders' });
await neckSwitch.uncheck();
imageDrags.push({ on: 'head alone', fps: await dragStage() });
await neckSwitch.check();
await page.getByRole('tab', { name: 'Pose' }).click();
await move.getByRole('radio', { name: 'Head' }).check();

// the Steps with lines on the skin of the neck
const NECK_STEPS = [
	...[
		'neck-sides',
		'collarbones',
		'bone-cylinder',
		'bone-contours',
		'side-muscle',
		'muscle-contours'
	],
	...['trapezius', 'throat', 'vein'],
	...['outline', 'turn-body']
];
const onSteps: { slug: string; drag: string; made: typeof measures }[] = [];
for (const slug of NECK_STEPS) {
	// the pose and Move stay as they are after a load
	await page.goto(`${base}/head/neck/${slug}/`);
	await stage.and(page.locator('[aria-busy="false"]')).waitFor();
	const before = (await measured()).length;
	onSteps.push({ slug, drag: await dragStage(), made: (await measured()).slice(before) });
}

const spread = (name: string, from: typeof measures) => {
	const all = from
		.filter(([each]) => each.startsWith(name))
		.map(([, ms]) => ms)
		.sort((a, b) => a - b);
	const at = (part: number) => all[Math.floor(part * (all.length - 1))]?.toFixed(0);
	return `median ${at(0.5)} ms, slowest ${at(1)} ms, ${all.length} times`;
};

for (const [name, ms] of measures) console.log(`${name}: ${ms.toFixed(0)} ms`);
console.log(`drag: ${drag}`);
for (const [name, ms] of firstHair) console.log(`first ${name}: ${ms.toFixed(0)} ms`);
console.log(`${HAIRSTYLE} chosen to hair on the Stage: ${hairWait} ms`);
console.log(`drag, ${HAIRSTYLE}: ${hairDrag}`);
console.log(`${sliderName}, hair while dragging: ${spread('hair', hairHeld)}`);
console.log(
	`${sliderName}, new shape on the Stage beside the hair: ${spread('shape on the Stage', hairHeld)}`
);
if (hairAfter)
	console.log(
		`${sliderName}, last hair: ${hairAfter.build.toFixed(0)} ms, on the Stage ${hairAfter.wait.toFixed(0)} ms after release`
	);
console.log(`drag, Strong lens: ${strongDrag}`);
console.log(`drag, Strong lens, cone of vision on: ${coneDrag}`);
for (const [name, ms] of neckBuilds) console.log(`${name}, with the torso: ${ms.toFixed(0)} ms`);
console.log(`neck switched on to neck on the Stage: ${neckWait} ms`);
console.log(`neck switched on to full neck on the Stage: ${fullNeckWait} ms`);
console.log(`drag, neck on: ${neckDrag}`);
console.log(`head against the body, drag: ${bendDrag}`);
console.log(`head against the body, bend: ${spread('neck bend', whileBent)}`);
console.log(`head against the body, rough neck: ${spread('neck rough', whileBent)}`);
console.log(`head against the body, full neck while dragging: ${spread('neck full', whileBent)}`);
console.log(
	`head against the body, full neck after release: ${fullNeck.build.toFixed(0)} ms, ${fullNeck.wait.toFixed(0)} ms from release`
);
console.log(`Neck width, rough neck and torso: ${spread('neck rough', widthBuilds)}`);
console.log(`Neck width, full neck and torso: ${spread('neck full', widthBuilds)}`);
for (const { dragged, fps, made, neck, hair } of hairsOnNeck) {
	const label = `${dragged}, ${HAIRSTYLE}`;
	const after = (last: typeof hair) =>
		last
			? `${last.build.toFixed(0)} ms, ${last.wait.toFixed(0)} ms from release`
			: 'not built after the release';
	if (fps) console.log(`${label}, drag: ${fps}`);
	console.log(`${label}, hair while dragging: ${spread('hair', made)}`);
	console.log(`${label}, rough neck while dragging: ${spread('neck rough', made)}`);
	console.log(`${label}, last hair: ${after(hair)}`);
	console.log(`${label}, full neck after release: ${after(neck)}`);
}
for (const { slug, drag, made } of onSteps) {
	console.log(`${slug}, head against the body, drag: ${drag}`);
	console.log(`${slug}, neck lines: ${spread('neck lines', made)}`);
	console.log(`${slug}, bend: ${spread('neck bend', made)}`);
	console.log(`${slug}, rough neck: ${spread('neck rough', made)}`);
}
console.log(`image moved, neck and ${HAIRSTYLE}: ${imageMoved}`);
for (const { on, fps } of imageDrags)
	console.log(`drag, image behind a see-through figure, ${on}: ${fps}`);
console.log(
	`ORA file, A4 upright, neck, image and ${HAIRSTYLE}: first of the page ${hairyOraTimes[0]} ms, second ${hairyOraTimes[1]} ms`
);
console.log(
	`ORA file, A4 upright, neck and image: first ${oraTimes[0]} ms, second ${oraTimes[1]} ms`
);
console.log(`drag, eyes on the viewer: ${gazeDrag}, ${built} forms or lines built`);

console.log(`${sliderName}, rough mesh: ${spread('rough ', whileHeld)}`);
console.log(`${sliderName}, lines on the main thread: ${spread('lines', whileHeld)}`);
console.log(`${sliderName}, new shape on the Stage: ${spread('shape on the Stage', whileHeld)}`);
console.log(`${sliderName}, full mesh after release: ${full.build.toFixed(0)} ms`);
console.log(`${sliderName}, release to full mesh: ${full.wait.toFixed(0)} ms`);
await browser.close();
