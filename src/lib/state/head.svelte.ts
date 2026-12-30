import { createContext } from 'svelte';
import {
	bodyOf,
	isLinedUp,
	BEND_LIMITS,
	LINED_UP,
	halfTurn,
	moveBody,
	moveHead,
	placeHead,
	withinLimits,
	type Bend,
	type Figure
} from '#lib/guides/head/bend.ts';
import { MAX_SHIFT } from '#lib/guides/head/framing.ts';
import { isStraight, STRAIGHT, withinReach, type Gaze } from '#lib/guides/head/gaze.ts';
import { cameraOf } from '#lib/guides/head/lens.ts';
import type { Camera, Pose, Shift } from '#lib/guides/head/projection.ts';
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

export type HeadView = Pose & {
	lens: number;
	zoom: number;
	shiftRight: number;
	shiftUp: number;
};

const TABS = ['pose', 'shape', 'layers'] as const;
export type Tab = (typeof TABS)[number];

const MOVES = ['both', 'head', 'body'] as const;
export type Moves = (typeof MOVES)[number];

// where the body faces against the head, as the learner sees both from the front; a drag to that side turns it so
export const BODY_WAYS = [
	{ id: 'left', label: 'Left', turn: 45 },
	{ id: 'straight', label: 'Straight', turn: 0 },
	{ id: 'right', label: 'Right', turn: -45 }
] as const;
export type BodyWay = (typeof BODY_WAYS)[number]['id'];

// a view saved before one of its settings existed does not have it
type SavedView = Partial<HeadView>;

type Values = SavedView & {
	// turn and lean are missing in a view stored without a body on the Stage
	stored: (SavedView & Partial<Bend>) | null;
	chords: ChordDisplay;
	box: boolean;
	layers: Layers;
	// missing in settings saved before the switch existed
	hover?: boolean;
	// missing in settings saved before the head could be locked or had a body
	headLocked?: boolean;
	bodyLocked?: boolean;
	moves?: Moves;
	turn?: number;
	lean?: number;
	// missing until the learner stores a body position
	storedBody?: Bend;
	// missing in settings saved before the head had a neck
	neck?: boolean;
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

const BEND_RANGES = {
	yaw: { min: -BEND_LIMITS.turn, max: BEND_LIMITS.turn, step: 1, default: 0 },
	roll: { min: -BEND_LIMITS.lean, max: BEND_LIMITS.lean, step: 1, default: 0 }
};

export const VIEW_RANGES: Record<
	keyof HeadView,
	{ min: number; max: number; step: number; default: number }
> = {
	yaw: { min: -180, max: 180, step: 1, default: 35 },
	up: { min: -90, max: 90, step: 1, default: -12 },
	roll: { min: -90, max: 90, step: 1, default: 0 },
	lens: { min: 0, max: 60, step: 1, default: 0 },
	zoom: { min: 0.6, max: 3, step: 0.1, default: 1 },
	shiftRight: { min: -MAX_SHIFT.figure, max: MAX_SHIFT.figure, step: 0.01, default: 0 },
	shiftUp: { min: -MAX_SHIFT.figure, max: MAX_SHIFT.figure, step: 0.01, default: 0 }
};

const NAMES = Object.keys(VIEW_RANGES) as (keyof HeadView)[];

const pickView = (from: (name: keyof HeadView) => number) =>
	Object.fromEntries(NAMES.map((name) => [name, from(name)])) as HeadView;

const withDefaults = (saved: SavedView) =>
	pickView((name) => saved[name] ?? VIEW_RANGES[name].default);

export const isAngle = (name: string): name is keyof Pose =>
	name === 'yaw' || name === 'up' || name === 'roll';

// a turn of one part against the other leaves a rounding error in the angles
const differs = (a: number, b: number) => Math.abs(a - b) > 1e-6;

const finite = (value: unknown) => (Number.isFinite(value) ? (value as number) : 0);

const DEFAULTS: Values = {
	...withDefaults({}),
	stored: null,
	chords: 'wrap',
	box: false,
	layers: {}
};

// saved values can be older than a range, or not from this page at all
const inRange = (
	saved: Partial<Record<string, unknown>> | null | undefined,
	{ neckWidth, adamsApple }: Shape
): Shape => {
	// a shape saved before there was a neck width has that of its Starting point
	const missing: Shape = { ...NEUTRAL, neckWidth, adamsApple };
	return {
		...missing,
		...Object.fromEntries(
			SHAPE_SETTINGS.map(({ id, min, max }) => {
				const value = saved?.[id];
				return [id, typeof value === 'number' ? Math.min(max, Math.max(min, value)) : missing[id]];
			})
		)
	};
};

const inReach = (saved: Partial<Record<keyof Gaze, unknown>> | null | undefined): Gaze =>
	withinReach({ right: finite(saved?.right), up: finite(saved?.up) });

export class HeadSettings {
	// a slider or a part of the figure is held, so a rough form will do
	held = $state(false);
	// what a drag and the arrow keys on the Stage do
	drags = $state<'head' | 'view'>('head');
	// the neck and the body are on the Stage; without them a turn is that of the head alone
	bodyShown = $state(false);
	#saved: ReturnType<typeof persisted<Values>>;
	// $derived, so a turn of the head does not make readers rebuild the lines
	#layers: Layers;
	#chords: ChordDisplay;
	#box: boolean;
	#savedShape: Partial<Shape> | undefined;
	#start: StartingPoint;
	#shape: Shape;
	#turn: number;
	#lean: number;
	#bend: Bend;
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
		this.#start = $derived(
			STARTING_POINTS.find(({ id }) => id === this.#saved.value.start) ?? STARTING_POINTS[0]
		);
		this.#shape = $derived(inRange(this.#savedShape, this.#start.shape));
		this.#turn = $derived(finite(this.#saved.value.turn));
		this.#lean = $derived(finite(this.#saved.value.lean));
		this.#bend = $derived(withinLimits({ turn: this.#turn, lean: this.#lean }));
	}

	#save(change: Partial<Values>) {
		this.#saved.value = { ...this.#saved.value, ...change };
	}

	// the saved place can be out of reach while the neck is off: it stays saved for when the neck is on again
	get view(): HeadView {
		const view = withDefaults(this.#saved.value);
		const { right, up } = this.#withinShift(view.shiftRight, view.shiftUp);
		return { ...view, shiftRight: right, shiftUp: up };
	}

	#withinShift(right: number, up: number): Shift {
		const most = this.bodyShown ? MAX_SHIFT.figure : MAX_SHIFT.head;
		const far = Math.hypot(right, up);
		return far > most ? { right: (right * most) / far, up: (up * most) / far } : { right, up };
	}

	get pose(): Pose {
		const { yaw, up, roll } = this.view;
		return { yaw, up, roll };
	}

	get camera(): Camera {
		return cameraOf(this.view.lens);
	}

	get shift(): Shift {
		const { shiftRight, shiftUp } = this.view;
		return { right: shiftRight, up: shiftUp };
	}

	get viewChanged() {
		return NAMES.some((name) => this.#viewDiffers(name));
	}

	get poseChanged() {
		const ofBody = this.moves !== 'both' || this.bodyLocked || !isLinedUp(this.bend);
		return this.viewChanged || this.headLocked || (this.bodyShown && ofBody);
	}

	// a setting as the Rail shows it
	changed(name: keyof HeadView) {
		return isAngle(name)
			? differs(this.angles[name], this.rangeOf(name).default)
			: this.#viewDiffers(name);
	}

	#viewDiffers(name: keyof HeadView) {
		return differs(this.view[name], VIEW_RANGES[name].default);
	}

	// the range of a setting as the Rail shows it
	rangeOf(name: keyof HeadView) {
		return this.moves !== 'both' && (name === 'yaw' || name === 'roll')
			? BEND_RANGES[name]
			: VIEW_RANGES[name];
	}

	get headLocked() {
		return this.#saved.value.headLocked === true;
	}

	set headLocked(headLocked: boolean) {
		this.#save({ headLocked });
	}

	get bodyLocked() {
		return this.#saved.value.bodyLocked === true;
	}

	set bodyLocked(bodyLocked: boolean) {
		this.#save({ bodyLocked });
	}

	// Lock body stays as it is while the learner cannot see it
	releaseLocks() {
		this.#save({ headLocked: false, ...(this.bodyShown && { bodyLocked: false }) });
	}

	// a body that is not on the Stage cannot be locked
	get bodyHeld() {
		return this.bodyShown && this.bodyLocked;
	}

	get canTurn() {
		return !this.headLocked || (this.bodyShown && !this.bodyLocked);
	}

	// a tip moves the whole figure
	get canTip() {
		return !this.headLocked && !this.bodyHeld;
	}

	stopped(name: keyof HeadView) {
		return isAngle(name) && !(name === 'up' ? this.canTip : this.canTurn);
	}

	// one part is locked, so only the other one can move
	get oneMoves() {
		return this.bodyShown && this.headLocked !== this.bodyLocked;
	}

	// which part Yaw, Roll, a drag and the arrow keys turn
	get moves(): Moves {
		if (!this.bodyShown) return 'both';
		if (this.oneMoves) return this.headLocked ? 'body' : 'head';
		return MOVES.find((moves) => moves === this.#saved.value.moves) ?? 'both';
	}

	set moves(moves: Moves) {
		this.#save({ moves });
	}

	get bend(): Bend {
		return this.#bend;
	}

	get #figure(): Figure {
		return { head: this.pose, bend: this.bend };
	}

	get body(): Pose {
		return bodyOf(this.#figure);
	}

	// what Yaw, Up and Roll show: the head on the Stage, or the moved part against the other
	get angles(): Pose {
		if (this.moves === 'both') return this.pose;
		const { turn, lean } = this.bend;
		const { up } = this.pose;
		return this.moves === 'head'
			? { yaw: turn, up, roll: lean }
			: { yaw: 0 - turn, up, roll: 0 - lean };
	}

	#turnTo({ yaw, up, roll }: Pose): Figure {
		if (!this.canTurn) return this.#figure;
		const { head, bend } = this.#figure;
		if (this.moves === 'both') return { head: { yaw, up, roll }, bend };
		const figure = { head: this.canTip ? { ...head, up } : head, bend };
		const to =
			this.moves === 'head' ? { turn: yaw, lean: roll } : { turn: 0 - yaw, lean: 0 - roll };
		if (to.turn === bend.turn && to.lean === bend.lean) return figure;
		return this.moves === 'head'
			? moveHead(figure, to, this.bodyHeld)
			: moveBody(figure, to, this.headLocked);
	}

	#show({ yaw, up, roll, ...rest }: HeadView, bend = this.bend) {
		const wanted = { yaw, up, roll };
		const to = this.headLocked
			? this.#figure
			: this.moves === 'both'
				? { head: wanted, bend }
				: placeHead(this.#figure, wanted, this.bodyHeld);
		this.#save({ ...rest, ...to.head, ...to.bend });
	}

	get canResetView() {
		return NAMES.some((name) => this.#viewDiffers(name) && !(this.headLocked && isAngle(name)));
	}

	// angles are those that Yaw, Up and Roll show
	adjust(change: Partial<HeadView>) {
		if (!Object.keys(change).some(isAngle)) return this.#save(change);
		const { head, bend } = this.#turnTo({ ...this.angles, ...change });
		this.#save({ ...change, ...head, ...bend });
	}

	rotate(yaw: number, up: number) {
		const now = this.angles;
		const turned = now.yaw + yaw;
		const { min, max } = VIEW_RANGES.up;
		this.adjust({
			// against the other part a turn past the limit pulls, so it must not wrap
			yaw: this.moves === 'both' ? halfTurn(turned) : turned,
			up: Math.max(min, Math.min(max, now.up + up))
		});
	}

	move(right: number, up: number) {
		const to = this.#withinShift(this.shift.right + right, this.shift.up + up);
		this.#save({ shiftRight: to.right, shiftUp: to.up });
	}

	zoomBy(factor: number) {
		const { min, max } = VIEW_RANGES.zoom;
		const zoom = Math.round(this.view.zoom * factor * 1000) / 1000;
		this.adjust({ zoom: Math.max(min, Math.min(max, zoom)) });
	}

	get moved() {
		return this.changed('shiftRight') || this.changed('shiftUp');
	}

	centre() {
		this.reset('shiftRight');
		this.reset('shiftUp');
	}

	reset(name: keyof HeadView) {
		this.adjust({ [name]: this.rangeOf(name).default });
	}

	resetView() {
		this.#show(withDefaults({}));
	}

	get stored() {
		return this.#saved.value.stored;
	}

	storeView() {
		this.#save({ stored: { ...this.view, ...(this.bodyShown && this.bend) } });
	}

	restoreView() {
		if (!this.stored) return;
		const { turn, lean } = this.stored;
		const withBody = this.bodyShown && turn !== undefined && lean !== undefined;
		this.#show(
			withDefaults(this.stored),
			withBody ? withinLimits({ turn: finite(turn), lean: finite(lean) }) : undefined
		);
	}

	get storedBody(): Bend | undefined {
		const saved = this.#saved.value.storedBody;
		return saved && withinLimits({ turn: finite(saved.turn), lean: finite(saved.lean) });
	}

	storeBody() {
		this.#save({ storedBody: this.bend });
	}

	restoreBody() {
		if (this.storedBody) this.#moveBodyTo(this.storedBody);
	}

	straighten() {
		this.#moveBodyTo(LINED_UP);
	}

	get bodyFaces(): BodyWay | undefined {
		const { turn, lean } = this.bend;
		const way = BODY_WAYS.find((each) => !differs(each.turn, turn))?.id;
		return way === 'straight' && differs(lean, 0) ? undefined : way;
	}

	faceBody(way: BodyWay) {
		const { turn } = BODY_WAYS.find(({ id }) => id === way)!;
		if (way === 'straight') this.straighten();
		else this.#moveBodyTo({ ...this.bend, turn });
	}

	#moveBodyTo({ turn, lean }: Bend) {
		if (!this.bodyHeld) this.#save({ turn, lean });
	}

	get shape() {
		return this.#shape;
	}

	get sliders() {
		return SHAPE_SETTINGS.filter(({ id }) => id !== 'neckWidth' || this.bodyShown);
	}

	get shapeChanged() {
		return this.sliders.some(({ id }) => this.#shape[id] !== NEUTRAL[id]);
	}

	get start(): StartingPoint {
		return this.#start;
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
			this.sliders.some((each) => each.part === part && this.sliderChanged(each.id))
		);
	}

	get slidersChanged() {
		return this.sliders.some(({ id }) => this.sliderChanged(id));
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
		return this.#saved.value.lookAtViewer === true;
	}

	set lookAtViewer(lookAtViewer: boolean) {
		this.#save({ lookAtViewer });
	}

	get gazeChanged() {
		return this.lookAtViewer || !isStraight(this.gaze);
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

	// the learner's choice; only the Free view shows it
	get neck() {
		return this.#saved.value.neck === true;
	}

	set neck(neck: boolean) {
		this.#save(neck ? { neck } : { neck, bodyLocked: false });
	}

	get box() {
		return this.#box;
	}

	set box(box: boolean) {
		this.#save({ box });
	}
}

export const [getHeadSettings, setHeadSettings] = createContext<HeadSettings>();
