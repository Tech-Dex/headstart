import { expect, describe, it } from 'vitest';
import { framesOf, LINED_UP, type Bend } from '#lib/guides/head/bend.ts';
import { neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { neckOf } from '#lib/guides/head/form/neck.ts';
import { mesh } from '#lib/guides/head/mesher.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import { claimErrors } from '#lib/guides/claims.ts';
import { boxReady, learnerView, type Vec3 } from '#lib/guides/lesson.ts';
import { fieldOf, lesson, point } from '#lib/guides/head/spec-helpers.ts';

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
		const { free, records } = resolveHead(NEUTRAL);
		expect(lesson.steps.filter((s) => boxReady(s, records)).map((s) => s.slug)).toEqual([
			'centre-line',
			'slice-centre',
			'slice-long-axis',
			'slice-short-axis',
			'side-slices',
			'levels',
			'chin-point',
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
			'face-dots',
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
		for (const { show } of [...lesson.steps, resolveHead(NEUTRAL).free])
			for (const edge of edges) expect(show).not.toHaveProperty(edge.id);
	});
});

describe('the boxes of the body', () => {
	const asked = { layers: {}, chords: 'wrap', box: false, neckBox: true, torsoBox: true } as const;
	const edgesAt = (bend: Bend) => {
		const { figure } = resolveHead(NEUTRAL, bend);
		const { lines } = learnerView(figure.free, figure.records, asked);
		const { toBody } = framesOf(bend);
		return (part: string) => {
			const edges = lines.filter(({ id, bodyBox }) => bodyBox && id.startsWith(`${part}-box-`));
			return { edges, corners: edges.flatMap(({ points }) => points!.map(toBody)) };
		};
	};
	const reachOf = (places: readonly Vec3[], axis: 0 | 1 | 2) => {
		const along = places.map((place) => place[axis]);
		return [
			along.reduce((a, b) => Math.min(a, b)),
			along.reduce((a, b) => Math.max(a, b))
		] as const;
	};
	const placesOf = ({ positions }: { positions: ArrayLike<number> }) =>
		Array.from({ length: positions.length / 3 }, (_, i): Vec3 => [
			positions[3 * i]!,
			positions[3 * i + 1]!,
			positions[3 * i + 2]!
		]);
	const neck = neckOf(NEUTRAL);
	const [, pit] = neck.places.PIT;

	it('fit the skin: the torso on every side but its top, the neck above the slope to the shoulders', () => {
		const at = edgesAt(LINED_UP);
		const torso = placesOf(torsoMesh(neck, undefined, 0.07));
		for (const axis of [0, 2] as const)
			reachOf(at('torso').corners, axis).forEach((end, i) =>
				expect(Math.abs(end - reachOf(torso, axis)[i]!)).toBeLessThan(0.03)
			);
		expect(Math.abs(reachOf(at('torso').corners, 1)[0] - reachOf(torso, 1)[0])).toBeLessThan(0.03);

		const [, top] = reachOf(at('neck').corners, 1);
		const column = placesOf(neckMesh(neck, 0.05)).filter(
			(p) => p[1] > pit + 0.75 && p[1] < top && neck.awayFromHead(p) > 0.02
		);
		for (const axis of [0, 2] as const)
			reachOf(at('neck').corners, axis).forEach((end, i) =>
				expect(Math.abs(end - reachOf(column, axis)[i]!)).toBeLessThan(0.12)
			);
	});

	it.each<Bend>([
		LINED_UP,
		{ turn: 60, lean: 0, nod: 0 },
		{ turn: 0, lean: 30, nod: 15 },
		{ turn: 0, lean: 0, nod: -45 },
		{ turn: 0, lean: 0, nod: 45 }
	])('stand on each other at the level of the pit, along the body: %o', (bend) => {
		const at = edgesAt(bend);
		for (const part of ['neck', 'torso']) {
			const { edges, corners } = at(part);
			expect(new Set(edges.map(({ label }) => label)).size).toBe(12);
			for (const axis of [0, 1, 2] as const) {
				const ends = reachOf(corners, axis);
				for (const corner of corners)
					expect(Math.min(...ends.map((end) => Math.abs(corner[axis] - end)))).toBeLessThan(1e-9);
			}
		}
		expect(reachOf(at('neck').corners, 1)[0]).toBeCloseTo(pit, 9);
		expect(reachOf(at('torso').corners, 1)[1]).toBeCloseTo(pit, 9);
		const neckLesson = resolveHead(NEUTRAL, bend).lessons.find(({ id }) => id === 'neck')!;
		expect(neckLesson.lines.map(({ id }) => id)).toContain('torso-box-front-top');
		expect(claimErrors(neckLesson)).toEqual([]);
	});

	it('show with the form that they are round, and only when the learner asks', () => {
		const { lessons } = resolveHead(NEUTRAL);
		const lesson = lessons.find(({ id }) => id === 'neck')!;
		for (const step of lesson.steps) {
			const shown = Object.keys(learnerView(step, lesson, asked).show);
			expect(shown.includes('neck-box-front-top'), step.slug).toBe(!!step.body);
			expect(shown.includes('torso-box-front-top'), step.slug).toBe(
				!!step.body && step.body !== 'tube'
			);
			expect(step.show).not.toHaveProperty('neck-box-front-top');
			const oneOnly = learnerView(step, lesson, { ...asked, neckBox: false }).show;
			expect(oneOnly).not.toHaveProperty('neck-box-front-top');
			expect(Object.keys(oneOnly).some((id) => id.startsWith('ball-box'))).toBe(false);
		}
	});
});
