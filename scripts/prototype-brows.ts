// PROTOTYPE: how far each brow stands out, and how many lashes meet it or start off the edge of the lid
import { browDown, browHairsOf, lashesOf } from '#lib/guides/head/face-hairs.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { onLid } from '#lib/guides/head/form/eyes.ts';
import { LIFT } from '#lib/guides/head/form/ball.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { NEUTRAL, SHAPE_SETTINGS, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const SHAPES: [string, Shape][] = [
	...STARTING_POINTS.map(({ id, shape }): [string, Shape] => [id, shape]),
	...SHAPE_SETTINGS.filter(({ id }) =>
		['browHeight', 'browThickness', 'eyeOpening'].includes(id)
	).flatMap(({ id, min, max }) =>
		[min, max].map((value): [string, Shape] => [`${id} ${value}`, { ...NEUTRAL, [id]: value }])
	)
];
const rows = SHAPES.flatMap(([name, base]) =>
	[0, 1, 2, 3].map((browForm) => {
		const shape = { ...base, browForm };
		const head = headOf(shape);
		const skin = head.fieldOf('ears-inside');
		const bare = headOf(base).fieldOf('cheekbone');
		const half = <T extends { points: readonly Vec3[] }>(hairs: T[]) =>
			hairs.filter(({ points }) => points[0]![0] > 0);
		const brow = half(browHairsOf(shape)).flatMap(({ points }) => points);
		const lashes = half(lashesOf(shape)).filter(({ points }) => points[0]![1] > head.EYE.centre[1]);
		const inside = lashes.filter(({ points }) =>
			points.some((p) =>
				brow.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.012)
			)
		).length;
		// seen straight from the front
		const over = lashes.filter(({ points }) =>
			points.some((p) => {
				const [a, b] = [head.BROW.start[0], head.BROW.tail[0]];
				if (p[0] < a || p[0] > b) return false;
				return (
					p[1] >
					head.browHeight(p[0]) -
						(browForm ? browDown(head, p[0]) : head.browThick((p[0] - a) / (b - a)))
				);
			})
		).length;
		const { EYE, LID } = head;
		const covered = Array.from({ length: 40 }, (_, i) =>
			skin(onLid(EYE, LID.up, LID.thick + LIFT, -0.8 + (1.74 * i) / 39))
		).filter((d) => d < 0).length;
		const x = (head.BROW.start[0] + head.BROW.peak[0]) / 2;
		const from: Vec3 = [x, head.browHeight(x), 0];
		const out = (field: typeof skin) => surfaceDistance(field, from, [0, 0, 1]);
		return {
			shape: name,
			brow: ['today', 'A', 'B', 'C'][browForm],
			skinOut: +(out(skin) - out(bare)).toFixed(3),
			hairOut: +Math.max(...brow.map((p) => skin(p))).toFixed(3),
			'lashes in hair': inside,
			'over brow from front': over,
			'lid edge covered /40': covered
		};
	})
);
console.table(rows);
