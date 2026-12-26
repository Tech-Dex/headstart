import { expect, describe, it } from 'vitest';
import { normal, surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { drawnPoints, type Vec3 } from '#lib/guides/lesson.ts';
import {
	fieldOf,
	lesson,
	line,
	point,
	step,
	sub,
	mix,
	ends,
	distanceToPolyline,
	tickHeight,
	close,
	both
} from '#lib/guides/head/spec-helpers.ts';

describe('jaw and chin', () => {
	const chinStep = step('chin-point');
	const near = step('jaw-near-side');
	const far = step('jaw-far-side');
	const jaw = fieldOf('jaw');
	const close = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b)) < 1e-6;
	const touch = (id: string, at: Vec3) => line(id).points!.some((p) => close(p, at));

	it('puts the chin where the line down from F meets the line forward from the chin level', () => {
		const chin = point('chin-point');
		expect(chin[1]).toBeCloseTo(tickHeight('tick-chin'), 6);
		for (const [id, family, start] of [
			['face-drop', 'up-down', point('face-point')],
			['chin-forward', 'front-back', line('up-down-drop').points![1]!]
		] as const) {
			expect(line(id).family).toBe(family);
			expect(touch(id, start) && touch(id, chin)).toBe(true);
			expect(chinStep.show).toHaveProperty(id);
		}
	});

	it('puts J below S and in to three quarters, with a why', () => {
		const [x, y, z] = point('jaw-corner');
		expect([x, z]).toEqual([0.5625, 0]);
		expect(y).toBeCloseTo(-0.992, 3);
		expect(point('far-jaw-corner')).toEqual([-x, y, z]);
		expect(touch('jaw-drop', point('slice-centre'))).toBe(true);
		expect(line('jaw-drop')).toMatchObject({ family: 'up-down', parts: 3 });
		expect(line('jaw-in')).toMatchObject({ family: 'left-right', parts: 4 });
		for (const id of ['jaw-corner', 'far-jaw-corner'])
			expect(lesson.points.find((p) => p.id === id)!.why.length).toBeGreaterThan(20);
	});

	it('gives the chin a quarter of R on each side, marked on its source and carried by straight lines', () => {
		for (const id of ['quarter', 'quarter-at-f', 'chin-half']) {
			expect(line(id)).toMatchObject({ family: 'left-right', tag: '¼ R' });
			expect(Math.hypot(...ends(line(id)))).toBeCloseTo(0.25, 6);
			expect(chinStep.show[id]).toBe('bold');
		}
		expect(line('quarter-forward').family).toBe('front-back');
		expect(line('quarter-down').family).toBe('up-down');
		expect(touch('quarter-down', line('chin-half').points![1]!)).toBe(true);
	});

	it('draws the near side first and both sides in the Step after', () => {
		expect([...near.nearOnly].sort()).toEqual([
			'chin-end',
			'far-chin-end',
			'far-jaw-corner',
			'far-jaw-line',
			'jaw-corner',
			'jaw-line'
		]);
		expect(far.nearOnly).toEqual([]);
	});

	it('copies J across to J′ on a straight line of the left-right family in both chord displays', () => {
		const chord = line('jaw-corners');
		if (chord.kind === 'paper') throw new Error('expected a line in head space');
		expect(chord).toMatchObject({ kind: 'straight', family: 'left-right', halves: true });
		for (const chords of ['wrap', 'straight'] as const)
			expect(drawnPoints(chord, chords)).toEqual([point('far-jaw-corner'), point('jaw-corner')]);
		expect(far.drawIn[0]).toBe('jaw-corners');
	});

	it('lays the jaw line on the form, from the slice through J to the end of the chin', () => {
		for (const [id, side] of [
			['jaw-line', 1],
			['far-jaw-line', -1]
		] as const) {
			const points = line(id).points!;
			expect(points[0]).toEqual([expect.closeTo(side * 0.75, 6), expect.closeTo(-0.661, 3), 0]);
			expect(touch(id, [side * 0.5625, point('jaw-corner')[1], 0])).toBe(true);
			expect(points.at(-1)![0]).toBe(side * 0.25);
			for (const p of points) expect(Math.abs(jaw(p))).toBeLessThan(0.002);
		}
	});
});

describe('chin shape', () => {
	const [block, round] = [fieldOf('jaw'), fieldOf('jaw-shape')];

	it('cuts each corner of the chin from the middle of its half to a quarter of the jaw line', () => {
		for (const [id, side] of both('chin-cut')) {
			const far = side === 1 ? '' : 'far-';
			const [front, jaw] = [line(`${far}chin-half-parts`), line(`${far}chin-side-parts`)];
			expect([front.parts, jaw.parts]).toEqual([2, 4]);
			expect(close(front.points![0]!, point('chin-point'))).toBe(true);
			expect(front.points![1]).toEqual(jaw.points![0]);
			expect(jaw.points![1]).toEqual(point(`${far}jaw-corner`));
			const [from, to] = line(id).points!;
			expect(close(from!, mix(front.points![0]!, front.points![1]!, 1 / 2))).toBe(true);
			expect(close(to!, mix(jaw.points![0]!, jaw.points![1]!, 1 / 4))).toBe(true);
			for (const t of [0.25, 0.5, 0.75]) {
				const gap = round(mix(from!, to!, t));
				expect(gap).toBeGreaterThan(0);
				expect(gap).toBeLessThan(0.05);
			}
			expect(Math.abs(round(point(`${far}jaw-corner`)))).toBeLessThan(0.005);
		}
	});

	it('takes the hard corners off and keeps the height and the front of the block', () => {
		for (const id of ['chin-point', 'jaw-corner', 'far-jaw-corner'])
			expect(Math.abs(block(point(id)))).toBeLessThan(0.002);
		expect(round(point('chin-point'))).toBeGreaterThan(0.03);
		expect(round([0.24, -1.31, 0.99])).toBeGreaterThan(0.05);
		expect(surfaceDistance(round, [0, -1.15, 0.8], [0, -1, 0])).toBeCloseTo(0.173, 2);
		expect(surfaceDistance(round, [0, -1.15, 0.8], [0, 0, 1])).toBeCloseTo(0.2, 2);
	});

	it('leaves the corners out once the learner has rubbed them out', () => {
		const block = ['jaw-line', 'far-jaw-line', 'chin-edge'];
		for (const id of block) expect(step('chin-shape').show[id]).toBe('faint');
		const after = lesson.steps.slice(lesson.steps.indexOf(step('chin-shape')) + 1);
		for (const { show } of after) for (const id of block) expect(show[id]).toBeUndefined();
	});

	it('bends the jaw line softly from the jaw corner to the middle of the chin', () => {
		const points = line('jaw-curve').points!;
		const from = points.findIndex((p) => close(p, point('jaw-corner'), 0.02));
		expect(from).toBeGreaterThan(0);
		const ways = points
			.slice(from + 1)
			.map((p, i, all) => (i ? p.map((v, k) => v - all[i - 1]![k]!) : [0, 0, 0]))
			.filter((way) => Math.hypot(...way) > 1e-4)
			.map((way) => way.map((v) => v / Math.hypot(...way)));
		for (let i = 1; i < ways.length; i++)
			expect(ways[i]!.reduce((sum, v, k) => sum + v * ways[i - 1]![k]!, 0)).toBeGreaterThan(0.9);
	});

	it('rolls down the middle of the face, round the chin and back under it towards the ball', () => {
		const roll = line('chin-roll').points!;
		for (const p of roll) {
			expect(p[0]).toBeCloseTo(0, 6);
			expect(Math.abs(round(p))).toBeLessThan(0.01);
		}
		expect(roll[0]![2]).toBeCloseTo(1, 2);
		expect(Math.min(...roll.map((p) => p[1]))).toBeCloseTo(point('chin-point')[1], 2);
		const [, y, z] = roll.at(-1)!;
		expect(z).toBeCloseTo(0, 6);
		expect(Math.abs(y - point('jaw-corner')[1])).toBeLessThan(0.07);
	});

	it('leaves the block as it is from the mouth up, where the face rules end', () => {
		for (const y of [-0.2, -0.661, -0.8819])
			for (let a = 0; a <= 180; a += 10) {
				const way: Vec3 = [Math.cos((a * Math.PI) / 180), 0, Math.sin((a * Math.PI) / 180)];
				const [was, is] = [block, round].map((form) => surfaceDistance(form, [0, y, 0], way));
				expect(is).toBeCloseTo(was!, 3);
			}
	});

	it('draws one curve on each side that meet at the middle of the chin, on the form', () => {
		for (const [id, side] of both('jaw-curve')) {
			const points = line(id).points!;
			expect(points[0]).toEqual([expect.closeTo(side * 0.75, 6), expect.closeTo(-0.661, 3), 0]);
			expect(points.at(-1)![0]).toBeCloseTo(0, 6);
			expect(Math.abs(points.at(-1)![1] - point('chin-point')[1])).toBeLessThan(0.025);
			expect(points.at(-1)![2]).toBeGreaterThan(0.9);
			for (const p of points) {
				expect(Math.abs(round(p))).toBeLessThan(0.01);
				// from the front almost nothing of the form shows below the line
				if (p[1] < point('jaw-corner')[1])
					for (let z = -0.2; z <= 1; z += 0.05)
						expect(round([p[0] * 1.02, p[1] - 0.03, z])).toBeGreaterThan(0);
			}
		}
	});
});

describe('side of the jaw', () => {
	const [side, turn] = [step('jaw-side'), step('jaw-turn')];
	const block = fieldOf('jaw');
	const ON_FORM = 0.006;
	const DEGREES = 2;
	const straight = (id: string) => line(id).points!;
	// how far the skin has turned from straight ahead
	const turned = (p: Vec3) => {
		const [, , z] = normal(block, p);
		return (Math.acos(z) * 180) / Math.PI;
	};
	const along = (id: string) => {
		const [from, to] = straight(id).slice(-2);
		return [0.1, 0.5, 0.9].map((t) => mix(from!, to!, t));
	};

	it('rules the first line from the front end of the front-back line through S to the end of the chin', () => {
		const [from, to] = straight('jaw-side-line');
		expect(close(from!, line('slice-front-back').points![1]!, ON_FORM)).toBe(true);
		expect(close(to!, line('chin-side-parts').points![0]!, ON_FORM)).toBe(true);
	});

	it('finds the second mark straight out from S through the middle of the chord to the bottom of the slice', () => {
		const chord = line('jaw-turn-chord');
		expect(chord).toMatchObject({ facing: true, halves: true });
		expect(chord.points).toEqual([
			line('slice-front-back').points![1],
			line('slice-up-down').points![0]
		]);
		const [s, mark] = straight('jaw-turn-out');
		expect(s).toEqual(point('slice-centre'));
		expect(
			distanceToPolyline(mix(chord.points![0]!, chord.points![1]!, 0.5), [s!, mark!])
		).toBeLessThan(1e-9);
		// the flat side of the block ends just past the edge of the slice, at 0.6614 from S
		const past = Math.hypot(...sub(mark!, s!)) - 0.6614;
		expect(past).toBeGreaterThan(0);
		expect(past).toBeLessThan(0.07);
		const [from, to] = straight('jaw-turn-line');
		expect(close(from!, mark!, ON_FORM)).toBe(true);
		expect(close(to!, line('chin-side-parts').points![0]!, ON_FORM)).toBe(true);
	});

	it('lays the lines on the form, where the skin has turned halfway, halfway again and almost to the side', () => {
		for (const [id, degrees] of [
			['jaw-side-line', 46],
			['jaw-turn-line', 68],
			['jaw-low-line', 84]
		] as const)
			for (const p of along(id)) {
				expect(Math.abs(block(p)), id).toBeLessThan(ON_FORM);
				expect(Math.abs(turned(p) - degrees), id).toBeLessThan(DEGREES);
			}
		// just inside the jaw line, on the side of the face
		const low = mix(point('jaw-corner'), straight('jaw-side-line')[1]!, 0.5);
		expect(Math.abs(turned([low[0], low[1] + 0.03, low[2]]) - 85)).toBeLessThan(DEGREES);
		for (const id of ['jaw-side-line', 'jaw-turn-line', 'jaw-low-line'])
			for (const [name] of both(id)) {
				expect(line(name).kind).toBe('straight');
				expect(line(name).family).toBeUndefined();
			}
	});

	it('leaves a quarter of the lower front edge below the moved line', () => {
		const [s, mark] = straight('jaw-low-out');
		const [, y, z] = sub(mark!, s!);
		expect((Math.atan2(-y, z) * 180) / Math.PI).toBeCloseTo(67.5, 6);
		expect(close(straight('jaw-low-line')[0]!, mark!, ON_FORM)).toBe(true);
	});

	it('slides the line and its tone from halfway down to that place, on the form', () => {
		for (const [name] of both('jaw-low-line')) {
			const { slide, points } = line(name);
			expect(slide![0]!.points).toEqual(line(name.replace('low', 'turn')).points);
			expect(slide!.at(-1)!.points).toEqual(points);
			for (const place of slide!)
				expect(Math.abs(block(mix(place.points[0]!, place.points[1]!, 0.5)))).toBeLessThan(ON_FORM);
		}
		for (const [name] of both('jaw-turn-tone')) {
			const { slide, points, band } = line(name);
			expect(slide!.at(-1)).toEqual({ points, band });
			for (const place of slide!) expect(place.band).toHaveLength(points!.length);
		}
		expect(turn.drawIn.at(-1)).toEqual([
			'jaw-low-line',
			'far-jaw-low-line',
			'jaw-turn-tone',
			'far-jaw-turn-tone'
		]);
	});

	it('tints the side once below the first line and once more below the moved one, on the form', () => {
		for (const [id, from] of [
			['jaw-side-tone', 'jaw-side-line'],
			['jaw-turn-tone', 'jaw-low-line']
		] as const) {
			const { points, band } = line(id) as { points: readonly Vec3[]; band: readonly Vec3[] };
			expect(points.some((p) => close(p, straight(from)[0]!, 0.01))).toBe(true);
			expect(close(band.at(-1)!, point('jaw-corner'), 0.01)).toBe(true);
			for (const [i, p] of points.entries())
				for (const t of [0, 0.5, 1])
					expect(Math.abs(block(mix(p, band[i]!, t))), id).toBeLessThan(0.012);
		}
		expect(side.show).toHaveProperty('jaw-side-tone');
		expect(side.show).not.toHaveProperty('jaw-turn-tone');
		for (const id of ['jaw-side-tone', 'jaw-turn-tone']) expect(turn.show).toHaveProperty(id);
	});

	it('changes no form and is gone when the chin gets round', () => {
		for (const { form } of [side, turn]) expect(form).toBe(step('jaw-far-side').form);
		for (const id of [
			'jaw-side-line',
			'jaw-turn-line',
			'jaw-low-line',
			'jaw-side-tone',
			'jaw-turn-tone'
		])
			expect(step('chin-shape').show).not.toHaveProperty(id);
	});
});
