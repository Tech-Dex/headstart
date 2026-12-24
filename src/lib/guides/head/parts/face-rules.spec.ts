import { expect, describe, it } from 'vitest';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import {
	fieldOf,
	lesson,
	line,
	step,
	sub,
	ends,
	distanceToPolyline,
	tickHeight
} from '#lib/guides/head/spec-helpers.ts';

describe('face rules', () => {
	const rules = step('face-rules');
	const face = fieldOf(rules.form);
	const record = (id: string) => lesson.points.find((p) => p.id === id)!;

	// the nose rule ends on the old edge of the flat side, which the soft side took off
	const OFF_EDGE = 0.02;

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
				expect(Math.hypot(...sub(a, b)), id).toBeLessThan(id === 'nose-rule' ? OFF_EDGE : 0.005);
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

	it.each([
		[0.1, '46%'],
		[-0.1, '44%']
	])(
		'labels a moved corner of the mouth with a whole percentage: Chin length %d',
		(chinLength, label) => {
			const { records } = resolveHead({ ...NEUTRAL, chinLength });
			expect(records.points.find(({ id }) => id === 'mouth-corner')!.label).toBe(label);
		}
	);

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
		for (const { show } of [
			step('jaw-near-side'),
			step('jaw-far-side'),
			rules,
			resolveHead(NEUTRAL).free
		])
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
