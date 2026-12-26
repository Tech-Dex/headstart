import type { Head } from '#lib/guides/head/field.ts';
import { SLICE_OUT, SLICE_RADIUS } from '#lib/guides/head/form/ball.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import type { Line, Point, StandardMark, Vec3 } from '#lib/guides/lesson.ts';
import { between, LIFT, mirrored, onBothSides, sweep, bothSides } from './marks.ts';
import { EAR_POINT } from './opening.ts';
import { SLICE_CENTRE } from './slices.ts';

// where the two halves meet
const STANDARD_CORNER: Vec3 = [(SLICE_OUT + EAR_POINT[0]) / 2, 0, -SLICE_RADIUS / 2];

const lobeOf = ({ EAR_ENDS, EAR_TALL, onEar }: Head) => onEar(EAR_ENDS.lobe[0], EAR_TALL, 0);

export const earPoints = (head: Head): Point[] => [
	...([1, -1] as const).map((side): Point => ({
		id: side === 1 ? 'ear-corner' : 'far-ear-corner',
		label: 'Back',
		name: `Back corner of the ear, on the side of ${side === 1 ? 'E' : 'E′'}`,
		at: mirrored(head.EAR.corner, side),
		why: 'As far out and as far back as the ear reaches, at the height of the brow line. Its standard place is halfway out to the ear point and halfway back to the edge of the flat side.',
		faces: [side, 0, 0],
		labelAt: 'above',
		lines: ['ear-carry-back', 'ear-carry-out', 'ear-back']
	})),
	...([1, -1] as const).map((side): Point => ({
		id: side === 1 ? 'ear-lobe' : 'far-ear-lobe',
		label: 'Lobe',
		name: `Lowest place of the ear, on the side of ${side === 1 ? 'E' : 'E′'}`,
		at: mirrored(lobeOf(head), side),
		why: 'The bottom of the lobe. Its standard place is at the height of the nose base.',
		faces: [side, 0, 0],
		labelAt: 'below',
		lines: [side === 1 ? 'ear' : 'far-ear']
	}))
];

export function earStandards(head: Head): StandardMark[] {
	const [out, , back] = lobeOf(head);
	// out and back, so a level tick shows from the front and from the side
	const level: Vec3 = [Math.SQRT1_2, 0, -Math.SQRT1_2];
	return [
		{
			id: 'ear-corner',
			name: 'Back corner',
			points: bothSides('ear-corner'),
			at: STANDARD_CORNER,
			level
		},
		{
			id: 'ear-lobe',
			name: 'Lobe',
			points: bothSides('ear-lobe'),
			at: [out, head.LEVELS.nose, back],
			level
		}
	];
}

export function earLines(head: Head): Line[] {
	const { EAR, EAR_ENDS, EAR_INSIDE, EAR_TALL, earEdge, LEVELS, onEar } = head;
	// inside the edge all the way round; the edge and the rim start and end where they are seen from here
	const middle = between(EAR_ENDS.top, EAR_ENDS.lobe, 0.31);
	const earCurve = (from: number, to: number, inset: number) =>
		sweep(from * Math.PI, to * Math.PI, 72, (turn) => {
			const way: Vec3 = [Math.cos(turn), -Math.sin(turn), 0];
			const reach = surfaceDistance((p) => earEdge(p) + inset, middle, way, 1);
			return onEar(middle[0] + reach * way[0], middle[1] + reach * way[1], LIFT);
		});

	// a bent line on the face of the ear, rounded where it turns
	const onEarFace = (marks: readonly (readonly [number, number])[]) => {
		const [first, turn] = marks as [readonly [number, number], readonly [number, number]];
		const last = marks[2];
		return sweep(0, 1, 24, (t) => {
			const mix = (axis: 0 | 1) =>
				last
					? first[axis] * (1 - t) ** 2 +
						(4 * turn[axis] - first[axis] - last[axis]) * t * (1 - t) +
						last[axis] * t ** 2
					: first[axis] + (turn[axis] - first[axis]) * t;
			return onEar(mix(0), mix(1), LIFT);
		});
	};

	const { corner, rim } = EAR;
	const [out, , back] = corner;
	const guide = { colour: '--line-ink', kind: 'straight', facing: true } as const;
	const curve = { colour: '--line-ears', kind: 'curve' } as const;
	return [
		{
			...guide,
			id: 'ear-out',
			label: 'Slice centre to ear point, in two',
			family: 'left-right',
			parts: 2,
			points: [SLICE_CENTRE, EAR_POINT],
			why: 'The part of the ear-to-ear axis outside the flat side. The standard place of the back corner is as far out as its middle.'
		},
		{
			...guide,
			id: 'ear-wide',
			label: 'Slice centre to the back of the slice, in two',
			family: 'front-back',
			parts: 2,
			points: [SLICE_CENTRE, [SLICE_OUT, 0, -SLICE_RADIUS]],
			why: 'The back half of the front-back line of the side slice. The standard place of the back corner is as far back as its middle.'
		},
		{
			...guide,
			id: 'ear-carry-back',
			label: 'Back to the standard corner of the ear',
			family: 'front-back',
			helper: true,
			points: [[STANDARD_CORNER[0], 0, 0], STANDARD_CORNER],
			why: 'From the middle mark between the slice centre and the ear point straight back.'
		},
		{
			...guide,
			id: 'ear-carry-out',
			label: 'Out to the standard corner of the ear',
			family: 'left-right',
			helper: true,
			points: [[SLICE_OUT, 0, STANDARD_CORNER[2]], STANDARD_CORNER],
			why: 'From the middle mark on the back half of the front-back line straight out.'
		},
		{
			...guide,
			id: 'ear-back',
			label: 'Back line of the ear',
			colour: '--line-ears',
			family: 'up-down',
			points: [corner, [out, LEVELS.nose, back]],
			why: 'From the back corner straight down to the height of the nose base. The ear touches it at the widest place.'
		},
		...onBothSides({
			...curve,
			id: 'ear',
			label: 'Ear',
			points: earCurve(0.81, -0.66, 0),
			why: 'From the brow line at the top down to the lobe, whose standard place is the height of the nose base. It lies between the up-down line of the side slice and the back line of the ear. It stays open at the front, where the ear joins the head.'
		}),
		...onBothSides({
			...curve,
			id: 'ear-rim',
			label: 'Rim of the ear',
			points: earCurve(0.95, -0.4, rim),
			why: 'Runs inside the edge of the ear, round the top and down the back towards the lobe.'
		}),
		{
			...guide,
			id: 'ear-heights',
			label: 'Height of the ear, in six',
			family: 'up-down',
			parts: 6,
			helper: true,
			points: [SLICE_CENTRE, [SLICE_OUT, -EAR_TALL, 0]],
			why: 'The front edge of the ear in three equal parts, each halved. The ridge splits at the second mark, the flap starts at the third, the lobe starts at the fourth.'
		},
		...onBothSides({
			...curve,
			id: 'ear-ridge',
			label: 'Inner ridge',
			points: onEarFace([EAR_INSIDE.stem.from, EAR_INSIDE.stem.to, EAR_INSIDE.upper.to]),
			why: 'The stem and the upper arm of a Y. The stem follows the back edge up from the lobe; the arm turns in under the rim.'
		}),
		...onBothSides({
			...curve,
			id: 'ear-ridge-arm',
			label: 'Lower arm of the ridge',
			points: onEarFace([EAR_INSIDE.lower.from, EAR_INSIDE.lower.to]),
			why: 'The thinner arm of the Y. It splits off at the second mark and runs forward under the rim.'
		}),
		...onBothSides({
			...curve,
			id: 'ear-root',
			label: 'Start of the rim',
			points: onEarFace([EAR_INSIDE.root.from, EAR_INSIDE.root.to]),
			why: 'The rim starts inside the bowl, near half of the height of the ear.'
		}),
		...onBothSides({
			...curve,
			id: 'ear-flap',
			label: 'Front flap',
			points: sweep(-0.5 * Math.PI, 0.5 * Math.PI, 16, (turn) => {
				const { from, to, thick } = EAR_INSIDE.flap;
				const end = turn < 0 ? from : to;
				return onEar(end[0] + thick * Math.cos(turn), end[1] + thick * Math.sin(turn), LIFT);
			}),
			why: 'A small flap at the front edge. Its top is at the third mark. It covers part of the bowl.'
		})
	];
}

export const EAR_PLACES = ['ear-corner', 'ear-lobe'];

export const EAR_STEPS = [
	'ear-out',
	'ear-wide',
	'ear-carry-back',
	'ear-carry-out',
	bothSides('ear-corner'),
	'ear-back',
	bothSides('ear-lobe'),
	bothSides('ear'),
	bothSides('ear-rim')
];

export const EAR_PARTS = ['ear-ridge', 'ear-ridge-arm', 'ear-root', 'ear-flap'];

export const EAR_INSIDE_STEPS = ['ear-heights', ...EAR_PARTS.map(bothSides)];
