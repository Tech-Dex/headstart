import { surfaceDistance, type Head } from '#lib/guides/head/field.ts';
import {
	kept,
	type Line,
	type NumberRecord,
	type Point,
	type StandardMark,
	type Vec3
} from '#lib/guides/lesson.ts';
import { chinPoint } from './jaw.ts';
import {
	CENTRE,
	inR,
	mirrored,
	onBothSides,
	ahead,
	CREASE_LIFT,
	FORWARD,
	featurePoints,
	sweep,
	bothSides,
	middleMark
} from './marks.ts';

export const mouthPoints = ({ MOUTH }: Head): Point[] =>
	featurePoints([
		{
			id: 'mouth-end',
			label: 'Corner',
			name: 'Corner of the mouth, on the face',
			at: MOUTH.corner,
			labelAt: 'below',
			why: 'The mouth mark of the mouth rule, on the face.',
			lines: ['mouth-rule', 'mouth-chord', 'mouth-line', 'upper-lip-edge', 'lower-lip-edge']
		}
	]);

export const mouthFront = ({ MOUTH }: Head): Point => ({
	id: 'mouth-front',
	label: 'Front',
	name: 'Front of the mouth',
	at: MOUTH.front,
	why: 'At the height of the mouth. Its standard place is a third as far forward as the tip of the nose.',
	faces: FORWARD,
	lines: ['mouth-drop', 'mouth-bend']
});

// a third as far forward as the tip of the nose
const standardFront = ({ MOUTH_LEVEL, NOSE }: Head): Vec3 => [
	0,
	MOUTH_LEVEL,
	NOSE.base[2] + (NOSE.tip[2] - NOSE.base[2]) / 3
];

// at the first and the third mark of the line in six through the front of the mouth
export const mouthStandards = (head: Head): StandardMark[] => {
	const { LEVELS, MOUTH } = head;
	const sixth = (n: number): Vec3 => [
		0,
		LEVELS.nose + (n / 6) * (LEVELS.chin - LEVELS.nose),
		MOUTH.front[2]
	];
	return [
		middleMark('upper-lip-height', 'Upper lip', sixth(1)),
		middleMark('mouth-front', 'Front', standardFront(head)),
		middleMark('lower-lip-height', 'Lower lip', sixth(3))
	];
};

// how high the upper lip and how low the lower lip reaches, from the line of the mouth
const lipReach = ({ lipEdges, MOUTH }: Head) => ({
	upper: lipEdges(MOUTH.half / 4).upper,
	lower: lipEdges(0).lower
});

export function lipPoints(head: Head): Point[] {
	const { MOUTH, MOUTH_LEVEL } = head;
	const { upper, lower } = lipReach(head);
	return (
		[
			['upper', 'Upper lip', upper, 'highest', 'first', 'above'],
			['lower', 'Lower lip', -lower, 'lowest', 'third', 'below']
		] as const
	).map(([lip, label, up, most, nth, labelAt]) => ({
		id: `${lip}-lip-height`,
		label,
		name: `Height of the ${lip} lip`,
		at: [0, MOUTH_LEVEL + up, MOUTH.front[2]],
		why: `As high as the ${most} place of the ${lip} lip. Its standard place is the ${nth} mark of the line in six.`,
		faces: FORWARD,
		labelAt,
		// clear of the front and the corners
		labelClear: 1,
		lines: ['lip-heights', `${lip}-lip-level`, `${lip}-lip-edge`]
	}));
}

const LIP_CURVE = 48;

export function mouthLines(head: Head): Line[] {
	const { LEVELS, lipEdges, MOUTH, MOUTH_LEVEL, NOSE } = head;
	const edge = (height: (x: number) => number, lift = 0) =>
		sweep(-MOUTH.half, MOUTH.half, LIP_CURVE, (x) => {
			const [ax, ay, az] = ahead(head, 'mouth', [x, MOUTH_LEVEL + height(x), 0]);
			return [ax, ay, az + lift * (1 - (x / MOUTH.half) ** 2)];
		});
	const curve = { colour: '--line-ink', kind: 'curve' } as const;
	const middle: Vec3 = [0, MOUTH_LEVEL, MOUTH.corner[2]];
	const ruled = standardFront(head);
	const { upper, lower } = lipReach(head);
	// a lip that moved shows its distance there
	const countOf = (reach: number, mark: string) =>
		inR(Math.abs(reach - MOUTH.lip)) === inR(0) ? mark : undefined;
	return [
		{
			id: 'mouth-chord',
			label: 'Corner to corner of the mouth',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			parts: 2,
			points: [mirrored(MOUTH.corner, -1), MOUTH.corner],
			why: 'A straight line through the head from one corner of the mouth to the other. The middle plane cuts it at the mark into two equal halves.'
		},
		...onBothSides({
			id: 'mouth-bar',
			label: 'Half of the mouth',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			tag: inR(MOUTH.half),
			points: [middle, MOUTH.corner],
			why: `From the middle plane to the corner of the mouth: ${inR(MOUTH.half)} on this head. The other half is as long.`
		}).map((bar): Line =>
			// one label is enough: both bars are as long
			bar.id === 'far-mouth-bar' ? { ...bar, tagLeft: true } : { ...bar, tag: undefined }
		),
		{
			id: 'nose-out-thirds',
			label: 'How far the nose sticks out, in three',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			parts: 3,
			points: [NOSE.base, [0, NOSE.base[1], NOSE.tip[2]]],
			why: 'From the nose base straight forward, as far as the tip, in three equal parts. The standard front of the mouth is straight below the first mark.'
		},
		{
			id: 'mouth-drop',
			label: 'Down to the standard front of the mouth',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			helper: true,
			points: [[0, LEVELS.nose, ruled[2]], ruled],
			why: 'Straight down to the height of the mouth, from the first of the three parts of the line that runs forward from the nose base as far as the tip.'
		},
		kept({
			...curve,
			id: 'mouth-bend',
			label: 'Bend of the mouth',
			get points() {
				return sweep(-Math.PI / 2, Math.PI / 2, LIP_CURVE, (turn) => {
					const x = MOUTH.half * Math.sin(turn);
					return ahead(head, 'mouth-bend', [x, MOUTH_LEVEL, 0]);
				});
			},
			why: 'From corner to corner through the front mark: the teeth stand in this curve, and the lips lie over them.'
		}),
		{
			id: 'lip-heights',
			label: 'Nose base to chin, in six',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			parts: 6,
			// in front of the lips, so that the first marks can be counted
			facing: true,
			markSize: 1.5,
			helper: true,
			points: [
				[0, LEVELS.nose, MOUTH.front[2]],
				[0, LEVELS.chin, MOUTH.front[2]]
			],
			why: 'The three parts from the nose base to the chin, each halved, carried forward to the front of the mouth. The mouth is at the second mark. The first is the standard height of the upper lip, the third that of the lower lip.'
		},
		{
			id: 'lip-carry',
			label: 'Forward from the chin',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			helper: true,
			points: [chinPoint(head), [0, LEVELS.chin, MOUTH.front[2]]],
			why: 'Carries the height of the chin forward, as far as the front of the mouth stands out.'
		},
		...(
			[
				['upper-lip-level', 'upper lip', 'first', upper, countOf(upper, '1')],
				['lower-lip-level', 'lower lip', 'third', -lower, countOf(lower, '3')]
			] as const
		).map(([id, lip, mark, height, tag]): Line =>
			kept({
				...curve,
				id,
				label: `Round the mouth at the height of the ${lip}`,
				tag,
				colour: '--line-skull',
				helper: true,
				get points() {
					return edge(() => height);
				},
				why: `It stays at the same height all the way round the mouth. The ${lip} touches it at any angle of the head. Its standard height is the ${mark} mark of the line in six.`
			})
		),
		kept({
			...curve,
			id: 'mouth-line',
			label: 'Line of the mouth',
			get points() {
				return edge(() => 0, CREASE_LIFT);
			},
			why: 'Where the lips meet, from corner to corner round the front of the face.'
		}),
		kept({
			...curve,
			id: 'upper-lip-edge',
			label: 'Edge of the upper lip',
			get points() {
				return edge((x) => lipEdges(x).upper);
			},
			why: 'Up from each corner to a peak, with a small dip between the two peaks. The standard height of the peaks is the first mark of the line in six.'
		}),
		kept({
			...curve,
			id: 'lower-lip-edge',
			label: 'Edge of the lower lip',
			get points() {
				return edge((x) => -lipEdges(x).lower);
			},
			why: 'One curve from corner to corner. The standard height of its lowest place is the third mark of the line in six, halfway from the nose base to the chin.'
		})
	];
}

export const mouthNumber = ({ lipEdges, MOUTH }: Head): NumberRecord => ({
	id: 'mouth-half',
	value: MOUTH.half,
	unit: 'R',
	ref: 'far-mouth-bar',
	source: 'measured',
	// out to where the lips end
	measure: () => surfaceDistance(([x]) => -lipEdges(x).lower, CENTRE, [1, 0, 0])
});

export const MOUTH_WIDTH_STEPS = [
	'mouth-half',
	'mouth-corner-forward',
	bothSides('mouth-corner'),
	'mouth-chord',
	bothSides('mouth-bar')
];

export const MOUTH_DEPTH_STEPS = [
	bothSides('mouth-end'),
	'nose-out-thirds',
	'mouth-drop',
	'mouth-front',
	'mouth-bend'
];

export const LIP_PLACES = ['upper-lip-height', 'lower-lip-height'];

export const LIP_STEPS = [
	bothSides('mouth-end'),
	'lip-carry',
	'lip-heights',
	...LIP_PLACES,
	['upper-lip-level', 'lower-lip-level'],
	'mouth-line',
	'upper-lip-edge',
	'lower-lip-edge'
];

export const LIPS = ['mouth-line', 'upper-lip-edge', 'lower-lip-edge'];
