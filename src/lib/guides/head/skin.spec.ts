import { describe, expect, it } from 'vitest';
import type { Head } from '#lib/guides/head/field.ts';
import { SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { bar, size, type Field } from '#lib/guides/head/form/maths.ts';
import { formMesh, GRID } from '#lib/guides/head/form-mesh.ts';
import { mesh } from '#lib/guides/head/mesher.ts';
import {
	BIG,
	cornersOf,
	head,
	LEARNER_SHAPES,
	lopsided,
	lopsidedMesh,
	LUMP,
	neutral,
	openEdges,
	sub,
	CHEEK_ENDS
} from '#lib/guides/head/spec-helpers.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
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

const CREASES: readonly Crease[] = [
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

// the wings come closest together, over the longest skin between the nostrils
const PINCHED_NOSE: Partial<Shape> = { noseWidth: -0.15, noseOut: 0.15, noseTip: 15 };
const CHEEKS = CHEEK_ENDS.flatMap((cheeks) =>
	[-1, 1].map((cheekbones) => ({ cheeks, cheekbones }))
);
const SHAPES = [
	...LEARNER_SHAPES,
	...[PINCHED_NOSE, ...CHEEKS].map((values) => [JSON.stringify(values), values] as const)
];

describe('the skin of the finished head', () => {
	it.each(SHAPES)('is closed and has no corner, ridge or kink: %s', (_, values) => {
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

	it('finds a thin groove on the middle plane, looking at one half or at both', () => {
		const groove: Field = (p) =>
			Math.max(size(...p) - 1, 0.006 - Math.abs(p[0]) - (1 - size(...p)));
		const found = [true, false].map((mirrored) => {
			const made = mesh(groove, GRID.full, [-1.1, -1.1, -1.1], [1.1, 1.1, 1.1], [0, 0], mirrored);
			return cornersOf(groove, made, 20, mirrored).filter(({ at }) => Math.abs(at[0]) < 0.005);
		});
		expect(found[0]!.length).toBeGreaterThan(50);
		expect(found[1]!.length).toBeGreaterThan(0.9 * found[0]!.length);
	});

	it('finds a crease that is on the left half only, when it looks at both', () => {
		const made = lopsidedMesh(GRID.full);
		expect(cornersOf(lopsided, made, MOST_TURN)).toEqual([]);
		const corners = cornersOf(lopsided, made, MOST_TURN, false);
		expect(corners.length).toBeGreaterThan(50);
		// the crease is where both balls have their surface
		for (const { at } of corners) {
			expect(at[0]).toBeLessThan(0);
			expect(size(...at)).toBeCloseTo(BIG, 2);
			expect(size(...sub(at, LUMP.centre))).toBeCloseTo(LUMP.radius, 2);
		}
	});
});
