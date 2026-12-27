import { headOf, type Head } from '#lib/guides/head/field.ts';
import { SLICE_OUT, SLICE_RADIUS } from '#lib/guides/head/form/ball.ts';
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
import {
	R,
	CENTRE,
	inR,
	LIFT,
	mirrored,
	between,
	onForm,
	onBothSides,
	sweep,
	bothSides,
	standardMark,
	middleMark
} from './marks.ts';
import { FACE_POINT } from './opening.ts';
import { SLICE_CENTRE } from './slices.ts';

export const chinPoint = ({ JAW }: Head): Vec3 => [0, JAW.chinEnd[1], JAW.chinEnd[2]];
export const standardChin = ({ LEVELS }: Head): Vec3 => [0, LEVELS.chin, R];

const QUARTER = R / 4;

export const halfWidth = ({ fieldOf }: Head, y: number) =>
	surfaceDistance(fieldOf('jaw'), [0, y, 0], [1, 0, 0]);

function jawBlockLines(head: Head): Line[] {
	const { JAW, LEVELS } = head;
	const chin = standardChin(head);
	const [cornerX, cornerY] = JAW.corner;
	const profile = Array.from({ length: 13 }, (_, i): Vec3 => {
		const y = LEVELS.nose + (i / 12) * (cornerY - LEVELS.nose);
		return [i === 12 ? cornerX : halfWidth(head, y), y, 0];
	});
	const foot: Vec3 = [SLICE_OUT, cornerY, 0];
	const quarters: [string, string, number, Vec3, string][] = [
		[
			'quarter',
			'A quarter of R, at the middle',
			QUARTER,
			CENTRE,
			'The first of the four parts of the ear-to-ear axis, from the middle of the ball.'
		],
		[
			'quarter-at-f',
			'A quarter of R, at F',
			QUARTER,
			FACE_POINT,
			'The first part of the ear-to-ear axis, carried forward to F.'
		],
		[
			'chin-half',
			'A quarter of R, at the standard place of C',
			QUARTER,
			chin,
			'From the standard place of C to the standard end of the chin: the first part of the ear-to-ear axis, carried forward and then down.'
		]
	];
	return [
		{
			id: 'face-drop',
			label: 'Line down from F',
			colour: '--line-centre',
			kind: 'straight',
			family: 'up-down',
			parts: 2,
			points: [FACE_POINT, chin],
			why: 'Straight down from F to the standard place of C. With the chin at its standard height, the mark halfway is at the height of the nose base.'
		},
		{
			id: 'chin-forward',
			label: 'Forward to the standard place of C',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			helper: true,
			points: [[0, LEVELS.chin, 0], chin],
			why: 'From the middle of the chin ring, parallel to the radius to F. It meets the line down from F at the standard place of C, as far forward as F.'
		},
		{
			id: 'jaw-drop',
			label: 'Down from the slice centre',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			parts: 3,
			tag: inR(-cornerY),
			points: [SLICE_CENTRE, foot],
			why: 'Straight down from the nearer slice centre, in three equal parts. Two parts reach the bottom of the slice; the third gives the height of the jaw corner, halfway from the nose base to the standard place of the chin.'
		},
		{
			id: 'jaw-in',
			label: 'In to the jaw corner',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			parts: 4,
			points: [[0, cornerY, 0], foot],
			why: 'From the up-down axis out to the end of the line down from the slice centre, in four equal parts. The third mark from the axis is the standard place of the jaw corner.'
		},
		...quarters.map(([id, label, out, from, why]): Line => ({
			id,
			label,
			colour: id === 'chin-half' ? '--line-jaw' : '--line-ink',
			kind: 'straight',
			family: 'left-right',
			facing: true,
			tag: '¼ R',
			points: [from, [out, from[1], from[2]]],
			why
		})),
		{
			id: 'quarter-forward',
			label: 'A quarter of R, carried forward',
			colour: '--line-ink',
			kind: 'straight',
			family: 'front-back',
			facing: true,
			helper: true,
			points: [
				[QUARTER, 0, 0],
				[QUARTER, 0, R]
			],
			why: 'Runs beside the radius to F and is as long, so the quarter of R stays the same length at F.'
		},
		{
			id: 'quarter-down',
			label: 'A quarter of R, carried down',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			facing: true,
			helper: true,
			points: [
				[QUARTER, 0, R],
				[QUARTER, LEVELS.chin, R]
			],
			why: 'Runs beside the line down from F and is as long, so the quarter of R stays the same length down there. It ends at the standard end of the chin.'
		},
		{
			id: 'jaw-corners',
			label: 'Jaw corner to jaw corner',
			colour: '--line-jaw',
			kind: 'straight',
			family: 'left-right',
			markParallel: true,
			halves: true,
			points: [[-cornerX, cornerY, 0], JAW.corner],
			why: 'A straight line through the head from J to J′. The up-down axis cuts it into two equal halves; the double marks show them.'
		},
		{
			id: 'chin-edge',
			label: 'Front edge of the chin',
			colour: '--line-jaw',
			kind: 'straight',
			family: 'left-right',
			halves: true,
			points: [mirrored(JAW.chinEnd, -1), JAW.chinEnd],
			why: 'From one end of the chin to the other. C is its middle; the double marks show the equal halves.'
		},
		...([1, -1] as const).map((side): Line => ({
			id: side === 1 ? 'jaw-line' : 'far-jaw-line',
			label: side === 1 ? 'Jaw line through J' : 'Jaw line through J′',
			colour: '--line-jaw',
			kind: 'curve',
			points: [...profile, JAW.chinEnd].map(([x, y, z]): Vec3 => [side * x, y, z]),
			why: `From the bottom of the side slice down to ${side === 1 ? 'J' : 'J′'}, then to the end of the chin.`
		}))
	];
}

// Straight down, the line fits a level head only and cuts across below the chin when the head is tipped up;
// further forward, it lies above the bottom of the chin.
const CHIN_LEAN = Math.PI / 6;

// from the jaw corner along the jaw, round the end of the chin and across its front to the middle
export function jawEdge(head: Head): Vec3[] {
	const { chin, corner } = head.JAW_ROUND;
	const onJaw = (from: Vec3, towards: Vec3) => onForm(head, 'jaw-shape', from, towards);
	const along: Vec3 = [chin[0] - corner[0], chin[1] - corner[1], chin[2] - corner[2]];
	const length = Math.hypot(...along);
	const width = Math.hypot(along[0], along[1]);
	const side: Vec3 = [-along[1] / width, along[0] / width, 0];
	const front: Vec3 = [0, -Math.cos(CHIN_LEAN), Math.sin(CHIN_LEAN)];
	// leaves along the jaw and arrives along the front of the chin, so the line has no kink at either end
	const pull = 0.5 / length;
	const leave: Vec3 = [side[0] + pull * along[0], side[1] + pull * along[1], pull * along[2]];
	const arrive: Vec3 = [0.5, front[1], front[2]];
	const round = (t: number): Vec3 =>
		between(
			between(between(side, leave, t), between(leave, arrive, t), t),
			between(between(leave, arrive, t), between(arrive, front, t), t),
			t
		);
	return [
		// each part starts where the one before it ends
		...sweep(0, 1, 24, (t) => onJaw(between(corner, chin, t), side)).slice(1),
		...sweep(0, 1, 24, (t) => onJaw(chin, round(t))).slice(1),
		...sweep(chin[0], 0, 6, (x) => onJaw([x, chin[1], chin[2]], front)).slice(1)
	];
}

// down the front of the face, round the chin and back under it, in the middle plane
function chinRoll(head: Head): Vec3[] {
	const { JAW_ROUND, LEVELS } = head;
	const [, y, z] = JAW_ROUND.chin;
	const surface = (from: Vec3, turn: number) =>
		onForm(head, 'jaw-shape', from, [0, -Math.sin(turn), Math.cos(turn)]);
	const back: Vec3 = [0, JAW_ROUND.corner[1], 0];
	return [
		...sweep(LEVELS.nose, y, 12, (at) => surface([0, at, z], 0)),
		...sweep(0, Math.PI / 2, 16, (turn) => surface([0, y, z], turn)).slice(1),
		...sweep(0, 1, 16, (t) => surface(between([0, y, z], back, t), Math.PI / 2)).slice(1)
	];
}

// on the front half of the slice edge, turned down from the front-back line through S
const onSliceEdge = (turn: number): Vec3 => [
	SLICE_OUT,
	-SLICE_RADIUS * Math.sin(turn),
	SLICE_RADIUS * Math.cos(turn)
];

function jawSideLines(head: Head): Line[] {
	const { JAW, onStandard, withChin } = head;
	const onBlock = (p: Vec3) => onForm(head, 'jaw', CENTRE, p);
	const chinEnd = onBlock(JAW.chinEnd);
	const moved = JAW.chinEnd[2] !== R;
	const standardEnd = onStandard(chinEnd);
	// this share of the way from a place on the skin to the end of the chin, on the skin of a chin that has moved too
	const toChin = (from: Vec3, t: number) =>
		t === 1 ? chinEnd : withChin(between(from, standardEnd, t));
	const ruledFrom = (from: Vec3) => sweep(0, 1, moved ? 24 : 1, (t) => toChin(from, t));
	const bends = moved ? 'curve' : 'straight';
	const frontEnd: Vec3 = [SLICE_OUT, 0, SLICE_RADIUS];
	const middle = Math.PI / 4;
	const bottom: Vec3 = [SLICE_OUT, -SLICE_RADIUS, 0];
	// the flat side of the block runs a little past the edge of the slice; the turning skin starts where it ends
	const flatEdge = (turn: number) =>
		onForm(head, 'jaw', [SLICE_OUT - LIFT, 0, 0], [0, -Math.sin(turn), Math.cos(turn)]);
	const low = (3 * Math.PI) / 8;
	const turns = Array.from({ length: 5 }, (_, i) => middle + (i / 4) * (low - middle));
	const outTo = (turn: number): Vec3 => {
		const [, y, z] = flatEdge(turn);
		return [SLICE_OUT, y, z];
	};
	// an odd number, so that the last strip runs down to the jaw corner
	const STRIPS = moved ? 9 : 1;
	// a strip of the flat side, then strips from there to the end of the chin; the shared pair joins them without a gap
	const tone = (from: number) => {
		const flat = sweep(from, Math.PI / 2, 24, flatEdge);
		const down = sweep(0, 1, 12, (t) => onBlock(between(flat.at(-1)!, JAW.corner, t))).slice(1);
		const edge = sweep(Math.PI / 2, from, 24, (turn) => onBlock(onSliceEdge(turn)));
		const side = [...flat, ...down];
		// there and back, so that each strip starts where the one before it ends
		const strip = (n: number, t: number) =>
			(n % 2 ? side.toReversed() : side).map((from) => toChin(from, t));
		const strips = Array.from({ length: STRIPS }, (_, n) => n);
		return {
			points: [...edge, flat[0]!, ...strips.flatMap((n) => strip(n, (n + 1) / STRIPS))],
			band: [
				...flat.toReversed(),
				flat[0]!,
				...strips.flatMap((n) => (n ? strip(n, n / STRIPS) : side))
			]
		};
	};
	const tones = kept({
		get side() {
			return tone(0);
		},
		get dark() {
			return tone(low);
		}
	});
	const shade = { colour: '--line-shade', kind: 'curve', helper: true, tone: true } as const;
	const ruled = { colour: '--line-planes' } as const;
	const measure = { colour: '--line-ink', kind: 'straight', facing: true, helper: true } as const;
	return [
		...onBothSides({
			...ruled,
			id: 'jaw-side-line',
			kind: bends,
			label: 'Front of the face to side of the jaw',
			points: ruledFrom(onBlock(frontEnd)),
			why: 'From the front end of the front-back line through S to the end of the chin. Here the face has turned about halfway from the front to the side.'
		}),
		...onBothSides({
			...shade,
			id: 'jaw-side-tone',
			label: 'Side of the jaw',
			get points() {
				return tones.side.points;
			},
			get band() {
				return tones.side.band;
			},
			why: 'Everything between the line and the jaw line. It faces more to the side than to the front.'
		}),
		{
			...measure,
			id: 'jaw-turn-chord',
			label: 'Front end to bottom of the slice, in two',
			halves: true,
			points: [frontEnd, bottom],
			why: 'A straight line across the lower front quarter of the slice. Its middle shows the way to the middle of the edge.'
		},
		{
			...measure,
			id: 'jaw-turn-out',
			label: 'S through the middle, just past the edge',
			points: [SLICE_CENTRE, outTo(middle)],
			why: 'From S through the middle of the straight line, so it halves that quarter of the edge. It goes on to where the flat side ends, just past the edge of the slice.'
		},
		...onBothSides({
			...ruled,
			id: 'jaw-turn-line',
			kind: bends,
			label: 'Second line, from halfway down the edge',
			helper: true,
			points: ruledFrom(flatEdge(middle)),
			why: 'From just past the middle of the slice edge, where the flat side ends, to the end of the chin. Here the face has turned about halfway again, from the first line to the jaw line.'
		}),
		{
			...measure,
			id: 'jaw-low-out',
			label: 'S to halfway down the rest of the edge',
			points: [SLICE_CENTRE, outTo(low)],
			why: 'It halves the lower half of that quarter of the edge once more, so a quarter of it is left below.'
		},
		...onBothSides({
			...ruled,
			id: 'jaw-low-line',
			kind: bends,
			label: 'Second line, moved down',
			get points() {
				return ruledFrom(flatEdge(low));
			},
			get slide() {
				return turns.map((turn) => ({ points: ruledFrom(flatEdge(turn)) }));
			},
			why: 'The second line, moved down to where this head gets darkest. On a real face the place differs a lot.'
		}),
		...onBothSides({
			...shade,
			id: 'jaw-turn-tone',
			label: 'Darker part of the side of the jaw',
			get points() {
				return tones.dark.points;
			},
			get band() {
				return tones.dark.band;
			},
			get slide() {
				return turns.map(tone);
			},
			why: 'Everything between the moved line and the jaw line. It faces almost straight to the side. On a real face its size differs a lot.'
		})
	];
}

function jawShapeLines(head: Head): Line[] {
	const { JAW, LEVELS } = head;
	const chin = chinPoint(head);
	const mark = jawMark(head);
	const cornerY = JAW.corner[1];
	const side = sweep(LEVELS.nose, cornerY, 12, (y) => [
		y === cornerY ? JAW.corner[0] : halfWidth(head, y),
		y,
		0
	]);
	return [
		...onBothSides({
			id: 'chin-half-parts',
			label: 'C to the end of the chin, in two',
			colour: '--line-ink',
			kind: 'straight',
			family: 'left-right',
			parts: 2,
			markSize: 0.6,
			helper: true,
			points: [chin, JAW.chinEnd],
			why: 'Half of the front edge of the chin. The cut starts at its middle mark.'
		}),
		...onBothSides({
			id: 'chin-side-parts',
			label: 'End of the chin to the jaw corner, in four',
			colour: '--line-ink',
			kind: 'straight',
			parts: 4,
			markSize: 0.6,
			helper: true,
			points: [JAW.chinEnd, JAW.corner],
			why: 'The straight part of the jaw line. The cut ends at the first mark from the chin.'
		}),
		...onBothSides({
			id: 'chin-cut',
			label: 'Cut across the corner of the chin',
			colour: '--line-nose',
			kind: 'straight',
			points: [between(chin, JAW.chinEnd, 1 / 2), mark],
			why: 'A short straight line from mark to mark. It takes the hard corner off, and the round line runs just inside it.'
		}),
		kept({
			id: 'chin-roll',
			label: 'Roll of the chin',
			colour: '--line-nose',
			kind: 'curve',
			get points() {
				return chinRoll(head);
			},
			why: 'Down the middle of the face, round the chin and back under it towards the ball. It shows that the chin rolls under and does not fold.'
		}),
		...onBothSides({
			id: 'jaw-curve',
			label: 'Round jaw line',
			colour: '--line-jaw',
			kind: 'curve',
			get points() {
				return [...side, ...jawEdge(head)];
			},
			why: 'From the bottom of the side slice through the jaw corner, along the jaw, just inside the cut and under the middle of the chin.'
		})
	];
}

export const jawLines = (head: Head): Line[] => [
	...jawBlockLines(head),
	...jawSideLines(head),
	...jawShapeLines(head)
];

export const jawMark = ({ JAW }: Head) => between(JAW.chinEnd, JAW.corner, 1 / 4);

export const jawPoints = (head: Head): Point[] => [
	{
		id: 'chin-point',
		label: 'C',
		name: 'Chin point',
		why: 'The middle of the chin. Its standard place is where the line straight down from F and the line forward from the middle of the chin ring meet.',
		at: chinPoint(head),
		faces: [0, 0, 1],
		lines: ['face-drop', 'chin-forward']
	},
	{
		id: 'jaw-corner',
		label: 'J',
		name: 'Jaw corner',
		why: 'Halfway in height from the nose base to the standard place of the chin. Its standard place is three quarters of the way from the up-down axis to the line down from S.',
		at: head.JAW.corner,
		faces: [1, 0, 0.35],
		lines: ['jaw-line', 'jaw-corners']
	},
	{
		id: 'far-jaw-corner',
		label: 'J′',
		name: 'Far jaw corner',
		why: 'The mirror of J: as far from the up-down axis on the side of S′, on a line parallel to the ear-to-ear axis.',
		at: mirrored(head.JAW.corner, -1),
		faces: [-1, 0, 0.35],
		lines: ['far-jaw-line', 'jaw-corners']
	},
	...([1, -1] as const).map((side): Point => ({
		id: side === 1 ? 'chin-end' : 'far-chin-end',
		label: 'Chin',
		name: `End of the chin, on the side of ${side === 1 ? 'E' : 'E′'}`,
		why: 'Where the front edge of the chin meets the jaw line. Its standard place is a quarter of R from the standard place of C.',
		at: mirrored(head.JAW.chinEnd, side),
		faces: [side, 0, 1],
		labelAt: 'below',
		lines: ['chin-edge', side === 1 ? 'jaw-line' : 'far-jaw-line']
	}))
];

export const jawStandards = (head: Head): StandardMark[] => [
	middleMark('chin-point', 'Chin, C', standardChin(head)),
	standardMark('chin-end', 'End of the chin', [QUARTER, head.LEVELS.chin, R]),
	standardMark('jaw-corner', 'Jaw corner', [0.75 * SLICE_OUT, head.JAW.corner[1], 0])
];

export const CHIN_PLACES = ['chin-point', 'chin-end'];

export const CORNER_PLACES = ['jaw-corner'];

export const JAW_PLACES = [...CHIN_PLACES, ...CORNER_PLACES];

export const jawNumbers = ({ JAW, fieldOf }: Head): NumberRecord[] => [
	{
		id: 'jaw-down',
		value: -JAW.corner[1],
		unit: 'R',
		ref: 'jaw-drop',
		source: 'measured',
		measure: () => surfaceDistance(fieldOf('jaw'), [JAW.corner[0], 0, 0], [0, -1, 0])
	},
	{
		id: 'chin-half',
		value: QUARTER,
		unit: 'R',
		ref: 'chin-half',
		source: 'measured',
		// a drawing rule, true on Neutral
		measure: () => {
			const { fieldOf, LEVELS } = headOf(NEUTRAL);
			return surfaceDistance(fieldOf('jaw'), [0, LEVELS.chin + 0.001, R - 0.001], [1, 0, 0]);
		}
	}
];

export const JAW_SIDES = [
	['jaw-corner', 'far-jaw-corner'],
	['jaw-line', 'far-jaw-line']
];

export const CHIN_STEPS = [
	'chin-forward',
	'face-drop',
	'chin-point',
	'quarter',
	'quarter-forward',
	'quarter-at-f',
	'quarter-down',
	'chin-half',
	bothSides('chin-end')
];

export const NEAR_JAW_STEPS = ['jaw-drop', 'jaw-in', ...JAW_SIDES];

export const FAR_JAW_STEPS = ['jaw-corners', JAW_SIDES[0]!, 'chin-edge', JAW_SIDES[1]!];

export const JAW_BLOCK = [...JAW_SIDES[1]!, 'chin-edge'];

export const JAW_SIDE_STEPS = ['jaw-side-line', 'jaw-side-tone'].map(bothSides);

export const JAW_TURN_STEPS = [
	'jaw-turn-chord',
	'jaw-turn-out',
	bothSides('jaw-turn-line'),
	'jaw-low-out',
	['jaw-low-line', 'jaw-turn-tone'].flatMap(bothSides)
];

export const JAW_SHAPE_STEPS = ['chin-half-parts', 'chin-side-parts', 'chin-cut', 'jaw-curve'].map(
	bothSides
);
