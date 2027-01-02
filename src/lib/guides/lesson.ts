export type Vec3 = readonly [number, number, number];

export type Show = 'bold' | 'normal' | 'faint';
export type ShowMap = Readonly<Record<string, Show>>;
export type ChordDisplay = 'wrap' | 'straight';
export type Layers = Readonly<Record<string, boolean>>;

export interface LineBase {
	id: string;
	label: string;
	colour: `--line-${string}`;
	why: string;
	// the curve round the face with the same two ends, for a face chord only
	wrap?: readonly Vec3[];
	// the Stage shades the strip from this curve to these points, one for each of its own
	band?: readonly Vec3[];
	// that strip is a light pencil tone, so the form shows through
	tone?: true;
	// drawn in, it slides through these places to its own instead of growing from one end
	slide?: readonly { points: readonly Vec3[]; band?: readonly Vec3[] }[];
	// the Stage mirrors it to the side of the ball facing the learner
	facing?: true;
	// the Stage keeps it beside the head: it turns with every tilt but not with the yaw
	beside?: true;
	// the Stage marks this many equal parts on it
	parts?: number;
	// which way those marks run, when the line does not stay with the head
	across?: Vec3[];
	// marks at its two ends too
	ends?: true;
	// how long those marks are, 1 unless given
	markSize?: number;
	// the Stage marks its two halves as equal
	halves?: true;
	// its text sits on the left of it
	tagLeft?: true;
	// its text sits under it
	tagBelow?: true;
	// a construction line that only carries a length or a direction: the Stage draws it one weight down
	helper?: true;
	// the learner draws it softer than the others: the Stage draws it one weight down too
	light?: true;
	// a short text the Stage writes at its middle, or at the end of a Paper line
	tag?: string;
	// where that text sits, as a share of the way from its first point to its last: halfway unless given
	tagAt?: number;
	// the Stage marks it and the Reference line of its family as parallel
	markParallel?: true;
	// where that mark sits on it, as a share of its way: near the end unless given
	parallelAt?: number;
	// its text sits on the side the back of the head points to, clear of a label in front
	parallelBehind?: true;
	// which way its side of the body faces, when it belongs to the body: the sides of the head can face another way
	outward?: Vec3;
	// an edge of the box round this form; the learner switches the box on as a whole
	box?: string;
	// the same for a box of the body: its switch, and the forms of the body that have it
	bodyBox?: { readonly on: BodyBox; readonly forms: readonly string[] };
}

// works out each getter of an object when something first reads it, and then keeps the value
export function kept<T extends object>(object: T): T {
	for (const name of Object.keys(object)) {
		const own = Object.getOwnPropertyDescriptor(object, name)!;
		if (own.get)
			Object.defineProperty(object, name, {
				get() {
					const value: unknown = own.get!.call(object);
					Object.defineProperty(object, name, { value });
					return value;
				}
			});
	}
	return object;
}

// the pose of the head on the body that a neck was built for
type Built = { turn: number; lean: number; nod: number };

export type SpaceLine = LineBase & {
	points: readonly Vec3[];
	// a later form may cover it this deep, and it still shows in front
	coveredBy?: number;
	// Its points are a ring. The Stage draws only the longest or the shortest width that this ring has on the paper.
	ringAxis?: 'major' | 'minor';
	// a line on the skin of the body: the same one, laid on this form of the body
	onBody?: (body: string) => Line;
	// its places on a neck that was built for another pose and is bent to this one
	followed?: (built: Built) => readonly Vec3[];
};

export type Line =
	| (SpaceLine & {
			kind: 'straight';
			family?: string;
			// while it is in no family, its card gives its angle to this line
			comparedTo?: string;
	  })
	| (SpaceLine & { kind: 'curve' | 'plane'; family?: never })
	// a round form, shaded: its points are rings round it from end to end, each of this many places
	| (SpaceLine & { kind: 'tube'; ring: number; family?: never })
	| (LineBase & {
			kind: 'paper';
			points?: never;
			family?: never;
			// on the paper it is at a right angle to this straight line at any lens
			squareTo?: string;
			// a carried length: its bars off this straight line are at a right angle to it, its dashed line starts parallel to it
			carriedAlong?: string;
			// a highlight lights these lines too, because they explain it
			litWith?: readonly string[];
	  });

export interface Point {
	id: string;
	label: string;
	name: string;
	why: string;
	at: Vec3;
	// its place on a neck that was built for another pose and is bent to this one
	followed?: (built: Built) => Vec3;
	// a later form may cover it this deep, and it still shows in front
	coveredBy?: number;
	// its place on the wrap of its line, straight ahead of the place on the chord
	wrap?: Vec3;
	// the way it looks, where the form has a corner and so no one direction
	faces?: Vec3;
	// which way its side of the body faces, when it belongs to the body
	outward?: Vec3;
	// labelled from every side, also while the form covers it
	labelThrough?: true;
	// labelled only while it is on the side of the head facing the learner
	labelNear?: true;
	// where its label sits, clear of its neighbours: under it, over it, or on its side away from the middle plane; to the right of it unless given
	labelAt?: 'below' | 'above' | 'out';
	// when it has moved, its label stands this many lines further off, clear of the names beside it
	labelClear?: 0.5 | 1 | 2.5;
	// the Stage draws only its dot; the label is for the Points key and the Rail card
	unwritten?: true;
	lines: readonly string[];
	// the Stage marks equal halves on this line; the point follows the line's side
	middleOf?: string;
	// the Stage draws the point as a tick across this line, which it follows
	tickOn?: string;
	// left end of the tick, when it also crosses a bar beside that line
	tickFrom?: number;
}

// where a drawing rule puts a mark, whatever the learner's shape does to it
export interface StandardMark {
	id: string;
	name: string;
	// the mark on the learner's head: its point on the side of E, then the one on the far side
	points: readonly string[];
	// on the side of E, in the frame of the body when the mark belongs to it
	at: Vec3;
	// which way a level tick through it runs, clear of the form in most views
	level: Vec3;
	// from the frame of the head to that of the body, for a mark of the body
	toBody?: (place: Vec3) => Vec3;
}

export interface MovedMark {
	standard: StandardMark;
	// this place and the bars are in the frame of `standard.at`
	real: Vec3;
	// one for each direction, end to end from the standard place to the real one
	bars: readonly (readonly [Vec3, Vec3])[];
	// how far, for its line in the Shape note
	said: string;
	// what the Stage writes beside it
	tag: string;
}

// a mark that keeps its place while the learner's shape takes the skin off it
export interface HeldMark {
	point: string;
	// its line in the Shape note
	said: string;
}

export interface Family {
	id: string;
	label: string;
	why: string;
	reference: string;
}

export type NumberRecord = {
	id: string;
	value: number;
	unit: 'R' | '%';
	ref: string;
} & ({ source: 'loomis' } | { source: 'measured'; measure: () => number });

export interface LensNote {
	flat: string;
	lens: string;
}

// the lines of a group draw in together
export type DrawIn = readonly (string | readonly string[])[];

export interface TextRun {
	text: string;
	// the line it names, when the Step marks the name in the colour of that line
	line?: Pick<LineBase, 'id' | 'colour'>;
}
export type Paragraph = readonly TextRun[];

export interface StepData {
	slug: string;
	title: string;
	// an empty line starts a new paragraph, {id} is a number and [name](id) marks the name of a line
	caption: string;
	// one paragraph, with marked names but no numbers by id
	onPaper: string;
	show: ShowMap;
	drawIn: DrawIn;
	lensNote?: LensNote;
	// the Step sets a proportion of the head, and real heads differ
	proportionNote?: true;
	// the learner turns the body with the buttons of a note
	turnNote?: true;
	// shown only while they are on the side of the head facing the learner
	nearOnly?: readonly string[];
	// the Standard marks this Step teaches; a mark that no Step shows on its own is in drawIn but not in show
	places?: readonly string[];
	form: string;
	// the form of the neck and the torso under that head: without one the head is alone
	body?: string;
	// the Stage shades all that this form of the body adds to the one before it, drawn in with this line
	shadedWith?: string;
}

export interface View {
	show: ShowMap;
	form: string;
	body?: string;
	shadedWith?: string | undefined;
	values: SettingValues;
	lines: Line[];
	points: Point[];
	families: Family[];
	// not drawn, but a drawn line belongs to its family or is compared to it: a highlight shows it
	hiddenReferences: Line[];
	drawIn: DrawIn;
	fadeIn: boolean;
	chords: ChordDisplay;
	nearOnly: readonly string[];
	moved: readonly MovedMark[];
}

export interface ResolvedStep extends Omit<StepData, 'nearOnly' | 'caption' | 'onPaper'>, View {
	caption: readonly Paragraph[];
	onPaper: Paragraph;
	numbers: NumberRecord[];
	// those that this Step draws in
	held: readonly HeldMark[];
}

export interface MiddleRule {
	plane: string;
	centre: string;
	allowedBefore: readonly string[];
}

export interface LessonData {
	id: string;
	title: string;
	// the button in the Free view that starts it, and the words under that button
	start: { label: string; text: string };
	// the Lesson that goes on from the end of this one
	nextLesson?: string;
	// a shorter Lesson on the same form, and what this one shows more closely
	shorter?: { id: string; shows: readonly string[] };
	middle?: MiddleRule;
	// it goes on from the finished head, with the eyes as the learner aimed them, and the picture leaves room for the body
	withBody?: true;
	steps: readonly StepData[];
}

export type SettingValues = Readonly<Record<string, number>>;

export interface Records {
	// the settings that the form and its lines are made for; Neck width reads 0 here, because it never makes a new head
	values: SettingValues;
	lines: readonly Line[];
	points: readonly Point[];
	families: readonly Family[];
	numbers: readonly NumberRecord[];
	standards?: readonly StandardMark[];
	held?: readonly HeldMark[];
}

export interface ResolvedLesson extends Records, Omit<LessonData, 'steps'> {
	steps: ResolvedStep[];
}

export interface ResolvedGuide {
	lessons: ResolvedLesson[];
	free: View;
	records: Records;
	// the same two with the neck and the shoulders on
	figure: { free: View; records: Records };
}

export interface Setting {
	id: string;
	label: string;
	min: number;
	max: number;
	step: number;
	default: number;
}

export interface GuideModel {
	settings: readonly Setting[];
	// named sets of values that the learner can start from, the defaults left out
	startingPoints?: readonly SettingValues[];
	resolve: (values: SettingValues) => ResolvedGuide;
}

export const formatNumber = (n: Pick<NumberRecord, 'value' | 'unit'>) =>
	`${Number(n.value.toFixed(2))}${n.unit === '%' ? '' : ' '}${n.unit}`;

const WAYS = [
	['out', 'in'],
	['higher', 'lower'],
	['forward', 'back']
] as const;
const readsZero = (value: number) => Number(value.toFixed(2)) === 0;

export const inFrameOf = ({ toBody }: StandardMark, place: Vec3) => toBody?.(place) ?? place;

function movedMark(standard: StandardMark, points: readonly Point[]): MovedMark | undefined {
	const real = inFrameOf(standard, points.find(({ id }) => id === standard.points[0])!.at);
	const axes = ([0, 1, 2] as const).filter((axis) => !readsZero(real[axis] - standard.at[axis]));
	if (axes.length === 0) return undefined;
	const start = [...real] as [number, number, number];
	for (const axis of axes) start[axis] = standard.at[axis];
	const moves = axes.map((axis) => {
		const by = real[axis] - standard.at[axis];
		const from: Vec3 = [...start];
		start[axis] = real[axis];
		return {
			bar: [from, [...start]] as readonly [Vec3, Vec3],
			far: formatNumber({ value: Math.abs(by), unit: 'R' }),
			way: WAYS[axis][by > 0 ? 0 : 1],
			further: axis === 1 ? '' : 'further '
		};
	});
	return {
		standard,
		real,
		bars: moves.map(({ bar }) => bar),
		said: moves.map(({ far, further, way }) => `${far} ${further}${way}`).join(' and '),
		tag: `${standard.name}: ${moves.map(({ far, way }) => `${far} ${way}`).join(', ')}`
	};
}

export const shapeNotes = ({ moved, held }: Pick<ResolvedStep, 'moved' | 'held'>) => [
	...moved.map(({ standard, said }) => `${standard.name}: ${said} than the standard place.`),
	...held.map(({ said }) => said)
];

export const carrierOf = ({ middleOf, tickOn }: Point) => middleOf ?? tickOn;

export function view(show: ShowMap, form: string, records: Records, body?: string): View {
	return kept({
		show,
		form,
		body,
		values: records.values,
		get lines() {
			return records.lines
				.filter((line) => line.id in show)
				.map((line) => (body && line.kind !== 'paper' && line.onBody ? line.onBody(body) : line));
		},
		get points() {
			return records.points.filter((point) => point.id in show);
		},
		get families(): Family[] {
			return records.families.filter(
				(family) =>
					family.reference in show ||
					this.lines.some((line) => line.kind === 'straight' && line.family === family.id)
			);
		},
		get hiddenReferences() {
			const named = new Set([
				...this.families.map(({ reference }) => reference),
				...this.lines.map((line) => (line.kind === 'straight' ? line.comparedTo : undefined))
			]);
			return records.lines.filter(({ id }) => !(id in show) && named.has(id));
		},
		drawIn: [],
		fadeIn: false,
		chords: 'wrap',
		nearOnly: [],
		moved: []
	});
}

export type BodyBox = 'neckBox' | 'torsoBox';

const isOnBody = ({ forms }: NonNullable<Line['bodyBox']>, { body }: Pick<View, 'body'>) =>
	body !== undefined && forms.includes(body);

export const hasBodyBox = ({ body }: Pick<View, 'body'>, { lines }: Records, box: BodyBox) =>
	lines.some(({ bodyBox }) => bodyBox?.on === box && isOnBody(bodyBox, { body }));

export interface LearnerLines {
	readonly layers: Layers;
	readonly chords: ChordDisplay;
	readonly box: boolean;
	readonly neckBox?: boolean;
	readonly torsoBox?: boolean;
}

// the families of the body have no edge in the box of the head
export const boxReady = ({ show }: Pick<View, 'show'>, { families, lines }: Records) =>
	families.every(
		({ id, reference }) =>
			reference in show || !lines.some(({ box, family }) => box && family === id)
	);

export function learnerView(
	base: View,
	records: Records,
	{ layers, chords, box, neckBox, torsoBox }: LearnerLines
): View {
	const show: Record<string, Show> = { ...base.show };
	const withBox = box && boxReady(base, records);
	const bodyBoxes = { neckBox, torsoBox };
	for (const { id, box: boxedForm, bodyBox } of records.lines) {
		if (boxedForm) {
			if (withBox && boxedForm === base.form) show[id] = 'normal';
		} else if (bodyBox) {
			if (bodyBoxes[bodyBox.on] && isOnBody(bodyBox, base)) show[id] = 'normal';
		} else if (layers[id] === false) delete show[id];
		else if (layers[id]) show[id] ??= 'normal';
	}
	for (const point of records.points) {
		const carrier = carrierOf(point);
		if (carrier && !(carrier in show)) delete show[point.id];
	}
	return {
		...view(show, base.form, records, base.body),
		drawIn: base.drawIn.flatMap((item): DrawIn => {
			if (typeof item === 'string') return item in show ? [item] : [];
			const drawn = item.filter((id) => id in show);
			return drawn.length > 0 ? [drawn] : [];
		}),
		fadeIn: base.fadeIn,
		shadedWith: base.shadedWith,
		chords,
		nearOnly: base.nearOnly,
		moved: base.moved.filter(({ standard }) => standard.points.every((id) => id in show))
	};
}

export const drawnPoints = (line: Exclude<Line, { kind: 'paper' }>, chords: ChordDisplay) =>
	chords === 'wrap' && line.wrap ? line.wrap : line.points;

export const pointAt = (point: Point, chords: ChordDisplay) =>
	chords === 'wrap' && point.wrap ? point.wrap : point.at;

const MARKED_NAME = /\[([^\]]+)\]\(([\w-]+)\)/;

function runsOf(text: string, lines: ReadonlyMap<string, Line>, slug: string): Paragraph {
	// text, name, id, text, name, id, ... text
	const parts = text.split(MARKED_NAME);
	const runs: TextRun[] = [];
	for (let i = 0; i < parts.length; i += 3) {
		if (parts[i]) runs.push({ text: parts[i]! });
		const id = parts[i + 2];
		if (!id) continue;
		const line = lines.get(id);
		if (!line) throw new Error(`Step ${slug}: no line ${id}`);
		runs.push({ text: parts[i + 1]!, line: { id, colour: line.colour } });
	}
	return runs;
}

export const plainText = (paragraphs: readonly Paragraph[]) =>
	paragraphs.map((runs) => runs.map(({ text }) => text).join('')).join(' ');

export function resolveLesson(data: LessonData, records: Records): ResolvedLesson {
	const lines = new Map(records.lines.map((line) => [line.id, line]));
	const steps = data.steps.map((step, index) => {
		if (/\d/.test(step.caption.replace(/\{[\w-]+\}|\]\([\w-]+\)/g, '')))
			throw new Error(`Step ${step.slug}: caption has a bare number; refer to a number by id`);
		if (step.onPaper.includes('\n'))
			throw new Error(`Step ${step.slug}: On paper is one paragraph`);
		const numbers: NumberRecord[] = [];
		const withNumbers = step.caption.replace(/\{([\w-]+)\}/g, (_, id: string) => {
			const number = records.numbers.find((n) => n.id === id);
			if (!number) throw new Error(`Step ${step.slug}: no number ${id}`);
			numbers.push(number);
			return formatNumber(number);
		});
		const runs = (text: string) => runsOf(text, lines, step.slug);
		const before = data.steps[index - 1]?.form ?? 'none';
		const placed = (records.standards ?? []).filter(({ id }) => step.places?.includes(id));
		const moved = placed.flatMap((standard) => movedMark(standard, records.points) ?? []);
		const ticks = moved.flatMap(({ standard }) => standard.points);
		const show: ShowMap = {
			...step.show,
			...Object.fromEntries(ticks.map((id) => [id, 'bold'] as const))
		};
		const unmoved = placed.flatMap(({ points }) => points).filter((id) => !(id in show));
		// not spread, because that reads the lines of every Step
		return Object.assign(view(show, step.form, records, step.body), {
			...step,
			show,
			drawIn: step.drawIn.filter((item) => ![item].flat().every((id) => unmoved.includes(id))),
			nearOnly: (step.nearOnly ?? []).filter((id) => !ticks.includes(id)),
			moved,
			fadeIn: before === 'none' && step.form !== 'none',
			caption: withNumbers.split('\n\n').map(runs),
			onPaper: runs(step.onPaper),
			numbers,
			held: (records.held ?? []).filter(({ point }) => step.drawIn.flat().includes(point))
		});
	});
	return { ...data, ...records, steps };
}

export const defaultValues = (settings: readonly Setting[]): Record<string, number> =>
	Object.fromEntries(settings.map((s) => [s.id, s.default]));

const MIXED = 20;
const GOLDEN = (Math.sqrt(5) - 1) / 2;

// the shapes a Claim is tested on: the defaults, each setting alone at both ends, all low, all high, mixed
// ones, which multiples of the golden ratio spread over every range, and the starting points
export function settingCases({
	settings,
	startingPoints = []
}: Pick<GuideModel, 'settings' | 'startingPoints'>): SettingValues[] {
	const defaults = defaultValues(settings);
	const all = (value: (setting: Setting, index: number) => number) =>
		Object.fromEntries(settings.map((s, index) => [s.id, value(s, index)]));
	return [
		defaults,
		...settings.flatMap((s) => [
			{ ...defaults, [s.id]: s.min },
			{ ...defaults, [s.id]: s.max }
		]),
		all((s) => s.min),
		all((s) => s.max),
		...Array.from({ length: MIXED }, (_, i) =>
			all((s, index) => s.min + (((i + 1) * (index + 1) * GOLDEN) % 1) * (s.max - s.min))
		),
		...startingPoints
	];
}
