import { createContext } from 'svelte';
import { STRAIGHT, withinReach, type Gaze } from '#lib/guides/head/gaze.ts';
import { cameraOf } from '#lib/guides/head/lens.ts';
import type { Camera, Pose } from '#lib/guides/head/projection.ts';
import {
	NEUTRAL,
	SHAPE_PARTS,
	SHAPE_SETTINGS,
	STARTING_POINTS,
	type Shape,
	type ShapePart,
	type StartingPoint
} from '#lib/guides/head/shape.ts';
import type { ChordDisplay, Layers } from '#lib/guides/lesson.ts';
import { persisted, type Backend } from './persisted.svelte.ts';

export type HeadView = Pose & { lens: number; zoom: number };

const TABS = ['pose', 'shape', 'layers'] as const;
export type Tab = (typeof TABS)[number];

type Values = HeadView & {
	stored: HeadView | null;
	chords: ChordDisplay;
	box: boolean;
	layers: Layers;
	// missing in settings saved before the switch existed
	hover?: boolean;
	// missing in settings saved before the Shape tab existed
	shape?: Partial<Shape>;
	// missing in settings saved before there were Starting points
	start?: StartingPoint['id'];
	// missing in settings saved before the eyes could be aimed
	gaze?: Gaze;
	lookAtViewer?: boolean;
	tab?: Tab;
	part?: ShapePart;
};

export const VIEW_RANGES: Record<
	keyof HeadView,
	{ min: number; max: number; step: number; default: number }
> = {
	yaw: { min: -180, max: 180, step: 1, default: 35 },
	up: { min: -90, max: 90, step: 1, default: -12 },
	roll: { min: -90, max: 90, step: 1, default: 0 },
	lens: { min: 0, max: 60, step: 1, default: 0 },
	zoom: { min: 0.6, max: 3, step: 0.1, default: 1 }
};

const NAMES = Object.keys(VIEW_RANGES) as (keyof HeadView)[];

const pickView = (from: (name: keyof HeadView) => number) =>
	Object.fromEntries(NAMES.map((name) => [name, from(name)])) as HeadView;

const DEFAULTS: Values = {
	...pickView((name) => VIEW_RANGES[name].default),
	stored: null,
	chords: 'wrap',
	box: false,
	layers: {}
};

// saved values can be older than a range, or not from this page at all
const inRange = (saved: Partial<Record<string, unknown>> | null | undefined): Shape => ({
	...NEUTRAL,
	...Object.fromEntries(
		SHAPE_SETTINGS.map(({ id, min, max, default: neutral }) => {
			const value = saved?.[id];
			return [id, typeof value === 'number' ? Math.min(max, Math.max(min, value)) : neutral];
		})
	)
});

const inReach = (saved: Partial<Record<keyof Gaze, unknown>> | null | undefined): Gaze => {
	const degrees = (value: unknown) => (typeof value === 'number' ? value : 0);
	return withinReach({ right: degrees(saved?.right), up: degrees(saved?.up) });
};

export class HeadSettings {
	// a Shape slider is held, so a rough form will do
	shaping = $state(false);
	#saved: ReturnType<typeof persisted<Values>>;
	// $derived, so a turn of the head does not make readers rebuild the lines
	#layers: Layers;
	#chords: ChordDisplay;
	#box: boolean;
	#savedShape: Partial<Shape> | undefined;
	#shape: Shape;
	// what a change of Starting point replaced; Undo lasts for as long as the shape it made is the saved one
	#replaced = $state.raw<{
		start: StartingPoint['id'];
		shape: Shape;
		madeShape: Partial<Shape> | undefined;
	}>();

	constructor(backend?: Backend) {
		this.#saved = persisted('head', 2, DEFAULTS, backend);
		this.#layers = $derived(this.#saved.value.layers);
		this.#chords = $derived(this.#saved.value.chords);
		this.#box = $derived(this.#saved.value.box);
		this.#savedShape = $derived(this.#saved.value.shape);
		this.#shape = $derived(inRange(this.#savedShape));
	}

	#save(change: Partial<Values>) {
		this.#saved.value = { ...this.#saved.value, ...change };
	}

	get view(): HeadView {
		return pickView((name) => this.#saved.value[name]);
	}

	get pose(): Pose {
		const { yaw, up, roll } = this.#saved.value;
		return { yaw, up, roll };
	}

	get camera(): Camera {
		return cameraOf(this.#saved.value.lens);
	}

	get viewChanged() {
		return NAMES.some((name) => this.changed(name));
	}

	changed(name: keyof HeadView) {
		return this.#saved.value[name] !== VIEW_RANGES[name].default;
	}

	adjust(change: Partial<HeadView>) {
		this.#save(change);
	}

	rotate(yaw: number, up: number) {
		const now = this.#saved.value;
		const { min, max } = VIEW_RANGES.up;
		this.#save({
			yaw: ((((now.yaw + yaw + 180) % 360) + 360) % 360) - 180,
			up: Math.max(min, Math.min(max, now.up + up))
		});
	}

	reset(name: keyof HeadView) {
		this.#save({ [name]: VIEW_RANGES[name].default });
	}

	resetView() {
		this.#save(pickView((name) => VIEW_RANGES[name].default));
	}

	get stored() {
		return this.#saved.value.stored;
	}

	storeView() {
		this.#save({ stored: this.view });
	}

	restoreView() {
		if (this.stored) this.#save(this.stored);
	}

	get shape() {
		return this.#shape;
	}

	get shapeChanged() {
		return SHAPE_SETTINGS.some(({ id }) => this.#shape[id] !== NEUTRAL[id]);
	}

	get start(): StartingPoint {
		return STARTING_POINTS.find(({ id }) => id === this.#saved.value.start) ?? STARTING_POINTS[0];
	}

	startFrom(id: StartingPoint['id']) {
		const { shape } = STARTING_POINTS.find((each) => each.id === id)!;
		const before = { start: this.start.id, shape: this.#shape };
		this.#save({ start: id, shape: { ...shape } });
		this.#replaced = { ...before, madeShape: this.#savedShape };
	}

	get canUndo() {
		return !!this.#replaced && this.#replaced.madeShape === this.#savedShape;
	}

	undoStart() {
		if (!this.canUndo) return;
		const { start, shape } = this.#replaced!;
		this.#save({ start, shape });
	}

	sliderChanged(name: keyof Shape) {
		return this.#shape[name] !== this.start.shape[name];
	}

	partChanged(part: ShapePart) {
		return (
			(part === 'eyes' && this.gazeChanged) ||
			SHAPE_SETTINGS.some((each) => each.part === part && this.sliderChanged(each.id))
		);
	}

	get slidersChanged() {
		return SHAPE_SETTINGS.some(({ id }) => this.sliderChanged(id));
	}

	reshape(change: Partial<Shape>) {
		this.#save({ shape: { ...this.#shape, ...change } });
	}

	resetShape(name: keyof Shape) {
		this.reshape({ [name]: this.start.shape[name] });
	}

	resetSliders() {
		this.#save({ shape: { ...this.start.shape } });
	}

	// where the learner aimed the eyes, also while they look at the viewer
	get gaze(): Gaze {
		return inReach(this.#saved.value.gaze);
	}

	set gaze(gaze: Gaze) {
		this.#save({ gaze: withinReach(gaze) });
	}

	get lookAtViewer() {
		return this.#saved.value.lookAtViewer ?? false;
	}

	set lookAtViewer(lookAtViewer: boolean) {
		this.#save({ lookAtViewer });
	}

	get gazeChanged() {
		const { right, up } = this.gaze;
		return this.lookAtViewer || right !== 0 || up !== 0;
	}

	resetGaze() {
		this.#save({ gaze: STRAIGHT, lookAtViewer: false });
	}

	get tab() {
		return TABS.find((tab) => tab === this.#saved.value.tab) ?? 'pose';
	}

	set tab(tab: Tab) {
		this.#save({ tab });
	}

	get part(): ShapePart {
		return SHAPE_PARTS.find(({ id }) => id === this.#saved.value.part)?.id ?? 'face';
	}

	set part(part: ShapePart) {
		this.#save({ part });
	}

	get layers() {
		return this.#layers;
	}

	get layersChanged() {
		return Object.keys(this.#layers).length > 0;
	}

	setLayer(id: string, shown: boolean, inStep: boolean) {
		const others = Object.entries(this.#layers).filter(([other]) => other !== id);
		this.#save({
			layers: Object.fromEntries(shown === inStep ? others : [...others, [id, shown]])
		});
	}

	resetLayers() {
		this.#save({ layers: {} });
	}

	get chords() {
		return this.#chords;
	}

	set chords(chords: ChordDisplay) {
		this.#save({ chords });
	}

	get hover() {
		return this.#saved.value.hover ?? false;
	}

	set hover(hover: boolean) {
		this.#save({ hover });
	}

	get box() {
		return this.#box;
	}

	set box(box: boolean) {
		this.#save({ box });
	}
}

export const [getHeadSettings, setHeadSettings] = createContext<HeadSettings>();
