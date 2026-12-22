import { describe, expect, it } from 'vitest';
import { fieldOf } from '#lib/guides/head/field.ts';
import { highlightOf } from '#lib/guides/highlight.ts';
import { mesh } from '#lib/guides/head/mesher.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { boxReady, drawnPoints, type Line, type Vec3 } from '#lib/guides/lesson.ts';

const lesson = resolveHead().lessons[0]!;
const line = (id: string) => lesson.lines.find((l) => l.id === id)!;
const point = (id: string) => lesson.points.find((p) => p.id === id)!.at;
const step = (slug: string) => lesson.steps.find((s) => s.slug === slug)!;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const degrees = (u: Vec3, v: Vec3) =>
	(Math.acos(Math.min(1, Math.abs(dot(u, v)) / Math.hypot(...u) / Math.hypot(...v))) * 180) /
	Math.PI;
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
			'face-rules'
		]);
	});

	it('starts flat: no form at Step 1, the bare ball from Step 2, no sides from Step 9, jaw and chin from Step 11', () => {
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
			'jaw'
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
			'face-rules'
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

const tickHeight = (id: string) => point(id)[1];

describe('face rules', () => {
	const rules = step('face-rules');
	const jaw = fieldOf('jaw');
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
			for (const p of rule.wrap!) expect(Math.abs(jaw(p))).toBeLessThan(0.005);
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
			['nose-rule', 'jaw-line'],
			['mouth-rule', 'jaw-line']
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

describe('box', () => {
	const edges = lesson.lines.filter((l) => l.box);
	const edgesOf = (form: string) => edges.filter((l) => l.box === form);

	it.each([
		['ball', 0.01],
		['sliced', 0.01],
		// the mesher rounds the sharp edge of the chin by up to half a cell
		['jaw', 0.025]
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

	it.each(['ball', 'sliced', 'jaw'])(
		'has four different edges of the %s in each family',
		(form) => {
			const own = edgesOf(form);
			for (const family of lesson.families)
				expect(own.filter((edge) => edge.family === family.id)).toHaveLength(4);
			const places = own.map((edge) => JSON.stringify([...edge.points!].sort()));
			expect(new Set(places).size).toBe(12);
			expect(new Set(own.map((edge) => edge.label)).size).toBe(12);
		}
	);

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
			'face-rules'
		]);
		expect(boxReady(free, records)).toBe(true);
	});

	it('is in no Step and not in the Free view until the learner asks for it', () => {
		for (const { show } of [...lesson.steps, resolveHead().free])
			for (const edge of edges) expect(show).not.toHaveProperty(edge.id);
	});
});
