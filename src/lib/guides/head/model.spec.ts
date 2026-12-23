import { describe, expect, it } from 'vitest';
import { BALLS, project } from '#lib/guides/head/projection.ts';
import { fieldOf, normal, surfaceDistance } from '#lib/guides/head/field.ts';
import { highlightOf } from '#lib/guides/highlight.ts';
import { mesh } from '#lib/guides/head/mesher.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { boxReady, drawnPoints, type Line, type Vec3 } from '#lib/guides/lesson.ts';

const { lessons } = resolveHead();
const lessonOf = (id: string) => lessons.find((l) => l.id === id)!;
const lesson = lessonOf('construction');
const line = (id: string) => lesson.lines.find((l) => l.id === id)!;
const point = (id: string) => lesson.points.find((p) => p.id === id)!.at;
const step = (slug: string) => lesson.steps.find((s) => s.slug === slug)!;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const degrees = (u: Vec3, v: Vec3) =>
	(Math.acos(Math.min(1, Math.abs(dot(u, v)) / Math.hypot(...u) / Math.hypot(...v))) * 180) /
	Math.PI;
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
	a[0] + t * (b[0] - a[0]),
	a[1] + t * (b[1] - a[1]),
	a[2] + t * (b[2] - a[2])
];
const ends = (l: Line): Vec3 => sub(l.points!.at(-1)!, l.points![0]!);

function distanceToPolyline(p: Vec3, points: readonly Vec3[]) {
	return Math.min(
		...points.slice(1).map((b, i) => {
			const a = points[i]!;
			const ab = sub(b, a);
			const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)));
			return Math.hypot(...sub(p, [a[0] + t * ab[0], a[1] + t * ab[1], a[2] + t * ab[2]]));
		})
	);
}

describe('head model', () => {
	it('draws the ear-to-ear axis straight in both chord displays', () => {
		const axis = line('ear-to-ear-axis');
		if (axis.kind === 'paper') throw new Error('expected a line in head space');
		for (const chords of ['wrap', 'straight'] as const)
			expect(drawnPoints(axis, chords)).toEqual([
				[-1.15, 0, 0],
				[1.15, 0, 0]
			]);
	});

	it('opens the construction lesson the way a beginner draws on paper', () => {
		expect(lesson.id).toBe('construction');
		expect(lesson.steps.map((s) => s.slug)).toEqual([
			'circle',
			'centre-cross',
			'face-point',
			'radius-to-f',
			'brow-line',
			'ear-to-ear-axis',
			'centre-line',
			'slice-centre',
			'side-slices',
			'levels',
			'jaw-near-side',
			'jaw-far-side',
			'jaw-side',
			'jaw-turn',
			'chin-shape',
			'chin-under',
			'soft-side',
			'cheekbone',
			'cheek-line',
			'face-rules',
			'corner-line',
			'eyeballs',
			'eye-heights',
			'eye-hollows',
			'eyelids',
			'lid-thickness',
			'brows',
			'nose',
			'nose-shape',
			'mouth-width',
			'mouth-depth',
			'mouth',
			'ears',
			'ear-inside',
			'outline'
		]);
	});

	it('starts flat: no form at Step 1, the bare ball from Step 2, no sides from Step 9, jaw and chin from Step 11, soft sides from Step 17, the cheekbone from Step 18, then one feature per Step', () => {
		expect(lesson.steps.map((s) => s.form)).toEqual([
			'none',
			'ball',
			'ball',
			'ball',
			'ball',
			'ball',
			'ball',
			'ball',
			'sliced',
			'sliced',
			'jaw',
			'jaw',
			'jaw',
			'jaw',
			'jaw-shape',
			'jaw-shape',
			'soft-side',
			'cheekbone',
			'cheekbone',
			'cheekbone',
			'cheekbone',
			'cheekbone',
			'cheekbone',
			'eyes',
			'eyes',
			'lids',
			'brows',
			'nose',
			'nose-shape',
			'nose-shape',
			'mouth-bend',
			'mouth',
			'ears',
			'ears-inside',
			'ears-inside'
		]);
		expect(step('circle').show).toEqual({ circle: 'bold' });
	});

	it('keeps the circle and the centre cross as paper lines with no points in head space', () => {
		for (const id of ['circle', 'cross-upright', 'cross-level']) {
			expect(line(id).kind).toBe('paper');
			expect(line(id).points).toBeUndefined();
		}
	});

	it('lets only the opening construction show before the middle plane', () => {
		expect([...lesson.middle!.allowedBefore].sort()).toEqual(
			[
				'circle',
				'cross-upright',
				'cross-level',
				'face-point',
				'radius-to-f',
				'brow-ends',
				'brow-major',
				'brow-minor',
				'brow-line',
				'brow-plane',
				'chord',
				'chord-middle',
				'ear-to-ear-axis',
				'ear-point',
				'far-ear-point'
			].sort()
		);
	});

	it('gives the radius to F as 1 R and names its drawn reference', () => {
		const radius = step('radius-to-f');
		expect(radius.caption).toContain('1 R');
		expect(radius.numbers).toMatchObject([
			{ id: 'radius', source: 'measured', ref: 'radius-to-f' }
		]);
	});

	it('starts the brow line with its end dots and axes, then draws the ellipse', () => {
		expect(step('brow-line').drawIn).toEqual([
			'brow-ends',
			'brow-major',
			'brow-minor',
			'brow-line'
		]);
	});

	it('puts the chord in the front-back family', () => {
		const chord = line('chord');
		expect(chord.kind === 'straight' && chord.family).toBe('front-back');
	});

	it('marks the chord as parallel to the radius to F', () => {
		const chord = line('chord');
		expect(chord.markParallel).toBe(true);
		const family = lesson.families.find((f) => f.id === chord.family);
		expect(family?.reference).toBe('radius-to-f');
		expect(step('ear-to-ear-axis').show).toHaveProperty('radius-to-f');
	});

	it('finds the ear-to-ear axis through M within 0.5°', () => {
		expect(degrees(point('chord-middle'), ends(line('ear-to-ear-axis')))).toBeLessThan(0.5);
	});

	it('puts E and E′ on the brow line', () => {
		for (const id of ['ear-point', 'far-ear-point'])
			expect(distanceToPolyline(point(id), line('brow-line').points!)).toBeLessThan(1e-6);
	});

	it('finds the centre line with a ruler: square line, dots, axes, ellipse, then the up-down lines', () => {
		expect(step('centre-line').drawIn).toEqual([
			'square-line',
			'centre-ends',
			'centre-major',
			'centre-minor',
			'centre-line',
			'up-down-tangent',
			'up-down-axis'
		]);
		for (const id of ['square-line', 'centre-ends']) expect(line(id).kind).toBe('paper');
	});

	it('says the square line is exact in the flat view and what a lens does', () => {
		expect(step('centre-line').caption).toMatch(/exact in the flat view.*with a lens/);
	});

	it('warns that proportions differ on every Step that sets a proportion of the head', () => {
		expect(lesson.steps.filter((s) => s.proportionNote).map((s) => s.slug)).toEqual([
			'slice-centre',
			'levels',
			'jaw-near-side',
			'jaw-far-side',
			'jaw-side',
			'jaw-turn',
			'chin-shape',
			'chin-under',
			'soft-side',
			'cheekbone',
			'cheek-line',
			'face-rules',
			'corner-line',
			'eyeballs',
			'eye-heights',
			'eye-hollows',
			'eyelids',
			'lid-thickness',
			'brows',
			'nose',
			'nose-shape',
			'mouth-width',
			'mouth-depth',
			'mouth',
			'ears',
			'ear-inside',
			'outline'
		]);
	});

	it('carries a lens note on the brow line, chord and centre line Steps only', () => {
		expect(lesson.steps.filter((s) => s.lensNote).map((s) => s.slug)).toEqual([
			'brow-line',
			'ear-to-ear-axis',
			'centre-line'
		]);
	});

	it('says the chord method is exact in the flat view and close with a mild lens', () => {
		expect(step('ear-to-ear-axis').caption).toMatch(
			/exact in the flat view.*close with a mild lens/
		);
	});

	it('shows the finished construction in the Free view', () => {
		const { free } = resolveHead();
		expect(free.lines.map((l) => l.id)).toContain('up-down-axis');
		for (const { id } of lesson.lines.filter((l) => /-(ends|major|minor)$/.test(l.id)))
			expect(free.show).not.toHaveProperty(id);
		expect(Object.values(free.show)).not.toContain('bold');
	});
});

describe('side slices', () => {
	const longAxis = step('slice-centre');
	const slices = step('side-slices');

	it('puts S and S′ three quarters of the way to E and E′', () => {
		expect(point('slice-centre')).toEqual([0.75, 0, 0]);
		expect(point('far-slice-centre')).toEqual([-0.75, 0, 0]);
		expect(longAxis.caption).toContain('0.75 R');
		expect(line('ear-quarters')).toMatchObject({ parts: 4, facing: true });
	});

	it('gives the size of the slice with R and h each in three parts', () => {
		expect(longAxis.caption).toContain('0.66 R');
		for (const id of ['radius-thirds', 'h'])
			expect(line(id)).toMatchObject({ kind: 'paper', parts: 3 });
	});

	it('draws the axes of the ellipse before the ellipse', () => {
		const drawn = [...longAxis.drawIn, ...slices.drawIn];
		const order = (id: string) => drawn.findIndex((item) => [item].flat().includes(id));
		expect(slices.drawIn).toContainEqual(['side-slice', 'far-side-slice']);
		const expected = [
			'ear-quarters',
			'radius-thirds',
			'carry-r',
			'slice-major',
			'h',
			'carry-h',
			'slice-minor',
			'side-slice'
		];
		expect(expected.map(order)).toEqual(expected.map(order).toSorted((a, b) => a - b));
		expect(order('ear-quarters')).toBe(0);
		expect(slices.show).toHaveProperty('slice-major');
	});

	it('draws both slices on the ball, with their straight axes from edge to edge', () => {
		for (const id of ['side-slice', 'far-side-slice']) {
			const slice = line(id);
			expect(slice.kind).toBe('curve');
			for (const p of slice.points!) expect(Math.hypot(...p)).toBeCloseTo(1, 6);
		}
		for (const [id, on, family] of [
			['slice-up-down', 'side-slice', 'up-down'],
			['slice-front-back', 'side-slice', 'front-back'],
			['far-slice-up-down', 'far-side-slice', 'up-down'],
			['far-slice-front-back', 'far-side-slice', 'front-back']
		] as const) {
			expect(line(id).family).toBe(family);
			for (const end of line(id).points!)
				expect(distanceToPolyline(end, line(on).points!)).toBeLessThan(1e-3);
		}
	});
});

describe('levels', () => {
	const levels = step('levels');
	const tick = (id: string) => lesson.points.find((p) => p.id === id)!;
	const TICKS = ['tick-top', 'tick-hairline', 'tick-brow', 'tick-nose', 'tick-chin'];

	it('runs the proportion line from the top of the ball to the chin, parallel to the up-down axis', () => {
		const rule = line('proportion-line');
		expect(rule).toMatchObject({ kind: 'straight', family: 'up-down', beside: true });
		const heights = rule.points!.map(([, y]) => y).sort((a, b) => a - b);
		expect(heights[0]).toBeCloseTo(-1.323, 3);
		expect(heights[1]).toBe(1);
	});

	it('puts a tick on it at the height of each level', () => {
		for (const [id, ring] of [
			['tick-hairline', 'hairline'],
			['tick-brow', 'brow-line'],
			['tick-nose', 'nose-level'],
			['tick-chin', 'chin-level']
		] as const) {
			expect(line(ring).kind).toBe('curve');
			for (const [, y] of line(ring).points!) expect(y).toBeCloseTo(tick(id).at[1], 6);
		}
		for (const id of TICKS)
			expect(distanceToPolyline(tick(id).at, line('proportion-line').points!)).toBeLessThan(1e-6);
	});

	it('takes the hairline and the nose base through the ends of both slices', () => {
		for (const [ring, end] of [
			['hairline', 1],
			['nose-level', 0]
		] as const)
			for (const id of ['slice-up-down', 'far-slice-up-down'])
				expect(distanceToPolyline(line(id).points![end]!, line(ring).points!)).toBeLessThan(1e-3);
	});

	it('makes the three gaps of the face equal and says how long they are', () => {
		const length = (id: string) => Math.hypot(...ends(line(id)));
		for (const id of ['gap-brow', 'gap-nose', 'gap-chin']) expect(length(id)).toBeCloseTo(0.661, 3);
		expect(length('gap-hairline')).toBeCloseTo(0.339, 3);
		expect(line('gap-hairline').tag).toBe('0.34 R');
		expect(line('gap-nose').tag).toBe('0.66 R');
		expect(levels.caption).toContain('0.66 R');
	});

	it('carries the up-down axis on down to the middle of the chin ring', () => {
		const [from, to] = line('up-down-drop').points!;
		expect(from).toEqual(line('up-down-axis').points![0]);
		expect(to![1]).toBeCloseTo(tick('tick-chin').at[1], 6);
		expect(levels.show).toHaveProperty('up-down-drop');
	});

	it('lights the level of a tick and the gap above it', () => {
		const lit = (id: string) => [...highlightOf(levels, id)!.lit].sort();
		expect(lit('tick-top')).toEqual(['proportion-line', 'tick-top']);
		expect(lit('tick-hairline')).toEqual(['gap-hairline', 'hairline', 'tick-hairline']);
		expect(lit('tick-brow')).toEqual(['brow-line', 'gap-brow', 'tick-brow']);
		expect(lit('tick-nose')).toEqual(['gap-nose', 'nose-level', 'tick-nose']);
		expect(lit('tick-chin')).toEqual(['chin-level', 'gap-chin', 'tick-chin']);
	});

	it('draws the axes of each ring before the ring', () => {
		for (const [name, ring] of [
			['hairline', 'hairline'],
			['nose', 'nose-level'],
			['chin', 'chin-level']
		])
			expect(levels.drawIn.flat().join(' ')).toContain(`${name}-major ${name}-minor ${ring}`);
	});
});

describe('jaw and chin', () => {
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
			expect(near.show).toHaveProperty(id);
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
			expect(near.show[id]).toBe('bold');
		}
		expect(line('quarter-forward').family).toBe('front-back');
		expect(line('quarter-down').family).toBe('up-down');
		expect(touch('quarter-down', line('chin-half').points![1]!)).toBe(true);
	});

	it('draws the near side in Step 11 and both sides in Step 12', () => {
		expect([...near.nearOnly].sort()).toEqual([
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

describe('soft side', () => {
	const soft = step('soft-side');
	const form = fieldOf(soft.form);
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

	it('follows the edge on the ball from the front over the top to the back, square to the ear-to-ear axis', () => {
		for (const [id, side] of both('soft-ball-ring')) {
			const ring = line(id);
			expect(ring.kind).toBe('curve');
			const mark = point(side === 1 ? 'soft-ball-mark' : 'far-soft-ball-mark');
			expect(distanceToPolyline(mark, ring.points!)).toBeLessThan(ON_FORM);
			for (const [x] of ring.points!) expect(x).toBeCloseTo(mark[0], 6);
			// both ends are under the brow line, where the soft edge starts to get narrower
			const [front, back] = [ring.points![0]!, ring.points!.at(-1)!];
			expect(front[2]).toBeGreaterThan(0.6);
			expect(back[2]).toBeLessThan(-0.6);
			for (const [, y] of [front, back]) {
				expect(y).toBeLessThan(-0.4);
				expect(y).toBeGreaterThan(-0.46);
			}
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

	it('keeps the hard edge up to Step 16 and softens it in every Step after', () => {
		const from = lesson.steps.indexOf(soft);
		for (const [i, { slug, form }] of lesson.steps.entries())
			if (i >= 8) {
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

const tickHeight = (id: string) => point(id)[1];

describe('face rules', () => {
	const rules = step('face-rules');
	const face = fieldOf(rules.form);
	const record = (id: string) => lesson.points.find((p) => p.id === id)!;

	it('draws the eye, nose and mouth rules as left-right chords that can wrap round the face', () => {
		for (const [id, y] of [
			['eye-rule', -0.161],
			['nose-rule', -0.661],
			['mouth-rule', -0.882]
		] as const) {
			const rule = line(id);
			expect(rule).toMatchObject({ kind: 'straight', family: 'left-right' });
			expect(rule.points![0]![1]).toBeCloseTo(y, 3);
			for (const p of rule.wrap!) expect(Math.abs(face(p))).toBeLessThan(0.005);
			for (const [a, b] of [
				[rule.wrap![0]!, rule.points![0]!],
				[rule.wrap!.at(-1)!, rule.points![1]!]
			] as const)
				expect(Math.hypot(...sub(a, b))).toBeLessThan(0.005);
		}
	});

	it('ends the rules on lines that are already drawn', () => {
		for (const [rule, on] of [
			['eye-rule', 'slice-up-down'],
			['nose-rule', 'jaw-curve'],
			['mouth-rule', 'jaw-curve']
		] as const) {
			expect(distanceToPolyline(line(rule).points![1]!, line(on).points!)).toBeLessThan(0.002);
			expect(rules.show).toHaveProperty(on);
		}
	});

	it.each([
		['eye-inner', 'eye-rule', 25],
		['eye-pupil', 'eye-rule', 50],
		['eye-outer', 'eye-rule', 75],
		['nose-wing', 'nose-rule', 25],
		['mouth-corner', 'mouth-rule', 45]
	])('puts the %s dots on the %s at %i% out, on both sides', (id, ruleId, percent) => {
		const half = line(ruleId).points![1]![0];
		for (const [name, side] of [
			[id, 1],
			[`far-${id}`, -1]
		] as const) {
			const dot = record(name);
			expect(dot.at[0] / half).toBeCloseTo((side * percent) / 100, 6);
			expect(dot.label).toBe(`${percent}%`);
			expect(dot.wrap!.slice(0, 2)).toEqual(dot.at.slice(0, 2));
			expect(distanceToPolyline(dot.wrap!, line(ruleId).wrap!)).toBeLessThan(0.006);
			expect(rules.show[name]).toBe('bold');
		}
		expect(rules.caption).toContain(`${percent}%`);
		expect(rules.numbers.find((n) => n.id === id)?.ref).toBe(ruleId.replace('rule', 'half'));
	});

	it('draws the straight measure and carries each dot forward to the curve', () => {
		for (const id of ['eye-inner', 'eye-pupil', 'eye-outer', 'nose-wing', 'mouth-corner']) {
			const forward = line(`${id}-forward`);
			expect(forward).toMatchObject({ family: 'front-back', facing: true });
			expect(forward.points).toEqual([record(id).at, record(id).wrap]);
			expect(rules.show[forward.id]).toBe('bold');
		}
		for (const rule of ['eye', 'nose', 'mouth']) {
			expect(line(`${rule}-half`).points![1]).toEqual(line(`${rule}-rule`).points![1]);
			expect(rules.show[`${rule}-half`]).toBe('bold');
		}
	});

	it('keeps the bar of every tick in the Steps after the levels and in the Free view', () => {
		for (const { show } of [step('jaw-near-side'), step('jaw-far-side'), rules, resolveHead().free])
			for (const name of ['hairline', 'brow', 'nose', 'chin']) {
				expect(show).toHaveProperty(`tick-${name}`);
				expect(show).toHaveProperty(`gap-${name}`);
			}
	});

	it('shows how the eye and mouth heights are found', () => {
		const length = (id: string) => Math.hypot(...ends(line(id)));
		expect(length('half-upper')).toBeCloseTo(length('half-lower'), 6);
		expect(tickHeight('tick-eyes')).toBeCloseTo(line('eye-rule').points![0]![1], 6);
		const bar = line('half-upper').points![0]!;
		expect(record('tick-eyes').tickFrom).toBeLessThan(bar[0]);
		expect(tickHeight('tick-eyes')).toBeCloseTo(bar[1], 6);
		expect(line('nose-to-chin').parts).toBe(3);
		const [upper, lower] = [line('head-upper'), line('head-lower')];
		for (const half of [upper, lower]) {
			expect(half).toMatchObject({ family: 'up-down', tag: '½' });
			expect(half).not.toHaveProperty('parts');
			expect(rules.show[half.id]).toBe('bold');
		}
		expect(length('head-upper')).toBeCloseTo(length('half-upper'), 6);
		expect(length('head-lower')).toBeCloseTo(length('half-lower'), 6);
		expect(upper.points![0]).toEqual(line('eye-half').points![0]);
		expect(lower.points![1]).toEqual(line('eye-half').points![0]);
	});
});

const close = (a: Vec3, b: Vec3, reach = 1e-6) => Math.hypot(...sub(a, b)) < reach;
const both = (id: string) => [[id, 1] as const, [`far-${id}`, -1] as const];

describe('eyeballs', () => {
	const corners = step('corner-line');
	const eyeballs = step('eyeballs');

	it('finds the depth of the eyes from R and rules one straight line through all four corners', () => {
		expect(line('eye-quarters')).toMatchObject({ family: 'front-back', parts: 4 });
		expect(line('eye-quarters').points).toEqual(line('radius-to-f').points);
		expect(line('eye-drop')).toMatchObject({ family: 'up-down' });
		expect(line('eye-drop').points![0]).toEqual([0, 0, 0.75]);
		const chord = line('eye-chord');
		expect(chord).toMatchObject({ kind: 'straight', family: 'left-right', parts: 3 });
		expect(distanceToPolyline(line('eye-drop').points![1]!, chord.points!)).toBeLessThan(1e-6);
	});

	it('carries the 25, 50 and 75% of the eye rule onto the corner line, along lines that are drawn', () => {
		for (const [mark, dot, label, x] of [
			['inner-mark-back', 'eye-inner', '25%', 0.1875],
			['middle-mark-back', 'eye-pupil', '50%', 0.375],
			['outer-mark-back', 'eye-outer', '75%', 0.5625]
		] as const)
			for (const [id, side] of both(mark)) {
				const record = lesson.points.find((p) => p.id === id)!;
				expect(record.label).toBe(label);
				expect(record.at[0]).toBeCloseTo(side * x, 6);
				expect(distanceToPolyline(record.at, line('eye-chord').points!)).toBeLessThan(1e-6);
				if (side === 1)
					expect(distanceToPolyline(record.at, line(`${dot}-forward`).points!)).toBeLessThan(1e-6);
				expect(corners.show[id]).toBe('bold');
				for (const shown of [dot, `far-${dot}`]) expect(corners.show[shown]).toBe('faint');
				for (const shown of [`${dot}-forward`, 'eye-half', 'eye-rule'])
					expect(corners.show[shown]).toBe('normal');
			}
		for (const id of ['nose-rule', 'nose-half', 'nose-wing', 'far-nose-wing'])
			expect(corners.show[id]).toBe('normal');
	});

	it('takes the size of the ball from R before it draws the ball', () => {
		const order = eyeballs.drawIn.flat();
		const steps = ['ball-rule', 'ball-parts', 'carry-ball', 'eyeball'];
		expect(order.filter((id) => steps.includes(id))).toEqual(steps);
		for (const id of ['ball-rule', 'ball-parts']) expect(line(id).parts).toBe(4);
		expect(eyeballs.numbers.map(({ id }) => id)).toContain('eyeball-radius');
	});
});

describe('eye hollows', () => {
	const form = fieldOf('eyes');

	it('finds the top of the eye heights line across and forward from the third mark on the radius to F', () => {
		const [across, forward] = [line('heights-across'), line('heights-forward')];
		expect(across).toMatchObject({ family: 'left-right' });
		expect(forward).toMatchObject({ family: 'front-back' });
		expect(across.points![0]).toEqual(line('eye-drop').points![0]);
		expect(across.points![1]![0]).toBe(point('middle-mark-back')[0]);
		expect(forward.points![0]).toEqual(across.points![1]);
		expect(forward.points![1]).toEqual(line('eye-heights').points![0]);
		for (const id of ['eye-quarters', 'eye-drop', 'eyeball', 'pupil'])
			expect(step('eye-heights').show).toHaveProperty(id);
	});

	it('has the front of the ball where the 50% line reaches the face, almost exactly', () => {
		expect(close(line('eye-pupil-forward').points![1]!, point('pupil'), 0.01)).toBe(true);
	});

	it('draws the edge of the hollow through four marks taken from lines on the Stage', () => {
		const rim = line('hollow-rim').points!;
		const flat = (p: Vec3): Vec3 => [p[0], p[1], 0];
		const outline = rim.map(flat);
		const [top, bottom] = line('eye-heights').points!;
		const order = step('eye-heights').drawIn.flat();
		const halving = ['eye-heights', 'heights-halves', 'heights-quarters', 'heights-eighths'];
		expect(order.filter((id) => halving.includes(id))).toEqual(halving);
		expect(halving.slice(1).map((id) => line(id).parts)).toEqual([2, 4, 8]);
		for (const id of halving) {
			// one line with more marks, so only the first is listed as a parallel
			expect(line(id).family).toBe(id === 'eye-heights' ? 'up-down' : undefined);
			expect(line(id).points).toEqual(line('eye-heights').points);
		}
		expect(top![1]).toBe(0);
		expect((top![1] + bottom![1]) / 2).toBeCloseTo(point('pupil')[1], 6);
		expect(distanceToPolyline([0.375, bottom![1] / 8, 0], outline)).toBeLessThan(0.002);
		expect(distanceToPolyline([0.375, bottom![1], 0], outline)).toBeLessThan(0.002);
		for (const [id, x] of [
			['hollow-in', 0.09375],
			['hollow-out', 0.65625]
		] as const) {
			const [a, b] = line(id).points!;
			expect(line(id)).toMatchObject({ family: 'left-right', parts: 2 });
			expect((a![0] + b![0]) / 2).toBeCloseTo(x, 6);
			for (const end of [a!, b!])
				expect(distanceToPolyline(end, line('eye-half').points!)).toBeLessThan(1e-6);
			const forward = line(`${id}-forward`);
			expect(forward).toMatchObject({ family: 'front-back' });
			expect(forward.points![0]![0]).toBeCloseTo(x, 6);
			expect(distanceToPolyline(forward.points![1]!, rim)).toBeLessThan(0.006);
		}
	});

	it('cuts straight back from the edge to the corner line', () => {
		const [front, back] = line('hollow-depth').points!;
		expect(line('hollow-depth')).toMatchObject({ family: 'front-back' });
		expect(distanceToPolyline(front!, line('hollow-rim').points!)).toBeLessThan(0.006);
		expect(distanceToPolyline(back!, line('eye-chord').points!)).toBeLessThan(1e-6);
		expect(form([0.14, back![1], back![2] + 0.02])).toBeGreaterThan(0);
		expect(form([0.14, back![1], back![2] - 0.02])).toBeLessThan(0);
	});
});

describe('eyelids', () => {
	const eyes = step('eyelids');
	const form = fieldOf('eyes');

	it('puts the corners at the marks on the corner line, on the surface', () => {
		for (const name of ['inner', 'outer'])
			for (const [id] of both(`${name}-corner`)) {
				expect(point(id)).toEqual(point(id.replace('corner', 'mark-back')));
				expect(Math.abs(fieldOf('lids')(point(id)))).toBeLessThan(0.005);
			}
	});

	it('puts the pupil at the front of the ball, almost at the pupil dot of the eye rule', () => {
		const dot = lesson.points.find((p) => p.id === 'eye-pupil')!.wrap!;
		expect(close(dot, point('pupil'), 0.01)).toBe(true);
		expect(Math.abs(form(point('pupil')))).toBeLessThan(0.005);
	});

	it('takes the lid heights from the gap between the brow line and the eye rule', () => {
		const heights = line('eye-heights');
		expect(heights).toMatchObject({ family: 'up-down' });
		const [top, bottom] = heights.points!;
		expect(top![1]).toBe(0);
		const mark = (n: number) => top![1] + (n / 8) * (bottom![1] - top![1]);
		expect(mark(4)).toBeCloseTo(point('pupil')[1], 6);
		for (const [lid, n] of [
			['upper-lid', 2],
			['lower-lid', 5]
		] as const)
			for (const [id, side] of both(lid)) {
				const points = line(id).points!;
				const peak = points[(points.length - 1) / 2]!;
				expect(peak[0]).toBeCloseTo(side * 0.375, 6);
				expect(Math.abs(peak[1] - mark(n))).toBeLessThan(0.008);
			}
	});

	it('draws the inner edge on the eyeball and the outer edge one part further from its middle', () => {
		const middle = point('middle-mark-back');
		const part = BALLS.eyeball!.radius / 4;
		const out = (p: Vec3, side: number) =>
			Math.hypot(p[0] - side * middle[0], p[1] - middle[1], p[2] - middle[2]);
		for (const lid of ['upper-lid', 'lower-lid'])
			for (const [id, side] of both(lid)) {
				const inner = line(id).points!;
				const outer = line(`${id}-front`).points!;
				const prefix = side === 1 ? '' : 'far-';
				expect(close(inner[0]!, point(`${prefix}inner-corner`), 0.016)).toBe(true);
				expect(close(inner.at(-1)!, point(`${prefix}outer-corner`), 0.016)).toBe(true);
				inner.forEach((p, i) => {
					expect(Math.abs(form(p))).toBeLessThan(0.016);
					expect(Math.abs(fieldOf('lids')(outer[i]!))).toBeLessThan(0.006);
					expect(Math.abs(out(outer[i]!, side) - out(p, side) - part)).toBeLessThan(0.016);
				});
				expect(line(`${id}-front`).band).toEqual(inner);
			}
		const order = eyes.drawIn.flat();
		expect(eyes.show['eye-heights']).toBe('normal');
		expect(order.indexOf('outer-corner')).toBeLessThan(order.indexOf('upper-lid'));
		expect(step('lid-thickness').show['upper-lid']).toBe('normal');
		expect(step('lid-thickness').drawIn.flat()).toContain('upper-lid-front');
	});

	it('measures the thickness on the radius of the ball before it draws the bigger ball', () => {
		const { drawIn, show } = step('lid-thickness');
		expect(drawIn.slice(0, 2)).toEqual(['lid-rule', 'lid-ball']);
		expect(line('lid-rule').parts).toBe(5);
		expect(show).toHaveProperty('eyeball');
	});
});

describe('brows', () => {
	const brows = step('brows');
	const form = fieldOf('brows');
	const height = -0.0404;

	it('rules the height of the ends one part of the lid line under the brow line', () => {
		const rule = line('brow-rule');
		expect(rule).toMatchObject({ kind: 'straight', family: 'left-right' });
		const [top, bottom] = line('eye-heights').points!;
		expect(rule.points![0]![1]).toBeCloseTo(top![1] + (bottom![1] - top![1]) / 8, 6);
		expect(rule.points![0]![1]).toBeCloseTo(height, 3);
		expect(brows.show).toHaveProperty('eye-heights');
	});

	it('finds the start over the inner corner and the peak over the middle of pupil and outer corner', () => {
		const half = line('eye-half-out');
		expect(half).toMatchObject({ family: 'left-right', parts: 2 });
		expect(half.points!.map(([x]) => x)).toEqual([0.375, 0.5625]);
		for (const [id, x, y] of [
			['brow-start', 0.1875, height],
			['brow-peak', 0.46875, 0]
		] as const) {
			const [up, forward] = [line(`${id}-up`), line(`${id}-forward`)];
			expect(up.family).toBe('up-down');
			expect(forward.family).toBe('front-back');
			expect(distanceToPolyline(up.points![0]!, line('eye-chord').points!)).toBeLessThan(1e-6);
			expect(up.points![1]).toEqual(forward.points![0]);
			expect(close(forward.points![1]!, point(id))).toBe(true);
			expect(point(id)[0]).toBeCloseTo(x, 6);
			expect(point(id)[1]).toBeCloseTo(y, 3);
		}
	});

	it('ends the brow on the straight line from the wing of the nose past the outer corner of the eye', () => {
		const reach = line('brow-reach');
		expect(reach.kind === 'straight' && reach.family).toBeFalsy();
		expect(close(reach.points![0]!, point('wing'))).toBe(true);
		expect(close(reach.points![1]!, point('brow-tail'))).toBe(true);
		expect(distanceToPolyline(point('outer-mark'), reach.points!)).toBeLessThan(0.01);
		for (const id of ['wing', 'outer-mark']) expect(brows.show).toHaveProperty(id);
		expect(point('brow-tail')[1]).toBeCloseTo(point('brow-start')[1], 6);
	});

	it('joins start, peak and tail with one curve on the form, on both sides', () => {
		for (const [id, side] of both('brow')) {
			const points = line(id).points!;
			expect(line(id).kind).toBe('curve');
			for (const p of points) expect(Math.abs(form(p))).toBeLessThan(0.006);
			const prefix = side === 1 ? '' : 'far-';
			for (const mark of ['brow-start', 'brow-peak', 'brow-tail'])
				expect(distanceToPolyline(point(`${prefix}${mark}`), points)).toBeLessThan(0.006);
			expect(Math.max(...points.map((p) => p[1]))).toBeCloseTo(0, 3);
		}
		expect(brows.drawIn.at(-1)).toEqual(['brow', 'far-brow']);
	});
});

it('keeps the marks of the brows and the nose on the face when the face chords are straight', () => {
	const record = (id: string) => lesson.points.find((p) => p.id === id)!;
	for (const [id, dot] of [
		['wing', 'nose-wing'],
		['outer-mark', 'eye-outer']
	] as const) {
		expect(record(id)).not.toHaveProperty('wrap');
		expect(close(point(id), record(dot).wrap!, 0.006)).toBe(true);
	}
	for (const { slug, points } of ['brows', 'nose'].map(step))
		for (const { id, wrap } of points) expect(wrap, `${slug} ${id}`).toBeUndefined();
});

describe('nose', () => {
	const nose = step('nose');

	it('starts the nose where the eye rule crosses the line down from F', () => {
		const root = point('nose-root');
		expect(distanceToPolyline(root, line('face-drop').points!)).toBeLessThan(1e-6);
		expect(distanceToPolyline(root, line('eye-rule').wrap!)).toBeLessThan(0.006);
		for (const id of ['eye-rule', 'face-drop']) expect(nose.show).toHaveProperty(id);
	});

	it('sticks out a quarter of R from the nose base, marked on R and carried down to it', () => {
		const [quarter, depth, out] = [line('r-quarter'), line('nose-depth'), line('nose-out')];
		for (const l of [quarter, depth, out]) expect(l.family).toBe('front-back');
		for (const l of [quarter, out]) {
			expect(l.tag).toBe('¼ R');
			expect(Math.hypot(...ends(l))).toBeCloseTo(0.25, 6);
		}
		expect(depth.parts).toBe(4);
		expect(Math.hypot(...ends(depth))).toBeCloseTo(1, 6);
		expect(depth.points![1]).toEqual(point('nose-base'));
		expect(out.points).toEqual([point('nose-base'), point('nose-tip')]);
		expect(distanceToPolyline(point('nose-base'), line('face-drop').points!)).toBeLessThan(1e-6);
		expect(nose.caption).toContain('0.25 R');
		expect(nose.numbers.map((n) => n.ref)).toEqual(['nose-out']);
	});

	it('rules the nose base from wing to wing, through the wing dots', () => {
		const base = line('wing-chord');
		expect(base).toMatchObject({ kind: 'straight', family: 'left-right' });
		const wing = point('wing');
		expect(close(base.points![1]!, wing)).toBe(true);
		expect(close(base.points![0]!, [-wing[0], wing[1], wing[2]])).toBe(true);
		expect(nose.show).toHaveProperty('wing');
	});

	it('joins root, tip and wings with straight edges that belong to no family', () => {
		const wing = line('wing-chord').points![1]!;
		for (const [id, from, to] of [
			['bridge', point('nose-root'), point('nose-tip')],
			['nose-side', point('nose-root'), wing],
			['nose-edge', point('nose-tip'), wing]
		] as const) {
			expect(line(id).kind).toBe('straight');
			expect(close(line(id).points![0]!, from, 0.02)).toBe(true);
			expect(close(line(id).points![1]!, to, 0.02)).toBe(true);
			expect(line(id)).not.toHaveProperty('family');
			expect(nose.show[id]).toBe('bold');
		}
		const order = nose.drawIn.flat();
		expect(order.indexOf('nose-tip')).toBeLessThan(order.indexOf('bridge'));
	});
});

describe('nose shape', () => {
	const shape = step('nose-shape');
	const form = fieldOf('nose-shape');

	it('fits the ball of the tip between the base and the tip, on the underside', () => {
		const { centre, radius } = BALLS['tip-ball']!;
		expect(centre[2] - radius).toBeCloseTo(point('nose-base')[2], 6);
		expect(centre[2] + radius).toBeCloseTo(point('nose-tip')[2], 6);
		expect(centre[1] - radius).toBeCloseTo(point('nose-tip')[1], 6);
	});

	it('shows the marks that the balls are fitted to', () => {
		for (const id of ['nose-base', 'nose-tip', 'wing', 'far-wing'])
			expect(shape.show[id]).toBe('normal');
	});

	it('gives each wing a ball half as big that reaches out to the wing mark', () => {
		for (const [id, side] of both('wing-ball')) {
			const { centre, radius } = BALLS[id]!;
			expect(radius).toBeCloseTo(BALLS['tip-ball']!.radius / 2, 6);
			expect(side * centre[0] + radius).toBeCloseTo(point('wing')[0], 6);
			expect(centre[1] - radius).toBeCloseTo(point('wing')[1], 6);
		}
	});

	it('draws the balls first and then soft curves on the rounded nose', () => {
		const order = shape.drawIn.flat();
		expect(order.indexOf('far-wing-ball')).toBeLessThan(order.indexOf('bridge-curve'));
		for (const id of ['tip-curve', 'bridge-top', 'bridge-curve', 'wing-curve'])
			for (const p of line(id).points!) expect(Math.abs(form(p))).toBeLessThan(0.02);
	});

	it('brings one soft line down the middle, from the root to the front of the tip, before the sides', () => {
		const points = line('bridge-top').points!;
		for (const p of points) expect(p[0]).toBe(0);
		expect(close(points[0]!, point('nose-root'), 0.05)).toBe(true);
		expect(
			close(points.at(-1)!, [0, BALLS['tip-ball']!.centre[1], point('nose-tip')[2]], 0.02)
		).toBe(true);
		const order = shape.drawIn.flat();
		expect(order.indexOf('far-wing-ball')).toBeLessThan(order.indexOf('bridge-top'));
		expect(order.indexOf('bridge-top')).toBeLessThan(order.indexOf('bridge-curve'));
	});

	it('keeps every curve of a wing at its ball and leaves the wedge out of the Free view', () => {
		const { centre, radius } = BALLS['wing-ball']!;
		for (const p of line('wing-curve').points!)
			expect(Math.hypot(...sub(p, centre))).toBeLessThan(2 * radius);
		for (const id of ['bridge', 'wing-chord', 'nose-side', 'far-nose-edge'])
			expect(resolveHead().free.show).not.toHaveProperty(id);
	});

	it('cuts a nostril inside each drawn oval', () => {
		const rim = line('nostril').points!;
		const middle = [0, 1, 2].map(
			(i) => rim.slice(1).reduce((all, p) => all + p[i]!, 0) / (rim.length - 1)
		) as unknown as Vec3;
		expect(form([middle[0], middle[1] + 0.015, middle[2]])).toBeGreaterThan(0);
	});

	it('says that this is one nose and not a rule', () => {
		expect(shape.caption).toMatch(/one simple nose, not a rule/);
		expect(shape.proportionNote).toBe(true);
	});
});

describe('mouth', () => {
	const width = step('mouth-width');
	const mouth = step('mouth');
	const form = fieldOf('mouth');
	const level = -0.8819;

	it('joins the corners with a chord of the left-right family that the middle plane halves', () => {
		const chord = line('mouth-chord');
		expect(chord).toMatchObject({ kind: 'straight', family: 'left-right', parts: 2 });
		const dot = lesson.points.find((p) => p.id === 'mouth-corner')!;
		expect(close(chord.points![1]!, dot.wrap!, 0.006)).toBe(true);
		expect(close(chord.points![1]!, point('mouth-end'))).toBe(true);
		expect(close(chord.points![0]!, point('far-mouth-end'))).toBe(true);
	});

	it('gives the half width of the mouth on two equal bars, measured on the head', () => {
		for (const [id, side] of both('mouth-bar')) {
			expect(line(id)).toMatchObject({ family: 'left-right' });
			expect(ends(line(id))[0]).toBeCloseTo(side * 0.2838, 3);
			expect(width.show[id]).toBe('bold');
		}
		expect(width.caption).toContain('0.28 R');
		expect(line('far-mouth-bar').tag).toBe('0.28 R');
		expect(width.numbers.map((n) => n.ref)).toEqual(['mouth-half', 'far-mouth-bar']);
	});

	it('takes the lip heights from the gap between the nose base and the chin in six', () => {
		const heights = line('lip-heights');
		expect(heights).toMatchObject({ family: 'up-down', parts: 6, facing: true });
		const numbered = resolveHead()
			.records.lines.filter((l) => /^\d$/.test(l.tag ?? ''))
			.map((l) => l.id);
		expect(numbered).toEqual(['upper-lip-level', 'lower-lip-level']);
		for (const { slug, show } of lesson.steps)
			if (slug !== 'mouth') for (const id of numbered) expect(show[id]).toBeUndefined();
		const [top, bottom] = heights.points!;
		const mark = (n: number) => top![1] + (n / 6) * (bottom![1] - top![1]);
		expect(mark(2)).toBeCloseTo(level, 3);
		const ys = (id: string) => line(id).points!.map((p) => p[1]);
		expect(Math.max(...ys('upper-lip-edge'))).toBeCloseTo(mark(1), 3);
		expect(Math.min(...ys('lower-lip-edge'))).toBeCloseTo(mark(3), 3);
		const upper = line('upper-lip-edge').points!;
		expect(upper[(upper.length - 1) / 2]![1]).toBeLessThan(mark(1) - 0.01);
	});

	it('draws marks first, then lines on lips that stand out from the face', () => {
		const order = mouth.drawIn.flat();
		expect(order.indexOf('mouth-end')).toBeLessThan(order.indexOf('mouth-line'));
		expect(order.indexOf('lip-heights')).toBeLessThan(order.indexOf('upper-lip-edge'));
		for (const id of ['mouth-line', 'upper-lip-edge', 'lower-lip-edge']) {
			expect(line(id).kind).toBe('curve');
			for (const p of line(id).points!) expect(Math.abs(form(p))).toBeLessThan(0.02);
			for (const [end, corner] of [
				[0, 'far-mouth-end'],
				[-1, 'mouth-end']
			] as const)
				expect(close(line(id).points!.at(end)!, point(corner), 0.03)).toBe(true);
		}
		for (const y of [level + 0.05, level - 0.055]) expect(form([0, y, 1.13])).toBeLessThan(0);
		expect(form([0, level - 0.25, 1.01])).toBeGreaterThan(0);
	});
});

describe('lip heights with the head tipped', () => {
	const paper = (p: Vec3, yaw: number, up: number) => {
		const [y, u] = [(yaw * Math.PI) / 180, (up * Math.PI) / 180];
		const deep = p[2] * Math.cos(y) - p[0] * Math.sin(y);
		return [p[0] * Math.cos(y) + p[2] * Math.sin(y), p[1] * Math.cos(u) + deep * Math.sin(u)];
	};
	const apart = (a: readonly number[], b: readonly number[]) =>
		Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
	const [top, foot] = line('lip-heights').points!;

	it.each([
		[0, 0],
		[35, 30],
		[35, -30],
		[-60, 25]
	])('keeps the marks and curves at the lips at yaw %i, up %i', (yaw, up) => {
		for (const [level, lip, n] of [
			['upper-lip-level', 'upper-lip-edge', 1],
			['lower-lip-level', 'lower-lip-edge', 3]
		] as const) {
			const round = line(level).points!;
			const mark = paper(mix(top!, foot!, n / 6), yaw, up);
			expect(apart(paper(round[(round.length - 1) / 2]!, yaw, up), mark)).toBeLessThan(0.04);
			const gaps = line(lip).points!.map((p) =>
				Math.min(...round.map((q) => apart(paper(p, yaw, up), paper(q, yaw, up))))
			);
			expect(Math.min(...gaps)).toBeLessThan(0.005);
		}
	});

	it('carries the heights forward from the chin', () => {
		expect(line('lip-carry')).toMatchObject({ family: 'front-back' });
		expect(line('lip-carry').points).toEqual([point('chin-point'), foot]);
	});
});

describe('mouth depth', () => {
	const depth = step('mouth-depth');
	const mouthStep = step('mouth');
	const middle = (id: string) => mix(line(id).points![0]!, line(id).points![1]!, 0.5);

	it('takes the front of the mouth from half of the length of the nose', () => {
		expect(line('nose-out-half')).toMatchObject({ family: 'front-back', parts: 2 });
		expect(mouthStep.show['mouth-bend']).toBe('faint');
		expect(line('nose-out-half').points).toEqual([point('nose-base'), point('nose-tip')]);
		expect(line('mouth-drop')).toMatchObject({ family: 'up-down' });
		expect(close(line('mouth-drop').points![0]!, middle('nose-out-half'))).toBe(true);
		expect(close(line('mouth-drop').points![1]!, point('mouth-front'))).toBe(true);
	});

	it('bends from corner to corner through the front mark, on the form', () => {
		const bend = line('mouth-bend').points!;
		expect(close(bend[0]!, point('far-mouth-end'), 0.03)).toBe(true);
		expect(close(bend.at(-1)!, point('mouth-end'), 0.03)).toBe(true);
		expect(close(bend[(bend.length - 1) / 2]!, point('mouth-front'), 0.02)).toBe(true);
		for (const p of bend) expect(Math.abs(fieldOf(depth.form)(p))).toBeLessThan(0.02);
	});

	it('gives lips that stand out, the upper one in front of the lower one and behind the nose', () => {
		const front = (y: number) => surfaceDistance(fieldOf('mouth'), [0, y, 0], [0, 0, 1]);
		const [upper, lower, chin] = [front(-0.83), front(-0.935), front(-1.2)];
		expect(upper).toBeGreaterThan(lower + 0.005);
		expect(lower).toBeGreaterThan(chin + 0.1);
		expect(upper).toBeLessThan(point('nose-tip')[2] - 0.05);
	});
});

describe('inside of the ear', () => {
	const inside = step('ear-inside');
	const [top, foot] = line('ear-heights').points!;
	const mark = (n: number) => top![1] + (n / 6) * (foot![1] - top![1]);
	const ends6 = (id: string) => [line(id).points![0]!, line(id).points!.at(-1)!] as const;

	it('puts the parts at the marks that the caption names', () => {
		expect(line('ear-heights')).toMatchObject({ family: 'up-down', parts: 6 });
		expect(top).toEqual(point('slice-centre'));
		expect(foot![1]).toBeCloseTo(-0.6614, 3);
		expect(ends6('ear-ridge')[0][1]).toBeCloseTo(mark(4), 2);
		expect(ends6('ear-ridge-arm')[0][1]).toBeCloseTo(mark(2), 2);
		expect(Math.abs(ends6('ear-root')[1][1] - mark(3))).toBeLessThan(0.02);
		const flap = line('ear-flap').points!;
		expect(Math.max(...flap.map((p) => p[1]))).toBeCloseTo(mark(3), 2);
		expect(Math.min(...flap.map((p) => p[1]))).toBeGreaterThan(mark(4));
	});

	it('draws each part on the form', () => {
		for (const name of ['ear-ridge', 'ear-ridge-arm', 'ear-root', 'ear-flap'])
			for (const [id] of both(name))
				for (const p of line(id).points!)
					expect(Math.abs(fieldOf(inside.form)(p)), id).toBeLessThan(0.02);
	});

	it('makes the bowl deeper than the ridge beside it', () => {
		const form = fieldOf(inside.form);
		const ridge = line('ear-ridge').points![6]!;
		expect(form(mix(ridge, [ridge[0] - 0.03, ridge[1], ridge[2]], 1))).toBeLessThan(0);
		expect(form([ridge[0] - 0.045, -0.36, ridge[2] + 0.075])).toBeGreaterThan(0);
	});
});

describe('ears', () => {
	const ears = step('ears');
	const form = fieldOf('ears');

	it('finds the back corner of the ear from E and the front-back line through S', () => {
		const [out, wide] = [line('ear-out'), line('ear-wide')];
		expect(out).toMatchObject({ family: 'left-right', parts: 2 });
		expect(wide).toMatchObject({ family: 'front-back', parts: 2 });
		expect(out.points).toEqual([point('slice-centre'), point('ear-point')]);
		expect(wide.points![0]).toEqual(point('slice-centre'));
		expect(close(wide.points![1]!, line('slice-front-back').points![0]!)).toBe(true);
		const middle = (id: string) => mix(line(id).points![0]!, line(id).points![1]!, 0.5);
		for (const [carry, from, family] of [
			['ear-carry-back', 'ear-out', 'front-back'],
			['ear-carry-out', 'ear-wide', 'left-right']
		] as const) {
			expect(line(carry)).toMatchObject({ family });
			expect(close(line(carry).points![0]!, middle(from))).toBe(true);
			expect(close(line(carry).points![1]!, point('ear-corner'))).toBe(true);
		}
		for (const id of ['ear-point', 'far-ear-point', 'slice-centre', 'far-slice-centre'])
			expect(ears.show[id]).toBe('normal');
	});

	it('draws each ear from the brow line to the nose base, on the form', () => {
		for (const [id, side] of both('ear')) {
			const points = line(id).points!;
			const range = (axis: 0 | 1 | 2) => {
				const all = points.map((p) => (axis ? p[axis] : side * p[0]));
				return [Math.min(...all), Math.max(...all)] as const;
			};
			expect(Math.abs(range(1)[1])).toBeLessThan(0.01);
			expect(Math.abs(range(1)[0] + 0.6614)).toBeLessThan(0.01);
			expect(Math.abs(range(2)[0] + 0.3307)).toBeLessThan(0.01);
			expect(Math.abs(range(2)[1])).toBeLessThan(0.01);
			expect(Math.abs(range(0)[1] - 0.875)).toBeLessThan(0.01);
			for (const p of points) expect(Math.abs(form(p))).toBeLessThan(0.02);
		}
		const [top, foot] = line('ear-back').points!;
		expect(line('ear-back')).toMatchObject({ family: 'up-down' });
		expect(top).toEqual(point('ear-corner'));
		expect(foot![1]).toBeCloseTo(-0.6614, 3);
	});

	it('marks the back corner on the side of the lines that find it', () => {
		expect([...ears.nearOnly].sort()).toEqual(['ear-corner', 'far-ear-corner']);
	});

	it('leaves a gap behind the ear and joins it to the head in front', () => {
		for (const side of [1, -1]) {
			expect(form([side * 0.8, -0.18, -0.28])).toBeLessThan(0);
			expect(form([side * 0.765, -0.18, -0.32])).toBeGreaterThan(0);
			expect(form([side * 0.75, -0.18, -0.05])).toBeLessThan(0);
		}
	});
});

describe('outline', () => {
	const outline = step('outline');

	const flat = { kind: 'orthographic' } as const;
	const size = { width: 1000, height: 1000 };
	const onPaper = (p: Vec3, yaw: number, up: number) =>
		project(p, { yaw, up, roll: 0 }, flat, size, 1);
	const [middle, side] = [onPaper([0, 0, 0], 0, 0), onPaper([1, 0, 0], 0, 0)];
	const R = side[0] - middle[0];

	const ON_PAPER = 0.005;

	it('stands out 1.024 R at K on the far side, turned halfway and level', () => {
		const form = fieldOf(outline.form);
		const y = -0.3307;
		const far = Math.max(
			...Array.from({ length: 721 }, (_, i) => {
				const turn = (i * Math.PI) / 720 - Math.PI / 4;
				const way: Vec3 = [Math.sin(turn), 0, Math.cos(turn)];
				const reach = surfaceDistance(form, [0, y, 0], way, 2);
				return (onPaper([reach * way[0], y, reach * way[2]], 45, 0)[0] - middle[0]) / R;
			})
		);
		expect(Math.abs(far - 1.024)).toBeLessThan(ON_PAPER);
	});

	const { positions } = mesh(fieldOf('ears-inside'), 0.04, [-1.5, -1.5, -1.5], [1.5, 1.5, 1.5]);
	it.each([25, 30, 35, 40].flatMap((yaw) => [-20, 0, 20].map((up) => [yaw, up] as const)))(
		'has a far side that stands out at the cheekbone and goes in below it, yaw %i, up %i',
		(yaw, up) => {
			const k = point('cheek-point');
			// the cheek further to the right on the paper is the far one
			const [near, other] = ([1, -1] as const).map((s) => onPaper([s * k[0], k[1], k[2]], yaw, up));
			const far = near![0] > other![0] ? near! : other!;
			const widest = (height: number) => {
				let most = -Infinity;
				for (let i = 0; i < positions.length; i += 3) {
					const [x, y] = onPaper([positions[i]!, positions[i + 1]!, positions[i + 2]!], yaw, up);
					if (Math.abs(y - height) < 0.03 * R) most = Math.max(most, x);
				}
				return (most - middle[0]) / R;
			};
			const atCheek = widest(far[1]);
			// a third of R higher and lower: about the brow line and the nose base
			expect(atCheek).toBeGreaterThan(widest(far[1] - 0.33 * R) + 0.01);
			expect(atCheek).toBeGreaterThan(widest(far[1] + 0.33 * R) + 0.03);
		}
	);

	it('draws only the outline on the form of the ears', () => {
		expect(outline.drawIn).toEqual(['outline']);
		expect(outline.form).toBe('ears-inside');
		expect(line('outline')).toMatchObject({ kind: 'paper' });
		expect(Object.values(outline.show).filter((show) => show === 'bold')).toHaveLength(1);
		expect(outline.show['centre-line']).toBe('normal');
	});

	it('ends in the head of the Free view, with every feature and the outline', () => {
		const { free } = resolveHead();
		expect(free.form).toBe('ears-inside');
		for (const id of [
			'outline',
			'mouth-chord',
			'ear',
			'far-ear',
			'ear-ridge',
			'far-ear-flap',
			'mouth-line',
			'upper-lip-edge',
			'lower-lip-edge',
			'nostril',
			'bridge-top',
			'bridge-curve',
			'brow',
			'upper-lid',
			'jaw-curve'
		]) {
			expect(outline.show, id).toHaveProperty(id);
			expect(free.show, id).toHaveProperty(id);
		}
	});
});

describe('box', () => {
	const edges = lesson.lines.filter((l) => l.box);
	const edgesOf = (form: string) => edges.filter((l) => l.box === form);

	it.each([
		['ball', 0.01],
		['sliced', 0.01],
		// the mesher rounds the sharp edge of the chin by up to half a cell
		['jaw', 0.025],
		['jaw-shape', 0.025],
		['soft-side', 0.025],
		['cheekbone', 0.025],
		['eyes', 0.025],
		['lids', 0.025],
		['brows', 0.025],
		// and the sharp tip of the nose by up to one cell
		['nose', 0.05],
		['nose-shape', 0.05],
		['mouth-bend', 0.05],
		['mouth', 0.05],
		['ears', 0.05],
		['ears-inside', 0.05]
	])('fits the meshed %s on every side', (form, tolerance) => {
		const { positions } = mesh(fieldOf(form), 0.05, [-2, -2, -2], [2, 2, 2]);
		const corners = edgesOf(form).flatMap((edge) => edge.points!);
		for (const axis of [0, 1, 2] as const) {
			const onForm = [...positions].filter((_, i) => i % 3 === axis);
			const onBox = corners.map((corner) => corner[axis]);
			const low = onForm.reduce((a, b) => Math.min(a, b));
			const high = onForm.reduce((a, b) => Math.max(a, b));
			expect(Math.abs(Math.min(...onBox) - low)).toBeLessThan(tolerance);
			expect(Math.abs(Math.max(...onBox) - high)).toBeLessThan(tolerance);
		}
	});

	it.each([
		'ball',
		'sliced',
		'jaw',
		'jaw-shape',
		'soft-side',
		'cheekbone',
		'eyes',
		'lids',
		'brows',
		'nose',
		'nose-shape',
		'mouth-bend',
		'mouth',
		'ears',
		'ears-inside'
	])('has four different edges of the %s in each family', (form) => {
		const own = edgesOf(form);
		for (const family of lesson.families)
			expect(own.filter((edge) => edge.family === family.id)).toHaveLength(4);
		const places = own.map((edge) => JSON.stringify([...edge.points!].sort()));
		expect(new Set(places).size).toBe(12);
		expect(new Set(own.map((edge) => edge.label)).size).toBe(12);
	});

	it('names an edge by the ear point on its side', () => {
		for (const [name, id] of [
			['by E', 'ear-point'],
			['by E′', 'far-ear-point']
		] as const) {
			const named = edgesOf('sliced').filter((edge) => edge.label.endsWith(name));
			expect(named).toHaveLength(4);
			for (const edge of named)
				for (const [x] of edge.points!) expect(Math.sign(x)).toBe(Math.sign(point(id)[0]));
		}
	});

	it('can show from Step 7, when all three Reference lines are drawn, and in the Free view', () => {
		const { free, records } = resolveHead();
		expect(lesson.steps.filter((s) => boxReady(s, records)).map((s) => s.slug)).toEqual([
			'centre-line',
			'slice-centre',
			'side-slices',
			'levels',
			'jaw-near-side',
			'jaw-far-side',
			'jaw-side',
			'jaw-turn',
			'chin-shape',
			'chin-under',
			'soft-side',
			'cheekbone',
			'cheek-line',
			'face-rules',
			'corner-line',
			'eyeballs',
			'eye-heights',
			'eye-hollows',
			'eyelids',
			'lid-thickness',
			'brows',
			'nose',
			'nose-shape',
			'mouth-width',
			'mouth-depth',
			'mouth',
			'ears',
			'ear-inside',
			'outline'
		]);
		expect(boxReady(free, records)).toBe(true);
	});

	it('is in no Step and not in the Free view until the learner asks for it', () => {
		for (const { show } of [...lesson.steps, resolveHead().free])
			for (const edge of edges) expect(show).not.toHaveProperty(edge.id);
	});
});

describe('caption length', () => {
	it.each(
		lesson.steps
			.filter(
				(s, i) =>
					i > lesson.steps.indexOf(step('face-rules')) ||
					['jaw-side', 'jaw-turn', 'soft-side', 'cheekbone', 'cheek-line'].includes(s.slug) ||
					s.slug.startsWith('chin-')
			)
			.map((s) => [s.slug, s] as const)
	)('keeps %s short enough to follow', (_, { caption, onPaper }) => {
		expect(caption.split(' ').length).toBeLessThanOrEqual(150);
		expect(onPaper.split(' ').length).toBeLessThanOrEqual(35);
	});
});

describe('simple head', () => {
	const simple = lessonOf('simple');
	const own = simple.steps.slice(7);
	const simpleStep = (slug: string) => simple.steps.find((s) => s.slug === slug)!;

	it('builds the head in 19 Steps', () => {
		expect(simple.steps.map((s) => [s.title, s.form])).toEqual([
			['Circle', 'none'],
			['Centre cross', 'ball'],
			['Face point', 'ball'],
			['Radius to F', 'ball'],
			['Brow line', 'ball'],
			['Ear-to-ear axis', 'ball'],
			['Centre line and middle plane', 'ball'],
			['Flat sides', 'sliced'],
			['Heights of the face', 'sliced'],
			['Jaw and chin', 'jaw'],
			['Side of the jaw', 'jaw'],
			['Round the sides', 'cheekbone'],
			['Face rules', 'cheekbone'],
			['Eyes', 'lids'],
			['Brows', 'brows'],
			['Nose', 'nose-shape'],
			['Mouth', 'mouth'],
			['Ears', 'ears-inside'],
			['Outline', 'ears-inside']
		]);
	});

	it('opens with the same seven Steps as the Full Lesson, under the same middle plane rule', () => {
		expect(simple.steps.slice(0, 7)).toEqual(lesson.steps.slice(0, 7));
		expect(simple.middle).toEqual(lesson.middle);
	});

	it('comes first, so the Free view offers it before the Full Lesson', () => {
		expect(lessons.map((l) => [l.title, l.start.label])).toEqual([
			['Simple head', 'Start simplified lesson'],
			['Full construction', 'Start lesson']
		]);
		expect(lesson.shorter?.id).toBe('simple');
	});

	it.each(own.map((s) => [s.slug, s] as const))(
		'keeps %s short, with the Proportion note open',
		(_, { caption, onPaper, proportionNote }) => {
			expect(caption.split(' ').length).toBeLessThanOrEqual(80);
			expect(onPaper.split(' ').length).toBeLessThanOrEqual(35);
			expect(proportionNote).toBe(true);
		}
	);

	it('draws both axes of the side slice before the slice', () => {
		const drawn = simpleStep('flat-sides').drawIn.flat();
		const order = ['slice-major', 'slice-minor', 'side-slice'].map((id) => drawn.indexOf(id));
		expect(order).not.toContain(-1);
		expect(order).toEqual(order.toSorted((a, b) => a - b));
	});

	it('draws the line through each slice centre that the side of the jaw starts from', () => {
		expect(simpleStep('heights').drawIn).toContainEqual([
			'slice-front-back',
			'far-slice-front-back'
		]);
		const drawn = simpleStep('jaw-side').drawIn.flat();
		for (const id of ['jaw-side-line', 'jaw-side-tone', 'jaw-low-line', 'jaw-turn-tone'])
			expect(drawn).toEqual(expect.arrayContaining([id, `far-${id}`]));
		expect(simpleStep('jaw-side').show['slice-front-back']).toBe('normal');
	});

	it('shows no line that only carries a length from one place to another', () => {
		for (const { slug, show } of own)
			for (const id of Object.keys(show))
				expect(`${slug}: ${id}`).not.toMatch(/: .*(carry|-forward|-swing|quarter-)/);
	});

	it('places the features where its captions say', () => {
		const x = (id: string) => point(id)[0];
		expect(x('wing')).toBeCloseTo(x('inner-corner'), 6);
		expect(x('mouth-end')).toBeGreaterThan(x('inner-corner'));
		expect(x('mouth-end')).toBeLessThan(x('pupil'));
		expect(x('brow-start')).toBeCloseTo(x('inner-corner'), 6);
		expect(x('brow-peak')).toBeGreaterThan(x('pupil'));
		expect(x('brow-peak')).toBeLessThan(x('outer-corner'));
		expect(x('brow-tail')).toBeGreaterThan(x('outer-corner'));
		expect(x('outer-corner') / line('eye-rule').points![1]![0]).toBeCloseTo(3 / 4, 6);
	});
});
