import { createContext } from 'svelte';
import { cameraOf } from '#lib/guides/head/lens.ts';
import type { Camera, Pose } from '#lib/guides/head/projection.ts';
import type { ChordDisplay, Layers } from '#lib/guides/lesson.ts';
import { persisted, type Backend } from './persisted.svelte.ts';

export type HeadView = Pose & { lens: number; zoom: number };

type Values = HeadView & {
	stored: HeadView | null;
	chords: ChordDisplay;
	box: boolean;
	layers: Layers;
	// missing in settings saved before the switch existed
	hover?: boolean;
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

export class HeadSettings {
	#saved: ReturnType<typeof persisted<Values>>;
	// $derived, so a turn of the head does not make readers rebuild the lines
	#layers: Layers;
	#chords: ChordDisplay;
	#box: boolean;

	constructor(backend?: Backend) {
		this.#saved = persisted('head', 2, DEFAULTS, backend);
		this.#layers = $derived(this.#saved.value.layers);
		this.#chords = $derived(this.#saved.value.chords);
		this.#box = $derived(this.#saved.value.box);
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
