import { EYE_LEVEL, FACE_FORM, surfaceDistance, type Head } from '#lib/guides/head/field.ts';
import type { Line, NumberRecord, Point, Vec3 } from '#lib/guides/lesson.ts';
import { dotPercent } from './face-rules.ts';
import { halfWidth } from './jaw.ts';
import {
	CENTRE,
	LIFT,
	mirrored,
	onBothSides,
	ahead,
	CREASE_LIFT,
	featurePoints,
	bothSides
} from './marks.ts';
import { FACE_POINT } from './opening.ts';

// the front of the eyeball, and its two ends on the corner line
export function eyeMarks({ EYE: { centre, radius } }: Head) {
	const [x, y, z] = centre;
	return {
		pupil: [x, y, z + radius],
		inner: [x - radius, y, z],
		outer: [x + radius, y, z]
	} as const satisfies Record<string, Vec3>;
}

const LID_PIECES = 32;

// the edge of a lid on the eyeball, moved this far out from the middle of the ball
function lid({ EYE }: Head, rise: number, out: number): Vec3[] {
	const grown = (EYE.radius + out) / EYE.radius;
	return Array.from({ length: LID_PIECES + 1 }, (_, i): Vec3 => {
		const u = (2 * i) / LID_PIECES - 1;
		const [x, y] = [EYE.radius * u, rise * (1 - u ** 2)];
		const z = Math.sqrt(Math.max(0, EYE.radius ** 2 - x ** 2 - y ** 2));
		return [EYE.centre[0] + grown * x, EYE.centre[1] + grown * y, EYE.centre[2] + grown * z];
	});
}

const RIM_PIECES = 48;

function hollowLines(head: Head): Line[] {
	const { EYE, HOLLOW, hollowEdge } = head;
	const { pupil, inner, outer } = eyeMarks(head);
	const [x, y, front] = pupil;
	const low = 2 * EYE_LEVEL;
	const sides = (
		[
			[
				'in',
				'Inner side of the hollow',
				HOLLOW.inner,
				[0, inner[0]],
				'the middle and the 25% mark'
			],
			[
				'out',
				'Outer side of the hollow',
				HOLLOW.outer,
				[outer[0], halfWidth(head, y)],
				'the 75% mark and the end'
			]
		] as const
	).flatMap(([name, label, at, [from, to], between]): Line[] => [
		{
			id: `hollow-${name}`,
			label,
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			parts: 2,
			points: [
				[from, y, 0],
				[to, y, 0]
			],
			why: `The part of the straight eye rule between ${between}, in two equal parts. The edge of the hollow is straight in front of the middle.`
		},
		{
			id: `hollow-${name}-forward`,
			label: `${label}, forward`,
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			helper: true,
			points: [[at, y, 0], ahead(head, FACE_FORM, [at, y, 0])],
			why: 'From the middle mark straight forward to the front of the face, where the edge of the hollow is.'
		}
	]);
	const deep = EYE.centre[2];
	const halvings = (
		[
			[
				'halves',
				'Eye heights, halved',
				2,
				1.3,
				'The long mark is the middle: the front of the eyeball.'
			],
			[
				'quarters',
				'Eye heights, halved again',
				4,
				0.9,
				'The middle marks halve each half. The upper one is the top of the upper lid.'
			],
			[
				'eighths',
				'Eye heights, halved a third time',
				8,
				0.5,
				'The short marks halve each quarter: eight equal parts. The first is the top of the hollow, the one under the long mark the bottom of the lower lid.'
			]
		] as const
	).map(([name, label, parts, markSize, why]): Line => ({
		id: `heights-${name}`,
		label,
		colour: '--line-ink',
		kind: 'straight',
		facing: true,
		helper: true,
		parts,
		markSize,
		points: [
			[x, 0, front],
			[x, low, front]
		],
		why
	}));
	return [
		{
			id: 'heights-across',
			label: 'Across to the eye heights',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			points: [
				[0, 0, deep],
				[x, 0, deep]
			],
			why: 'From the third mark on the radius to F across, straight above the corner line, as far as the 50% mark.'
		},
		{
			id: 'heights-forward',
			label: 'Forward to the eye heights',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			points: [
				[x, 0, deep],
				[x, 0, front]
			],
			why: 'From there forward, straight above the line from the 50% mark to the front of the ball.'
		},
		{
			id: 'eye-heights',
			label: 'Eye heights',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			helper: true,
			points: [
				[x, 0, front],
				[x, low, front]
			],
			why: 'From the height of the brow line down past the front of the eyeball, and as far again, and halved three times. The pupil is at the middle mark.'
		},
		...halvings,
		...sides,
		...onBothSides({
			id: 'hollow-rim',
			label: 'Edge of the hollow',
			colour: '--line-eyes',
			kind: 'curve',
			get points() {
				return Array.from({ length: RIM_PIECES + 1 }, (_, i) =>
					ahead(head, FACE_FORM, [...hollowEdge((i / RIM_PIECES) * 2 * Math.PI), 0])
				);
			},
			why: 'An oval on the front of the face through the four marks. The hollow is cut straight back from it.'
		}),
		{
			id: 'hollow-depth',
			label: 'Depth of the hollow',
			colour: '--line-eyes',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			points: [ahead(head, FACE_FORM, [HOLLOW.inner, y, 0]), [HOLLOW.inner, y, HOLLOW.back]],
			why: 'From the edge of the hollow straight back to the corner line: the hollow is cut as deep as this.'
		}
	];
}

export function eyeLines(head: Head): Line[] {
	const { EYE, LID } = head;
	const { outer } = eyeMarks(head);
	const [, , depth] = EYE.centre;
	return [
		{
			id: 'eye-quarters',
			label: 'Radius to F, in four',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			parts: 4,
			points: [CENTRE, FACE_POINT],
			why: 'The radius to F in four equal parts. The third mark from the middle is as far forward as the corners of the eyes.'
		},
		{
			id: 'eye-drop',
			label: 'Down to the eyes',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			points: [
				[0, 0, depth],
				[0, EYE_LEVEL, depth]
			],
			why: 'From the third mark on the radius to F straight down to the height of the eyes. The line through the eye corners crosses its end.'
		},
		{
			id: 'eye-chord',
			label: 'Corner line of the eyes',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			parts: 3,
			points: [mirrored(outer, -1), outer],
			why: 'One straight line through the head and all four corners of the eyes. Its three equal parts are an eye, the gap between the eyes and an eye.'
		},
		{
			id: 'ball-rule',
			label: 'R, in four',
			colour: '--line-ink',
			kind: 'paper',
			parts: 4,
			tag: 'R',
			litWith: ['ball-parts', 'carry-ball', 'eyeball'],
			why: 'A radius of the circle, in four equal parts. It is as long as this from every side, so the size of the eyeball can be measured on it. Flat view only.'
		},
		{
			id: 'ball-parts',
			label: 'Three parts of R, in four',
			colour: '--line-ink',
			kind: 'paper',
			parts: 4,
			tag: '¾ R',
			litWith: ['ball-rule', 'carry-ball', 'eyeball'],
			why: 'Three of the four parts of R, split into four again. One of these parts is the radius of the eyeball. Flat view only.'
		},
		{
			id: 'carry-ball',
			label: 'Radius of the eyeball, carried across',
			colour: '--line-eyes',
			kind: 'paper',
			tag: '0.19 R',
			litWith: ['ball-rule', 'ball-parts', 'eyeball'],
			why: 'The two bars are the same length. The dashed line carries the length to the 50% mark, the middle of the ball. Flat view only.'
		},
		{
			id: 'eyeball',
			label: 'Eyeball',
			colour: '--line-eyes',
			kind: 'paper',
			why: 'The outline of the ball of the eye. In the flat view it is a circle of the same size from every side; its middle is the 50% mark.'
		},
		...hollowLines(head),
		{
			id: 'lid-ball',
			label: 'Ball of the lids',
			colour: '--line-ink',
			kind: 'paper',
			helper: true,
			why: 'A second ball round the same middle, bigger than the eyeball by a quarter of its radius. The lids are cut out of it.'
		},
		{
			id: 'lid-rule',
			label: 'Radius of the eyeball, in four and one part more',
			colour: '--line-ink',
			kind: 'paper',
			parts: 5,
			litWith: ['eyeball', 'lid-ball'],
			why: 'The radius of the eyeball split into four equal parts, and carried on by one more. The last part is the thickness of the lids. Flat view only.'
		},
		...(
			[
				[
					'upper-lid',
					'Upper lid',
					LID.up,
					'highest above the pupil, at the second mark of the eye heights line'
				],
				[
					'lower-lid',
					'Lower lid',
					-LID.down,
					'lowest under the pupil, at the fifth mark of the eye heights line'
				]
			] as const
		).flatMap(([id, label, rise, where]) => {
			const inner = lid(head, rise, CREASE_LIFT);
			return [
				...onBothSides({
					id,
					label,
					colour: '--line-eyes',
					kind: 'curve',
					points: inner,
					why: `The edge of the lid on the eyeball, from corner to corner. It is ${where}.`
				}),
				...onBothSides({
					id: `${id}-front`,
					label: `${label}, front edge`,
					colour: '--line-eyes',
					kind: 'curve',
					helper: true,
					points: lid(head, rise, LID.thick + LIFT),
					band: inner,
					why: 'The same curve on the bigger ball, a quarter of the radius further from the middle of the ball. The strip between the two edges is the thickness of the lid.'
				})
			];
		})
	];
}

export function eyePoints(head: Head): Point[] {
	const { pupil, inner, outer } = eyeMarks(head);
	return featurePoints([
		...(
			[
				['inner', 'Inner corner of the eye', inner],
				['pupil', 'Middle of the eyeball', head.EYE.centre],
				['outer', 'Outer corner of the eye', outer]
			] as const
		).map(([name, title, at]) => ({
			id: `${name === 'pupil' ? 'middle' : name}-mark-back`,
			label: dotPercent(head, `eye-${name}`),
			name: `${title}, marked on the corner line`,
			at,
			why: 'Where the line from the same mark on the straight half of the eye rule crosses the corner line.',
			labelAt: name === 'pupil' ? ('above' as const) : ('below' as const),
			lines: ['eye-chord', `eye-${name}-forward`]
		})),
		...(
			[
				['inner', 'Inner', inner],
				['outer', 'Outer', outer]
			] as const
		).map(([name, label, at]) => ({
			id: `${name}-corner`,
			label,
			name: `${label} corner of the eye`,
			at,
			why: 'At the mark on the corner line, where the two lids meet.',
			labelAt: 'below' as const,
			lines: ['eye-chord'],
			sideLines: ['upper-lid', 'lower-lid']
		})),
		{
			id: 'pupil',
			label: 'Pupil',
			name: 'Pupil',
			at: pupil,
			why: 'The front of the eyeball, halfway between the two corners.',
			lines: ['eye-heights']
		}
	]);
}

export const eyeballNumber = ({ EYE, fieldOf }: Head): NumberRecord => ({
	id: 'eyeball-radius',
	value: EYE.radius,
	unit: 'R',
	ref: 'carry-ball',
	source: 'measured',
	measure: () => surfaceDistance(fieldOf('eyes'), EYE.centre, [0, 0, 1])
});

export const EYE_HEIGHTS = ['eye-heights', 'heights-halves', 'heights-quarters', 'heights-eighths'];

const BACK_MARKS = ['inner', 'middle', 'outer'].map((name) => bothSides(`${name}-mark-back`));

export const CORNER_LINE_STEPS = ['eye-quarters', 'eye-drop', 'eye-chord', ...BACK_MARKS];

export const EYEBALL_STEPS = [
	'ball-rule',
	'ball-parts',
	'carry-ball',
	'eyeball',
	bothSides('pupil')
];

export const HEIGHT_STEPS = ['heights-across', 'heights-forward', ...EYE_HEIGHTS];

export const HOLLOW_STEPS = [
	'hollow-in',
	'hollow-in-forward',
	'hollow-out',
	'hollow-out-forward',
	bothSides('hollow-rim'),
	'hollow-depth'
];

export const EYELID_STEPS = [
	bothSides('inner-corner'),
	bothSides('outer-corner'),
	bothSides('upper-lid'),
	bothSides('lower-lid')
];

export const THICKNESS_STEPS = [
	'lid-rule',
	'lid-ball',
	[...bothSides('upper-lid'), ...bothSides('lower-lid')].map((id) => `${id}-front`)
];

export const LID_EDGES = [...bothSides('upper-lid'), ...bothSides('lower-lid')];

export const LIDS = [...LID_EDGES, ...LID_EDGES.map((id) => `${id}-front`), ...bothSides('pupil')];
