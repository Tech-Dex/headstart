import { SLICE_OUT, SLICE_RADIUS, surfaceDistance, type Head } from '#lib/guides/head/field.ts';
import type { Line, Point, Vec3 } from '#lib/guides/lesson.ts';
import { LIFT, mirrored, onBothSides, sweep, bothSides } from './marks.ts';
import { EAR_POINT } from './opening.ts';
import { SLICE_CENTRE } from './slices.ts';

export const earCorners = ({ EAR }: Head) =>
	([1, -1] as const).map((side): Point => ({
		id: side === 1 ? 'ear-corner' : 'far-ear-corner',
		label: 'Back',
		name: `Back corner of the ear, on the side of ${side === 1 ? 'E' : 'E′'}`,
		at: mirrored(EAR.corner, side),
		why: 'Where the line back from halfway to the ear point meets the line out from halfway to the back of the slice.',
		faces: [side, 0, 0],
		labelAt: 'above',
		lines: ['ear-carry-back', 'ear-carry-out', 'ear-back']
	}));

// shortcut: a hand-kept place well inside the edge of the ear; work it out from EAR when a setting can change the ear
const EAR_CENTRE: Vec3 = [0.15, 0.3, 0];

export function earLines({ EAR, EAR_INSIDE, EAR_TALL, earEdge, LEVELS, onEar }: Head): Line[] {
	const earCurve = (from: number, to: number, inset: number) =>
		sweep(from * Math.PI, to * Math.PI, 72, (turn) => {
			const way: Vec3 = [Math.cos(turn), -Math.sin(turn), 0];
			const reach = surfaceDistance((p) => earEdge(p) + inset, EAR_CENTRE, way, 1);
			return onEar(EAR_CENTRE[0] + reach * way[0], EAR_CENTRE[1] + reach * way[1], LIFT);
		});

	// a bent line on the face of the ear, rounded where it turns
	const onEarFace = (marks: readonly (readonly [number, number])[]) => {
		const [first, middle] = marks as [readonly [number, number], readonly [number, number]];
		const last = marks[2];
		return sweep(0, 1, 24, (t) => {
			const mix = (axis: 0 | 1) =>
				last
					? first[axis] * (1 - t) ** 2 +
						(4 * middle[axis] - first[axis] - last[axis]) * t * (1 - t) +
						last[axis] * t ** 2
					: first[axis] + (middle[axis] - first[axis]) * t;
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
			why: 'The part of the ear-to-ear axis outside the flat side. The back of the ear stands out as far as its middle.'
		},
		{
			...guide,
			id: 'ear-wide',
			label: 'Slice centre to the back of the slice, in two',
			family: 'front-back',
			parts: 2,
			points: [SLICE_CENTRE, [SLICE_OUT, 0, -SLICE_RADIUS]],
			why: 'The back half of the front-back line of the side slice. The ear reaches back as far as its middle.'
		},
		{
			...guide,
			id: 'ear-carry-back',
			label: 'Back to the corner of the ear',
			family: 'front-back',
			helper: true,
			points: [[out, 0, 0], corner],
			why: 'From the middle mark between the slice centre and the ear point straight back.'
		},
		{
			...guide,
			id: 'ear-carry-out',
			label: 'Out to the corner of the ear',
			family: 'left-right',
			helper: true,
			points: [[SLICE_OUT, 0, back], corner],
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
			why: 'As high as the brow line at the top and the nose base at the lobe, between the up-down line of the side slice and the back line of the ear. It stays open at the front, where the ear joins the head.'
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

export const EAR_STEPS = [
	'ear-out',
	'ear-wide',
	'ear-carry-back',
	'ear-carry-out',
	bothSides('ear-corner'),
	'ear-back',
	bothSides('ear'),
	bothSides('ear-rim')
];

export const EAR_PARTS = ['ear-ridge', 'ear-ridge-arm', 'ear-root', 'ear-flap'];

export const EAR_INSIDE_STEPS = ['ear-heights', ...EAR_PARTS.map(bothSides)];
