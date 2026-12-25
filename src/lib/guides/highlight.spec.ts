import { describe, expect, it } from 'vitest';
import { highlightOf } from '#lib/guides/highlight.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { learnerView } from '#lib/guides/lesson.ts';

const { lessons, records } = resolveHead(NEUTRAL);
const step = (slug: string) =>
	lessons.find(({ id }) => id === 'construction')!.steps.find((each) => each.slug === slug)!;

describe('highlight of a line', () => {
	it('lights the Step 6 chord with the radius to F as one family', () => {
		const chord = highlightOf(step('ear-to-ear-axis'), 'chord')!;
		expect(chord).toMatchObject({
			kind: 'straight',
			name: 'Chord',
			family: { id: 'front-back' },
			parallelTo: ['Radius to F'],
			reference: { label: 'Radius to F', itself: false }
		});
		expect(chord.reference!.angle).toBeCloseTo(0, 6);
		expect([...chord.lit].sort()).toEqual(['chord', 'radius-to-f']);

		const radius = highlightOf(step('ear-to-ear-axis'), 'radius-to-f')!;
		expect(radius).toMatchObject({ parallelTo: ['Chord'], reference: { itself: true } });
		expect([...radius.lit].sort()).toEqual(['chord', 'radius-to-f']);
	});

	it('lights a box edge with its whole family', () => {
		const seen = learnerView(step('centre-line'), records, {
			layers: {},
			chords: 'wrap',
			box: true
		});
		const edge = highlightOf(seen, 'ball-box-front-top')!;
		expect(edge).toMatchObject({
			kind: 'straight',
			family: { id: 'left-right' },
			parallelTo: [
				'Ear-to-ear axis',
				'Front bottom box edge',
				'Back top box edge',
				'Back bottom box edge'
			],
			reference: { label: 'Ear-to-ear axis', itself: false }
		});
		expect(edge.reference!.angle).toBeCloseTo(0, 6);
		expect(highlightOf(seen, 'ear-to-ear-axis')!.lit).toContain('ball-box-front-top');
	});

	it('has nothing parallel when no other line of the family is drawn', () => {
		const radius = highlightOf(step('radius-to-f'), 'radius-to-f')!;
		expect(radius.parallelTo).toEqual([]);
		expect(radius.lit).toEqual(['radius-to-f']);
	});

	it('lights the Reference line also when the learner has hidden it', () => {
		const seen = learnerView(step('centre-line'), records, {
			layers: { 'up-down-axis': false },
			chords: 'wrap',
			box: false
		});
		expect(seen.lines.map(({ id }) => id)).not.toContain('up-down-axis');
		const tangent = highlightOf(seen, 'up-down-tangent')!;
		expect([...tangent.lit].sort()).toEqual(['up-down-axis', 'up-down-tangent']);
		expect(tangent.parallelTo).toEqual(['Up-down axis']);
	});

	it('measures the angle to the Reference line from the points', () => {
		const seen = step('centre-line');
		const lines = seen.lines.map((line) =>
			line.id === 'up-down-tangent' && line.kind === 'straight'
				? {
						...line,
						points: [
							[0, 0, 0],
							[0, 1, 1]
						] as const
					}
				: line
		);
		expect(highlightOf({ ...seen, lines }, 'up-down-tangent')!.reference!.angle).toBeCloseTo(45, 6);
	});

	it.each([
		['brow-line', 'curve'],
		['circle', 'paper'],
		['centre-minor', 'paper']
	])('claims no parallel for %s, a %s', (id, kind) => {
		const seen = highlightOf(step('centre-line'), id)!;
		expect(seen).toMatchObject({ kind, lit: [id] });
		expect(seen.why).not.toBe('');
		for (const claim of ['family', 'parallelTo', 'reference', 'madeBy'])
			expect(seen).not.toHaveProperty(claim);
	});

	it('names what the major axis of the side slice is parallel to on the paper', () => {
		const major = highlightOf(step('slice-long-axis'), 'slice-major')!;
		expect(major).toMatchObject({
			kind: 'paper',
			parallelTo: ['Square line', 'R in three parts'],
			squareTo: 'Ear-to-ear axis'
		});
		expect([...major.lit].sort()).toEqual([
			'ear-to-ear-axis',
			'radius-thirds',
			'slice-major',
			'square-line'
		]);
		expect(major).not.toHaveProperty('family');
		expect(highlightOf(step('slice-short-axis'), 'slice-major')!.parallelTo).toEqual([
			'Square line',
			'R in three parts',
			'h, in three parts'
		]);
	});

	it('lights the family of a carried length, with R, in both Steps', () => {
		for (const [slug, id, parallelTo] of [
			['slice-long-axis', 'carry-r', ['Square line', 'R in three parts', 'Side slice major axis']],
			[
				'slice-short-axis',
				'carry-h',
				['Square line', 'R in three parts', 'h, in three parts', 'Side slice major axis']
			]
		] as const) {
			const carried = highlightOf(step(slug), id)!;
			expect(carried).toMatchObject({ parallelTo, carriedAlong: 'Ear-to-ear axis' });
			expect(carried).not.toHaveProperty('squareTo');
			expect(carried.lit).toEqual(
				expect.arrayContaining(['square-line', 'radius-thirds', 'slice-major', 'ear-to-ear-axis'])
			);
		}
	});

	it('lights the lines a carried length links, and the centre line with R', () => {
		const lit = (slug: string, id: string) => highlightOf(step(slug), id)!.lit;
		expect(lit('slice-short-axis', 'carry-h')).toEqual(
			expect.arrayContaining(['carry-h', 'h', 'slice-major', 'slice-minor'])
		);
		expect(lit('slice-long-axis', 'carry-r')).toEqual(
			expect.arrayContaining(['carry-r', 'radius-thirds', 'slice-major'])
		);
		expect(lit('slice-long-axis', 'radius-thirds')).toEqual(
			expect.arrayContaining(['centre-line', 'middle-plane'])
		);
	});

	it('is nothing for a line that is not drawn', () => {
		expect(highlightOf(step('circle'), 'chord')).toBeUndefined();
		expect(highlightOf(step('circle'), undefined)).toBeUndefined();
	});
});

describe('highlight of a point', () => {
	it('lights the drawn lines that make it', () => {
		expect(highlightOf(step('ear-to-ear-axis'), 'ear-point')).toMatchObject({
			kind: 'point',
			name: 'E, ear point',
			lit: ['ear-point', 'ear-to-ear-axis', 'brow-line'],
			madeBy: ['Brow line', 'Ear-to-ear axis']
		});
	});

	it('leaves out a line the Lesson has not drawn yet', () => {
		expect(highlightOf(step('face-point'), 'face-point')).toMatchObject({
			lit: ['face-point'],
			madeBy: []
		});
		expect(highlightOf(step('brow-line'), 'face-point')!.madeBy).toEqual(['Brow line']);
	});
});
