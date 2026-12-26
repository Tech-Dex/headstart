import { headOf, type Head } from '#lib/guides/head/field.ts';
import { EYE_LEVEL } from '#lib/guides/head/form/ball.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import {
	kept,
	type Line,
	type NumberRecord,
	type Point,
	type StandardMark,
	type Vec3
} from '#lib/guides/lesson.ts';
import { eyeMarks } from './eyes.ts';
import {
	R,
	LIFT,
	mirrored,
	onBothSides,
	CREASE_LIFT,
	FORWARD,
	featurePoints,
	sweep,
	bothSides,
	middleMark,
	standardMark
} from './marks.ts';
import { FACE_POINT } from './opening.ts';

export const wingPoints = ({ NOSE }: Head): Point[] =>
	featurePoints([
		{
			id: 'wing',
			label: 'Wing',
			name: 'Wing of the nose',
			at: NOSE.wing,
			why: 'The wing mark of the nose base rule, on the face.',
			labelAt: 'out',
			lines: ['nose-rule', 'wing-chord', 'brow-reach'],
			sideLines: ['nose-side', 'nose-edge']
		}
	]);

// a quarter of R straight in front of the nose base
const standardTip = ({ NOSE: { base } }: Head): Vec3 => [0, base[1], base[2] + R / 4];

export const noseStandards = (head: Head): StandardMark[] => {
	const [, y, z] = head.NOSE.wing;
	return [
		middleMark('nose-tip', 'Tip', standardTip(head)),
		standardMark('wing', 'Wing of the nose', [eyeMarks(head).inner[0], y, z])
	];
};

function wedgeLines(head: Head): Line[] {
	const { LEVELS, NOSE } = head;
	const { root, base, tip, wing } = NOSE;
	const quarterOfR: Pick<Line, 'colour' | 'tag' | 'tagLeft' | 'helper'> & { family: string } = {
		helper: true,
		colour: '--line-nose',
		tag: '¼ R',
		tagLeft: true,
		family: 'front-back'
	};
	return [
		{
			...quarterOfR,
			id: 'r-quarter',
			label: 'A quarter of R, at F',
			kind: 'straight',
			facing: true,
			points: [[0, 0, 0.75 * R], FACE_POINT],
			why: 'The last of the four parts of the radius to F. The standard tip of the nose is as far in front of the nose base.'
		},
		{
			id: 'nose-depth',
			label: 'R at the nose base, in four',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			helper: true,
			parts: 4,
			points: [[0, LEVELS.nose, 0], base],
			why: 'The radius to F carried down to the nose base, between the up-down axis and the line down from F. It is as long as R, so its four parts are quarters of R too.'
		},
		{
			...quarterOfR,
			id: 'nose-out',
			label: 'A quarter of R, in front of the nose base',
			kind: 'straight',
			facing: true,
			points: [base, standardTip(head)],
			why: 'One more quarter of R, straight forward from the nose base to the standard place of the tip.'
		},
		{
			id: 'wing-chord',
			label: 'Wing to wing',
			colour: '--line-nose',
			kind: 'straight',
			family: 'left-right',
			points: [mirrored(wing, -1), wing],
			why: 'A straight line from one wing dot of the nose base rule to the other. It is the back edge of the underside of the nose.'
		},
		{
			id: 'bridge',
			label: 'Bridge of the nose',
			colour: '--line-nose',
			kind: 'straight',
			points: [root, tip],
			why: 'From the root between the eyes to the tip. It lies in the middle plane.'
		},
		...onBothSides({
			id: 'nose-side',
			label: 'Side of the nose',
			colour: '--line-nose',
			kind: 'straight',
			points: [root, wing].map(([x, y, z]): Vec3 => [x, y, z + CREASE_LIFT]),
			why: 'From the root down to the wing, where the side of the nose meets the face.'
		}),
		...onBothSides({
			id: 'nose-edge',
			label: 'Lower edge of the nose',
			colour: '--line-nose',
			kind: 'straight',
			points: [tip, wing],
			why: 'From the tip back to the wing: the edge between the side of the nose and its underside.'
		})
	];
}

function noseShapeLines({ NOSE_BALLS, noseBodyField, NOSTRIL, turnedWithTip }: Head): Line[] {
	const { tip, wing } = NOSE_BALLS;
	// from inside the rounded nose to its surface
	const onNose = (from: Vec3, way: Vec3, far = 1): Vec3 => {
		const reach = surfaceDistance(noseBodyField, from, way, far) + LIFT;
		const length = Math.hypot(...way);
		return [0, 1, 2].map((i) => from[i]! + (way[i]! * reach) / length) as unknown as Vec3;
	};
	const curve = { colour: '--line-nose', kind: 'curve' } as const;
	const ball = { colour: '--line-ink', kind: 'paper', helper: true } as const;
	const [back, front] = [NOSTRIL.back, NOSTRIL.front];
	const [wayX, wayZ] = [front[0] - back[0], front[2] - back[2]];
	const long = Math.hypot(wayX, wayZ);
	return [
		{
			...ball,
			id: 'tip-ball',
			label: 'Ball of the tip',
			why: 'It fits between the base and the tip, and sits on the underside of the wedge.'
		},
		...['wing-ball', 'far-wing-ball'].map((id, i): Line => ({
			...ball,
			id,
			label: `Ball of the wing${i ? ', on the side of E′' : ''}`,
			why: 'Half as big as the ball of the tip. It reaches out as far as the wing mark.'
		})),
		kept({
			...curve,
			id: 'tip-curve',
			label: 'Under the tip',
			get points() {
				return sweep(-0.78 * Math.PI, -0.22 * Math.PI, 24, (t) =>
					onNose(tip.centre, [Math.cos(t), ...turnedWithTip(Math.sin(t), 0.6)])
				);
			},
			why: 'The lower half of the ball of the tip.'
		}),
		kept({
			...curve,
			id: 'bridge-top',
			label: 'Top of the nose',
			get points() {
				return sweep(EYE_LEVEL, tip.centre[1], 24, (y) => onNose([0, y, 0.9], FORWARD));
			},
			why: 'Down the middle, from the root over the bridge to the front of the tip. It gives the shape of the nose from the side.'
		}),
		...onBothSides({
			...curve,
			id: 'bridge-curve',
			label: 'Side of the bridge',
			get points() {
				return sweep(0, 1, 24, (t) => {
					const y = EYE_LEVEL + t * (tip.centre[1] + 0.06 - EYE_LEVEL);
					return onNose([0, y, 0.9], [0.06 + 0.05 * (1 - t) ** 3 + 0.02 * t, 0, 0.13 + 0.17 * t]);
				});
			},
			why: 'From beside the root of the nose down along the bridge to the ball of the tip, where the front turns into the side. Shade beyond it.'
		}),
		...onBothSides({
			...curve,
			id: 'wing-curve',
			label: 'Wing',
			get points() {
				return sweep(-0.45 * Math.PI, 0.4 * Math.PI, 24, (t) =>
					onNose(wing.centre, [Math.cos(t), Math.sin(t), 0.45])
				);
			},
			why: 'Round the outer side of the ball of the wing, where the wing meets the cheek.'
		}),
		...onBothSides({
			...curve,
			id: 'nostril',
			label: 'Nostril',
			get points() {
				return sweep(0, 2 * Math.PI, 32, (t) => {
					const along = Math.cos(t) * (long / 2 + NOSTRIL.radius);
					const across = Math.sin(t) * NOSTRIL.radius;
					return onNose(
						[
							(back[0] + front[0]) / 2 + (along * wayX - across * wayZ) / long,
							(back[1] + front[1]) / 2 + (along * (front[1] - back[1])) / long + 0.04,
							(back[2] + front[2]) / 2 + (along * wayZ + across * wayX) / long
						],
						[0, -1, 0],
						// no further, or it ends on a chin that comes forward
						0.3
					);
				});
			},
			why: 'An oval in the underside, between the ball of the tip and the ball of the wing.'
		})
	];
}

export const noseLines = (head: Head): Line[] => [...wedgeLines(head), ...noseShapeLines(head)];

export const nosePoints = ({ NOSE }: Head): Point[] => [
	{
		id: 'nose-root',
		label: 'Root',
		name: 'Root of the nose',
		at: NOSE.root,
		why: 'On the line down from F, level with the eyes. The bridge starts here.',
		faces: FORWARD,
		lines: ['eye-rule', 'face-drop', 'bridge', 'nose-side', 'far-nose-side']
	},
	{
		id: 'nose-base',
		label: 'Base',
		name: 'Nose base',
		at: NOSE.base,
		why: 'On the line down from F, level with the nose base rule.',
		faces: FORWARD,
		labelAt: 'below',
		lines: ['nose-rule', 'face-drop', 'nose-depth', 'nose-out']
	},
	{
		id: 'nose-tip',
		label: 'Tip',
		name: 'Tip of the nose',
		at: NOSE.tip,
		why: 'Its standard place is a quarter of R straight in front of the nose base.',
		faces: FORWARD,
		// clear of the names at the wing
		...(NOSE.tip[1] <= NOSE.base[1] && { labelClear: 0.5 as const }),
		lines: ['nose-out', 'bridge', 'nose-edge', 'far-nose-edge']
	}
];

export const NOSE_NUMBER: NumberRecord = {
	id: 'nose-out',
	value: R / 4,
	unit: 'R',
	ref: 'nose-out',
	source: 'measured',
	// a drawing rule, true on Neutral
	measure: () => {
		const { fieldOf, LEVELS } = headOf(NEUTRAL);
		return surfaceDistance(fieldOf('nose'), [0, LEVELS.nose + 1e-6, R], FORWARD);
	}
};

export const NOSE_STEPS = [
	'nose-root',
	'nose-base',
	'r-quarter',
	'nose-depth',
	'nose-out',
	'nose-tip',
	'wing-chord',
	'bridge',
	bothSides('nose-side'),
	bothSides('nose-edge')
];

export const WEDGE = ['bridge', 'wing-chord', ...['nose-side', 'nose-edge'].flatMap(bothSides)];

export const NOSE_SHAPE_STEPS = [
	'tip-ball',
	['wing-ball', 'far-wing-ball'],
	'bridge-top',
	bothSides('bridge-curve'),
	'tip-curve',
	bothSides('wing-curve'),
	bothSides('nostril')
];

export const NOSE_CURVES = [
	'tip-curve',
	'bridge-top',
	...['bridge-curve', 'wing-curve', 'nostril'].flatMap(bothSides)
];
