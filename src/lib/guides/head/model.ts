import { BEND_SETTINGS, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { headIn, headOf } from '#lib/guides/head/field.ts';
import { ruledShown, CONSTRUCTION } from '#lib/guides/head/lessons/construction.ts';
import { neckLessonOf } from '#lib/guides/head/lessons/neck.ts';
import { SIMPLE } from '#lib/guides/head/lessons/simple.ts';
import { BODY_FAMILIES } from '#lib/guides/head/parts/body.ts';
import { bodyBoxEdges, boxEdges } from '#lib/guides/head/parts/box.ts';
import { browPoints, browLines, browStandards } from '#lib/guides/head/parts/brows.ts';
import { earLines, earPoints, earStandards } from '#lib/guides/head/parts/ears.ts';
import { eyeLines, eyePoints, eyeStandards, eyeballNumber } from '#lib/guides/head/parts/eyes.ts';
import {
	dotPoints,
	DOT_NUMBERS,
	EYES_TICK,
	faceRuleLines,
	faceStandards,
	mouthHeightPoints
} from '#lib/guides/head/parts/face-rules.ts';
import { jawPoints, jawNumbers, jawLines, jawStandards } from '#lib/guides/head/parts/jaw.ts';
import { isCross } from '#lib/guides/head/form/skin-lines.ts';
import { shownAs } from '#lib/guides/head/parts/marks.ts';
import {
	mouthPoints,
	mouthFront,
	lipPoints,
	mouthLines,
	mouthNumber,
	mouthStandards
} from '#lib/guides/head/parts/mouth.ts';
import {
	nosePoints,
	WEDGE,
	NOSE_NUMBER,
	noseLines,
	noseStandards,
	wingPoints
} from '#lib/guides/head/parts/nose.ts';
import {
	openingLines,
	OPENING_POINTS,
	FAMILIES,
	radiusNumber
} from '#lib/guides/head/parts/opening.ts';
import { BONE_CYLINDER, collarboneRecords } from '#lib/guides/head/parts/collarbones.ts';
import { neckBaseRecords } from '#lib/guides/head/parts/neck-base.ts';
import { neckSideRecords } from '#lib/guides/head/parts/neck-sides.ts';
import { pitRecords } from '#lib/guides/head/parts/pit.ts';
import { MUSCLE_ROUND_STEPS, muscleRecords } from '#lib/guides/head/parts/side-muscle.ts';
import { shoulderRecords } from '#lib/guides/head/parts/shoulders.ts';
import {
	APPLE_ROUND,
	throatRecords,
	VEIN_ROUND_STEPS,
	veinRecords
} from '#lib/guides/head/parts/throat.ts';
import { trapeziusRecords } from '#lib/guides/head/parts/trapezius.ts';
import {
	chinStandard,
	sliceLines,
	SLICE_AXES,
	levelLines,
	slicePoints,
	sliceNumbers
} from '#lib/guides/head/parts/slices.ts';
import {
	heldMarks,
	SOFT_AXES,
	softSideLines,
	softSidePoints
} from '#lib/guides/head/parts/soft-side.ts';
import {
	headOnly,
	NEUTRAL,
	SHAPE_SETTINGS,
	shapeKey,
	STARTING_POINTS,
	type Shape
} from '#lib/guides/head/shape.ts';
import {
	resolveLesson,
	view,
	type GuideModel,
	type Line,
	type Records,
	type ResolvedGuide,
	type ResolvedLesson,
	type SettingValues
} from '#lib/guides/lesson.ts';

const OUTLINE: Line = {
	id: 'outline',
	label: 'Outline',
	colour: '--line-outline',
	kind: 'paper',
	why: 'Where the form turns away from you. It changes with every turn of the head, so draw it last, from the view you have.'
};

// learners see this order in the Layers list and the Points key
function records(shape: Shape): Records {
	const head = headOf(shape);
	const forms = new Set(
		CONSTRUCTION.steps.map(({ form }) => form).filter((form) => form !== 'none')
	);
	return {
		values: shape,
		lines: [
			...openingLines(),
			...SLICE_AXES,
			...SOFT_AXES,
			...sliceLines(),
			...levelLines(head),
			...jawLines(head),
			...softSideLines(head),
			...faceRuleLines(head),
			...eyeLines(head),
			...browLines(head),
			...noseLines(head),
			...mouthLines(head),
			...earLines(head),
			OUTLINE,
			...[...forms].flatMap((form) => boxEdges(head, form))
		],
		points: [
			...OPENING_POINTS,
			...slicePoints(head),
			EYES_TICK,
			...mouthHeightPoints(head),
			...jawPoints(head),
			...dotPoints(head),
			...softSidePoints(head),
			...eyePoints(head),
			...browPoints(head),
			...wingPoints(head),
			...mouthPoints(head),
			...nosePoints(head),
			mouthFront(head),
			...lipPoints(head),
			...earPoints(head)
		],
		families: FAMILIES,
		numbers: [
			radiusNumber(head),
			...sliceNumbers(head),
			...jawNumbers(head),
			...DOT_NUMBERS,
			eyeballNumber(head),
			NOSE_NUMBER,
			mouthNumber(head)
		],
		standards: [
			chinStandard(head),
			...jawStandards(head),
			...faceStandards(head),
			...eyeStandards(head),
			...browStandards(head),
			...noseStandards(head),
			...mouthStandards(head),
			...earStandards(head)
		],
		held: heldMarks(shape)
	};
}

// they are no helpers, because the Stage draws them at full weight
const isLengthBar = (id: string) => /^(part-\d|(far-)?(eye-wide|bone-part-\d)|bone-gap)$/.test(id);
const isEllipseHelper = (id: string) => /-(ends|major|minor)$|^square-line$/.test(id);

type HeadAlone = Omit<ResolvedGuide, 'figure'>;

function resolveAlone(shape: Shape): HeadAlone {
	const all = records(shape);
	const full = resolveLesson(CONSTRUCTION, all);
	const last = full.steps.at(-1)!;
	const helpers = new Set(all.lines.filter((line) => line.helper).map(({ id }) => id));
	const named = all.points.map(({ id }) => id).filter((id) => id in ruledShown);
	const free = Object.fromEntries(
		Object.entries({ ...last.show, ...shownAs('normal', named) })
			.filter(([id]) => !isEllipseHelper(id) && !WEDGE.includes(id) && !helpers.has(id))
			.map(([id, show]) => [id, show === 'bold' ? 'normal' : show])
	);
	// the Free view offers them in this order
	return {
		lessons: [resolveLesson(SIMPLE, all), full],
		free: view(free, last.form, all),
		records: all
	};
}

// another pose of the body asks for the same head again, so the last ones are kept: that of the learner, and Neutral,
// which every change of page asks for
const KEPT = 2;
const alone = new Map<string, HeadAlone>();
function headAlone(shape: Shape): HeadAlone {
	const key = shapeKey(shape);
	const made = alone.get(key) ?? resolveAlone(shape);
	// the one used last goes last
	alone.delete(key);
	alone.set(key, made);
	if (alone.size > KEPT) alone.delete(alone.keys().next().value!);
	return made;
}

const ROUND_FORMS = new Set<string>([
	...BONE_CYLINDER,
	...MUSCLE_ROUND_STEPS.flat(),
	...APPLE_ROUND,
	...VEIN_ROUND_STEPS.flat()
]);
// they explain one form in the Step that draws them
const inOneStep = (id: string) => isCross(id.replace(/^far-/, '')) || ROUND_FORMS.has(id);

// the head of the Free view on the neck at the end of its Lesson
function figureOf(
	{ free, records }: HeadAlone,
	neck: ResolvedLesson,
	bodyLines: readonly Line[]
): ResolvedGuide['figure'] {
	const offered: Records = {
		...records,
		lines: [
			...records.lines,
			...bodyLines.filter(({ id, helper }) => !helper && !isLengthBar(id) && !inOneStep(id))
		],
		points: neck.points,
		families: neck.families
	};
	const { show, body } = neck.steps.at(-1)!;
	const ofHead = new Set([...records.lines, ...records.points].map(({ id }) => id));
	const ofNeck = Object.entries(show).filter(([id]) => !ofHead.has(id));
	return {
		free: view({ ...free.show, ...Object.fromEntries(ofNeck) }, free.form, offered, body),
		records: offered
	};
}

export function resolveHead(shape: Shape, bend: Bend = LINED_UP): ResolvedGuide {
	// the lines of the head stay the same when only the neck changes
	const guide = headAlone(headOnly(shape));
	const { records } = guide;
	const head = headIn(records);
	const base = neckBaseRecords(head, bend, shape.neckWidth);
	const ofBody = [
		pitRecords(head, bend),
		shoulderRecords(head, bend),
		base,
		neckSideRecords(head, bend, shape.neckWidth),
		collarboneRecords(head, bend, shape),
		muscleRecords(head, bend, shape),
		trapeziusRecords(head, bend, shape),
		throatRecords(head, bend, shape),
		veinRecords(head, bend, shape)
	];
	const bodyLines = [
		...ofBody.flatMap(({ lines }) => lines),
		...bodyBoxEdges(head, bend, shape.neckWidth)
	];
	const withBody: Records = {
		...records,
		lines: [...records.lines, ...bodyLines],
		points: [...records.points, ...ofBody.flatMap(({ points }) => points)],
		families: [...records.families, ...BODY_FAMILIES],
		numbers: [...records.numbers, ...ofBody.flatMap(({ numbers }) => numbers)],
		standards: [...(records.standards ?? []), ...base.standards]
	};
	const neck = resolveLesson(neckLessonOf(shape), withBody);
	return { ...guide, lessons: [...guide.lessons, neck], figure: figureOf(guide, neck, bodyLines) };
}

const shapeIn = (values: SettingValues) =>
	Object.fromEntries(
		Object.entries(NEUTRAL).map(([id, neutral]) => [id, values[id] ?? neutral])
	) as Shape;

export const HEAD_MODEL: GuideModel = {
	settings: [...SHAPE_SETTINGS, ...BEND_SETTINGS],
	startingPoints: STARTING_POINTS.filter(({ id }) => id !== 'neutral').map(({ shape }) => shape),
	resolve: (values) =>
		resolveHead(shapeIn(values), {
			turn: values.turn ?? 0,
			lean: values.lean ?? 0,
			nod: values.nod ?? 0
		})
};
