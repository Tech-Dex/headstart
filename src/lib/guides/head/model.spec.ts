import { describe, expect, it } from 'vitest';
import { resolveHead } from '#lib/guides/head/model.ts';

describe('head model', () => {
	it('builds the construction lesson from the ball', () => {
		const lesson = resolveHead().lessons[0]!;
		expect(lesson.id).toBe('construction');
		expect(lesson.steps.map((step) => step.slug)).toEqual([
			'ball',
			'face-point',
			'middle-plane',
			'up-down-axis'
		]);
	});

	it('fills caption numbers from the ball and names their drawn reference', () => {
		const ball = resolveHead().lessons[0]!.steps[0]!;
		expect(ball.caption).toContain('this rod is 1 R.');
		expect(ball.numbers).toMatchObject([{ id: 'radius', source: 'measured', ref: 'radius' }]);
	});

	it('shows the finished construction in the Free view', () => {
		const { free } = resolveHead();
		expect(free.lines.map((line) => line.id)).toContain('up-down-axis');
		expect(Object.values(free.show)).not.toContain('bold');
	});
});
