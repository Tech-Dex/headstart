import { createContext } from 'svelte';
import {
	bodyOf,
	isLinedUp,
	BEND_LIMITS,
	LINED_UP,
	halfTurn,
	moveBody,
	moveHead,
	nodLimit,
	turnFigure,
	withinLimits,
	type Bend,
	type Figure
} from '#lib/guides/head/bend.ts';
import { MAX_SHIFT } from '#lib/guides/head/framing.ts';
import { isStraight, STRAIGHT, withinReach, type Gaze } from '#lib/guides/head/gaze.ts';
import {
	BROWN_HAIR,
	HAIR_COLOURS,
	HAIRSTYLES,
	LIGHT,
	NO_HAIR,
	SKIN_TONES,
	type HairColour,
	type Hairstyle,
	type SkinTone
} from '#lib/guides/head/look.ts';
import { cameraOf } from '#lib/guides/head/lens.ts';
import type { Camera, Pose, Shift } from '#lib/guides/head/projection.ts';
import { keptOnBall, type ImagePlace } from '#lib/guides/head/reference-image.ts';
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
import { ImageStore } from './image-store.svelte.ts';
import { persisted, type Backend } from './persisted.svelte.ts';
import { readImage } from './read-image.ts';

export type HeadView = Pose & {
	lens: number;
	zoom: number;
	shiftRight: number;
	shiftUp: number;
};

const TABS = ['pose', 'shape', 'layers', 'reference'] as const;
export type Tab = (typeof TABS)[number];

const MOVES = ['both', 'head', 'body'] as const;
export type Moves = (typeof MOVES)[number];

// the picture that the learner loaded behind the head, in its own pixels
export type ReferenceImage = { url: string; width: number; height: number };

// in percent
export const IMAGE_RANGES = {
	imageSize: { min: 20, max: 400, step: 1, default: 100 },
	imageOpacity: { min: 0, max: 100, step: 1, default: 100 },
	seeThrough: { min: 0, max: 100, step: 1, default: 70 }
} as const;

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
	// turn and lean are missing in a view stored without a body on the Stage, and nod in one stored before there was a nod
	stored: (SavedView & Partial<Bend>) | null;
	chords: ChordDisplay;
	box: boolean;
	// missing in settings saved before the body had boxes
	neckBox?: boolean;
	torsoBox?: boolean;
	layers: Layers;
	// missing in settings saved before the switch existed
	hover?: boolean;
	// missing in settings saved before there was a cone of vision
	cone?: boolean;
	// missing in settings saved before the head could be locked or had a body
	headLocked?: boolean;
	bodyLocked?: boolean;
	moves?: Moves;
	turn?: number;
	lean?: number;
	// missing in settings saved before the head could nod against the body
	nod?: number;
	// the body as the learner turned it last, see bodyOf()
	body?: Pose;
	// missing until the learner stores a body position
	storedBody?: Partial<Bend>;
	// missing in settings saved before the head had a neck
	neck?: boolean;
	// missing in settings saved before the Shape tab existed
	shape?: Partial<Shape>;
	// missing in settings saved before there were Starting points
	start?: StartingPoint['id'];
	// missing in settings saved before the eyes could be aimed
	gaze?: Gaze;
	lookAtViewer?: boolean;
	// missing in settings saved before there was a Finished look
	look?: boolean;
	skin?: SkinTone;
	hairstyle?: Hairstyle;
	hairColour?: HairColour;
	// missing without a Reference image, and in settings saved before there was one; its file is in the ImageStore
	image?: boolean;
	// in R from the middle of the ball
	imageRight?: number;
	imageUp?: number;
	imageSize?: number;
	imageFlipped?: boolean;
	imageOpacity?: number;
	seeThrough?: number;
	// false when Save PNG leaves the image out
	includeImage?: boolean;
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

// a bend that was saved can lack a value, or hold one from elsewhere
const bendIn = ({ turn, lean, nod }: Partial<Record<keyof Bend, unknown>>) =>
	withinLimits({ turn: finite(turn), lean: finite(lean), nod: finite(nod) });

const DEFAULTS: Values = {
	...withDefaults({}),
	stored: null,
	chords: 'wrap',
	box: false,
	layers: {}
};

const clampedOr = (missing: number, saved: unknown, { min, max }: { min: number; max: number }) =>
	typeof saved === 'number' ? Math.min(max, Math.max(min, saved)) : missing;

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
			SHAPE_SETTINGS.map(({ id, min, max }) => [
				id,
				clampedOr(missing[id], saved?.[id], { min, max })
			])
		)
	};
};

const inReach = (saved: Partial<Record<keyof Gaze, unknown>> | null | undefined): Gaze =>
	withinReach({ right: finite(saved?.right), up: finite(saved?.up) });

const CENTRED = { imageRight: undefined, imageUp: undefined };
const IMAGE_AT_START = { ...CENTRED, imageSize: undefined, imageFlipped: undefined };
const IMAGE_CHOICES_AT_START = {
	imageOpacity: undefined,
	seeThrough: undefined,
	includeImage: undefined
};

export class HeadSettings {
	// a slider or a part of the figure is held, so a rough form will do
	held = $state(false);
	// the neck and the body are on the Stage; without them a turn is that of the head alone
	bodyShown = $state(false);
	// the Free view and some Steps can show the Finished look, see showsLook()
	canLook = $state(false);
	#drags = $state<'head' | 'view' | 'image'>('head');
	// shortcut: another tab of the browser shows a new or removed image only after a reload, follow the ImageStore there when learners use two
	#image = $state.raw<ReferenceImage>();
	// the last file that the learner chose is not an image that this browser can show
	#imageRefused = $state(false);
	// goes up with each choice, so that a slow read knows that it is late
	#choice = 0;
	#restoring: Promise<void> | undefined;
	#left = false;
	#images: ImageStore;
	#saved: ReturnType<typeof persisted<Values>>;
	// $derived, so a turn of the head does not make readers rebuild the lines
	#layers: Layers;
	#chords: ChordDisplay;
	#box: boolean;
	#neckBox: boolean;
	#torsoBox: boolean;
	#savedShape: Partial<Shape> | undefined;
	#start: StartingPoint;
	#shape: Shape;
	#turn: number;
	#lean: number;
	#nod: number;
	#bend: Bend;
	// what a change of Starting point replaced; Undo lasts for as long as the shape it made is the saved one
	#replaced = $state.raw<{
		start: StartingPoint['id'];
		shape: Shape;
		madeShape: Partial<Shape> | undefined;
	}>();

	constructor(backend?: Backend, images = new ImageStore()) {
		this.#images = images;
		this.#saved = persisted('head', 2, DEFAULTS, backend);
		this.#layers = $derived(this.#saved.value.layers);
		this.#chords = $derived(this.#saved.value.chords);
		this.#box = $derived(this.#saved.value.box);
		this.#neckBox = $derived(this.#saved.value.neckBox === true);
		this.#torsoBox = $derived(this.#saved.value.torsoBox === true);
		this.#savedShape = $derived(this.#saved.value.shape);
		this.#start = $derived(
			STARTING_POINTS.find(({ id }) => id === this.#saved.value.start) ?? STARTING_POINTS[0]
		);
		this.#shape = $derived(inRange(this.#savedShape, this.#start.shape));
		this.#turn = $derived(finite(this.#saved.value.turn));
		this.#lean = $derived(finite(this.#saved.value.lean));
		this.#nod = $derived(finite(this.#saved.value.nod));
		this.#bend = $derived(withinLimits({ turn: this.#turn, lean: this.#lean, nod: this.#nod }));
	}

	#save(change: Partial<Values>) {
		this.#saved.value = { ...this.#saved.value, ...change };
	}

	// what a drag and the arrow keys on the Stage do
	get drags() {
		return this.#drags === 'image' && !this.canMoveImage ? 'head' : this.#drags;
	}

	set drags(drags: 'head' | 'view' | 'image') {
		if (drags !== 'image' || this.canMoveImage) this.#drags = drags;
	}

	get canMoveImage() {
		return this.tab === 'reference' && this.imageShown;
	}

	// Move image that had to go off does not come back by itself
	// shortcut: when another window of the browser takes the tab or the image away and gives it back, it does; settle it there too when learners use two windows
	#settleDrags() {
		this.#drags = this.drags;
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
		return NAMES.some((name) => this.changed(name));
	}

	get poseChanged() {
		const ofBody = this.moves !== 'both' || this.bodyLocked || !isLinedUp(this.bend);
		return this.viewChanged || this.cone || this.headLocked || (this.bodyShown && ofBody);
	}

	changed(name: keyof HeadView) {
		return differs(isAngle(name) ? this.figure[name] : this.view[name], VIEW_RANGES[name].default);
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

	// a drag and the arrow keys can turn at least one part
	get canTurn() {
		return !this.headLocked || (this.bodyShown && !this.bodyLocked);
	}

	// a part that is locked cannot turn with the other as one
	get figureHeld() {
		return this.headLocked || this.bodyHeld;
	}

	// one part is locked, so only the other one can move
	get oneMoves() {
		return this.bodyShown && this.headLocked !== this.bodyLocked;
	}

	// which part a drag and the arrow keys turn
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
		return bodyOf(this.#figure, this.#saved.value.body);
	}

	// What Yaw, Up and Roll show. The whole figure stands as its body does; without a body it is the head.
	get figure(): Pose {
		return this.bodyShown ? this.body : this.pose;
	}

	#turnFigure(to: Pose) {
		if (this.figureHeld) return;
		if (!this.bodyShown) return this.#save(to);
		const { head, bend } = turnFigure(this.#figure, to);
		this.#save({ ...head, ...bend, body: to });
	}

	bendRange(name: keyof Bend) {
		const max = name === 'nod' ? nodLimit(this.bend) : BEND_LIMITS[name];
		return { min: -max, max, step: 1, default: 0 };
	}

	bendChanged(name: keyof Bend) {
		return differs(this.bend[name], 0);
	}

	// Turn, Nod and Lean: the head moves over the still body, or the body under a head that is locked
	bendTo(change: Partial<Bend>) {
		if (!this.canTurn) return;
		const to = withinLimits({ ...this.bend, ...change });
		if (this.headLocked) return this.#save({ ...to });
		const { head, bend } = moveHead(this.#figure, to, true);
		this.#save({ ...head, ...bend });
	}

	get canResetView() {
		return NAMES.some((name) => this.changed(name) && !(this.figureHeld && isAngle(name)));
	}

	adjust(change: Partial<HeadView>) {
		const { yaw, up, roll, ...rest } = { ...this.figure, ...change };
		if (Object.keys(rest).length > 0) this.#save(rest);
		if (Object.keys(change).some(isAngle)) this.#turnFigure({ yaw, up, roll });
	}

	// A drag. One part against the other pulls that along past a limit, so its angles go on.
	rotate(yaw: number, up: number) {
		if (!this.canTurn) return;
		if (this.moves === 'both') {
			const { min, max } = VIEW_RANGES.up;
			const now = this.figure;
			return this.#turnFigure({
				yaw: halfTurn(now.yaw + yaw),
				up: Math.max(min, Math.min(max, now.up + up)),
				roll: now.roll
			});
		}
		const way = this.moves === 'head' ? 1 : -1;
		const turn = this.bend.turn + way * yaw;
		// a turn that leaves less room for the nod takes it back; only the up of the drag itself pulls
		const { nod } = withinLimits({ ...this.bend, turn });
		const to = { turn, nod: nod + way * up, lean: this.bend.lean };
		const { head, bend } =
			this.moves === 'head'
				? moveHead(this.#figure, to, this.bodyHeld)
				: moveBody(this.#figure, to, this.headLocked);
		this.#save({ ...head, ...bend });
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
		this.adjust({ [name]: VIEW_RANGES[name].default });
	}

	resetView() {
		this.adjust(withDefaults({}));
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
		const view = withDefaults(this.stored);
		// a view stored without a body turns the figure as one
		if (!this.bodyShown || turn === undefined || lean === undefined) return this.adjust(view);
		const { yaw, up, roll, ...rest } = view;
		this.#save({ ...rest, ...(!this.figureHeld && { yaw, up, roll, ...bendIn(this.stored) }) });
	}

	get storedBody(): Bend | undefined {
		const saved = this.#saved.value.storedBody;
		return saved && bendIn(saved);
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
		const { turn, lean, nod } = this.bend;
		const way = BODY_WAYS.find((each) => !differs(each.turn, turn))?.id;
		return way === 'straight' && (differs(lean, 0) || differs(nod, 0)) ? undefined : way;
	}

	faceBody(way: BodyWay) {
		const { turn } = BODY_WAYS.find(({ id }) => id === way)!;
		if (way === 'straight') this.straighten();
		else this.#moveBodyTo({ ...this.bend, turn });
	}

	#moveBodyTo(bend: Bend) {
		if (!this.bodyHeld) this.#save({ ...bend });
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
		this.#settleDrags();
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

	get cone() {
		return this.#saved.value.cone === true;
	}

	set cone(cone: boolean) {
		this.#save({ cone });
	}

	// the learner's choice; only the Free view shows it
	get neck() {
		return this.#saved.value.neck === true;
	}

	set neck(neck: boolean) {
		this.#save(neck ? { neck } : { neck, bodyLocked: false });
	}

	get look() {
		return this.#saved.value.look === true;
	}

	set look(look: boolean) {
		this.#save({ look });
	}

	get lookShown() {
		return this.canLook && this.look;
	}

	get skin(): SkinTone {
		return SKIN_TONES.find(({ id }) => id === this.#saved.value.skin)?.id ?? LIGHT;
	}

	set skin(skin: SkinTone) {
		this.#save({ skin });
	}

	get hairstyle(): Hairstyle {
		return HAIRSTYLES.find(({ id }) => id === this.#saved.value.hairstyle)?.id ?? NO_HAIR;
	}

	set hairstyle(hairstyle: Hairstyle) {
		this.#save({ hairstyle });
	}

	get hairColour(): HairColour {
		return HAIR_COLOURS.find(({ id }) => id === this.#saved.value.hairColour)?.id ?? BROWN_HAIR;
	}

	set hairColour(hairColour: HairColour) {
		this.#save({ hairColour });
	}

	get image() {
		return this.#image;
	}

	get imageRefused() {
		return this.#imageRefused;
	}

	useImage(image: ReferenceImage) {
		this.#save({
			image: true,
			...IMAGE_AT_START,
			...(!this.#image && IMAGE_CHOICES_AT_START)
		});
		this.#image = image;
		this.drags = 'image';
		this.#imageRefused = false;
	}

	restoreImage(read = readImage) {
		return (this.#restoring = this.#restore(read));
	}

	async #restore(read: typeof readImage) {
		if (this.#saved.value.image !== true && !this.#images.hasUnstored) return;
		const file = await this.#images.kept();
		const image = file && (await read(file));
		if (!this.#left) this.#image = image;
		else if (image) URL.revokeObjectURL(image.url);
	}

	// a file that is still read must not change what the learner does on the next visit
	leave() {
		this.#left = true;
		this.#choice++;
	}

	// a later choice, or removing the image, wins over a file that is still being read
	async chooseImage(file: File, read = readImage) {
		const choice = ++this.#choice;
		this.#imageRefused = false;
		await this.#restoring;
		const image = await read(file);
		if (this.#choice !== choice) {
			if (image) URL.revokeObjectURL(image.url);
			return;
		}
		if (!image) return this.refuseImage();
		this.useImage(image);
		await (this.#saved.stored ? this.#images.keep(file) : this.#images.hold(file));
	}

	refuseImage() {
		this.#imageRefused = true;
	}

	removeImage() {
		this.#choice++;
		this.#image = undefined;
		this.#imageRefused = false;
		this.#save({ image: undefined, ...IMAGE_AT_START, ...IMAGE_CHOICES_AT_START });
		this.#settleDrags();
		void this.#images.forget();
	}

	get imageNotStored() {
		return !!this.#image && this.#images.notStored;
	}

	get imageSize() {
		return clampedOr(
			IMAGE_RANGES.imageSize.default,
			this.#saved.value.imageSize,
			IMAGE_RANGES.imageSize
		);
	}

	set imageSize(imageSize: number) {
		this.#save({ imageSize });
	}

	sizeImageBy(factor: number) {
		const { min, max } = IMAGE_RANGES.imageSize;
		const size = Math.round(this.imageSize * factor * 100) / 100;
		this.imageSize = Math.max(min, Math.min(max, size));
	}

	get imageFlipped() {
		return this.#saved.value.imageFlipped === true;
	}

	set imageFlipped(imageFlipped: boolean) {
		this.#save({ imageFlipped });
	}

	// a smaller image can be out of reach at its saved place, which stays saved for when it is larger again
	get imagePlace(): ImagePlace {
		const { imageRight, imageUp } = this.#saved.value;
		const place = { right: finite(imageRight), up: finite(imageUp), size: this.imageSize };
		return this.#image ? keptOnBall(place, this.#image) : place;
	}

	moveImage(right: number, up: number) {
		if (!this.#image) return;
		const now = this.imagePlace;
		const to = keptOnBall({ ...now, right: now.right + right, up: now.up + up }, this.#image);
		this.#save({ imageRight: to.right, imageUp: to.up });
	}

	get imageCentred() {
		const { right, up } = this.imagePlace;
		return right === 0 && up === 0;
	}

	centreImage() {
		this.#save(CENTRED);
	}

	get imageOpacity() {
		return clampedOr(
			IMAGE_RANGES.imageOpacity.default,
			this.#saved.value.imageOpacity,
			IMAGE_RANGES.imageOpacity
		);
	}

	set imageOpacity(imageOpacity: number) {
		this.#save({ imageOpacity });
		this.#settleDrags();
	}

	get seeThrough() {
		return clampedOr(
			IMAGE_RANGES.seeThrough.default,
			this.#saved.value.seeThrough,
			IMAGE_RANGES.seeThrough
		);
	}

	set seeThrough(seeThrough: number) {
		this.#save({ seeThrough });
	}

	get imageShown() {
		return !!this.#image && this.imageOpacity > 0;
	}

	get includeImage() {
		return this.#saved.value.includeImage !== false;
	}

	set includeImage(includeImage: boolean) {
		this.#save({ includeImage });
	}

	get imageInPng() {
		return this.imageShown && this.includeImage;
	}

	// from 0, not to be seen, to 1, solid
	get figureStrength() {
		return this.imageShown ? (100 - this.seeThrough) / 100 : 1;
	}

	get box() {
		return this.#box;
	}

	set box(box: boolean) {
		this.#save({ box });
	}

	get neckBox() {
		return this.#neckBox;
	}

	set neckBox(neckBox: boolean) {
		this.#save({ neckBox });
	}

	get torsoBox() {
		return this.#torsoBox;
	}

	set torsoBox(torsoBox: boolean) {
		this.#save({ torsoBox });
	}

	resetBoxes() {
		this.#save({ box: false, neckBox: false, torsoBox: false });
	}
}

export const [getHeadSettings, setHeadSettings] = createContext<HeadSettings>();
