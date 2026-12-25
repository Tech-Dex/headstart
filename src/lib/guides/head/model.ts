import { headOf } from '#lib/guides/head/field.ts';
import { ruledShown, CONSTRUCTION } from '#lib/guides/head/lessons/construction.ts';
import { SIMPLE } from '#lib/guides/head/lessons/simple.ts';
import { boxEdges } from '#lib/guides/head/parts/box.ts';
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
import {
	chinStandard,
	sliceLines,
	SLICE_AXES,
	levelLines,
	slicePoints,
	sliceNumbers
} from '#lib/guides/head/parts/slices.ts';
import { SOFT_AXES, softSideLines, softSidePoints } from '#lib/guides/head/parts/soft-side.ts';
import { NEUTRAL, SHAPE_SETTINGS, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import {
	resolveLesson,
	view,
	type GuideModel,
	type Line,
	type Records,
	type ResolvedGuide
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
		]
	};
}

const isEllipseHelper = (id: string) => /-(ends|major|minor)$|^square-line$/.test(id);

export function resolveHead(shape: Shape): ResolvedGuide {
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

export const HEAD_MODEL: GuideModel = {
	settings: SHAPE_SETTINGS,
	startingPoints: STARTING_POINTS.filter(({ id }) => id !== 'neutral').map(({ shape }) => shape),
	resolve: (values) => resolveHead({ ...NEUTRAL, ...values })
};
