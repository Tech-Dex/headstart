<script lang="ts">
	// shortcut: head-only (head settings and their ranges); split per guide when a second guide gets a Rail.
	import type { Snippet } from 'svelte';
	import { Tabs } from 'bits-ui';
	import { describeGaze, GAZE_REACH, type Gaze } from '#lib/guides/head/gaze.ts';
	import {
		BROWN_HAIR,
		HAIR_COLOURS,
		HAIRSTYLES,
		LIGHT,
		NO_HAIR,
		SKIN_TONES,
		type HairColour,
		type SkinTone
	} from '#lib/guides/head/look.ts';
	import { LENSES } from '#lib/guides/head/lens.ts';
	import type { Highlight } from '#lib/guides/highlight.ts';
	import { fromNeutral, SHAPE_PARTS, STARTING_POINTS } from '#lib/guides/head/shape.ts';
	import {
		boxReady,
		hasBodyBox,
		type LessonData,
		type Records,
		type View
	} from '#lib/guides/lesson.ts';
	import {
		getHeadSettings,
		isAngle,
		VIEW_RANGES,
		type HeadSettings,
		type HeadView,
		type Moves,
		type Tab
	} from '#lib/state/head.svelte.ts';
	import Button from './Button.svelte';
	import Dial from './Dial.svelte';
	import Field from './Field.svelte';
	import LayerList from './LayerList.svelte';
	import RailCard from './RailCard.svelte';
	import RangeField from './RangeField.svelte';
	import ReferenceTab from './ReferenceTab.svelte';
	import SaveMenu from './SaveMenu.svelte';
	import type { FailedSave, SaveAs } from './failed-save.ts';
	import Swatches from './Swatches.svelte';

	let {
		records,
		base,
		view,
		lesson,
		gaze,
		highlight,
		top,
		onsave,
		saving,
		failed,
		forced,
		settings = getHeadSettings()
	}: {
		records: Records;
		base: View;
		view: View;
		// none in the Free view
		lesson?: Pick<LessonData, 'withBody'>;
		// where the eyes look now, by the dial or at the viewer
		gaze: Gaze;
		highlight?: Highlight;
		top: Snippet;
		onsave?: (as: SaveAs) => Promise<void>;
		saving?: boolean;
		failed?: FailedSave;
		forced?: 'hover' | 'focus';
		settings?: HeadSettings;
	} = $props();

	const degrees = (value: number) => `${Math.round(value)}°`;
	type ViewField = {
		name: keyof HeadView;
		label: string;
		readout: (value: number) => string;
	};
	const ANGLES: ViewField[] = [
		{ name: 'yaw', label: 'Yaw', readout: degrees },
		{ name: 'up', label: 'Up', readout: degrees },
		{ name: 'roll', label: 'Roll', readout: degrees }
	];
	const LENS_AND_ZOOM: ViewField[] = [
		{ name: 'lens', label: 'Lens', readout: (value) => (value === 0 ? 'Flat' : degrees(value)) },
		{ name: 'zoom', label: 'Zoom', readout: (value) => `${Math.round(value * 100)}%` }
	];
	const BENDS = [
		{ name: 'turn', label: 'Turn' },
		{ name: 'nod', label: 'Nod' },
		{ name: 'lean', label: 'Lean' }
	] as const;
	const MOVES = [
		{ id: 'both', label: 'Both' },
		{ id: 'head', label: 'Head' },
		{ id: 'body', label: 'Body' }
	] as const;
	const MOVE_HINTS: Record<Moves, string | undefined> = {
		both: undefined,
		head: 'A drag and the arrow keys move the head over the still body.',
		body: 'A drag and the arrow keys move the body under the still head.'
	};
	const moveHint = $derived(
		settings.oneMoves
			? settings.headLocked
				? 'Only the body can move. Untick Lock head to change this.'
				: 'Only the head can move. Untick Lock body to change this.'
			: MOVE_HINTS[settings.moves]
	);
	const lockedHint = $derived(
		`Locked. Untick ${[settings.headLocked && 'Lock head', settings.bodyHeld && 'Lock body']
			.filter(Boolean)
			.join(' and ')} to change it.`
	);
	const bendHint = $derived(
		settings.canTurn ? undefined : 'Locked. Untick Lock head or Lock body to change it.'
	);
	const CHORDS = [
		{ id: 'wrap', label: 'Wrap' },
		{ id: 'straight', label: 'Straight' }
	] as const;

	const LINES_HIDDEN = 'Switch off Finished look to see the construction lines.';

	const uid = $props.id();
	const inLesson = $derived(!!lesson);
	const withBody = $derived(!!lesson?.withBody);
	const bodyHint = $derived.by(() => {
		if (settings.bodyHeld)
			return settings.storedBody
				? 'Locked. Untick Lock body to use Straight and Back to body position.'
				: 'Locked. Untick Lock body to use Straight. No stored body position yet.';
		return settings.storedBody ? undefined : 'No stored body position yet.';
	});

	const hold = ({ button }: PointerEvent) => (settings.held = button === 0);
	const letGo = () => (settings.held = false);

	const canBox = $derived(boxReady(base, records));
	const BODY_BOX_SWITCHES = [
		{ id: 'neckBox', label: 'Box round the neck' },
		{ id: 'torsoBox', label: 'Box round the upper torso' }
	] as const;
	const bodyBoxes = $derived(BODY_BOX_SWITCHES.filter(({ id }) => hasBodyBox(base, records, id)));
	// a box of the body counts only where it can be switched off
	const boxesOn = $derived(settings.box || bodyBoxes.some(({ id }) => settings[id]));

	const tabs = $derived<{ value: Tab; label: string; changed: boolean }[]>([
		{ value: 'pose', label: 'Pose', changed: settings.poseChanged },
		{ value: 'shape', label: 'Shape', changed: settings.shapeChanged || settings.gazeChanged },
		{
			value: 'layers',
			label: 'Layers',
			changed:
				settings.lookShown ||
				settings.layersChanged ||
				settings.chords !== 'wrap' ||
				boxesOn ||
				(settings.neck && !withBody)
		},
		{ value: 'reference', label: 'Reference', changed: !!settings.image }
	]);
	const hasFaceChords = $derived(view.lines.some((line) => line.wrap));
</script>

<svelte:window onpointerup={letGo} onpointercancel={letGo} />

{#snippet segments<Id extends string>({
	id,
	describedby,
	options,
	chosen,
	onchoose,
	changed,
	disabled = () => false
}: {
	id: string;
	describedby?: string;
	options: readonly { id: Id; label: string }[];
	chosen: Id;
	onchoose: (id: Id) => void;
	changed?: (id: Id) => boolean;
	disabled?: (id: Id) => boolean;
})}
	<div class="segments">
		{#each options as option (option.id)}
			<label class="ui">
				<input
					type="radio"
					name={id}
					value={option.id}
					checked={chosen === option.id}
					disabled={disabled(option.id)}
					aria-describedby={describedby}
					onchange={() => onchoose(option.id)}
				/>
				{option.label}
				{#if changed?.(option.id)}<i class="dot" role="img" aria-label="changed"></i>{/if}
			</label>
		{/each}
	</div>
{/snippet}

{#snippet viewField({ name, label, readout }: ViewField)}
	{@const locked = isAngle(name) && settings.figureHeld}
	{@const value = isAngle(name) ? settings.figure[name] : settings.view[name]}
	<RangeField
		{label}
		readout={readout(value)}
		range={VIEW_RANGES[name]}
		{value}
		changed={settings.changed(name)}
		disabled={locked}
		hint={locked ? lockedHint : undefined}
		onvalue={(value: number) => settings.adjust({ [name]: value })}
		onpointerdown={hold}
		onreset={locked ? undefined : () => settings.reset(name)}
	/>
	{#if name === 'lens'}
		<div class="row">
			{#each LENSES as { label, fov } (label)}
				<Button
					aria-pressed={settings.view.lens === fov}
					onclick={() => settings.adjust({ lens: fov })}
				>
					{label}
				</Button>
			{/each}
		</div>
		{@const flat = settings.view.lens === 0}
		<Field
			label="Cone"
			role="group"
			changed={settings.cone}
			onreset={flat ? undefined : () => (settings.cone = false)}
			hint={flat
				? 'The Flat view has no cone: the eye is endlessly far away.'
				: settings.cone
					? 'Solid circle: 60°. Dashed circle: 90°. What lies outside the solid circle looks stretched.'
					: undefined}
		>
			{#snippet children({ describedby })}
				<label class="check ui">
					<input
						type="checkbox"
						checked={settings.cone}
						disabled={flat}
						aria-describedby={describedby}
						onchange={(event) => (settings.cone = event.currentTarget.checked)}
					/>
					Cone of vision
				</label>
			{/snippet}
		</Field>
	{/if}
{/snippet}

<aside class="rail" aria-label="Controls">
	<div class="top">{@render top()}</div>
	<div class="hover">
		<Field
			label="Hover"
			role="group"
			changed={settings.hover}
			onreset={settings.lookShown ? undefined : () => (settings.hover = false)}
			hint={settings.lookShown
				? LINES_HIDDEN
				: settings.hover
					? undefined
					: 'Switch it on and a line lights as you point at it, and a card here says why it is there. While it is off, click a line to see the same.'}
		>
			{#snippet children({ describedby })}
				<label class="check ui">
					<input
						type="checkbox"
						checked={settings.hover}
						disabled={settings.lookShown}
						aria-describedby={describedby}
						onchange={(event) => (settings.hover = event.currentTarget.checked)}
					/>
					Light a line when I point at it
				</label>
			{/snippet}
		</Field>
	</div>
	<Tabs.Root bind:value={() => settings.tab, (tab) => (settings.tab = tab)}>
		{#snippet child({ props })}
			<div class="tabs" {...props}>
				<Tabs.List>
					{#snippet child({ props })}
						<div class="list" {...props}>
							{#each tabs as { value, label, changed } (value)}
								<Tabs.Trigger {value}>
									{#snippet child({ props })}
										<button class={['tab', forced && `is-${forced}`]} {...props}>
											{label}
											{#if changed}<i class="dot" role="img" aria-label="changed"></i>{/if}
										</button>
									{/snippet}
								</Tabs.Trigger>
							{/each}
						</div>
					{/snippet}
				</Tabs.List>
				<Tabs.Content value="pose">
					{#snippet child({ props })}
						<div class="body" {...props}>
							{#if settings.bodyShown}
								<Field
									label="Drag moves"
									role="radiogroup"
									changed={settings.moves !== 'both'}
									onreset={settings.oneMoves ? undefined : () => (settings.moves = 'both')}
									hint={moveHint}
								>
									{#snippet children({ id, describedby }: { id: string; describedby?: string })}
										{@render segments({
											id,
											describedby,
											options: MOVES,
											chosen: settings.moves,
											onchoose: (moves) => (settings.moves = moves),
											disabled: (moves) => settings.oneMoves && moves !== settings.moves
										})}
									{/snippet}
								</Field>
							{/if}
							<Field
								label="Lock"
								role="group"
								changed={settings.headLocked || settings.bodyHeld}
								onreset={() => settings.releaseLocks()}
							>
								<label class="check ui">
									<input
										type="checkbox"
										checked={settings.headLocked}
										onchange={(event) => (settings.headLocked = event.currentTarget.checked)}
									/>
									Lock head
								</label>
								{#if settings.bodyShown}
									<label class="check ui">
										<input
											type="checkbox"
											checked={settings.bodyLocked}
											onchange={(event) => (settings.bodyLocked = event.currentTarget.checked)}
										/>
										Lock body
									</label>
								{/if}
							</Field>
							{#if settings.bodyShown}
								<div class="group" role="group" aria-labelledby="{uid}-figure">
									<h3 class="label" id="{uid}-figure">Whole figure</h3>
									{#each ANGLES as field (field.name)}{@render viewField(field)}{/each}
								</div>
								<div class="group" role="group" aria-labelledby="{uid}-bend">
									<h3 class="label" id="{uid}-bend">Head on the body</h3>
									{#each BENDS as { name, label } (name)}
										<RangeField
											{label}
											readout={degrees(settings.bend[name])}
											range={settings.bendRange(name)}
											value={settings.bend[name]}
											changed={settings.bendChanged(name)}
											disabled={!settings.canTurn}
											hint={bendHint}
											onvalue={(value: number) => settings.bendTo({ [name]: value })}
											onpointerdown={hold}
											onreset={settings.canTurn ? () => settings.bendTo({ [name]: 0 }) : undefined}
										/>
									{/each}
									<div class="row wraps">
										<Button
											disabled={settings.bodyHeld}
											aria-describedby={settings.bodyHeld ? `${uid}-body-hint` : undefined}
											onclick={() => settings.straighten()}
										>
											Straight
										</Button>
										<Button onclick={() => settings.storeBody()}>Store body position</Button>
										<Button
											disabled={settings.bodyHeld || !settings.storedBody}
											aria-describedby={bodyHint && `${uid}-body-hint`}
											onclick={() => settings.restoreBody()}
										>
											Back to body position
										</Button>
									</div>
									{#if bodyHint}
										<p class="small muted" id="{uid}-body-hint">{bodyHint}</p>
									{/if}
								</div>
							{:else}
								{#each ANGLES as field (field.name)}{@render viewField(field)}{/each}
							{/if}
							{#each LENS_AND_ZOOM as field (field.name)}{@render viewField(field)}{/each}
							<div class="row">
								<Button onclick={() => settings.storeView()}>Store view</Button>
								<Button disabled={!settings.stored} onclick={() => settings.restoreView()}>
									Back to stored view
								</Button>
							</div>
							{#if !settings.stored}<p class="small muted">No stored view yet.</p>{/if}
						</div>
					{/snippet}
				</Tabs.Content>
				<Tabs.Content value="shape">
					{#snippet child({ props })}
						<div class="body" {...props}>
							<Field
								label="Starting point"
								role="radiogroup"
								hint="Man and Woman show tendencies, made stronger so you can see them. Real people differ more than this."
							>
								{#snippet children({ id, describedby }: { id: string; describedby?: string })}
									{@render segments({
										id,
										describedby,
										options: STARTING_POINTS,
										chosen: settings.start.id,
										onchoose: (start) => settings.startFrom(start)
									})}
								{/snippet}
							</Field>
							<div class="row">
								<Button disabled={!settings.slidersChanged} onclick={() => settings.resetSliders()}>
									Reset sliders to {settings.start.label}
								</Button>
								{#if settings.canUndo}
									<Button variant="quiet" onclick={() => settings.undoStart()}>Undo</Button>
								{/if}
							</div>
							<Field label="Part" role="radiogroup">
								{#snippet children({ id }: { id: string })}
									{@render segments({
										id,
										options: SHAPE_PARTS,
										chosen: settings.part,
										onchoose: (part) => (settings.part = part),
										changed: (part) => settings.partChanged(part)
									})}
								{/snippet}
							</Field>
							{#each settings.sliders.filter(({ part }) => part === settings.part) as setting (setting.id)}
								<RangeField
									label={setting.label}
									readout={fromNeutral(settings.shape[setting.id], setting.unit)}
									range={setting}
									value={settings.shape[setting.id]}
									ends={setting.ends}
									changed={settings.sliderChanged(setting.id)}
									onvalue={(value: number) => settings.reshape({ [setting.id]: value })}
									onreset={() => settings.resetShape(setting.id)}
									onpointerdown={hold}
								/>
							{/each}
							{#if settings.part === 'eyes'}
								<Field
									label="Gaze"
									role="group"
									readout={describeGaze(gaze)}
									changed={settings.gazeChanged}
									onreset={() => settings.resetGaze()}
									hint="The pupils, and the irises of the Finished look, move in the Free view, in the Neck Lesson and on the last Step of the other Lessons; a lid can cover them. They turn up to 30°. All other marks are measured from eyes that look straight ahead."
								>
									{#snippet children({ describedby })}
										<Dial
											label="Gaze"
											readout={describeGaze(gaze)}
											x={gaze.right}
											y={gaze.up}
											reach={GAZE_REACH}
											disabled={settings.lookAtViewer}
											aria-describedby={describedby}
											onaim={(right: number, up: number) => (settings.gaze = { right, up })}
										/>
										<label class="check ui">
											<input
												type="checkbox"
												checked={settings.lookAtViewer}
												onchange={(event) => (settings.lookAtViewer = event.currentTarget.checked)}
											/>
											Look at the viewer
										</label>
									{/snippet}
								</Field>
							{/if}
						</div>
					{/snippet}
				</Tabs.Content>
				<Tabs.Content value="layers">
					{#snippet child({ props })}
						<div class="body" {...props}>
							<Field
								label="Look"
								role="group"
								changed={settings.look}
								onreset={settings.canLook ? () => (settings.look = false) : undefined}
								hint={settings.canLook
									? undefined
									: 'The Finished look hides every line, and this Step needs them. Use it in the Free view or on the Step Outline.'}
							>
								{#snippet children({ describedby })}
									<label class="check ui">
										<input
											type="checkbox"
											disabled={!settings.canLook}
											checked={settings.look}
											aria-describedby={describedby}
											onchange={(event) => (settings.look = event.currentTarget.checked)}
										/>
										Finished look
									</label>
								{/snippet}
							</Field>
							{#if settings.lookShown}
								<Field
									label="Hairstyle"
									changed={settings.hairstyle !== NO_HAIR}
									onreset={() => (settings.hairstyle = NO_HAIR)}
								>
									{#snippet children({ id }: { id: string })}
										<div class="choice">
											<select class="ui" {id} bind:value={settings.hairstyle}>
												{#each HAIRSTYLES as { id: style, label } (style)}
													<option value={style}>{label}</option>
												{/each}
											</select>
										</div>
									{/snippet}
								</Field>
								<Field
									label="Hair colour"
									role="radiogroup"
									readout={HAIR_COLOURS.find(({ id }) => id === settings.hairColour)?.label}
									changed={settings.hairColour !== BROWN_HAIR}
									onreset={() => (settings.hairColour = BROWN_HAIR)}
								>
									{#snippet children({ id }: { id: string })}
										<Swatches
											name={id}
											options={HAIR_COLOURS}
											chosen={settings.hairColour}
											onchoose={(hair: HairColour) => (settings.hairColour = hair)}
										/>
									{/snippet}
								</Field>
								<Field
									label="Skin tone"
									role="radiogroup"
									readout={SKIN_TONES.find(({ id }) => id === settings.skin)?.label}
									changed={settings.skin !== LIGHT}
									onreset={() => (settings.skin = LIGHT)}
								>
									{#snippet children({ id }: { id: string })}
										<Swatches
											name={id}
											options={SKIN_TONES}
											chosen={settings.skin}
											onchoose={(skin: SkinTone) => (settings.skin = skin)}
										/>
									{/snippet}
								</Field>
							{/if}
							{#if !withBody}
								<Field
									label="Neck"
									role="group"
									changed={settings.neck}
									onreset={inLesson ? undefined : () => (settings.neck = false)}
									hint={inLesson
										? 'This Lesson builds the head alone. Close it to use this in the Free view.'
										: undefined}
								>
									{#snippet children({ describedby })}
										<label class="check ui">
											<input
												type="checkbox"
												disabled={inLesson}
												checked={settings.neck}
												aria-describedby={describedby}
												onchange={(event) => (settings.neck = event.currentTarget.checked)}
											/>
											Neck and shoulders
										</label>
									{/snippet}
								</Field>
							{/if}
							{#if settings.lookShown}
								<p class="small muted">{LINES_HIDDEN}</p>
							{:else}
								<Field
									label="Box"
									role="group"
									changed={boxesOn}
									onreset={() => settings.resetBoxes()}
									hint={canBox
										? undefined
										: 'The box round the head needs all three head axes: front-back, ear-to-ear and up-down. This Step does not have them all yet.'}
								>
									{#snippet children({ describedby })}
										<label class="check ui">
											<input
												type="checkbox"
												disabled={!canBox}
												checked={settings.box}
												aria-describedby={describedby}
												onchange={(event) => (settings.box = event.currentTarget.checked)}
											/>
											Box round the head
										</label>
										{#each bodyBoxes as { id, label } (id)}
											<label class="check ui">
												<input
													type="checkbox"
													checked={settings[id]}
													onchange={(event) => (settings[id] = event.currentTarget.checked)}
												/>
												{label}
											</label>
										{/each}
									{/snippet}
								</Field>
								<Field
									label="Face chords"
									role="radiogroup"
									changed={settings.chords !== 'wrap'}
									onreset={() => (settings.chords = 'wrap')}
									hint={hasFaceChords ? undefined : 'No line across the face is drawn here yet.'}
								>
									{#snippet children({ id, describedby }: { id: string; describedby?: string })}
										{@render segments({
											id,
											describedby,
											options: CHORDS,
											chosen: settings.chords,
											onchoose: (chords) => (settings.chords = chords),
											disabled: () => !hasFaceChords
										})}
									{/snippet}
								</Field>
								<details>
									<summary><h3 class="label">Points</h3></summary>
									<dl class="ui">
										{#each records.points as point (point.id)}
											<dt>{point.label}</dt>
											<dd>{point.name}</dd>
										{/each}
									</dl>
								</details>
								<Field
									label="Show"
									role="group"
									changed={settings.layersChanged}
									onreset={() => settings.resetLayers()}
								>
									<LayerList
										lines={records.lines}
										step={inLesson ? base.show : undefined}
										show={view.show}
										ontoggle={(id: string, shown: boolean) =>
											settings.setLayer(id, shown, id in base.show)}
									/>
								</Field>
							{/if}
						</div>
					{/snippet}
				</Tabs.Content>
				<Tabs.Content value="reference">
					{#snippet child({ props })}
						<div class="body" {...props}><ReferenceTab {settings} {forced} /></div>
					{/snippet}
				</Tabs.Content>
			</div>
		{/snippet}
	</Tabs.Root>
	{#if highlight}<RailCard {highlight} />{/if}
	<div class="foot">
		<Button disabled={!settings.canResetView} onclick={() => settings.resetView()}>
			Reset view
		</Button>
		<SaveMenu {onsave} {saving} {failed} {forced} />
	</div>
</aside>

<style>
	.rail {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		min-height: 0;
		background: var(--panel);
	}

	.top {
		display: grid;
		gap: var(--space-3);
		padding: var(--space-4);
	}

	.hover {
		padding: var(--space-1) var(--space-4) var(--space-2);
	}

	.tabs {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}

	.list {
		display: flex;
		gap: var(--space-1);
		padding: 0 var(--space-2);
		border-bottom: 1px solid var(--rule);
	}

	.tab {
		position: relative;
		height: var(--size-hit);
		padding: 0 var(--space-3);
		font: var(--type-ui);
		color: var(--ink-muted);
		background: transparent;
		border: 0;
		border-bottom: 2px solid transparent;
		cursor: pointer;
	}

	.tab:is(:hover, .is-hover) {
		background: var(--sunk);
	}

	.tab[data-state='active'] {
		font: var(--type-ui-strong);
		color: var(--ink);
		border-bottom-color: var(--ink);
	}

	/* beside the word, in the padding, so four tabs with a dot fit the Rail */
	.dot {
		position: absolute;
		top: var(--space-2);
		right: 2px;
		width: var(--space-2);
		height: var(--space-2);
		background: var(--ink);
		border-radius: var(--radius-round);
	}

	.segments .dot {
		top: var(--space-1);
		background: currentColor;
	}

	.body {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--space-2);
		min-height: 0;
		padding: var(--space-3) var(--space-4);
		overflow: auto;
		/* a tab that needs to scroll must not make its sliders shorter */
		scrollbar-gutter: stable;
	}

	.body[hidden] {
		display: none;
	}

	.group {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-2);
		padding-top: var(--space-2);
		border-top: 1px solid var(--rule);
	}

	.row,
	.foot {
		display: flex;
		gap: var(--space-2);
	}

	.wraps {
		flex-wrap: wrap;
	}

	/* a wide scrollbar leaves less room, so the space inside the buttons gives way */
	.row :global(button) {
		min-width: 0;
	}

	.foot {
		flex-wrap: wrap;
		padding: var(--space-3) var(--space-4);
		border-top: 1px solid var(--rule);
	}

	.foot :global(button) {
		flex: 1;
	}

	.muted {
		color: var(--ink-muted);
	}

	.check {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.check:not(:has(:disabled)) {
		cursor: pointer;
	}

	.check:not(:has(:disabled)):hover {
		background: var(--sunk);
	}

	.check input {
		width: var(--space-4);
		height: var(--space-4);
		margin: 0;
		accent-color: var(--ink);
	}

	.check:has(:disabled),
	.segments:not(:has(:enabled)),
	.segments:has(:enabled) label:has(:disabled) {
		opacity: 0.45;
	}

	.segments {
		display: flex;
		background: var(--raised);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-sm);
	}

	.segments label {
		position: relative;
		flex: 1;
		padding: var(--space-1) var(--space-2);
		text-align: center;
		white-space: nowrap;
		border-radius: var(--radius-sm);
	}

	.choice {
		position: relative;
	}

	.choice::after {
		position: absolute;
		inset-block: 0;
		right: var(--space-3);
		display: grid;
		place-items: center;
		pointer-events: none;
		content: '▾' / '';
	}

	select {
		width: 100%;
		min-height: var(--size-control);
		padding: var(--space-1) var(--space-6) var(--space-1) var(--space-3);
		color: inherit;
		appearance: none;
		cursor: pointer;
		background: var(--raised);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-sm);
	}

	select:hover {
		background: var(--sunk);
	}

	.segments label:not(:has(:disabled)) {
		cursor: pointer;
	}

	.segments label:not(:has(:disabled)):hover {
		background: var(--sunk);
	}

	.segments label:has(:checked),
	.segments label:has(:checked):hover {
		font: var(--type-ui-strong);
		color: var(--on-ink);
		background: var(--ink);
	}

	.segments label:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	.segments input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}

	summary {
		cursor: pointer;
	}

	summary h3 {
		display: inline;
	}

	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: var(--space-1) var(--space-2);
		margin: var(--space-2) 0 0;
	}

	dt {
		font: var(--type-ui-strong);
	}

	dd {
		margin: 0;
	}
</style>
