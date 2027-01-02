<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Button from '#lib/components/Button.svelte';
	import ControlPanel from '#lib/components/ControlPanel.svelte';
	import Dial from '#lib/components/Dial.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import Field from '#lib/components/Field.svelte';
	import GuideCard from '#lib/components/GuideCard.svelte';
	import GuideList from '#lib/components/GuideList.svelte';
	import Header from '#lib/components/Header.svelte';
	import LayerList from '#lib/components/LayerList.svelte';
	import LensCompare from '#lib/components/LensCompare.svelte';
	import LensDrawer from '#lib/components/LensDrawer.svelte';
	import LensNote from '#lib/components/LensNote.svelte';
	import LessonBar from '#lib/components/LessonBar.svelte';
	import BeginnerNotice from '#lib/components/BeginnerNotice.svelte';
	import HowToUseNotice from '#lib/components/HowToUseNotice.svelte';
	import LessonStarts from '#lib/components/LessonStarts.svelte';
	import LongLessonNote from '#lib/components/LongLessonNote.svelte';
	import Notice from '#lib/components/Notice.svelte';
	import ProportionNote from '#lib/components/ProportionNote.svelte';
	import PathItem from '#lib/components/PathItem.svelte';
	import RailCard from '#lib/components/RailCard.svelte';
	import RangeField from '#lib/components/RangeField.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import SaveMenu from '#lib/components/SaveMenu.svelte';
	import type { FailedSave } from '#lib/components/failed-save.ts';
	import StageToolbar from '#lib/components/StageToolbar.svelte';
	import Swatches from '#lib/components/Swatches.svelte';
	import TurnNote from '#lib/components/TurnNote.svelte';
	import { coneOf } from '#lib/guides/head/cone.ts';
	import { headOf } from '#lib/guides/head/field.ts';
	import { atViewer } from '#lib/guides/head/gaze.ts';
	import { bareView, HAIR_COLOURS, SKIN_TONES, type SkinTone } from '#lib/guides/head/look.ts';
	import { resolveHead } from '#lib/guides/head/model.ts';
	import { NEUTRAL } from '#lib/guides/head/shape.ts';
	import { FINISHED_NECK } from '#lib/guides/head/form/neck-forms.ts';
	import { highlightOf } from '#lib/guides/highlight.ts';
	import { learnerView, shapeNotes } from '#lib/guides/lesson.ts';
	import {
		HeadSettings,
		setHeadSettings,
		VIEW_RANGES,
		type BodyWay,
		type Tab
	} from '#lib/state/head.svelte.ts';
	import { GUIDES, readyGuides } from '#lib/guides/index.ts';
	import css from '#lib/styles/tokens.css?raw';
	import { ImageStore } from '#lib/state/image-store.svelte.ts';
	import testImage from './test-image.png';
	import StageSample from './StageSample.svelte';
	import { groupTokens } from './tokens.ts';

	const labels: Record<string, string> = {
		chrome: 'Chrome and state',
		tint: 'Guide group tints',
		line: 'Drawing lines',
		skin: 'Skin tones of the Finished look',
		hair: 'Hair colours of the Finished look',
		eye: 'Eyes of the Finished look',
		shadow: 'Shadow',
		type: 'Type ramp',
		font: 'Font',
		space: 'Space',
		radius: 'Radius',
		size: 'Size'
	};
	const order = Object.keys(labels);
	const groups = groupTokens(css).sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));

	const preview: Record<string, (token: string) => string> = {
		chrome: (token) => `background: var(--${token})`,
		tint: (token) => `background: var(--${token})`,
		line: (token) => `background: var(--${token})`,
		skin: (token) => `background: var(--${token})`,
		hair: (token) => `background: var(--${token})`,
		eye: (token) => `background: var(--${token})`,
		shadow: (token) => `box-shadow: var(--${token}); background: var(--raised)`,
		space: (token) => `width: var(--${token}); background: var(--ink); border: 0`,
		radius: (token) => `border-radius: var(--${token}); border: 2px solid var(--ink)`
	};

	setHeadSettings(new HeadSettings());
	const guide = resolveHead(NEUTRAL);
	const { free, figure, lessons, records } = guide;
	const full = lessons.find(({ id }) => id === 'construction')!;
	const ofNeck = lessons.find(({ id }) => id === 'neck')!;
	const steps = full.steps;
	const step = steps[4]!;
	const turnedShoulders = resolveHead(NEUTRAL, { turn: 40, lean: 0, nod: 0 })
		.lessons.find(({ id }) => id === 'neck')!
		.steps.find(({ slug }) => slug === 'shoulder-line')!;

	const movedSteps = (
		[
			['Shape note, one line', 'ears', { earLength: 0.15 }],
			['Shape note, two lines', 'ears', { earLength: 0.15, earsOut: 0.5 }],
			['Shape note, three lines, the most a Step has', 'eye-hollows', { hollowSize: 0.1 }],
			['Shape note for a hollow cheek', 'cheekbone', { cheeks: -0.14 }],
			['Shape note for a full cheek', 'cheekbone', { cheeks: 0.18 }]
		] as const
	).map(([label, slug, change]) => {
		const lesson = resolveHead({ ...NEUTRAL, ...change }).lessons.find(
			({ id }) => id === 'construction'
		)!;
		const index = lesson.steps.findIndex((each) => each.slug === slug);
		return { label, index, moved: lesson.steps[index]! };
	});

	// a control tried out here must not change the kept image of this browser
	const noStore = () => new ImageStore(() => Promise.reject(new Error('blocked')));
	const settingsWith = (images: ImageStore, ...changes: ((settings: HeadSettings) => void)[]) => {
		const settings = new HeadSettings(
			{
				storage: { getItem: () => null, setItem: () => {} },
				target: new EventTarget()
			},
			images
		);
		for (const change of changes) change(settings);
		return settings;
	};
	const demoSettings = (...changes: ((settings: HeadSettings) => void)[]) =>
		settingsWith(noStore(), ...changes);
	const blockedStore = noStore();
	void blockedStore.keep(new File([], 'image'));
	const onTab = (tab: Tab) => (settings: HeadSettings) => void (settings.tab = tab);
	const change = (settings: HeadSettings) => {
		settings.adjust({ yaw: -50, lens: 50 });
		settings.storeView();
		settings.setLayer('brow-line', false, true);
	};
	const neckOn = (settings: HeadSettings) => void (settings.neck = true);
	const movedView = demoSettings((settings) => {
		settings.adjust({ zoom: 3 });
		settings.move(-0.6, 0.2);
		settings.drags = 'view';
	});
	const withNeck = demoSettings((settings) => void (settings.neck = true));
	const toShoulder = demoSettings((settings) => {
		settings.neck = true;
		settings.adjust({ zoom: 3, shiftRight: -0.9, shiftUp: 0.8 });
	});
	const turned = (settings: HeadSettings) => {
		settings.neck = settings.bodyShown = true;
		settings.bendTo({ turn: 45, lean: -15, nod: -10 });
	};
	const turnedBody = demoSettings(turned);
	const turnedFigure = resolveHead(NEUTRAL, turnedBody.bend).figure.free;
	const storeBody = (settings: HeadSettings) => settings.storeBody();
	const lockBoth = (settings: HeadSettings) => {
		settings.headLocked = settings.bodyLocked = true;
	};
	const withImage = (settings: HeadSettings) =>
		settings.useImage({ url: testImage, width: 600, height: 800 });
	const moveImage = (settings: HeadSettings) => {
		settings.moveImage(0.4, -0.2);
		settings.imageSize = 140;
		settings.imageFlipped = true;
	};
	const lockImage = (settings: HeadSettings) => void (settings.drags = 'head');
	const faintImage = (settings: HeadSettings) => {
		withImage(settings);
		settings.imageOpacity = 60;
		settings.seeThrough = 40;
		settings.includeImage = false;
		moveImage(settings);
	};
	const hiddenImage = (settings: HeadSettings) => {
		withImage(settings);
		settings.imageOpacity = 0;
	};
	const badFile = (settings: HeadSettings) => settings.refuseImage();
	const imageAlone = demoSettings(withImage);
	const imageAndNeck = demoSettings(neckOn, withImage);
	const movedImage = demoSettings(onTab('reference'), withImage, moveImage);
	const coneOn = (settings: HeadSettings) => void (settings.cone = true);
	const strong = (settings: HeadSettings) => settings.adjust({ lens: 50 });
	const withCone = demoSettings(strong, coneOn, (settings) => settings.adjust({ zoom: 0.6 }));
	const coneNear = demoSettings(strong, coneOn, (settings) => settings.adjust({ zoom: 1.2 }));
	const coneInside = demoSettings(strong, coneOn, (settings) => settings.adjust({ zoom: 3 }));
	const sentenceOf = ({ camera, view, shift, cone }: HeadSettings) =>
		cone ? coneOf(camera, demoStage, view.zoom, shift)?.sentence : undefined;
	const coneAndNeck = demoSettings(neckOn, strong, coneOn);
	const bothLocked = demoSettings(turned, storeBody, lockBoth);
	const lockedHead = demoSettings((settings) => void (settings.headLocked = true));
	const onFigure = (settings: HeadSettings) => void (settings.bodyShown = true);
	const straightBody = demoSettings(onFigure);
	const face = (way: BodyWay) => (settings: HeadSettings) => settings.faceBody(way);
	const leftBody = demoSettings(onFigure, face('left'));
	const rightBody = demoSettings(turned, face('right'));
	const turnedAway = demoSettings(turned, (settings) => settings.bendTo({ turn: 20 }));
	const lockedLeft = demoSettings(onFigure, face('left'), (settings) => {
		settings.bodyLocked = true;
	});
	const canLook = (settings: HeadSettings) => void (settings.canLook = true);
	const dressed =
		(skin: SkinTone, ...changes: ((settings: HeadSettings) => void)[]) =>
		(settings: HeadSettings) => {
			settings.canLook = settings.look = true;
			settings.skin = skin;
			for (const change of changes) change(settings);
		};
	const haired = (settings: HeadSettings) => {
		settings.hairstyle = 'side-part';
		settings.hairColour = 'red';
	};
	const lookAlone = demoSettings(dressed('light'));
	const lookWithHair = demoSettings(dressed('fair', haired));
	const lookWithLongHair = demoSettings(
		dressed('tan', (settings) => {
			settings.hairstyle = 'long';
			settings.hairColour = 'black';
		})
	);
	const lookWithChinLength = demoSettings(
		dressed('brown', (settings) => void (settings.hairstyle = 'chin-length'))
	);
	const lookWithTiedHair = demoSettings(
		dressed('light', (settings) => void (settings.hairstyle = 'tied-back'))
	);
	const lookOnFigure = demoSettings(
		dressed('deep', neckOn, (settings) => void (settings.lookAtViewer = true))
	);
	const boxOn = (settings: HeadSettings) => void (settings.box = true);
	const longerEar = (settings: HeadSettings) => {
		settings.part = 'ears';
		settings.reshape({ earLength: 0.08 });
	};
	const aimEyes = (settings: HeadSettings) => {
		settings.part = 'eyes';
		settings.gaze = { right: -18, up: 12 };
	};
	const save = () => Promise.resolve();
	// open beside the others: it takes no focus and nothing closes it
	const keptOpen = {
		open: true,
		trapFocus: false,
		onOpenAutoFocus: (event: Event) => event.preventDefault(),
		interactOutsideBehavior: 'ignore',
		escapeKeydownBehavior: 'ignore'
	} as const;
	type Saved = {
		label: string;
		forced?: 'hover' | 'focus';
		onsave?: () => Promise<void>;
		saving?: boolean;
		failed?: FailedSave;
		stays?: boolean;
	};
	const saves: Saved[] = [
		{ label: 'Closed' },
		{ label: 'Closed, hover', forced: 'hover' },
		{ label: 'Closed, focus', forced: 'focus' },
		{ label: 'Disabled until the Stage is ready', onsave: undefined },
		{ label: 'Open', stays: true },
		{ label: 'Open, entry hover', stays: true, forced: 'hover' },
		{ label: 'Open, entry focus', stays: true, forced: 'focus' },
		{ label: 'Busy', saving: true },
		{ label: 'Failed', failed: {} },
		{
			label: 'Failed for a known reason',
			failed: { reason: 'The graphics card stopped drawing. Reload the page and save again.' }
		}
	];
	const asFound = demoSettings();
	const changed = demoSettings(change);
	const boxed = demoSettings(boxOn);
	const hovering = demoSettings((settings) => void (settings.hover = true));
	const between = demoSettings((settings) => settings.adjust({ lens: 14 }));
	const demoStage = { width: 4, height: 3 };
	const withFaceChord = {
		...records,
		lines: records.lines.map((line) =>
			line.id === 'ear-to-ear-axis' ? { ...line, wrap: line.points } : line
		)
	};
	const panels: {
		label: string;
		settings: HeadSettings;
		forced?: 'hover' | 'focus';
		from?: typeof records;
		lesson?: typeof full;
		loading?: boolean;
		lit?: string;
	}[] = [
		{ label: 'Pose, defaults, no stored view', settings: demoSettings() },
		{ label: 'Pose, changed, with a stored view', settings: demoSettings(change) },
		{
			label: 'Pose, changed, with the head locked',
			settings: demoSettings(change, (settings) => void (settings.headLocked = true))
		},
		{
			label: 'Pose, with the neck on the Stage',
			settings: demoSettings(onFigure)
		},
		{
			label: 'Pose, a drag moves the head, which is turned and nodded down',
			settings: demoSettings(onFigure, (settings) => {
				settings.moves = 'head';
				settings.bendTo({ turn: 40, nod: -25 });
			})
		},
		{ label: 'Pose, turned, leaned and nodded, no stored body position', settings: turnedBody },
		{
			label: 'Pose, turned, leaned and nodded, with a stored body position',
			settings: demoSettings(turned, storeBody)
		},
		{
			label: 'Pose, the head locked, so only the body moves',
			settings: demoSettings(onFigure, (settings) => void (settings.headLocked = true))
		},
		{
			label: 'Pose, the body locked, so only the head moves',
			settings: demoSettings(onFigure, (settings) => void (settings.bodyLocked = true))
		},
		{ label: 'Pose, both locked', settings: bothLocked },
		{
			label: 'Pose, both locked, no stored body position',
			settings: demoSettings(turned, lockBoth)
		},
		{ label: 'Pose, Strong lens, cone of vision off', settings: demoSettings(strong) },
		{ label: 'Pose, Strong lens, cone of vision on', settings: demoSettings(strong, coneOn) },
		{ label: 'Pose, Flat, cone of vision on but disabled', settings: demoSettings(coneOn) },
		{ label: 'Shape, Neutral', settings: demoSettings(onTab('shape')) },
		{
			label: 'Shape, Neutral, with the neck on the Stage',
			settings: demoSettings(onTab('shape'), onFigure)
		},
		{
			label: 'Shape, Man, with a thinner neck and fuller cheeks',
			settings: demoSettings(onTab('shape'), onFigure, (settings) => {
				settings.startFrom('man');
				settings.reshape({ neckWidth: -0.05, cheeks: 0.1 });
			})
		},
		{
			label: 'Shape, part Ears with a longer ear',
			settings: demoSettings(onTab('shape'), longerEar)
		},
		{
			label: 'Shape, Man, right after the change',
			settings: demoSettings(onTab('shape'), (settings) => settings.startFrom('man'))
		},
		{
			label: 'Shape, back on Neutral, the widest reset beside Undo',
			settings: demoSettings(onTab('shape'), (settings) => {
				settings.startFrom('man');
				settings.startFrom('neutral');
			})
		},
		{
			label: 'Shape, Woman, part Eyes with moved sliders',
			settings: demoSettings(onTab('shape'), (settings) => {
				settings.startFrom('woman');
				settings.reshape({ eyeSpacing: 0.05, browArch: 0 });
				settings.part = 'eyes';
			})
		},
		{
			label: 'Shape, part Eyes, the gaze aimed with the dial',
			settings: demoSettings(onTab('shape'), aimEyes)
		},
		{
			label: 'Shape, part Eyes, looking at the viewer',
			settings: demoSettings(onTab('shape'), aimEyes, (settings) => {
				settings.lookAtViewer = true;
			})
		},
		{
			label: 'Shape, every tab and part changed',
			settings: demoSettings(onTab('shape'), change, (settings) =>
				settings.reshape({
					chinLength: 0.05,
					eyeSpacing: 0.05,
					noseOut: 0.05,
					earLength: -0.15,
					mouthWidth: 0.05
				})
			)
		},
		{ label: 'Reference, no image', settings: demoSettings(onTab('reference')) },
		{
			label: 'Reference, no image, buttons hover',
			settings: demoSettings(onTab('reference')),
			forced: 'hover'
		},
		{
			label: 'Reference, no image, buttons focus',
			settings: demoSettings(onTab('reference')),
			forced: 'focus'
		},
		{
			label: 'Reference, an image, Move image on',
			settings: demoSettings(onTab('reference'), withImage)
		},
		{
			label: 'Reference, an image, locked',
			settings: demoSettings(onTab('reference'), withImage, lockImage)
		},
		{
			label: 'Reference, an image, locked, buttons hover',
			settings: demoSettings(onTab('reference'), withImage, moveImage, lockImage),
			forced: 'hover'
		},
		{
			label: 'Reference, an image, buttons hover',
			settings: demoSettings(onTab('reference'), withImage),
			forced: 'hover'
		},
		{
			label: 'Reference, an image, buttons focus',
			settings: demoSettings(onTab('reference'), withImage),
			forced: 'focus'
		},
		{
			label: 'Reference, an image, changed',
			settings: demoSettings(onTab('reference'), faintImage)
		},
		{
			label: 'Reference, the image at 0%',
			settings: demoSettings(onTab('reference'), hiddenImage)
		},
		{
			label: 'Reference, an image that the browser does not store',
			settings: settingsWith(blockedStore, onTab('reference'), withImage)
		},
		{
			label: 'Reference, an image that is not stored, then a file that cannot be shown',
			settings: settingsWith(blockedStore, onTab('reference'), withImage, badFile)
		},
		{
			label: 'Reference, a file that cannot be shown',
			settings: demoSettings(onTab('reference'), badFile)
		},
		{
			label: 'Reference, a file that cannot be shown, with an image; every tab has its dot',
			settings: demoSettings(onTab('reference'), change, longerEar, withImage, badFile)
		},
		{ label: 'Layers, defaults, in a Lesson', settings: demoSettings(onTab('layers')) },
		{ label: 'Layers, a line hidden', settings: demoSettings(onTab('layers'), change) },
		{
			label: 'Layers, with a line across the face',
			settings: demoSettings(onTab('layers')),
			from: withFaceChord
		},
		{ label: 'Hover on', settings: hovering },
		{
			label: 'Layers, box on',
			settings: demoSettings(onTab('layers'), boxOn),
			loading: true
		},
		{
			label: 'Layers, box on, before Step 7',
			settings: demoSettings(onTab('layers'), boxOn)
		},
		{
			label: 'Layers, neck on, in the Free view',
			settings: demoSettings(onTab('layers'), neckOn),
			from: figure.records,
			loading: true
		},
		{
			label: 'Layers, box of the torso on, in the Free view',
			settings: demoSettings(onTab('layers'), neckOn, (settings) => {
				settings.torsoBox = true;
			}),
			from: figure.records,
			loading: true
		},
		{
			label: 'Layers, neck on, but in a Lesson',
			settings: demoSettings(onTab('layers'), neckOn)
		},
		{
			label: 'Layers, in the Neck Lesson, which has the neck on',
			settings: demoSettings(onTab('layers'), onFigure, neckOn),
			from: ofNeck,
			lesson: ofNeck
		},
		{
			label: 'Layers, Finished look off, in the Free view',
			settings: demoSettings(onTab('layers'), canLook),
			loading: true
		},
		{
			label: 'Layers, Finished look on, with the line in place of the lines',
			settings: demoSettings(onTab('layers'), dressed('light')),
			loading: true
		},
		{
			label: 'Layers, Finished look on, Side part in Red',
			settings: demoSettings(onTab('layers'), dressed('light', haired)),
			loading: true
		},
		{
			label: 'Layers, Finished look on, another tone, with the neck',
			settings: demoSettings(onTab('layers'), dressed('tan', neckOn)),
			from: figure.records,
			loading: true
		},
		{
			label: 'Layers, Finished look on, but on a Step that needs its lines',
			settings: demoSettings(onTab('layers'), (settings) => void (settings.look = true))
		},
		{ label: 'Pose, with a line lit', settings: demoSettings(), lit: 'radius-to-f' },
		{ label: 'Tabs hover', settings: demoSettings(), forced: 'hover' },
		{ label: 'Tabs focus', settings: demoSettings(), forced: 'focus' },
		{
			label: 'Free view, Stage still loading',
			settings: demoSettings(onTab('layers')),
			loading: true
		}
	];

	let highlighted = $state<string>();
	const cardOf = (view: typeof free, id: string) => highlightOf(view, id)!;
	const withBox = learnerView(free, records, boxed);
	const cards = [
		{ label: 'A line and its family', highlight: cardOf(steps[5]!, 'chord') },
		{ label: 'The Reference line', highlight: cardOf(steps[5]!, 'radius-to-f') },
		{ label: 'Nothing parallel drawn', highlight: cardOf(steps[3]!, 'radius-to-f') },
		{
			label: 'A line of a turned body, not parallel now',
			highlight: cardOf(turnedShoulders, 'shoulder-line')
		},
		{ label: 'A box edge', highlight: cardOf(withBox, `${free.form}-box-front-top`) },
		{ label: 'A curve', highlight: cardOf(free, 'brow-line') },
		{ label: 'A Paper line', highlight: cardOf(free, 'circle') },
		{ label: 'A point', highlight: cardOf(free, 'ear-point') },
		{ label: 'A point, its lines not drawn yet', highlight: cardOf(steps[2]!, 'face-point') }
	];

	const soonGuide = GUIDES.find((guide) => guide.status === 'soon')!;
	const readyGuide = readyGuides().find((guide) => guide.id === 'head')!;
	const threeReady = GUIDES.map((guide) =>
		guide.id === 'hair' || guide.id === 'eyes'
			? { ...readyGuide, id: guide.id, title: guide.title }
			: guide
	);
	const cardStates = [
		{ label: 'Soon', guide: soonGuide },
		{ label: 'Ready', guide: readyGuide },
		{ label: 'Ready hover', guide: readyGuide, forced: 'hover' },
		{ label: 'Ready focus', guide: readyGuide, forced: 'focus' }
	] as const;

	const value =
		(token: string): Attachment<HTMLElement> =>
		(node) => {
			node.textContent = getComputedStyle(node).getPropertyValue(`--${token}`).trim();
		};
</script>

{#snippet themes(content: Snippet)}
	<div class="themes">
		{#each ['light', 'dark'] as theme (theme)}
			<div class="theme" data-theme={theme}>
				<p class="label muted">{theme === 'light' ? 'Light' : 'Dark'}</p>
				{@render content()}
			</div>
		{/each}
	</div>
{/snippet}

{#snippet tokenGroups()}
	{#each groups as { group, tokens } (group)}
		<h3 class="heading">{labels[group] ?? group}</h3>
		<ul class={['tokens', group]}>
			{#each tokens as token (token)}
				<li>
					{#if group === 'type' || group === 'font'}
						<span
							class={['sample', group === 'type' && token.slice('type-'.length)]}
							style:font={group === 'type' ? `var(--${token})` : undefined}
							style:font-family={group === 'font' ? `var(--${token})` : undefined}
						>
							The eye line sits halfway down the head. 45°
						</span>
					{:else if preview[group]}
						<i style={preview[group](token)}></i>
					{/if}
					<span>
						<b class="small">{token}</b> <code class="readout muted" {@attach value(token)}></code>
					</span>
				</li>
			{/each}
		</ul>
	{/each}
{/snippet}

{#snippet stageStates()}
	<div class="states">
		<p class="small muted">Empty frame while the 3D loads</p>
		<StageSample />
		<p class="small muted">Ready: the Free view; drag to turn the head, click a line to light it</p>
		<StageSample>
			<Stage view={free} highlight={highlightOf(free, highlighted)} bind:highlighted />
		</StageSample>
		{#each [{ label: 'A family lit, flat view', settings: asFound }, { label: 'A family lit, with a lens', settings: changed }] as const as { label, settings } (label)}
			<p class="small muted">{label}</p>
			<StageSample>
				<Stage view={steps[5]!} highlight={cardOf(steps[5]!, 'chord')} {settings} />
			</StageSample>
		{/each}
		<p class="small muted">Move view on: zoomed in and moved; a drag moves the picture</p>
		<StageSample>
			<Stage view={free} settings={movedView} />
		</StageSample>
		<p class="small muted">Neck and shoulders on, at 100% zoom: the whole figure, in the middle</p>
		<StageSample>
			<Stage view={figure.free} neck={FINISHED_NECK} settings={withNeck} />
		</StageSample>
		<p class="small muted">Neck and shoulders on, zoomed in and moved to a shoulder</p>
		<StageSample>
			<Stage view={figure.free} neck={FINISHED_NECK} settings={toShoulder} />
		</StageSample>
		<p class="small muted">The body turned and leaned against the head; a drag turns the body</p>
		<StageSample>
			<Stage view={turnedFigure} neck={FINISHED_NECK} settings={turnedBody} />
		</StageSample>
		<p class="small muted">Head and body locked: a drag turns nothing</p>
		<StageSample>
			<Stage view={turnedFigure} neck={FINISHED_NECK} settings={bothLocked} />
		</StageSample>
		<p class="small muted">Head locked: a drag turns nothing, a click still lights a line</p>
		<StageSample>
			<Stage view={free} settings={lockedHead} />
		</StageSample>
		<p class="small muted">
			Cone of vision on, Strong lens, zoomed out: both circles, each with its name
		</p>
		<StageSample>
			<Stage view={free} settings={withCone} />
		</StageSample>
		<p class="small muted">Cone of vision on, Strong lens, with neck and shoulders</p>
		<StageSample>
			<Stage view={figure.free} withBody neck={FINISHED_NECK} settings={coneAndNeck} />
		</StageSample>
		<p class="small muted">A Reference image behind the see-through head</p>
		<StageSample>
			<Stage view={free} settings={imageAlone} />
		</StageSample>
		<p class="small muted">
			Move image on: a drag moves the Reference image and the wheel sizes it; it is moved, larger
			and flipped
		</p>
		<StageSample>
			<Stage view={free} settings={movedImage} />
		</StageSample>
		<p class="small muted">A Reference image, with neck and shoulders: it stays with the head</p>
		<StageSample>
			<Stage view={figure.free} withBody neck={FINISHED_NECK} settings={imageAndNeck} />
		</StageSample>
		<p class="small muted">Finished look on: no line, mark or name; a click lights nothing</p>
		<StageSample>
			<Stage view={bareView(free, records)} settings={lookAlone} />
		</StageSample>
		<p class="small muted">Finished look on, Side part in Red, skin tone Fair</p>
		<StageSample>
			<Stage view={bareView(free, records)} settings={lookWithHair} />
		</StageSample>
		<p class="small muted">Finished look on, Long in Black, skin tone Tan</p>
		<StageSample>
			<Stage view={bareView(free, records)} settings={lookWithLongHair} />
		</StageSample>
		<p class="small muted">Finished look on, Chin length in Brown, skin tone Brown</p>
		<StageSample>
			<Stage view={bareView(free, records)} settings={lookWithChinLength} />
		</StageSample>
		<p class="small muted">Finished look on, Tied back in Brown</p>
		<StageSample>
			<Stage view={bareView(free, records)} settings={lookWithTiedHair} />
		</StageSample>
		<p class="small muted">
			Finished look on, skin tone Deep, with neck and shoulders, looking at the viewer
		</p>
		<StageSample>
			<Stage
				view={bareView(figure.free, figure.records)}
				withBody
				neck={FINISHED_NECK}
				gaze={atViewer(headOf(NEUTRAL), lookOnFigure.pose, lookOnFigure.camera, demoStage)}
				settings={lookOnFigure}
			/>
		</StageSample>
	</div>
{/snippet}

{#snippet toolbarStates()}
	<div class="states">
		{#each [{ label: 'Free view', lesson: false }, { label: 'On a Step' }, { label: 'Move view on', on: true }, { label: 'The picture moved', on: true, moved: true }, { label: 'Hover', forced: 'is-hover', moved: true }, { label: 'Hover, Move view on', forced: 'is-hover', on: true }, { label: 'Focus', forced: 'is-focus', moved: true }] as { label, forced, on = false, moved = false, lesson = true } (label)}
			<p class="small muted">{label}</p>
			<div class="toolbar-sample">
				<StageToolbar>
					{#if moved}<Button variant="quiet" class={forced}>Centre</Button>{/if}
					<Button variant="quiet" class={forced} aria-pressed={on}>Move view</Button>
					{#if lesson}<Button variant="quiet" class={forced}>Replay</Button>{/if}
				</StageToolbar>
			</div>
		{/each}
	</div>
{/snippet}

{#snippet lensNoteStates()}
	<div class="cards">
		{#each [{ label: 'Flat view', settings: asFound }, { label: 'Lens on', settings: changed }, { label: 'Buttons hover', settings: changed, forced: 'hover' }, { label: 'Buttons focus', settings: changed, forced: 'focus' }] as const as { label, ...rest } (label)}
			<div class="states">
				<p class="small muted">{label}</p>
				<LensNote note={steps[5]!.lensNote!} {...rest} />
			</div>
		{/each}
	</div>
{/snippet}

{#snippet proportionNoteStates()}
	<div class="cards"><ProportionNote /></div>
{/snippet}

{#snippet turnNoteStates()}
	<div class="cards">
		{#each [{ label: 'Straight', settings: straightBody }, { label: 'Left', settings: leftBody }, { label: 'Right, with a lean', settings: rightBody }, { label: 'Turned another way, none pressed', settings: turnedAway }, { label: 'Buttons hover', settings: leftBody, forced: 'hover' }, { label: 'Buttons focus', settings: leftBody, forced: 'focus' }, { label: 'The body locked', settings: lockedLeft }] as const as { label, ...rest } (label)}
			<div class="states">
				<p class="small muted">{label}</p>
				<TurnNote {...rest} />
			</div>
		{/each}
	</div>
{/snippet}

{#snippet longLessonNoteStates()}
	<div class="cards">
		{#each [{ label: 'Default' }, { label: 'Link hover', forced: 'hover' }, { label: 'Link focus', forced: 'focus' }] as const as { label, ...rest } (label)}
			<div class="states">
				<p class="small muted">{label}</p>
				<LongLessonNote shows={full.shorter!.shows} href="#long-lesson-note" {...rest} />
			</div>
		{/each}
	</div>
{/snippet}

{#snippet lessonStartsStates()}
	<div class="cards">
		{#each [{ label: 'Default' }, { label: 'Buttons hover', forced: 'hover' }, { label: 'Buttons focus', forced: 'focus' }] as const as { label, ...rest } (label)}
			<div class="states">
				<p class="small muted">{label}</p>
				<LessonStarts {lessons} onstart={() => {}} {...rest} />
			</div>
		{/each}
	</div>
{/snippet}

{#snippet lensDrawerStates()}
	<div class="cards">
		{#each [{ label: 'Open, flat view', settings: asFound }, { label: 'Open, Strong', settings: changed }, { label: 'Open, the eye beyond the drawing', settings: between }, { label: 'Cone of vision on, no sentence', settings: withCone }, { label: 'Cone of vision on, the 90° circle outside', settings: coneNear }, { label: 'Cone of vision on, the whole picture inside the 60° cone', settings: coneInside }, { label: 'Hidden', settings: asFound, open: false }, { label: 'Hidden, hover', settings: asFound, open: false, forced: 'hover' }, { label: 'Hidden, focus', settings: asFound, open: false, forced: 'focus' }, { label: 'Buttons hover', settings: asFound, forced: 'hover' }, { label: 'Buttons focus', settings: asFound, forced: 'focus' }] as const as { label, ...rest } (label)}
			<div class="states">
				<p class="small muted">{label}</p>
				<div class="drawer-sample">
					<LensDrawer
						stage={demoStage}
						coneSentence={sentenceOf(rest.settings)}
						oncompare={() => {}}
						{...rest}
					/>
				</div>
			</div>
		{/each}
	</div>
{/snippet}

{#snippet lensCompareStates()}
	<div class="states">
		{#each [{ label: 'Flat view', settings: asFound }, { label: 'Strong', settings: changed }, { label: 'Cone of vision on', settings: withCone }, { label: 'Buttons hover', settings: asFound, forced: 'hover' }, { label: 'Buttons focus', settings: asFound, forced: 'focus' }] as const as { label, ...rest } (label)}
			<p class="small muted">{label}</p>
			<div class="compare-sample">
				<LensCompare stage={demoStage} onclose={() => {}} {...rest} />
			</div>
		{/each}
	</div>
{/snippet}

{#snippet buttonStates()}
	<div class="states">
		<p class="small muted">Default</p>
		<div class="row">
			<Button variant="primary">▶ Play the steps</Button>
			<Button>Store view</Button>
			<Button variant="quiet">Reset view</Button>
			<Button variant="quiet" icon aria-label="Zoom in">+</Button>
		</div>
		<p class="small muted">Hover</p>
		<div class="row">
			<Button variant="primary" class="is-hover">▶ Play the steps</Button>
			<Button class="is-hover">Store view</Button>
			<Button variant="quiet" class="is-hover">Reset view</Button>
		</div>
		<p class="small muted">Focus</p>
		<div class="row">
			<Button class="is-focus">Store view</Button>
			<Button variant="quiet" icon class="is-focus" aria-label="Zoom in">+</Button>
		</div>
		<p class="small muted">Pressed</p>
		<div class="row">
			<Button aria-pressed="true">Pan</Button>
			<Button aria-pressed="false">Pan</Button>
			<Button variant="quiet" aria-pressed="true">Pan</Button>
		</div>
		<p class="small muted">Disabled</p>
		<div class="row">
			<Button variant="primary" disabled>Next ▶</Button>
			<Button disabled>◀ Back</Button>
			<Button variant="quiet" disabled>Reset view</Button>
		</div>
	</div>
{/snippet}

{#snippet fieldStates()}
	<div class="states narrow">
		{#each [{ label: 'Default' }, { label: 'Changed: dot and reset arrow', value: -50, changed: true }, { label: 'Hover', class: 'is-hover' }, { label: 'Focus', class: 'is-focus' }, { label: 'Disabled', disabled: true }, { label: 'With words at both ends', ends: ['down', 'up'] as const }] as { label, value = 35, ...rest } (label)}
			<p class="small muted">{label}</p>
			<RangeField
				label="Yaw"
				readout="{value}°"
				range={VIEW_RANGES.yaw}
				{value}
				onvalue={() => {}}
				onreset={() => {}}
				{...rest}
			/>
		{/each}
		<p class="small muted">With a hint</p>
		<Field label="Box" role="group" hint="One line that says why the control is off.">
			<Button disabled>Box round the head</Button>
		</Field>
	</div>
{/snippet}

{#snippet dialStates()}
	<div class="states narrow">
		{#each [{ label: 'Default' }, { label: 'Changed: dot and reset arrow', x: 12, y: 5, readout: 'right 12°, up 5°', changed: true }, { label: 'Hover', class: 'is-hover' }, { label: 'Focus', class: 'is-focus' }, { label: 'Disabled', x: -30, readout: 'left 30°', disabled: true }] as { label, changed, x = 0, y = 0, readout = 'straight ahead', ...rest } (label)}
			<p class="small muted">{label}</p>
			<Field label="Gaze" role="group" {readout} {changed} onreset={() => {}}>
				<Dial label="Gaze" {readout} {x} {y} reach={30} onaim={() => {}} {...rest} />
			</Field>
		{/each}
	</div>
{/snippet}

{#snippet swatchesStates()}
	<div class="states narrow">
		{#each [{ label: 'Default' }, { label: 'Changed: dot and reset arrow', chosen: 'brown' }, { label: 'The darkest chosen', chosen: 'dark' }, { label: 'Hover', forced: 'hover' }, { label: 'Focus', forced: 'focus' }] as { label: string; chosen?: SkinTone; forced?: 'hover' | 'focus' }[] as { label, chosen = 'light', ...rest } (label)}
			<p class="small muted">{label}</p>
			<Field
				label="Skin tone"
				role="radiogroup"
				readout={SKIN_TONES.find(({ id }) => id === chosen)!.label}
				changed={chosen !== 'light'}
				onreset={() => {}}
			>
				{#snippet children({ id }: { id: string })}
					<Swatches name={id} options={SKIN_TONES} {chosen} onchoose={() => {}} {...rest} />
				{/snippet}
			</Field>
		{/each}
		<p class="small muted">Hair colours</p>
		<Field label="Hair colour" role="radiogroup" readout="Brown">
			{#snippet children({ id }: { id: string })}
				<Swatches name={id} options={HAIR_COLOURS} chosen="brown" onchoose={() => {}} />
			{/snippet}
		</Field>
	</div>
{/snippet}

{#snippet panelStates()}
	<div class="cards">
		{#each panels as { label, settings, forced, from = records, lesson = full, loading, lit } (label)}
			{@const base = loading
				? (from === figure.records ? figure : guide).free
				: lesson === ofNeck
					? ofNeck.steps[0]!
					: from === records
						? step
						: steps[5]!}
			<div class="states">
				<p class="small muted">{label}</p>
				<div class="panel-sample">
					<ControlPanel
						records={from}
						{base}
						view={settings.lookShown ? bareView(base, from) : learnerView(base, from, settings)}
						lesson={loading ? undefined : lesson}
						gaze={settings.lookAtViewer
							? atViewer(headOf(settings.shape), settings.pose, settings.camera, demoStage)
							: settings.gaze}
						highlight={highlightOf(base, lit)}
						{forced}
						{settings}
						onsave={loading ? undefined : save}
					>
						{#snippet top()}
							{#if loading}
								<LessonStarts {lessons} onstart={() => {}} />
							{:else}
								<div class="row">
									<Button>Back</Button>
									<Button variant="primary">Next</Button>
									<Button variant="quiet">Close</Button>
								</div>
							{/if}
						{/snippet}
					</ControlPanel>
				</div>
			</div>
		{/each}
	</div>
{/snippet}

{#snippet saveMenuStates()}
	<div class="states">
		{#each saves as { label, stays = false, ...rest } (label)}
			<p class="small muted">{label}</p>
			<div class={['save-sample', { open: stays }]}>
				<Button>Reset view</Button>
				<SaveMenu onsave={save} {...stays ? keptOpen : {}} {...rest} />
			</div>
		{/each}
	</div>
{/snippet}

{#snippet railCardStates()}
	<div class="cards">
		{#each cards as { label, highlight } (label)}
			<div class="states">
				<p class="small muted">{label}</p>
				<div class="card-sample"><RailCard {highlight} /></div>
			</div>
		{/each}
	</div>
{/snippet}

{#snippet layerListStates()}
	<div class="states narrow">
		{#each [{ label: 'In a Lesson', step: step.show, show: step.show }, { label: 'Free view', show: free.show }, { label: 'Row hover', step: step.show, show: step.show, forced: 'hover' }, { label: 'Row focus', step: step.show, show: step.show, forced: 'focus' }] as const as { label, ...rest } (label)}
			<p class="small muted">{label}</p>
			<LayerList lines={records.lines} ontoggle={() => {}} {...rest} />
		{/each}
	</div>
{/snippet}

{#snippet lessonBarStates()}
	<div class="states">
		{#each movedSteps as { label, index, moved } (label)}
			<p class="small muted">{label}</p>
			<LessonBar
				number={index + 1}
				count={steps.length}
				title={moved.title}
				caption={moved.caption}
				onPaper={moved.onPaper}
				notes={shapeNotes(moved)}
				pastel="--tint-face"
			/>
		{/each}
		{#each [['First Step', 0], ['Middle Step, a line-ink name and a coloured one', 5], ['Last Step', steps.length - 1]] as const as [label, index] (label)}
			<p class="small muted">{label}</p>
			<LessonBar
				number={index + 1}
				count={steps.length}
				title={steps[index]!.title}
				caption={steps[index]!.caption}
				onPaper={steps[index]!.onPaper}
				pastel="--tint-face"
			/>
		{/each}
		{#each [{ label: 'Last Step, with a link to the next Lesson' }, { label: 'Link hover', forced: 'hover' }, { label: 'Link focus', forced: 'focus' }] as const as { label, ...rest } (label)}
			<p class="small muted">{label}</p>
			<LessonBar
				number={steps.length}
				count={steps.length}
				title={steps.at(-1)!.title}
				caption={steps.at(-1)!.caption}
				onPaper={steps.at(-1)!.onPaper}
				nextLesson={{ title: ofNeck.title, href: '#lesson-bar' }}
				pastel="--tint-face"
				{...rest}
			/>
		{/each}
	</div>
{/snippet}

{#snippet headerStates()}
	<div class="states">
		<p class="small muted">On Home</p>
		<Header route="/" />
		<p class="small muted">On Learn</p>
		<Header route="/learn" />
		<p class="small muted">On Resources</p>
		<Header route="/resources" />
		<p class="small muted">In the Free view, no ready neighbour</p>
		<Header route="/[guide]/[...rest]" guide={readyGuide} />
		<p class="small muted">In a Lesson, with ready neighbours</p>
		<Header route="/[guide]/[...rest]" guide={readyGuide} lesson={full.title} guides={threeReady} />
		<p class="small muted">Links hover</p>
		<Header
			route="/[guide]/[...rest]"
			guide={readyGuide}
			lesson={full.title}
			guides={threeReady}
			forced="hover"
		/>
		<p class="small muted">Links focus</p>
		<Header
			route="/[guide]/[...rest]"
			guide={readyGuide}
			lesson={full.title}
			guides={threeReady}
			forced="focus"
		/>
	</div>
{/snippet}

{#snippet guideMenuStates()}
	<div class="states">
		<p class="small muted">Trigger closed and open</p>
		<div class="row">
			<Button variant="quiet" aria-expanded="false">Guides ▾</Button>
			<Button variant="quiet" aria-expanded="true">Guides ▾</Button>
		</div>
		<p class="small muted">Open: Head ready, the rest soon</p>
		<GuideList />
		<p class="small muted">Ready row hover</p>
		<GuideList forced="hover" />
		<p class="small muted">Ready row focus</p>
		<GuideList forced="focus" />
	</div>
{/snippet}

{#snippet guideCardStates()}
	<div class="cards">
		{#each cardStates as { label, guide, ...rest } (label)}
			<div class="states">
				<p class="small muted">{label}</p>
				<GuideCard {guide} {...rest} />
			</div>
		{/each}
	</div>
{/snippet}

{#snippet pathItemStates()}
	<div class="states">
		{#each cardStates as { label, guide, ...rest } (label)}
			<p class="small muted">{label}</p>
			<PathItem {guide} number={8} {...rest} />
		{/each}
	</div>
{/snippet}

{#snippet noticeStates()}
	<div class="states">
		<p class="small muted">Default</p>
		<BeginnerNotice />
		<p class="small muted">Links hover</p>
		<BeginnerNotice forced="hover" />
		<p class="small muted">Links focus</p>
		<BeginnerNotice forced="focus" />
		<p class="small muted">How to use the lessons, collapsible</p>
		<HowToUseNotice />
		<p class="small muted">Any other title and text</p>
		<Notice title="What PhotoCraft is">PhotoCraft is a free, open-source image editor.</Notice>
	</div>
{/snippet}

{#snippet emptyStates()}
	<div class="states">
		<p class="small muted">With arrow</p>
		<EmptyState title="No stored view yet" hint="Turn the head, then press Store view." arrow />
		<p class="small muted">Without arrow</p>
		<EmptyState title="No stored view yet" hint="Turn the head, then press Store view." />
	</div>
{/snippet}

<main>
	<p class="small muted">
		Dev only: <code>/design</code> is served by <code>pnpm dev</code> and absent from the build.
	</p>
	<h1 class="display">headstart design system</h1>

	<section>
		<h2 class="title">Tokens</h2>
		{@render themes(tokenGroups)}
	</section>

	<section>
		<h2 class="title">Controls</h2>
		<h3 class="heading">Button</h3>
		<p class="body muted">
			A verb of one to three words. Primary, plain, quiet; pressed toggles are ink.
			<span class="readout">
				ink on-ink raised sunk rule rule-strong focus radius-sm size-control space-1 space-3
				type-ui-strong
			</span>
		</p>
		{@render themes(buttonStates)}
		<h3 class="heading">Field</h3>
		<p class="body muted">
			A label, the live value with its unit, and the control. The tick on the track is the default.
			A changed value shows a dot and a reset arrow.
			<span class="readout">
				ink ink-muted rule-strong radius-round size-control space-2 space-3 space-5 type-ui
				type-small type-readout
			</span>
		</p>
		{@render themes(fieldStates)}
		<h3 class="heading">Dial</h3>
		<p class="body muted">
			Two values in one movement, from the middle to the edge. The four ends are named, the readout
			stands in the Field. The arrow keys move the puck one degree.
			<span class="readout">
				ink ink-muted raised sunk rule-strong focus radius-round size-dial space-1 space-2 space-4
				type-small
			</span>
		</p>
		{@render themes(dialStates)}
		<h3 class="heading">Swatches</h3>
		<p class="body muted">
			One choice among a few colours, each with its name for the keyboard, the pointer and the
			screen reader. A ring marks the chosen one, and the readout of the Field names it.
			<span class="readout">
				skin-* hair-* ink sunk rule-strong focus radius-round size-skin space-1 space-3
			</span>
		</p>
		{@render themes(swatchesStates)}
		<h3 class="heading">ControlPanel</h3>
		<p class="body muted">
			The Rail. Lesson buttons on top, one tab open at a time, Reset view and Save at the foot. Only
			the tab body scrolls. A tab shows a dot when a setting in it is changed.
			<span class="readout">
				panel rule rule-strong ink on-ink sunk size-hit space-1 space-2 space-3 space-4 type-ui
				type-ui-strong
			</span>
		</p>
		{@render themes(panelStates)}
		<h3 class="heading">SaveMenu</h3>
		<p class="body muted">
			At the foot of the Rail, one entry for each kind of file. Disabled until the Stage is ready.
			While a file is made the button says so, and a save that failed says it above the buttons.
			<span class="readout">
				panel rule-strong sunk ink tint-alert shadow-float radius-md radius-sm space-1 space-2
				type-ui-strong type-small
			</span>
		</p>
		{@render themes(saveMenuStates)}
		<h3 class="heading">LayerList</h3>
		<p class="body muted">
			The lines of this Step first and bold, the rest folded under All layers. The swatch carries
			the line colour, the words stay ink.
			<span class="readout">
				line-* sunk ink size-swatch radius-sm space-1 space-2 space-4 type-label type-ui
			</span>
		</p>
		{@render themes(layerListStates)}
		<h3 class="heading">RailCard</h3>
		<p class="body muted">
			In the Rail above its foot, while a line or a point is lit. A straight line names what it is
			parallel to and its angle to the Reference line. A curve is followed, a Paper line gives its
			reason only, a point names the lines that make it.
			<span class="readout">
				panel rule ink space-1 space-2 space-3 space-4 type-ui-strong type-ui type-label
				type-readout
			</span>
		</p>
		{@render themes(railCardStates)}
	</section>

	<section>
		<h2 class="title">Navigation</h2>
		<h3 class="heading">Header</h3>
		<p class="body muted">
			Wordmark, breadcrumb, Guides, Learn, Resources, theme toggle far right. The breadcrumb is the
			page name, or the group chip, the Guide and the Lesson. Prev and next show only for a ready
			neighbour in Learn path order. The link to the current page is underlined. No Jump.
			<span class="readout">
				ground rule ink ink-muted sunk tint-* size-header size-control space-2 space-3 space-4
				space-5 radius-sm radius-pill type-wordmark type-ui-strong type-ui type-label
			</span>
		</p>
		{@render themes(headerStates)}
		<h3 class="heading">GuideMenu</h3>
		<p class="body muted">
			Guides ▾ opens it. Five groups in order, each chip in its pastel. Soon Guides are greyed,
			carry a Soon tag and are not links.
			<span class="readout">
				raised rule-strong shadow-float tint-* ink-muted sunk radius-md radius-pill space-2 space-4
				space-5 type-label type-ui-strong type-small
			</span>
		</p>
		{@render themes(guideMenuStates)}
	</section>

	<section>
		<h2 class="title">Stage</h2>
		<h3 class="heading">Stage</h3>
		<p class="body muted">
			The 3D head on white paper. New lines bold, kept lines normal, guide lines faint, hidden parts
			fainter. A point label hides when its point faces away. A lit line goes bold with its family
			and the rest dims; dashes run to the vanishing point. White in both themes.
			<span class="readout">
				canvas-paper canvas-form line-* raised rule radius-sm radius-md space-1 space-2 space-3
				type-ui type-ui-strong type-small
			</span>
		</p>
		{@render themes(stageStates)}
		<h3 class="heading">StageToolbar</h3>
		<p class="body muted">
			Floats at the top right of the Stage. Move view is a toggle: while it is on, a drag and the
			arrow keys move the picture and the head does not turn. Centre is there once the picture is
			moved; it puts it back in the middle and keeps the turn, lens and zoom. Replay is there on a
			lesson Step only and draws the Step's new lines in again.
			<span class="readout">raised rule shadow-float radius-md space-1 space-3</span>
		</p>
		{@render themes(toolbarStates)}
		<h3 class="heading">LensNote</h3>
		<p class="body muted">
			On the Stage, on Steps whose Claim depends on the lens. Calm in the flat view. With a lens on
			it is an alert: an ink border, a title, and Switch to flat view as the primary button. The
			buttons set the lens of the Pose tab.
			<span class="readout">
				raised rule ink on-ink shadow-float radius-md space-2 space-3 size-card-min type-heading
				type-ui
			</span>
		</p>
		{@render themes(lensNoteStates)}
		<h3 class="heading">ProportionNote</h3>
		<p class="body muted">
			On the Stage, in the place of the LensNote, on Steps that set a proportion of the head. Always
			open, in the alert look of the LensNote.
			<span class="readout">
				raised ink shadow-float radius-md space-3 size-card-min type-heading type-ui
			</span>
		</p>
		{@render themes(proportionNoteStates)}
		<h3 class="heading">TurnNote</h3>
		<p class="body muted">
			On the Stage, in the place of the LensNote, on the last Step of the Neck Lesson. Left and
			Right turn the body 45° against the head and keep its lean; Straight lines it up. The pressed
			button shows where the body is. While the body is locked the buttons are disabled, with the
			reason under them.
			<span class="readout">
				raised rule ink ink-muted on-ink shadow-float radius-md space-2 space-3 size-card-min
				type-heading type-small type-ui
			</span>
		</p>
		{@render themes(turnNoteStates)}
		<h3 class="heading" id="long-lesson-note">LongLessonNote</h3>
		<p class="body muted">
			On the Stage, in the place of the LensNote, on Step 1 of a Full Lesson: what it adds, and a
			link to the Simplified Lesson.
			<span class="readout">
				raised rule ink shadow-float radius-md space-3 space-4 size-card-min type-heading type-ui
			</span>
		</p>
		{@render themes(longLessonNoteStates)}
		<h3 class="heading">LensDrawer</h3>
		<p class="body muted">
			At the right edge of the Stage: a side view of the ball, the eye and its lines of sight. The
			eye moves with the lens. It hides behind its button and comes back when the lens changes. With
			the cone of vision on, the side view has its lines and a sentence says which circle lies
			outside the picture.
			<span class="readout">
				raised sunk rule rule-strong ink ink-muted line-perspective shadow-float radius-sm radius-md
				space-2 space-3 space-4 space-5 size-card-min size-control size-hit type-label type-small
				type-ui-strong
			</span>
		</p>
		{@render themes(lensDrawerStates)}
		<h3 class="heading">LensCompare</h3>
		<p class="body muted">
			Opens over the Stage from Compare lenses. Flat, Mild and Strong side by side: the ball as the
			eye sees it, the side view and words for choosing. Pressing a lens sets it and closes the
			panel.
			<span class="readout">
				raised sunk rule ink ink-muted canvas-paper line-ink line-brow line-centre line-perspective
				rule-strong radius-sm radius-md space-3 space-4 space-5 size-control type-heading type-small
				type-ui type-ui-strong
			</span>
		</p>
		{@render themes(lensCompareStates)}
		<h3 class="heading">LessonStarts</h3>
		<p class="body muted">
			At the top of the Rail in the Free view: one button for each Lesson, the first one primary,
			with its Step count and what it is for.
			<span class="readout">
				ink on-ink ink-muted raised space-2 space-3 type-ui-strong type-small
			</span>
		</p>
		{@render themes(lessonStartsStates)}
		<h3 class="heading" id="lesson-bar">LessonBar</h3>
		<p class="body muted">
			Docked under the Stage: one tick per Step (done in ink, the current one in the group's
			pastel), the title, the caption in paragraphs and the On paper sentence. The name of a line
			the Step newly draws is bold with an underline in the colour of the line; a line-ink name is
			bold only. When the learner's shape moves a mark of the Step, the Shape note stands beside the
			caption, where it shows without scrolling. The last Step of a Lesson that another one goes on
			from has a link to it there.
			<span class="readout">
				rule sunk ink ink-muted tint-* size-measure space-2 space-4 type-readout type-heading
				type-body
			</span>
		</p>
		{@render themes(lessonBarStates)}
	</section>

	<section>
		<h2 class="title">Pages</h2>
		<h3 class="heading">GuideCard</h3>
		<p class="body muted">
			Ready: the whole card is a link. Soon: greyed, a Soon tag, not a link.
			<span class="readout">
				raised panel rule rule-strong ink ink-muted radius-md radius-pill space-2 space-4
				type-heading type-ui type-small
			</span>
		</p>
		{@render themes(guideCardStates)}
		<h3 class="heading">PathItem</h3>
		<p class="body muted">
			One row of the Learn path: its number, title and blurb. Ready: the title is a link. Soon:
			greyed, a Soon tag, not a link.
			<span class="readout">
				rule rule-strong ink ink-muted focus radius-sm radius-pill space-1 space-2 space-3 space-6
				type-readout type-heading type-ui type-small
			</span>
		</p>
		{@render themes(pathItemStates)}
		<h3 class="heading">Notice</h3>
		<p class="body muted">
			A titled aside: the honest beginner notice on Home (BeginnerNotice), how to use the lessons,
			collapsed until pressed, at the top of the Rail in the head Free view (HowToUseNotice) and
			what PhotoCraft is on Resources. A pencil underline in ink sits under its heading.
			<span class="readout">
				sunk rule-strong ink radius-md space-3 space-4 size-measure type-label type-ui
			</span>
		</p>
		{@render themes(noticeStates)}
		<h3 class="heading">EmptyState</h3>
		<p class="body muted">
			Shown when a list is empty: a title, one hint line and an optional pencil arrow in ink-muted.
			<span class="readout">
				rule-strong ink ink-muted radius-md space-2 space-5 type-ui-strong type-small
			</span>
		</p>
		{@render themes(emptyStates)}
	</section>
</main>

<style>
	main {
		max-width: 1400px;
		margin: 0 auto;
		padding: var(--space-6) var(--space-5) var(--space-8);
	}

	section {
		margin-top: var(--space-7);
	}

	h2 + h3,
	h3 + p {
		margin-top: var(--space-3);
	}

	h3 + p {
		margin-bottom: var(--space-3);
	}

	.muted {
		color: var(--ink-muted);
	}

	.themes {
		display: grid;
		grid-template-columns: 1fr 1fr;
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		overflow: hidden;
		margin-top: var(--space-4);
	}

	.theme {
		min-width: 0;
		padding: var(--space-4);
		background: var(--ground);
		color: var(--ink);
	}

	.theme + .theme {
		border-left: 1px solid var(--rule);
	}

	.theme > .heading {
		margin: var(--space-5) 0 var(--space-2);
	}

	.tokens {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
		gap: var(--space-2);
		padding: 0;
		list-style: none;
	}

	.tokens.type,
	.tokens.font {
		grid-template-columns: 1fr;
	}

	.tokens li {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.tokens.type li,
	.tokens.font li {
		flex-direction: column;
		align-items: flex-start;
		gap: 0;
	}

	.tokens i {
		flex: none;
		width: 28px;
		height: 28px;
		border: 1px solid var(--rule);
		border-radius: var(--radius-sm);
	}

	.tokens.space i {
		height: 12px;
		border-radius: 0;
	}

	.states {
		display: grid;
		gap: var(--space-2);
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--size-card-min), 1fr));
		gap: var(--space-3);
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin-bottom: var(--space-2);
	}

	.narrow {
		max-width: var(--size-rail);
	}

	.panel-sample {
		width: var(--size-rail);
		max-width: 100%;
		height: calc(2 * var(--size-rail));
		border: 1px solid var(--rule);
	}

	.save-sample {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		width: var(--size-rail);
		max-width: 100%;
		padding: var(--space-3) var(--space-4);
		background: var(--panel);
		border: 1px solid var(--rule);
	}

	.save-sample :global(button) {
		flex: 1;
	}

	/* room for the menu above its button */
	.save-sample.open {
		padding-top: calc(2 * var(--space-8));
	}

	.card-sample {
		background: var(--panel);
		border: 1px solid var(--rule);
	}

	.drawer-sample,
	.compare-sample {
		position: relative;
		height: calc(1.5 * var(--size-card-min));
		background: var(--canvas-paper);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
	}

	.compare-sample {
		height: calc(2 * var(--size-card-min));
	}

	.toolbar-sample {
		position: relative;
		height: 64px;
		background: var(--canvas-paper);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
	}
</style>
