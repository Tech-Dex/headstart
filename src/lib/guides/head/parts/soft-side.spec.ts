import { expect, describe, it } from 'vitest';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL, type Shape } from '#lib/guides/head/shape.ts';
import { drawnPoints, type SpaceLine, type Vec3 } from '#lib/guides/lesson.ts';
import {
	fieldOf,
	head,
	lesson,
	line,
	point,
	step,
	sub,
	degrees,
	mix,
	ends,
	distanceToPolyline,
	close,
	both,
	CHEEK_ENDS
} from '#lib/guides/head/spec-helpers.ts';

describe('soft side', () => {
	const soft = step('soft-side');
	const [form, hard] = [fieldOf(soft.form), fieldOf('jaw-shape')];
	const JAW_CORNER = -0.9922;
	const EDGE: Vec3 = [0.75, 0.6614, 0];
	const QUARTER_OF_HALF = 0.1654;
	const ON_FORM = 0.006;
	// the edge that was cut off stood out this far, and the straight cut lies as deep inside the round edge
	const NEAR_FORM = 0.035;
	const walked = (points: readonly Vec3[]) =>
		points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...sub(p, points[i]!)), 0);

	it('marks a quarter of the upper half of the line through S and the same length over the ball, towards its top', () => {
		const half = line('soft-quarters');
		expect(half).toMatchObject({ family: 'up-down', facing: true, parts: 4 });
		expect(half.points![0]).toEqual(point('slice-centre'));
		expect(close(half.points![1]!, line('slice-up-down').points![1]!)).toBe(true);

		const [flat, ball] = [line('soft-length'), line('soft-ball-length')];
		expect([flat.tag, ball.tag]).toEqual(['¼', '¼']);
		for (const bar of [flat, ball]) {
			expect(close(bar.points![0]!, EDGE, 1e-4)).toBe(true);
			expect(walked(bar.points!)).toBeCloseTo(QUARTER_OF_HALF, 3);
		}
		expect(flat.points!.at(-1)).toEqual(point('soft-flat-mark'));
		expect(ball.points!.at(-1)).toEqual(point('soft-ball-mark'));
		for (const p of ball.points!) expect([p[2], Math.hypot(...p)]).toEqual([0, expect.closeTo(1)]);
	});

	it('swings the length round the outside of the edge from one mark to the other', () => {
		const swing = line('soft-swing').points!;
		expect(close(swing[0]!, point('soft-flat-mark'))).toBe(true);
		expect(close(swing.at(-1)!, point('soft-ball-mark'))).toBe(true);
		for (const p of swing) {
			expect(p[2]).toBe(0);
			expect(Math.hypot(...sub(p, EDGE))).toBeCloseTo(QUARTER_OF_HALF, 3);
		}
		expect(Math.max(...swing.map((p) => p[0]))).toBeCloseTo(0.915, 2);
	});

	it('cuts straight from mark to mark before it draws the soft curve, just outside the cut', () => {
		const order = soft.drawIn.flat();
		const drawn = ['soft-length', 'soft-swing', 'soft-ball-length', 'soft-cut', 'soft-curve'];
		expect(order.filter((id) => drawn.includes(id))).toEqual(drawn);
		const cut = line('soft-cut');
		expect(cut).toMatchObject({ kind: 'straight', facing: true });
		expect(cut.family).toBeUndefined();
		expect(cut.points).toEqual([point('soft-flat-mark'), point('soft-ball-mark')]);
		for (const t of [0.25, 0.5, 0.75]) {
			const deep = -form(mix(cut.points![0]!, cut.points![1]!, t));
			expect(deep).toBeGreaterThan(0.02);
			expect(deep).toBeLessThan(NEAR_FORM);
		}
	});

	it('draws a full circle on the flat side, three quarters as big as the slice', () => {
		for (const [id, side] of both('soft-flat-ring')) {
			const ring = line(id);
			expect(ring.kind).toBe('curve');
			expect(close(ring.points![0]!, ring.points!.at(-1)!)).toBe(true);
			for (const [x, y, z] of ring.points!) {
				expect(x).toBeCloseTo(side * 0.75, 2);
				expect(Math.hypot(y, z)).toBeCloseTo(0.4961, 3);
			}
		}
	});

	it('draws the two axes of that circle before the circle, with the long axis of the slice they lie on', () => {
		const order = soft.drawIn.flat();
		const drawn = ['soft-major', 'soft-minor', 'soft-flat-ring'];
		expect(order.filter((id) => drawn.includes(id))).toEqual(drawn);
		for (const id of ['slice-major', 'ear-to-ear-axis']) expect(soft.show).toHaveProperty(id);
	});

	it('follows the edge all the way round, square to the ear-to-ear axis, and passes just above the jaw corner', () => {
		for (const [id, side] of both('soft-ball-ring')) {
			const ring = line(id);
			expect(ring.kind).toBe('curve');
			const mark = point(side === 1 ? 'soft-ball-mark' : 'far-soft-ball-mark');
			expect(distanceToPolyline(mark, ring.points!)).toBeLessThan(ON_FORM);
			for (const [x] of ring.points!) expect(x).toBeCloseTo(mark[0], 6);
			expect(close(ring.points![0]!, ring.points!.at(-1)!)).toBe(true);
			const lowest = Math.min(...ring.points!.map(([, y]) => y));
			expect(lowest).toBeLessThan(-0.85);
			expect(lowest - JAW_CORNER).toBeGreaterThan(0.08);
			// the softening is gone on this line
			for (const p of ring.points!) expect(form(p) - hard(p)).toBeCloseTo(0, 4);
		}
	});

	it('lays its marks, the soft curve and the rings on the form, and its measures close to it', () => {
		for (const id of ['soft-flat-mark', 'soft-ball-mark'])
			for (const [mark] of both(id))
				expect(Math.abs(form(point(mark))), mark).toBeLessThan(ON_FORM);
		for (const id of ['soft-curve', 'soft-flat-ring', 'soft-ball-ring'])
			for (const [curve] of both(id))
				for (const p of line(curve).points!) expect(Math.abs(form(p)), curve).toBeLessThan(ON_FORM);
		for (const id of ['soft-quarters', 'soft-length', 'soft-ball-length'])
			for (const p of line(id).points!)
				expect(Math.abs(form(p)), id).toBeLessThan(
					id === 'soft-quarters' && p[1] === 0 ? ON_FORM : NEAR_FORM
				);
	});

	it('keeps the hard edge from the cut on and softens it from the soft side on', () => {
		const cut = lesson.steps.indexOf(step('side-slices'));
		const from = lesson.steps.indexOf(soft);
		for (const [i, { slug, form }] of lesson.steps.entries())
			if (i >= cut) {
				const off = fieldOf(form)(EDGE);
				if (i < from) expect(off, slug).toBeCloseTo(0, 3);
				else expect(off, slug).toBeCloseTo(0.028, 3);
			}
	});
});

describe('cheekbone', () => {
	const bone = step('cheekbone');
	const [before, form] = [fieldOf('soft-side'), fieldOf(bone.form)];
	const ON_FORM = 0.006;
	const [BROW, NOSE_BASE] = [0, -0.6614];

	it('puts K on the outer edge of the soft side, halfway between the brow line and the nose base', () => {
		const k = point('cheek-point');
		expect(k[1]).toBeCloseTo((BROW + NOSE_BASE) / 2, 3);
		expect(k[0]).toBeCloseTo(point('soft-ball-mark')[0], 6);
		expect(k[2]).toBeGreaterThan(0.6);
		expect(distanceToPolyline(k, line('cheek-edge').points!)).toBeLessThan(1e-6);
	});

	it('halves the lower half of the line through S, and the back mark is its middle', () => {
		const half = line('cheek-halves');
		expect(half).toMatchObject({ family: 'up-down', facing: true, halves: true });
		expect(half.points![0]).toEqual(point('slice-centre'));
		expect(close(half.points![1]!, line('slice-up-down').points![0]!)).toBe(true);
		const back = point('cheek-back-mark');
		expect(close(back, mix(half.points![0]!, half.points![1]!, 0.5), 0.05 + ON_FORM)).toBe(true);
		expect(back[1]).toBeCloseTo(point('cheek-point')[1], 6);
		expect(back[2]).toBeCloseTo(0, 6);
	});

	it('puts the lower mark under K at the height of the nose base, as far out to the side', () => {
		const [k, low] = [point('cheek-point'), point('cheek-low-mark')];
		expect(low[0]).toBeCloseTo(k[0], 6);
		expect(low[1]).toBeCloseTo(NOSE_BASE, 3);
		expect(low[2]).toBeLessThan(k[2]);
	});

	it('joins the three marks with curves on the form that belong to no family', () => {
		for (const [id, from, to] of [
			['cheek-level', 'cheek-back-mark', 'cheek-point'],
			['cheek-down', 'cheek-point', 'cheek-low-mark'],
			['cheek-under', 'cheek-low-mark', 'cheek-back-mark']
		] as const) {
			const curve = line(id);
			expect(curve.kind, id).toBe('curve');
			expect(curve.family, id).toBeUndefined();
			expect(close(curve.points![0]!, point(from), 1e-4), id).toBe(true);
			expect(close(curve.points!.at(-1)!, point(to), 1e-4), id).toBe(true);
		}
		for (const [, y] of line('cheek-level').points!) expect(y).toBeCloseTo(-0.3307, 3);
	});

	it('lays its marks and curves on the form', () => {
		for (const id of ['cheek-point', 'cheek-back-mark', 'cheek-low-mark'])
			for (const [mark] of both(id))
				expect(Math.abs(form(point(mark))), mark).toBeLessThan(ON_FORM);
		for (const id of ['cheek-edge', 'cheek-level', 'cheek-down', 'cheek-under'])
			for (const [curve] of both(id))
				for (const p of line(curve).points!) expect(Math.abs(form(p)), curve).toBeLessThan(ON_FORM);
	});

	it('lays the outline of the side slice on the form, from this Step on', () => {
		const [old, laid] = [line('side-slice').points!, line('side-slice-on-skin').points!];
		for (const [i, p] of laid.entries()) {
			expect(Math.abs(form(p))).toBeLessThan(ON_FORM);
			expect(p.slice(1)).toEqual(old[i]!.slice(1));
		}
		for (const [i, { slug, show }] of lesson.steps.entries())
			if (i >= lesson.steps.indexOf(bone)) {
				expect(show, slug).toHaveProperty('side-slice-on-skin');
				expect(show, slug).not.toHaveProperty('side-slice');
			}
	});

	it('writes only K on the form', () => {
		const written = ['cheek-point', 'cheek-back-mark', 'cheek-low-mark'].filter(
			(id) => !lesson.points.find((p) => p.id === id)!.unwritten
		);
		expect(written).toEqual(['cheek-point']);
	});

	it('keeps the features where they were on the block head', () => {
		for (const [id, was, tolerance] of [
			['wing', [0.1875, -0.66144, 0.99616], 0.002],
			['brow-tail', [0.65331, -0.04036, 0.78563], 0.002],
			['mouth-end', [0.28377, -0.88192, 0.97881], 1e-4]
		] as const)
			for (const [i, x] of point(id).entries())
				expect(Math.abs(x - was[i]!), id).toBeLessThan(tolerance);
		expect(before(point('mouth-end'))).toBe(form(point('mouth-end')));
	});
});

describe('the cheekbone under a hollow and a full cheek', () => {
	// the lines are lifted 0.006 R off the skin, and the field is a little steeper on the soft cheek
	const ON_FORM = 0.007;
	const cases = CHEEK_ENDS.flatMap((cheeks) =>
		[-1, 0, 1].map((cheekbones) => [cheeks, cheekbones] as const)
	);
	const placesOf = (shape: Partial<Shape>, id: string) => {
		const { lines, points } = resolveHead({ ...NEUTRAL, ...shape }).records;
		const drawn = lines.find((each) => each.id === id);
		return drawn
			? drawnPoints(drawn as SpaceLine & { kind: 'curve' }, 'wrap')
			: [points.find((each) => each.id === id)!.at];
	};

	it.each(cases)(
		'keeps the lower mark and its two lines where the bone puts them: Cheeks %d, Cheekbones %d',
		(cheeks, cheekbones) => {
			const bone = head({ cheekbones }).fieldOf('cheekbone');
			for (const [id] of ['cheek-low-mark', 'cheek-down', 'cheek-under'].flatMap(both)) {
				const places = placesOf({ cheeks, cheekbones }, id);
				expect(places, id).toEqual(placesOf({ cheekbones }, id));
				for (const p of places) expect(Math.abs(bone(p)), id).toBeLessThan(ON_FORM);
			}
		}
	);

	it.each(cases)(
		'lays the lines on the skin on this cheek: Cheeks %d, Cheekbones %d',
		(cheeks, cheekbones) => {
			const [skin, bone] = [head({ cheeks, cheekbones }), head({ cheekbones })].map(({ fieldOf }) =>
				fieldOf('cheekbone')
			);
			for (const [id] of ['cheek-line', 'side-slice-on-skin'].flatMap(both))
				for (const p of placesOf({ cheeks, cheekbones }, id))
					expect(Math.abs(skin!(p)), id).toBeLessThan(ON_FORM);
			for (const id of ['cheek-line', 'nose-rule', 'mouth-rule', 'side-slice-on-skin'])
				expect(
					Math.max(...placesOf({ cheeks, cheekbones }, id).map((p) => Math.abs(bone!(p)))),
					id
				).toBeGreaterThan(0.02);
			for (const id of ['nose-rule', 'mouth-rule'])
				for (const p of placesOf({ cheeks, cheekbones }, id))
					expect(Math.abs(skin!(p)), id).toBeLessThan(ON_FORM);
			// K and the back mark are off the soft cheek
			for (const id of ['cheek-point', 'cheek-back-mark'])
				for (const p of placesOf({ cheeks, cheekbones }, id))
					expect(Math.abs(bone!(p)), id).toBeLessThan(ON_FORM);
		}
	);
});

describe('cheek line', () => {
	const cheek = step('cheek-line');
	const path = line('cheek-line').points!;

	it('runs from the brow line through K to the round jaw line, on the form', () => {
		const start = point('cheek-start');
		expect(start[0]).toBeCloseTo(point('soft-ball-mark')[0], 6);
		expect(distanceToPolyline(start, line('brow-line').points!)).toBeLessThan(0.006);
		expect(distanceToPolyline(start, line('cheek-edge').points!)).toBeLessThan(0.001);
		expect(path[0]).toEqual(start);
		expect(path).toContainEqual(point('cheek-point'));
		expect(distanceToPolyline(path.at(-1)!, line('jaw-curve').points!)).toBeLessThan(1e-6);
		const form = fieldOf(cheek.form);
		for (const [id] of both('cheek-line')) {
			expect(line(id).kind).toBe('curve');
			expect(line(id).family).toBeUndefined();
			for (const p of line(id).points!) expect(Math.abs(form(p))).toBeLessThan(0.006);
		}
	});

	it('goes in to its end from the mark of the chin cut, a quarter of the way to the jaw corner', () => {
		const [chin, corner] = line('chin-side-parts').points!;
		const mark = point('cheek-jaw-mark');
		expect(close(mark, mix(chin!, corner!, 1 / 4))).toBe(true);
		const inwards = line('cheek-jaw-in');
		expect(inwards.points).toEqual([mark, path.at(-1)]);
		expect(inwards.family).toBeUndefined();
		expect(Math.hypot(...ends(inwards))).toBeCloseTo(0.09, 2);
		for (const id of ['chin-side-parts', 'jaw-curve', 'cheek-edge'])
			expect(cheek.show).toHaveProperty(id);
	});

	it('bends smoothly, with no corner at K', () => {
		for (const [i, p] of path.slice(1, -1).entries())
			expect(degrees(sub(p, path[i]!), sub(path[i + 2]!, p))).toBeLessThan(12);
	});

	it('changes no form', () => {
		expect(cheek.form).toBe(step('cheekbone').form);
	});
});
