import { describe, expect, it } from 'vitest';
import { settingCases } from '#lib/guides/lesson.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL, SHAPE_SETTINGS, type Shape } from '#lib/guides/head/shape.ts';
import { close, mix } from '#lib/guides/head/spec-helpers.ts';

const resolved = (change: Partial<Shape>) => resolveHead({ ...NEUTRAL, ...change });
const stepOf = (address: string, change: Partial<Shape>) => {
	const [lesson, slug] = address.split('/');
	return resolved(change)
		.lessons.find(({ id }) => id === lesson)!
		.steps.find((step) => step.slug === slug)!;
};
const notes = (address: string, change: Partial<Shape>) =>
	stepOf(address, change).moved.map(({ note }) => note);

// each Step that places a mark, and the settings that move it off its standard place
const ROWS: readonly [address: string, name: string, movedBy: readonly (keyof Shape)[]][] = [
	['construction/levels', 'Chin', ['chinLength']],
	['construction/jaw-near-side', 'End of the chin', ['chinWidth']],
	['construction/jaw-near-side', 'Jaw corner', ['jawWidth']],
	['construction/face-rules', 'Eyes', ['chinLength']],
	// not Chin width: the mouth rule ends above the jaw corners, on the part of the jaw line that Chin width leaves alone
	['construction/face-rules', 'Corner of the mouth', ['chinLength', 'jawWidth']],
	['simple/heights', 'Chin', ['chinLength']],
	['simple/jaw', 'End of the chin', ['chinWidth']],
	['simple/jaw', 'Jaw corner', ['jawWidth']],
	['simple/face-rules', 'Eyes', ['chinLength']],
	['construction/ears', 'Back corner', ['earsOut']],
	['construction/ears', 'Lobe', ['earLength']],
	['simple/ears', 'Back corner', ['earsOut']],
	['simple/ears', 'Lobe', ['earLength']]
];

describe('the Shape note', () => {
	it('names a mark on its own Steps when a setting moves it, and on no other', () => {
		for (const { id, min, max } of SHAPE_SETTINGS)
			for (const value of [min, max]) {
				const found = resolved({ [id]: value }).lessons.flatMap((lesson) =>
					lesson.steps.flatMap(({ slug, moved }) =>
						moved.map(({ standard }) => `${lesson.id}/${slug} ${standard.name}`)
					)
				);
				const expected = ROWS.filter(([, , movedBy]) => movedBy.includes(id));
				expect(found.sort(), `${id} ${value}`).toEqual(
					expected.map(([address, name]) => `${address} ${name}`).sort()
				);
			}
	});

	it('gives one line for each mark, with every direction it moved in', () => {
		for (const address of ['construction/ears', 'simple/ears']) {
			expect(notes(address, { earLength: 0.15 })).toEqual([
				'Lobe: 0.1 R lower than the standard place.'
			]);
			expect(notes(address, { earLength: -0.15, earsOut: 0.5 })).toEqual([
				'Back corner: 0.06 R further out and 0.03 R further forward than the standard place.',
				'Lobe: 0.1 R higher than the standard place.'
			]);
			expect(notes(address, { earsOut: -0.5 })).toEqual([
				'Back corner: 0.06 R further in and 0.02 R further back than the standard place.'
			]);
		}
	});

	it('says how far a longer or shorter chin is from one more equal gap, and the eyes from halfway', () => {
		for (const [chinLength, chin, eyes, corner] of [
			[0.1, 'lower', 'higher', 'out'],
			[-0.1, 'higher', 'lower', 'in']
		] as const) {
			for (const address of ['construction/levels', 'simple/heights'])
				expect(notes(address, { chinLength })).toEqual([
					`Chin: 0.07 R ${chin} than the standard place.`
				]);
			const height = `Eyes: 0.03 R ${eyes} than the standard place.`;
			expect(notes('simple/face-rules', { chinLength })).toEqual([height]);
			expect(notes('construction/face-rules', { chinLength })).toEqual([
				height,
				`Corner of the mouth: 0.01 R further ${corner} than the standard place.`
			]);
		}
	});

	it('says how far a wider or narrower chin and jaw are from their quarters', () => {
		for (const address of ['construction/jaw-near-side', 'simple/jaw']) {
			expect(notes(address, { chinWidth: 0.2, jawWidth: -0.1 })).toEqual([
				'End of the chin: 0.05 R further out than the standard place.',
				'Jaw corner: 0.06 R further in than the standard place.'
			]);
			expect(notes(address, { chinWidth: -0.2, jawWidth: 0.1 })).toEqual([
				'End of the chin: 0.05 R further in than the standard place.',
				'Jaw corner: 0.06 R further out than the standard place.'
			]);
		}
		// the mouth keeps its width while its rule gets longer or shorter
		expect(notes('construction/face-rules', { jawWidth: 0.1 })).toEqual([
			'Corner of the mouth: 0.02 R further in than the standard place.'
		]);
		expect(notes('construction/face-rules', { jawWidth: -0.1 })).toEqual([
			'Corner of the mouth: 0.02 R further out than the standard place.'
		]);
	});

	it('says nothing about a move that would read 0 R', () => {
		// 0.0033 R out
		const step = stepOf('simple/ears', { earsOut: 0.03 });
		expect(step.moved).toEqual([]);
		expect(step.nearOnly).toEqual(['ear-corner', 'far-ear-corner']);
	});

	it('is empty in the Free view, which shows no mark of its own', () => {
		const { free } = resolved({ earLength: 0.15, earsOut: 0.5 });
		expect(free.moved).toEqual([]);
		expect(free.show).not.toHaveProperty('ear-lobe');
	});
});

describe('the Standard mark of the ear', () => {
	it('is where the drawn lines of its rule put it, on every shape', () => {
		for (const values of settingCases(SHAPE_SETTINGS)) {
			const { records } = resolved(values);
			const middle = (id: string) => {
				const [a, b] = records.lines.find((line) => line.id === id)!.points!;
				return mix(a!, b!, 0.5);
			};
			const noseBase = records.points.find(({ id }) => id === 'tick-nose')!.at[1];
			const standard = (id: string) => records.standards!.find((each) => each.id === id)!;
			const [corner, lobe] = [standard('ear-corner'), standard('ear-lobe')];
			expect(corner.at[0]).toBeCloseTo(middle('ear-out')[0], 9);
			expect(corner.at[2]).toBeCloseTo(middle('ear-wide')[2], 9);
			expect(lobe.at[1]).toBeCloseTo(noseBase, 9);
		}
	});

	it('is where the two halves meet, with the back line at the real corner', () => {
		const { moved, lines } = stepOf('construction/ears', { earsOut: 0.5 });
		const { standard, real } = moved[0]!;
		expect(close(standard.at, [0.875, 0, -0.330719], 1e-5)).toBe(true);
		expect(close(real, [0.9375, 0, -0.299739], 1e-5)).toBe(true);
		const end = (id: string) => lines.find((line) => line.id === id)!.points!.at(-1)!;
		for (const carry of ['ear-carry-back', 'ear-carry-out'])
			expect(close(end(carry), standard.at)).toBe(true);
		expect(lines.find(({ id }) => id === 'ear-back')!.points![0]).toEqual(real);
	});

	it('is at the height of the nose base for the lobe, straight above or below it', () => {
		const { standard, real } = stepOf('simple/ears', { earLength: 0.15 }).moved[0]!;
		expect(standard.at[1]).toBeCloseTo(-0.661438, 5);
		expect(real[1]).toBeCloseTo(-0.760654, 5);
		expect([standard.at[0], standard.at[2]]).toEqual([real[0], real[2]]);
	});

	it('shows both sides and draws in after the lines of its rule, before the ear', () => {
		const { show, drawIn, nearOnly } = stepOf('construction/ears', {
			earsOut: 0.5,
			earLength: 0.15
		});
		for (const id of ['ear-corner', 'far-ear-corner', 'ear-lobe', 'far-ear-lobe'])
			expect(show[id]).toBe('bold');
		expect(nearOnly).toEqual([]);
		const at = (id: string) => drawIn.findIndex((item) => [item].flat().includes(id));
		const order = ['ear-carry-out', 'ear-corner', 'ear-back', 'ear-lobe', 'ear'].map(at);
		expect(order).toEqual([...order].sort((a, b) => a - b));
		expect(order[0]).toBeGreaterThan(-1);
	});

	it('is no tick on Neutral: a dot at the back corner and nothing at the lobe', () => {
		for (const address of ['construction/ears', 'simple/ears']) {
			const { show, drawIn } = stepOf(address, {});
			expect(show['ear-corner']).toBe('bold');
			expect(show).not.toHaveProperty('ear-lobe');
			expect(drawIn.flat()).not.toContain('ear-lobe');
		}
	});
});

describe('the Standard marks of a longer or shorter chin', () => {
	const heights = (address: string, chinLength: number) => {
		const { lines, points, moved } = stepOf(address, { chinLength });
		const ends = (id: string) => lines.find((line) => line.id === id)!.points!.map(([, y]) => y);
		return { ends, tick: (id: string) => points.find((each) => each.id === id)!.at[1], moved };
	};

	it.each([
		[0.1, -1.389],
		[-0.1, -1.2567]
	])('leave the chin of the learner on the proportion line everywhere: %d', (chinLength, chin) => {
		for (const { steps } of resolved({ chinLength }).lessons)
			for (const { lines, points } of steps) {
				const ruler = lines.find(({ id }) => id === 'proportion-line');
				if (ruler) expect(ruler.points![0]![1]).toBeCloseTo(chin, 3);
				const tick = points.find(({ id }) => id === 'tick-chin');
				if (tick) expect(tick.at[1]).toBeCloseTo(chin, 3);
			}
	});

	it('put the chin one more equal gap down', () => {
		for (const address of ['construction/levels', 'simple/heights']) {
			const { ends, moved } = heights(address, 0.1);
			const [low, high] = ends('gap-nose');
			expect(moved[0]!.standard.at[1]).toBeCloseTo(low! - (high! - low!), 6);
		}
	});

	it('put the eyes where the two equal halves down to the chin of the learner meet', () => {
		for (const address of ['construction/face-rules', 'simple/face-rules'])
			for (const chinLength of [-0.1, 0.1]) {
				const { ends, tick, moved } = heights(address, chinLength);
				const [[middle, top], [chin, same]] = [ends('half-upper'), ends('half-lower')];
				expect([top, chin]).toEqual([1, tick('tick-chin')]);
				expect(middle! - chin!).toBeCloseTo(top! - middle!, 9);
				expect(moved[0]!.standard.at[1]).toBeCloseTo(middle!, 9);
				expect(same).toBe(middle);
				// the eyes themselves stay
				expect(moved[0]!.real[1]).toBeCloseTo(-0.161438, 5);
				expect(ends('eye-rule')[0]).toBeCloseTo(-0.161438, 5);
			}
	});
});

describe('the Standard marks of the jaw', () => {
	it('are where the drawn lines of their rules put them, on every shape', () => {
		for (const values of settingCases(SHAPE_SETTINGS)) {
			const { records } = resolved(values);
			const ends = (id: string) => records.lines.find((line) => line.id === id)!.points!;
			const standard = (id: string) => records.standards!.find((each) => each.id === id)!.at;
			const [axis, foot] = ends('jaw-in');
			expect(close(standard('jaw-corner'), mix(axis!, foot!, 3 / 4), 1e-9)).toBe(true);
			for (const carried of ['chin-half', 'quarter-down'])
				expect(close(standard('chin-end'), ends(carried)[1]!, 1e-9)).toBe(true);
		}
	});

	it('show on both sides, after their rules and before the jaw line that runs to the real marks', () => {
		for (const address of ['construction/jaw-near-side', 'simple/jaw']) {
			const step = stepOf(address, { chinWidth: 0.2, jawWidth: 0.1 });
			for (const id of ['chin-end', 'far-chin-end', 'jaw-corner', 'far-jaw-corner'])
				expect(step.show[id]).toBe('bold');
			const at = (id: string) => step.drawIn.findIndex((item) => [item].flat().includes(id));
			expect(at('jaw-in')).toBeLessThan(at('jaw-corner'));
			expect(at('chin-half')).toBeLessThan(at('chin-end'));
			for (const id of ['chin-end', 'jaw-corner']) {
				expect(at(id)).toBeGreaterThan(-1);
				expect(at(id)).toBeLessThan(at('jaw-line'));
			}
			const line = step.lines.find(({ id }) => id === 'jaw-line')!.points!;
			for (const { real } of step.moved) expect(line).toContainEqual(real);
		}
	});

	it('are no tick on Neutral: a dot at the jaw corner and nothing at the end of the chin', () => {
		for (const address of ['construction/jaw-near-side', 'simple/jaw']) {
			const { show, drawIn } = stepOf(address, {});
			expect(show['jaw-corner']).toBe('bold');
			expect(show).not.toHaveProperty('chin-end');
			expect(drawIn.flat()).not.toContain('chin-end');
		}
	});
});
