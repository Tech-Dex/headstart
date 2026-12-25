import { expect, describe, it } from 'vitest';
import { lesson, step } from '#lib/guides/head/spec-helpers.ts';

describe('full construction', () => {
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
	});

	it('starts flat: no form at Step 1, the bare ball from Step 2, no sides from Step 11, jaw and chin from Step 14, soft sides from Step 20, the cheekbone from Step 21, then one feature per Step', () => {
		expect(lesson.steps.map((s) => s.form)).toEqual([
			'none',
			'ball',
			'ball',
			'ball',
			'ball',
			'ball',
			'ball',
			'ball',
			'ball',
			'ball',
			'sliced',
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

	it('warns that proportions differ on every Step that sets a proportion of the head', () => {
		expect(lesson.steps.filter((s) => s.proportionNote).map((s) => s.slug)).toEqual([
			'slice-centre',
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
	});

	it('carries a lens note on the brow line, chord and centre line Steps only', () => {
		expect(lesson.steps.filter((s) => s.lensNote).map((s) => s.slug)).toEqual([
			'brow-line',
			'ear-to-ear-axis',
			'centre-line'
		]);
	});
});
