import { ruledShown, CONSTRUCTION } from '#lib/guides/head/lessons/construction.ts';
import { SIMPLE } from '#lib/guides/head/lessons/simple.ts';
import { boxEdges } from '#lib/guides/head/parts/box.ts';
import { BROW_POINTS, browLines } from '#lib/guides/head/parts/brows.ts';
import { EAR_CORNERS, earLines } from '#lib/guides/head/parts/ears.ts';
import { eyeLines, EYE_POINTS, EYEBALL_NUMBER } from '#lib/guides/head/parts/eyes.ts';
import {
	dotPoints,
	dotNumbers,
	EYES_TICK,
	faceRuleLines
} from '#lib/guides/head/parts/face-rules.ts';
import { JAW_POINTS, JAW_NUMBERS, jawLines } from '#lib/guides/head/parts/jaw.ts';
import { shownAs } from '#lib/guides/head/parts/marks.ts';
import {
	MOUTH_POINTS,
	MOUTH_FRONT,
	mouthLines,
	MOUTH_NUMBER
} from '#lib/guides/head/parts/mouth.ts';
import {
	NOSE_POINTS,
	WEDGE,
	NOSE_NUMBER,
	noseLines,
	WING_POINTS
} from '#lib/guides/head/parts/nose.ts';
import {
	openingLines,
	OPENING_POINTS,
	FAMILIES,
	RADIUS_NUMBER
} from '#lib/guides/head/parts/opening.ts';
import {
	sliceLines,
	SLICE_AXES,
	levelLines,
	slicePoints,
	SLICE_NUMBERS
} from '#lib/guides/head/parts/slices.ts';
import { SOFT_AXES, softSideLines, SOFT_SIDE_POINTS } from '#lib/guides/head/parts/soft-side.ts';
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
function records(): Records {
	const forms = new Set(
		CONSTRUCTION.steps.map(({ form }) => form).filter((form) => form !== 'none')
	);
	return {
		lines: [
			...openingLines(),
			...SLICE_AXES,
			...SOFT_AXES,
			...sliceLines(),
			...levelLines(),
			...jawLines(),
			...softSideLines(),
			...faceRuleLines(),
			...eyeLines(),
			...browLines(),
			...noseLines(),
			...mouthLines(),
			...earLines(),
			OUTLINE,
			...[...forms].flatMap(boxEdges)
		],
		points: [
			...OPENING_POINTS,
			...slicePoints(),
			EYES_TICK,
			...JAW_POINTS,
			...dotPoints(),
			...SOFT_SIDE_POINTS,
			...EYE_POINTS,
			...BROW_POINTS,
			...WING_POINTS,
			...MOUTH_POINTS,
			...NOSE_POINTS,
			MOUTH_FRONT,
			...EAR_CORNERS
		],
		families: FAMILIES,
		numbers: [
			RADIUS_NUMBER,
			...SLICE_NUMBERS,
			...JAW_NUMBERS,
			...dotNumbers(),
			EYEBALL_NUMBER,
			NOSE_NUMBER,
			MOUTH_NUMBER
		]
	};
}

const isEllipseHelper = (id: string) => /-(ends|major|minor)$|^square-line$/.test(id);

export function resolveHead(): ResolvedGuide {
	const all = records();
	const full = resolveLesson(CONSTRUCTION, all);
	const last = full.steps.at(-1)!;
	const named = all.points.map(({ id }) => id).filter((id) => id in ruledShown);
	const free = Object.fromEntries(
		Object.entries({ ...last.show, ...shownAs('normal', named) })
			.filter(
				([id]) =>
					!isEllipseHelper(id) &&
					!WEDGE.includes(id) &&
					!all.lines.find((line) => line.id === id)?.helper
			)
			.map(([id, show]) => [id, show === 'bold' ? 'normal' : show])
	);
	// the Free view offers them in this order
	return {
		lessons: [resolveLesson(SIMPLE, all), full],
		free: view(free, last.form, all),
		records: all
	};
}

export const HEAD_MODEL: GuideModel = { settings: [], resolve: resolveHead };
