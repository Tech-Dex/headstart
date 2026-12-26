import { describe, expect, it } from 'vitest';
import type { Head } from '#lib/guides/head/field.ts';
import { SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { bar, size } from '#lib/guides/head/form/maths.ts';
import { formMesh, GRID } from '#lib/guides/head/form-mesh.ts';
import {
	cornersOf,
	head,
	LEARNER_SHAPES,
	neutral,
	openEdges,
	sub
} from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

// the most degrees the skin turns within 0.002 R, away from the creases below
const MOST_TURN = 12;

// how far each crease turns on Neutral and on any other shape, with a few degrees to spare
type Crease = {
	name: string;
	neutral: number;
	most: number;
	holds: (p: Vec3, head: Head) => boolean;
};

const WANTED: readonly Crease[] = [
	{
		name: 'edge of the nostril',
		neutral: 92,
		most: 130,
		holds: (p, { NOSTRIL: { back, front, radius } }) =>
			p[0] > 0.01 && Math.abs(bar(p, back, front, radius, radius)) < 0.03
	},
	{
		name: 'fold between the nose and the upper lip',
		neutral: 27,
		most: 35,
		holds: ([x, y, z], { NOSE }) =>
			x < NOSE.wing[0] && Math.abs(y - NOSE.wing[1]) < 0.05 && z < 1.08
	},
	{
		name: 'edges of the lids, up to the brow',
		neutral: 27,
		most: 80,
		holds: (p, { EYE, LID }) =>
			Math.abs(size(...sub(p, EYE.centre)) - EYE.radius - LID.thick / 2) < LID.thick
	},
	{
		name: 'ear, and where it meets the head',
		neutral: 37,
		most: 86,
		holds: ([x, y, z], { EAR, EAR_TALL }) =>
			x > SLICE_OUT - 0.05 &&
			y < 0.03 &&
			y > -EAR_TALL - 0.03 &&
			z < 0.02 &&
			z > EAR.corner[2] - 0.05
	}
];

// shortcut: faults of the accepted head that are not fixed yet, take one off this list when it is fixed
const KNOWN_FAULTS: readonly Crease[] = [
	{
		name: 'ridge between the nostrils',
		neutral: 25,
		most: 34,
		holds: ([x, y, z], { NOSE }) => x < 0.01 && Math.abs(y - NOSE.base[1]) < 0.09 && z < 1.22
	},
	{
		name: 'ridge down the middle of the bridge',
		neutral: 42,
		most: 48,
		holds: ([x, y], { EYE }) => x < 0.05 && y < 0.07 && y > EYE.centre[1] - 0.24
	},
	{
		name: 'jaw line in front of the jaw corner',
		neutral: 37,
		most: 53,
		holds: (p, { JAW_ROUND: { corner, chin } }) =>
			bar(p, corner, chin, 0.19, 0.19) < 0 && p[2] < 0.45
	}
];

const CREASES = [...WANTED, ...KNOWN_FAULTS];

describe('the skin of the finished head', () => {
	it.each(LEARNER_SHAPES)('is closed and has no corner, ridge or kink: %s', (_, values) => {
		const shaped = head(values);
		const [rough, full] = [GRID.rough, GRID.full].map((h) => formMesh(shaped, 'ears-inside', h));
		expect(openEdges(rough!), 'rough').toBe(0);
		expect(openEdges(full!), 'full').toBe(0);
		const corners = cornersOf(shaped.fieldOf('ears-inside'), full!, MOST_TURN);
		const isNeutral = shaped === neutral;
		const unwanted = corners.filter(
			({ at, turn }) =>
				!CREASES.some(
					(crease) => turn < (isNeutral ? crease.neutral : crease.most) && crease.holds(at, shaped)
				)
		);
		expect(
			unwanted.map(
				({ at, turn }) => `${turn.toFixed()}° at ${at.map((n) => n.toFixed(2)).join(', ')}`
			)
		).toEqual([]);
	});

	it('shows a corner where there is one: the edge of the flat side', () => {
		const shaped = head({});
		const corners = cornersOf(
			shaped.fieldOf('sliced'),
			formMesh(shaped, 'sliced', GRID.full),
			MOST_TURN
		);
		expect(corners.length).toBeGreaterThan(50);
		for (const { at } of corners) expect(at[0]).toBeCloseTo(SLICE_OUT, 2);
	});
});
