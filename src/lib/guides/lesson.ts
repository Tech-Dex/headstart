export type Vec3 = readonly [number, number, number];

export type Show = 'bold' | 'normal' | 'faint';
export type ShowMap = Readonly<Record<string, Show>>;

interface LineBase {
	id: string;
	label: string;
	colour: `--line-${string}`;
	why: string;
	wrap?: readonly Vec3[];
	// the Stage mirrors it to the side of the ball facing the learner
	facing?: true;
}

type SpaceLine = LineBase & { points: readonly Vec3[] };

export type Line =
	| (SpaceLine & { kind: 'straight'; family?: string })
	| (SpaceLine & { kind: 'curve' | 'plane'; family?: never })
	| (LineBase & { kind: 'paper'; points?: never; family?: never });

export interface Point {
	id: string;
	label: string;
	name: string;
	why: string;
	at: Vec3;
	lines: readonly string[];
	// the Stage marks equal halves on this line; the point follows the line's side
	middleOf?: string;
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
	unit: 'R';
	ref: string;
} & ({ source: 'loomis' } | { source: 'measured'; measure: () => number });

export interface StepData {
	slug: string;
	title: string;
	caption: string;
	onPaper: string;
	show: ShowMap;
	// shortcut: no Stage reads lensNote yet; head ticket 10 wires it in.
	drawIn: readonly string[];
	lensNote?: string;
	form: string;
}

export interface View {
	show: ShowMap;
	form: string;
	lines: Line[];
	points: Point[];
	families: Family[];
	drawIn: readonly string[];
	// the form appears from none on this Step, so it fades in with the draw-in
	fadeIn: boolean;
}

export interface ResolvedStep extends StepData, View {
	numbers: NumberRecord[];
}

export interface MiddleRule {
	plane: string;
	centre: string;
	allowedBefore: readonly string[];
}

export interface LessonData {
	id: string;
	title: string;
	middle?: MiddleRule;
	steps: readonly StepData[];
}

export interface Records {
	lines: readonly Line[];
	points: readonly Point[];
	families: readonly Family[];
	numbers: readonly NumberRecord[];
}

export interface ResolvedLesson extends Records {
	id: string;
	title: string;
	middle?: MiddleRule;
	steps: ResolvedStep[];
}

export interface ResolvedGuide {
	lessons: ResolvedLesson[];
	free: View;
}

export interface Setting {
	id: string;
	min: number;
	max: number;
	default: number;
}

export interface GuideModel {
	settings: readonly Setting[];
	resolve: (values: Record<string, number>) => ResolvedGuide;
}

const formatNumber = (n: NumberRecord) => `${Number(n.value.toFixed(2))} ${n.unit}`;

export function view(show: ShowMap, form: string, records: Records): View {
	const lines = records.lines.filter((line) => line.id in show);
	const points = records.points.filter((point) => point.id in show);
	const families = records.families.filter(
		(family) =>
			family.reference in show ||
			lines.some((line) => line.kind === 'straight' && line.family === family.id)
	);
	return { show, form, lines, points, families, drawIn: [], fadeIn: false };
}

export function resolveLesson(data: LessonData, records: Records): ResolvedLesson {
	const steps = data.steps.map((step, index) => {
		if (/\d/.test(step.caption.replace(/\{[\w-]+\}/g, '')))
			throw new Error(`Step ${step.slug}: caption has a bare number; refer to a number by id`);
		const numbers: NumberRecord[] = [];
		const caption = step.caption.replace(/\{([\w-]+)\}/g, (_, id: string) => {
			const number = records.numbers.find((n) => n.id === id);
			if (!number) throw new Error(`Step ${step.slug}: no number ${id}`);
			numbers.push(number);
			return formatNumber(number);
		});
		const before = data.steps[index - 1]?.form ?? 'none';
		return {
			...step,
			...view(step.show, step.form, records),
			drawIn: step.drawIn,
			fadeIn: before === 'none' && step.form !== 'none',
			caption,
			numbers
		};
	});
	return { ...records, id: data.id, title: data.title, middle: data.middle, steps };
}

export const defaultValues = (settings: readonly Setting[]): Record<string, number> =>
	Object.fromEntries(settings.map((s) => [s.id, s.default]));

export function settingCases(settings: readonly Setting[]) {
	const defaults = defaultValues(settings);
	return [
		defaults,
		...settings.flatMap((s) => [
			{ ...defaults, [s.id]: s.min },
			{ ...defaults, [s.id]: s.max }
		])
	];
}
