import { FACE_FORM, type Head } from '#lib/guides/head/field.ts';
import { EYE_LEVEL, SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import type { Line, NumberRecord, Point, StandardMark, Vec3 } from '#lib/guides/lesson.ts';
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
	bothSides,
	standardMark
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

// where the drawing rules put the eyes, whatever the Eye spacing: at the quarters of half the eye rule
const STANDARD = { pupil: SLICE_OUT / 2, outer: 0.75 * SLICE_OUT };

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
				'the middle and the mark of the inner corner'
			],
			[
				'out',
				'Outer side of the hollow',
				HOLLOW.outer,
				[outer[0], halfWidth(head, y)],
				'the mark of the outer corner and the end'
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
			why: `The part of the straight eye rule between ${between}, in two equal parts. The standard place of this side of the hollow is straight in front of the middle.`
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
			why: 'From your mark on the straight eye rule forward to the front of the face, where the edge of the hollow is.'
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
				'The middle marks halve each half. The upper one is the standard height of the upper lid.'
			],
			[
				'eighths',
				'Eye heights, halved a third time',
				8,
				0.5,
				'The short marks halve each quarter: eight equal parts. The first is the top of the hollow, the one under the long mark the standard height of the lower lid.'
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
			why: 'From the third mark on the radius to F across, straight above the corner line, as far out as the middle of the eyeball.'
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
			why: 'From there forward, straight above the line from the middle of the ball to its front.'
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
			why: 'From the height of the brow line down past the front of the eyeball, and as far again, and halved three times. The pupil of an eye that looks straight ahead is at the middle mark.'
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
			points: [mirrored(outer, -1), outer],
			why: 'One straight line through the head and all four corners of the eyes.'
		},
		{
			id: 'eye-thirds',
			label: 'Corner line of the eyes, in three',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			parts: 3,
			points: [
				[-STANDARD.outer, EYE_LEVEL, depth],
				[STANDARD.outer, EYE_LEVEL, depth]
			],
			why: 'One straight line through the head, in three equal parts: the standard places of an eye, the gap between the eyes and an eye.'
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
			why: 'The two bars are the same length. The dashed line carries the length to the middle of the ball. Flat view only.'
		},
		{
			id: 'eyeball',
			label: 'Eyeball',
			colour: '--line-eyes',
			kind: 'paper',
			why: 'The outline of the ball of the eye. In the flat view it is a circle of the same size from every side; its middle is on the corner line.'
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
					'highest above the middle of the eye; the second mark of the eye heights line is its standard height'
				],
				[
					'lower-lid',
					'Lower lid',
					-LID.down,
					'lowest under the middle of the eye; the fifth mark of the eye heights line is its standard height'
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

// the marks of the hollow and the lids that a setting can move
function movable(head: Head) {
	const { HOLLOW, LID } = head;
	const [x, , front] = eyeMarks(head).pupil;
	return {
		'hollow-in-mark': ahead(head, FACE_FORM, [HOLLOW.inner, EYE_LEVEL, 0]),
		'hollow-out-mark': ahead(head, FACE_FORM, [HOLLOW.outer, EYE_LEVEL, 0]),
		'hollow-bottom': ahead(head, FACE_FORM, [x, HOLLOW.bottom, 0]),
		'upper-lid-height': [x, EYE_LEVEL + LID.up, front],
		'lower-lid-height': [x, EYE_LEVEL - LID.down, front]
	} as const satisfies Record<string, Vec3>;
}

export const HOLLOW_PLACES = ['hollow-in-mark', 'hollow-out-mark', 'hollow-bottom'];
export const LID_PLACES = ['upper-lid-height', 'lower-lid-height'];

export function eyeStandards(head: Head): StandardMark[] {
	const { inner, outer } = eyeMarks(head);
	const real = movable(head);
	const mark = (id: keyof typeof real, name: string, moved: { x?: number; y?: number }) => {
		const [x, y, z] = real[id];
		return standardMark(id, name, [moved.x ?? x, moved.y ?? y, z]);
	};
	return [
		standardMark('middle-mark-back', 'Eyes', [STANDARD.pupil, EYE_LEVEL, head.EYE.centre[2]]),
		// halfway to the corners that are already drawn
		mark('hollow-in-mark', 'Inner side', { x: inner[0] / 2 }),
		mark('hollow-out-mark', 'Outer side', { x: (outer[0] + halfWidth(head, EYE_LEVEL)) / 2 }),
		mark('hollow-bottom', 'Bottom', { y: 2 * EYE_LEVEL }),
		mark('upper-lid-height', 'Upper lid', { y: EYE_LEVEL / 2 }),
		mark('lower-lid-height', 'Lower lid', { y: 1.25 * EYE_LEVEL })
	];
}

export function eyePoints(head: Head): Point[] {
	const { pupil, inner, outer } = eyeMarks(head);
	const moved = movable(head);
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
			why: 'On the corner line, straight in front of the same mark on the straight half of the eye rule.',
			labelAt: name === 'pupil' ? ('above' as const) : ('below' as const),
			lines: ['eye-chord', 'eye-thirds', `eye-${name}-forward`]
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
			why: 'At the end of the eyeball, level with its middle. The two lids meet here.',
			labelAt: 'below' as const,
			lines: ['eye-chord', 'eye-thirds'],
			sideLines: ['upper-lid', 'lower-lid']
		})),
		{
			id: 'pupil',
			label: 'Pupil',
			name: 'Pupil',
			at: pupil,
			why: 'On the front of the eyeball. While the eyes look straight ahead it is halfway between the two corners. In the Free view, on the last Step and in the Neck Lesson you can aim the eyes, and it moves over the ball.',
			lines: ['eye-heights']
		},
		...(
			[
				['in', 'Inner side', 'the up-down axis and the inner corner'],
				['out', 'Outer side', 'the outer corner and the end']
			] as const
		).map(([side, label, between]) => ({
			id: `hollow-${side}-mark`,
			label,
			name: `${label} of the hollow`,
			at: moved[`hollow-${side}-mark`],
			why: `On the edge of the hollow, at the height of the eyes. Its standard place is halfway between ${between}, on the straight half of the eye rule.`,
			// both labels run to the left at the same height
			...(side === 'in' && { labelClear: 1 as const }),
			lines: [`hollow-${side}`, `hollow-${side}-forward`],
			sideLines: ['hollow-rim']
		})),
		{
			id: 'hollow-bottom',
			label: 'Bottom',
			name: 'Bottom of the hollow',
			at: moved['hollow-bottom'],
			why: 'The lowest place of the hollow, under the pupil. Its standard place is as low as the end of the eye heights line.',
			labelAt: 'below',
			lines: ['eye-heights'],
			sideLines: ['hollow-rim']
		},
		...(
			[
				['upper', 'Upper lid', 'highest', 'second', 'above'],
				['lower', 'Lower lid', 'lowest', 'fifth', 'below']
			] as const
		).map(([lid, label, most, nth, labelAt]) => ({
			id: `${lid}-lid-height`,
			label,
			name: `Height of the ${lid} lid`,
			at: moved[`${lid}-lid-height`],
			why: `As high as the ${most} place of the lid, in front of the pupil. Its standard place is the ${nth} mark of the eye heights line.`,
			labelAt,
			// under the names of the corners
			...(lid === 'lower' && { labelClear: 1 as const }),
			lines: ['eye-heights'],
			sideLines: [`${lid}-lid`]
		}))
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
	bothSides('hollow-in-mark'),
	'hollow-in-forward',
	'hollow-out',
	bothSides('hollow-out-mark'),
	'hollow-out-forward',
	bothSides('hollow-bottom'),
	bothSides('hollow-rim'),
	'hollow-depth'
];

export const EYELID_STEPS = [
	bothSides('inner-corner'),
	bothSides('outer-corner'),
	...LID_PLACES.map(bothSides),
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
