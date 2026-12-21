import {
	resolveLesson,
	view,
	type Family,
	type GuideModel,
	type Line,
	type LessonData,
	type NumberRecord,
	type Point,
	type Records,
	type ResolvedGuide,
	type Vec3
} from '#lib/guides/lesson.ts';
import { BALL_RADIUS, headField, surfaceDistance } from '#lib/guides/head/field.ts';

const R = BALL_RADIUS;
const CENTRE: Vec3 = [0, 0, 0];
const FACE_POINT: Vec3 = [0, 0, R];
const ROD: Vec3 = [Math.SQRT1_2 * R, Math.SQRT1_2 * R, 0];
const AXIS_OUT = 1.15 * R;

const middleCircle = (): Vec3[] =>
	Array.from({ length: 65 }, (_, i) => {
		const a = (i / 64) * 2 * Math.PI;
		return [0, R * Math.sin(a), R * Math.cos(a)];
	});

function records(): Records {
	const lines: Line[] = [
		{
			id: 'radius',
			label: 'R',
			colour: '--line-ink',
			kind: 'straight',
			points: [CENTRE, ROD],
			why: 'The radius of the ball: the unit for every length in the lesson.'
		},
		{
			id: 'middle-plane',
			label: 'Middle plane',
			colour: '--line-centre',
			kind: 'plane',
			points: middleCircle(),
			why: 'Cuts the head into its left and right halves, through the face point.'
		},
		{
			id: 'centre-line',
			label: 'Centre line',
			colour: '--line-centre',
			kind: 'curve',
			points: middleCircle(),
			why: 'Where the middle plane meets the ball. It runs down the middle of the face.'
		},
		{
			id: 'front-back-axis',
			label: 'Front-back axis',
			colour: '--line-axes',
			kind: 'straight',
			family: 'front-back',
			points: [CENTRE, FACE_POINT],
			why: 'From the ball centre to the face point: where the head points.'
		},
		{
			id: 'up-down-tangent',
			label: 'Tangent at the face point',
			colour: '--line-ink',
			kind: 'straight',
			family: 'up-down',
			points: [
				[0, -0.5 * R, R],
				[0, 0.5 * R, R]
			],
			why: 'Touches the centre line at the face point, so it shows the up-down direction there.'
		},
		{
			id: 'up-down-axis',
			label: 'Up-down axis',
			colour: '--line-axes',
			kind: 'straight',
			family: 'up-down',
			points: [
				[0, -AXIS_OUT, 0],
				[0, AXIS_OUT, 0]
			],
			why: 'The tangent at the face point, copied through the ball centre.'
		}
	];
	const points: Point[] = [
		{
			id: 'face-point',
			label: 'F',
			name: 'Face point',
			why: 'Where the face looks. The centre line and the brow line cross here.',
			at: FACE_POINT,
			lines: ['centre-line']
		}
	];
	const families: Family[] = [
		{
			id: 'front-back',
			label: 'Front-back',
			why: 'Lines that run from the back of the head to the face.',
			reference: 'front-back-axis'
		},
		{
			id: 'up-down',
			label: 'Up-down',
			why: 'Lines that run from the chin to the top of the head.',
			reference: 'up-down-axis'
		}
	];
	const numbers: NumberRecord[] = [
		{
			id: 'radius',
			value: R,
			unit: 'R',
			ref: 'radius',
			source: 'measured',
			measure: () => surfaceDistance(headField, CENTRE, ROD)
		}
	];
	return { lines, points, families, numbers };
}

const CONSTRUCTION: LessonData = {
	id: 'construction',
	title: 'Construction',
	middle: { plane: 'middle-plane', centre: 'centre-line', allowedBefore: ['radius', 'face-point'] },
	steps: [
		{
			slug: 'ball',
			title: 'Ball and R',
			caption:
				'Draw a ball: the head starts as this round form. The rod from its centre to its edge is the radius, R. Every length in this lesson is measured in R, so this rod is {radius}.',
			onPaper: 'Draw a circle, mark its centre, and draw one rod from the centre to the edge.',
			show: { radius: 'bold' },
			form: 'ball'
		},
		{
			slug: 'face-point',
			title: 'Face point',
			caption:
				'Mark one point on the ball where the face looks: the face point (F). Here it sits at the front of the ball; turn the head to aim it. The centre line and the brow line will cross there.',
			onPaper: 'Mark one dot on the ball where you want the face to look.',
			show: { radius: 'faint', 'face-point': 'bold' },
			form: 'ball'
		},
		{
			slug: 'middle-plane',
			title: 'Middle plane and centre line',
			caption:
				'Cut the ball in half through F and the ball centre: the cut is the middle plane, which splits the head into left and right. Where the plane meets the ball is the centre line; it runs down the middle of the face. Draw the front-back axis from the ball centre to F. It lies in the middle plane.',
			onPaper:
				'Draw the centre line round the ball through F, then a straight line from the centre to F.',
			show: {
				radius: 'faint',
				'face-point': 'normal',
				'middle-plane': 'faint',
				'centre-line': 'bold',
				'front-back-axis': 'bold'
			},
			form: 'ball'
		},
		{
			slug: 'up-down-axis',
			title: 'Up-down axis',
			caption:
				'Draw a short straight line that touches the centre line at F: the tangent. Copy it, parallel, through the ball centre: that is the up-down axis. Both lie in the middle plane, square to the front-back axis.',
			onPaper:
				'Draw a short line that touches the centre line at F, then a parallel line through the centre.',
			show: {
				radius: 'faint',
				'face-point': 'normal',
				'middle-plane': 'faint',
				'centre-line': 'normal',
				'front-back-axis': 'normal',
				'up-down-tangent': 'bold',
				'up-down-axis': 'bold'
			},
			form: 'ball'
		}
	]
};

export function resolveHead(): ResolvedGuide {
	const all = records();
	const lesson = resolveLesson(CONSTRUCTION, all);
	const last = lesson.steps.at(-1)!;
	const free = Object.fromEntries(
		Object.entries(last.show).map(([id, show]) => [id, show === 'bold' ? 'normal' : show])
	);
	return { lessons: [lesson], free: view(free, last.form, all) };
}

export const HEAD_MODEL: GuideModel = { settings: [], resolve: resolveHead };
