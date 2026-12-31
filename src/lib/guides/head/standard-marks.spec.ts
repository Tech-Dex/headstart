import { describe, expect, it } from 'vitest';
import { shapeNotes } from '#lib/guides/lesson.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL, SHAPE_SETTINGS, type Shape } from '#lib/guides/head/shape.ts';
import { close, LEARNER_SHAPES, mix, LOW, HIGH } from '#lib/guides/head/spec-helpers.ts';

const resolved = (change: Partial<Shape>) => resolveHead({ ...NEUTRAL, ...change });
const stepOf = (address: string, change: Partial<Shape>) => {
	const [lesson, slug] = address.split('/');
	return resolved(change)
		.lessons.find(({ id }) => id === lesson)!
		.steps.find((step) => step.slug === slug)!;
};
const notes = (address: string, change: Partial<Shape>) => shapeNotes(stepOf(address, change));

// each Step that places a mark, and the settings that move it off its standard place
const ROWS: readonly [address: string, name: string, movedBy: readonly (keyof Shape)[]][] = [
	['construction/levels', 'Chin', ['chinLength']],
	['construction/chin-point', 'Chin, C', ['chinForward']],
	['construction/chin-point', 'End of the chin', ['chinWidth', 'chinForward']],
	['construction/jaw-near-side', 'Jaw corner', ['jawWidth']],
	['construction/face-rules', 'Eyes', ['chinLength']],
	['construction/face-dots', 'Eyes', ['eyeSpacing']],
	// not Chin width: the mouth rule ends above the jaw corners, on the part of the jaw line that Chin width leaves alone
	['construction/face-dots', 'Corner of the mouth', ['chinLength', 'jawWidth', 'mouthWidth']],
	['construction/face-dots', 'Wing of the nose', ['noseWidth']],
	['construction/eye-hollows', 'Inner side', ['hollowSize', 'eyeSpacing']],
	['construction/eye-hollows', 'Outer side', ['hollowSize', 'eyeSpacing']],
	['construction/eye-hollows', 'Bottom', ['hollowSize']],
	['construction/eyelids', 'Upper lid', ['eyeOpening']],
	['construction/eyelids', 'Lower lid', ['eyeOpening']],
	['construction/brows', 'Start', ['browHeight']],
	['construction/brows', 'Peak', ['browHeight', 'browArch']],
	['construction/brows', 'Tail', ['browHeight', 'eyeSpacing', 'noseWidth']],
	['construction/nose', 'Tip', ['noseOut', 'noseTip']],
	['construction/mouth-depth', 'Front', ['noseOut', 'mouthForward']],
	['construction/mouth', 'Upper lip', ['upperLip']],
	['construction/mouth', 'Lower lip', ['lowerLip']],
	['simple/heights', 'Chin', ['chinLength']],
	['simple/jaw', 'Chin, C', ['chinForward']],
	['simple/jaw', 'End of the chin', ['chinWidth', 'chinForward']],
	['simple/jaw', 'Jaw corner', ['jawWidth']],
	['simple/face-rules', 'Eyes', ['chinLength']],
	['simple/eyes', 'Eyes', ['eyeSpacing']],
	['simple/brows', 'Start', ['browHeight']],
	['simple/brows', 'Peak', ['browHeight', 'browArch']],
	['simple/brows', 'Tail', ['browHeight']],
	['simple/nose', 'Tip', ['noseOut', 'noseTip']],
	['simple/nose', 'Wing of the nose', ['eyeSpacing', 'noseWidth']],
	['simple/mouth', 'Upper lip', ['upperLip']],
	['simple/mouth', 'Front', ['noseOut', 'mouthForward']],
	['simple/mouth', 'Lower lip', ['lowerLip']],
	['construction/ears', 'Back corner', ['earsOut']],
	['construction/ears', 'Lobe', ['earLength']],
	['simple/ears', 'Back corner', ['earsOut']],
	['simple/ears', 'Lobe', ['earLength']],
	['neck/neck-base', 'Side of the neck', ['neckWidth']]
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

	it('says where the skin lies when the cheek is hollow or full, on the Step that places the lower mark only', () => {
		const noted = (cheeks: number) =>
			resolved({ cheeks }).lessons.flatMap(({ id, steps }) =>
				steps.flatMap((step) => shapeNotes(step).map((line) => [`${id}/${step.slug}`, line]))
			);
		expect(noted(0)).toEqual([]);
		for (const cheeks of [LOW.cheeks, -0.01])
			expect(noted(cheeks)).toEqual([
				[
					'construction/cheekbone',
					'Lower mark and its two lines: they keep their standard place. Your cheek is hollow, so they stand off the skin.'
				]
			]);
		for (const cheeks of [0.01, HIGH.cheeks])
			expect(noted(cheeks)).toEqual([
				[
					'construction/cheekbone',
					'Lower mark and its two lines: they keep their standard place. Your cheek is full, so they lie under the skin.'
				]
			]);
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
			for (const address of ['construction/face-rules', 'simple/face-rules'])
				expect(notes(address, { chinLength })).toEqual([height]);
			expect(notes('construction/face-dots', { chinLength })).toEqual([
				`Corner of the mouth: 0.01 R further ${corner} than the standard place.`
			]);
		}
	});

	it('says how far a wider or narrower chin and jaw are from their quarters', () => {
		for (const [chinWidth, jawWidth, chin, jaw] of [
			[0.2, -0.1, 'out', 'in'],
			[-0.2, 0.1, 'in', 'out']
		] as const) {
			const end = `End of the chin: 0.05 R further ${chin} than the standard place.`;
			const corner = `Jaw corner: 0.06 R further ${jaw} than the standard place.`;
			expect(notes('construction/chin-point', { chinWidth, jawWidth })).toEqual([end]);
			expect(notes('construction/jaw-near-side', { chinWidth, jawWidth })).toEqual([corner]);
			expect(notes('simple/jaw', { chinWidth, jawWidth })).toEqual([end, corner]);
		}
		// the mouth keeps its width while its rule gets longer or shorter
		expect(notes('construction/face-dots', { jawWidth: 0.1 })).toEqual([
			'Corner of the mouth: 0.02 R further in than the standard place.'
		]);
		expect(notes('construction/face-dots', { jawWidth: -0.1 })).toEqual([
			'Corner of the mouth: 0.02 R further out than the standard place.'
		]);
	});

	it('says how far the eyes are from their quarters, and their height on the Step before', () => {
		for (const [eyeSpacing, eyes, back] of [
			[0.1, 'out', 'in'],
			[-0.1, 'in', 'out']
		] as const) {
			for (const address of ['construction/face-dots', 'simple/eyes'])
				expect(notes(address, { eyeSpacing })).toEqual([
					`Eyes: 0.04 R further ${eyes} than the standard place.`
				]);
			expect(notes('construction/brows', { eyeSpacing })).toEqual([
				`Tail: 0.01 R further ${back} than the standard place.`
			]);
			expect(notes('simple/nose', { eyeSpacing })).toEqual([
				`Wing of the nose: 0.04 R further ${back} than the standard place.`
			]);
			// halfway to the corner that the learner has already drawn
			expect(notes('construction/eye-hollows', { eyeSpacing })).toEqual([
				`Inner side: 0.02 R further ${eyes} than the standard place.`,
				`Outer side: 0.02 R further ${eyes} than the standard place.`
			]);
		}
		const both = { eyeSpacing: 0.1, chinLength: 0.1 };
		expect(notes('construction/face-rules', both)).toEqual([
			'Eyes: 0.03 R higher than the standard place.'
		]);
		expect(notes('construction/face-dots', both)).toEqual([
			'Eyes: 0.04 R further out than the standard place.',
			'Corner of the mouth: 0.01 R further out than the standard place.'
		]);
	});

	it('says how far a bigger hollow and more open lids are from their marks', () => {
		expect(notes('construction/eye-hollows', { hollowSize: 0.1 })).toEqual([
			'Inner side: 0.03 R further in than the standard place.',
			'Outer side: 0.03 R further out than the standard place.',
			'Bottom: 0.03 R lower than the standard place.'
		]);
		expect(notes('construction/eyelids', { eyeOpening: 0.25 })).toEqual([
			'Upper lid: 0.02 R higher than the standard place.',
			'Lower lid: 0.01 R lower than the standard place.'
		]);
		expect(notes('construction/eyelids', { eyeOpening: -0.25 })).toEqual([
			'Upper lid: 0.02 R lower than the standard place.',
			'Lower lid: 0.01 R higher than the standard place.'
		]);
	});

	it('says how far a higher, lower or more bent brow is from its marks', () => {
		for (const address of ['construction/brows', 'simple/brows']) {
			expect(notes(address, { browHeight: 0.5 })).toEqual([
				'Start: 0.04 R higher than the standard place.',
				'Peak: 0.04 R higher than the standard place.',
				'Tail: 0.04 R higher than the standard place.'
			]);
			expect(notes(address, { browHeight: -0.5, browArch: -1 })).toEqual([
				'Start: 0.04 R lower than the standard place.',
				'Peak: 0.08 R lower than the standard place.',
				'Tail: 0.04 R lower than the standard place.'
			]);
			expect(notes(address, { browArch: 1 })).toEqual([
				'Peak: 0.04 R higher than the standard place.'
			]);
			expect(notes(address, { browThickness: 0.5 })).toEqual([]);
		}
	});

	it('says how far a wider nose is from its quarter and from the eye corners', () => {
		for (const [noseWidth, way] of [
			[0.15, 'out'],
			[-0.15, 'in']
		] as const) {
			for (const address of ['construction/face-dots', 'simple/nose'])
				expect(notes(address, { noseWidth })).toEqual([
					`Wing of the nose: 0.03 R further ${way} than the standard place.`
				]);
			// the line from the wing past the outer corner turns the other way above the corner
			expect(notes('construction/brows', { noseWidth })).toEqual([
				`Tail: 0.01 R further ${way} than the standard place.`
			]);
		}
	});

	it('gives one line for a tip that moved forward and up or down', () => {
		for (const address of ['construction/nose', 'simple/nose']) {
			expect(notes(address, { noseOut: 0.15 })).toEqual([
				'Tip: 0.04 R further forward than the standard place.'
			]);
			expect(notes(address, { noseTip: 15 })).toEqual([
				'Tip: 0.06 R higher and 0.01 R further back than the standard place.'
			]);
			expect(notes(address, { noseOut: 0.15, noseTip: -15 })).toEqual([
				'Tip: 0.07 R lower and 0.03 R further forward than the standard place.'
			]);
			expect(stepOf(address, { noseOut: 0.15, noseTip: -15 }).moved[0]!.bars).toHaveLength(2);
			expect(notes(address, { noseBridge: 0.04 })).toEqual([]);
		}
	});

	it('says how far the mouth is from a third of a longer or shorter nose', () => {
		for (const address of ['construction/mouth-depth', 'simple/mouth']) {
			expect(notes(address, { noseOut: 0.15 })).toEqual([
				'Front: 0.01 R further back than the standard place.'
			]);
			expect(notes(address, { noseOut: -0.15 })).toEqual([
				'Front: 0.01 R further forward than the standard place.'
			]);
		}
	});

	it('says how far a wider mouth is from its mark on the mouth rule', () => {
		expect(notes('construction/face-dots', { mouthWidth: 0.15 })).toEqual([
			'Corner of the mouth: 0.04 R further out than the standard place.'
		]);
		expect(notes('construction/face-dots', { mouthWidth: -0.15 })).toEqual([
			'Corner of the mouth: 0.04 R further in than the standard place.'
		]);
	});

	it('says how far fuller lips and a mouth further forward are from their marks', () => {
		const front = 'Front: 0.02 R further forward than the standard place.';
		const [upper, lower] = [
			'Upper lip: 0.03 R higher than the standard place.',
			'Lower lip: 0.03 R lower than the standard place.'
		];
		const full = { upperLip: 0.25, lowerLip: 0.25, mouthForward: 0.25 };
		expect(notes('construction/mouth-depth', full)).toEqual([front]);
		expect(notes('construction/mouth', full)).toEqual([upper, lower]);
		expect(notes('simple/mouth', full)).toEqual([upper, front, lower]);
		for (const address of ['construction/mouth', 'simple/mouth'])
			expect(notes(address, { upperLip: -0.25, lowerLip: -0.25 })).toEqual([
				'Upper lip: 0.03 R lower than the standard place.',
				'Lower lip: 0.03 R higher than the standard place.'
			]);
		// a quarter of the 0.083 R in front of F, on top of the move that a shorter nose gives
		expect(notes('simple/mouth', { mouthForward: 0.25, noseOut: -0.15 })).toEqual([
			'Front: 0.03 R further forward than the standard place.'
		]);
	});

	it('gives the height of a lid that a low brow holds down', () => {
		expect(
			notes('construction/eyelids', { eyeOpening: 0.25, browHeight: -0.5, browArch: -1 })
		).toEqual([
			'Upper lid: 0.02 R lower than the standard place.',
			'Lower lid: 0.01 R lower than the standard place.'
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
		for (const [, values] of LEARNER_SHAPES) {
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
		for (const [, values] of LEARNER_SHAPES) {
			const { records } = resolved(values);
			const ends = (id: string) => records.lines.find((line) => line.id === id)!.points!;
			const standard = (id: string) => records.standards!.find((each) => each.id === id)!.at;
			const [axis, foot] = ends('jaw-in');
			for (const met of ['face-drop', 'chin-forward', 'nose-to-chin'])
				expect(close(standard('chin-point'), ends(met)[1]!, 1e-9), met).toBe(true);
			expect(close(standard('chin-point'), ends('chin-half')[0]!, 1e-9)).toBe(true);
			expect(close(standard('jaw-corner'), mix(axis!, foot!, 3 / 4), 1e-9)).toBe(true);
			for (const carried of ['chin-half', 'quarter-down'])
				expect(close(standard('chin-end'), ends(carried)[1]!, 1e-9)).toBe(true);
		}
	});

	it('say how far forward the chin and its two ends are', () => {
		for (const address of ['construction/chin-point', 'simple/jaw']) {
			expect(notes(address, { chinForward: 0.1, chinWidth: 0.2 })).toEqual([
				'Chin, C: 0.1 R further forward than the standard place.',
				'End of the chin: 0.05 R further out and 0.1 R further forward than the standard place.'
			]);
			expect(notes(address, { chinForward: -0.1 })).toEqual([
				'Chin, C: 0.1 R further back than the standard place.',
				'End of the chin: 0.1 R further back than the standard place.'
			]);
		}
	});

	it('show on both sides, after their rules and before the jaw line that runs to the real marks', () => {
		const change = { chinWidth: 0.2, chinForward: 0.1, jawWidth: 0.1 };
		for (const addresses of [
			['construction/chin-point', 'construction/jaw-near-side'],
			['simple/jaw']
		]) {
			const steps = addresses.map((address) => stepOf(address, change));
			const step = steps.at(-1)!;
			for (const id of ['chin-end', 'far-chin-end', 'jaw-corner', 'far-jaw-corner'])
				expect(steps.map(({ show }) => show[id])).toContain('bold');
			const drawn = steps.flatMap(({ drawIn }) => drawIn);
			const at = (id: string) => drawn.findIndex((item) => [item].flat().includes(id));
			expect(at('jaw-in')).toBeLessThan(at('jaw-corner'));
			expect(at('chin-half')).toBeLessThan(at('chin-end'));
			for (const id of ['chin-end', 'jaw-corner']) {
				expect(at(id)).toBeGreaterThan(-1);
				expect(at(id)).toBeLessThan(at('jaw-line'));
			}
			const line = step.lines.find(({ id }) => id === 'jaw-line')!.points!;
			for (const { real, standard } of steps.flatMap(({ moved }) => moved))
				if (standard.id !== 'chin-point') expect(line).toContainEqual(real);
			const edge = stepOf('construction/jaw-far-side', { chinForward: 0.1 });
			const [far, near] = edge.lines.find(({ id }) => id === 'chin-edge')!.points!;
			const c = edge.points.find(({ id }) => id === 'chin-point')!.at;
			expect(close(mix(far!, near!, 1 / 2), c, 1e-9)).toBe(true);
			expect(at('face-drop')).toBeLessThan(at('chin-point'));
		}
	});

	it('are no tick on Neutral: a dot at the jaw corner and nothing at the end of the chin', () => {
		for (const address of ['construction/jaw-near-side', 'simple/jaw']) {
			expect(stepOf(address, {}).show['jaw-corner']).toBe('bold');
		}
		for (const address of ['construction/chin-point', 'simple/jaw']) {
			const { show, drawIn } = stepOf(address, {});
			expect(show).not.toHaveProperty('chin-end');
			expect(drawIn.flat()).not.toContain('chin-end');
		}
	});
});

describe('the Standard marks of the eyes', () => {
	it('are where the drawn lines of their rules put them, on every shape', () => {
		for (const [, values] of LEARNER_SHAPES) {
			const { records } = resolved(values);
			const ends = (id: string) => records.lines.find((line) => line.id === id)!.points!;
			const middle = (id: string) => mix(ends(id)[0]!, ends(id)[1]!, 0.5);
			const standard = (id: string) => records.standards!.find((each) => each.id === id)!.at;
			const at = (id: string) => records.points.find((each) => each.id === id)!.at;

			expect(close(standard('eye-pupil'), middle('eye-half'), 1e-9)).toBe(true);
			// the middle of the outer one of three equal parts
			const [far, near] = ends('eye-thirds');
			expect(close(standard('middle-mark-back'), mix(far!, near!, 5 / 6), 1e-9)).toBe(true);
			for (const side of ['in', 'out'])
				expect(standard(`hollow-${side}-mark`)[0]).toBeCloseTo(middle(`hollow-${side}`)[0], 9);
			const [top, bottom] = ends('eye-heights');
			const eighths = (n: number) => mix(top!, bottom!, n / 8);
			expect(standard('hollow-bottom')[1]).toBeCloseTo(bottom![1], 9);
			expect(close(standard('upper-lid-height'), eighths(2), 1e-9)).toBe(true);
			expect(close(standard('lower-lid-height'), eighths(5), 1e-9)).toBe(true);
			for (const [mark, rule] of [
				['brow-start', 'brow-start-forward'],
				['brow-peak', 'brow-peak-forward'],
				['brow-tail', 'brow-reach']
			] as const)
				expect(close(standard(mark), ends(rule)[1]!, 1e-9), mark).toBe(true);
			for (const mark of ['brow-start', 'brow-tail', 'simple-brow-tail'])
				expect(standard(mark)[1]).toBeCloseTo(eighths(1)[1], 9);
			expect(ends('brow-rule')[0]![1]).toBeCloseTo(eighths(1)[1], 9);
			expect(standard('brow-peak')[1]).toBeCloseTo(0, 9);
			expect(standard('wing')[0]).toBeCloseTo(at('inner-corner')[0], 9);
		}
	});

	it('leave the tail of the brow on the straight line past the outer corner, seen from the front', () => {
		for (const eyeSpacing of [-0.1, 0.1]) {
			const { lines, points } = stepOf('construction/brows', { eyeSpacing });
			const [wing, tail] = lines.find(({ id }) => id === 'brow-reach')!.points!;
			const corner = points.find(({ id }) => id === 'outer-mark')!.at;
			const t = (corner[1] - wing![1]) / (tail![1] - wing![1]);
			expect(mix(wing!, tail!, t)[0]).toBeCloseTo(corner[0], 9);
		}
	});

	it('draw in after their rules and before the lines that run to the real marks', () => {
		for (const [address, change, order] of [
			['construction/face-dots', { eyeSpacing: 0.1 }, ['eye-half', 'eye-pupil']],
			[
				'construction/eye-hollows',
				{ hollowSize: 0.1 },
				[
					'hollow-in',
					'hollow-in-mark',
					'hollow-out',
					'hollow-out-mark',
					'hollow-bottom',
					'hollow-rim'
				]
			],
			[
				'construction/eyelids',
				{ eyeOpening: 0.25 },
				['upper-lid-height', 'upper-lid', 'lower-lid']
			],
			[
				'construction/brows',
				{ browHeight: 0.5 },
				[
					'brow-start-forward',
					'brow-start',
					'brow-peak-forward',
					'brow-peak',
					'brow-reach',
					'brow-tail',
					'brow'
				]
			],
			['simple/brows', { browHeight: 0.5 }, ['brow-start', 'brow-peak', 'brow-tail', 'brow']],
			['simple/eyes', { eyeSpacing: 0.1 }, ['eye-thirds', 'middle-mark-back', 'eyeball']],
			['simple/nose', { eyeSpacing: 0.1 }, ['wing', 'nose-side']]
		] as const) {
			const { drawIn, show } = stepOf(address, change);
			const at = order.map((id) => drawIn.findIndex((item) => [item].flat().includes(id)));
			expect(at, address).not.toContain(-1);
			expect(at, address).toEqual(at.toSorted((a, b) => a - b));
			for (const id of order) expect(show[id], id).toBe('bold');
		}
	});

	it('add no tick to the hollows, the lids and the simple eyes on Neutral', () => {
		for (const [address, ids] of [
			['construction/eye-hollows', ['hollow-in-mark', 'hollow-out-mark', 'hollow-bottom']],
			['construction/eyelids', ['upper-lid-height', 'lower-lid-height']],
			['simple/eyes', ['middle-mark-back']]
		] as const) {
			const { show, drawIn } = stepOf(address, {});
			for (const id of ids) {
				expect(show).not.toHaveProperty(id);
				expect(drawIn.flat()).not.toContain(id);
			}
		}
	});
});

describe('the Standard marks of the nose', () => {
	it('are where the drawn lines of their rules put them, on every shape', () => {
		for (const [, values] of LEARNER_SHAPES) {
			const { records } = resolved(values);
			const ends = (id: string) => records.lines.find((line) => line.id === id)!.points!;
			const standard = (id: string) => records.standards!.find((each) => each.id === id)!.at;
			const at = (id: string) => records.points.find((each) => each.id === id)!.at;
			const [middle, end] = ends('nose-half');
			expect(close(standard('nose-wing'), mix(middle!, end!, 1 / 4), 1e-9)).toBe(true);
			expect(close(standard('nose-tip'), ends('nose-out')[1]!, 1e-9)).toBe(true);
			expect(close(ends('bridge')[1]!, at('nose-tip'), 1e-9)).toBe(true);
			const [base, under] = ends('nose-out-thirds');
			expect(under![2]).toBeCloseTo(at('nose-tip')[2], 9);
			const [top, foot] = ends('mouth-drop');
			expect(close(top!, mix(base!, under!, 1 / 3), 1e-9)).toBe(true);
			expect(close(standard('mouth-front'), foot!, 1e-9)).toBe(true);
			expect(foot![1]).toBeCloseTo(at('mouth-front')[1], 9);
		}
	});

	it('draw in after their rules and before the lines that run to the real marks', () => {
		for (const [address, change, order] of [
			['construction/face-dots', { noseWidth: 0.15 }, ['nose-half', 'nose-wing']],
			['construction/nose', { noseOut: 0.15 }, ['nose-out', 'nose-tip', 'bridge']],
			['simple/nose', { noseOut: 0.15 }, ['nose-out', 'nose-tip', 'bridge']],
			['construction/mouth-depth', { noseOut: 0.15 }, ['mouth-drop', 'mouth-front', 'mouth-bend']],
			[
				'simple/mouth',
				{ noseOut: 0.15 },
				['nose-out-thirds', 'mouth-front', 'lip-heights', 'mouth-line']
			]
		] as const) {
			const { drawIn, show } = stepOf(address, change);
			const at = order.map((id) => drawIn.findIndex((item) => [item].flat().includes(id)));
			expect(at, address).not.toContain(-1);
			expect(at, address).toEqual(at.toSorted((a, b) => a - b));
			for (const id of order) expect(show[id], id).toBe('bold');
		}
	});
});

describe('the Standard marks of the lips', () => {
	it('are the first and the third of the six parts, on every shape', () => {
		for (const [, values] of LEARNER_SHAPES) {
			const { records } = resolved(values);
			const [top, foot] = records.lines.find(({ id }) => id === 'lip-heights')!.points!;
			const standard = (id: string) => records.standards!.find((each) => each.id === id)!.at;
			expect(close(standard('upper-lip-height'), mix(top!, foot!, 1 / 6), 1e-9)).toBe(true);
			expect(close(standard('lower-lip-height'), mix(top!, foot!, 3 / 6), 1e-9)).toBe(true);
		}
	});

	it('draw in after the six parts and before the curves that run to the real marks', () => {
		for (const [address, order] of [
			[
				'construction/mouth',
				['lip-heights', 'upper-lip-height', 'lower-lip-height', 'upper-lip-level', 'mouth-line']
			],
			['simple/mouth', ['lip-heights', 'upper-lip-height', 'lower-lip-height', 'mouth-line']]
		] as const) {
			const { drawIn, show } = stepOf(address, { upperLip: 0.25, lowerLip: 0.25 });
			const at = order.map((id) => drawIn.findIndex((item) => [item].flat().includes(id)));
			expect(at, address).not.toContain(-1);
			expect(at, address).toEqual(at.toSorted((a, b) => a - b));
			for (const id of order) expect(show[id], id).toBe('bold');
		}
	});

	it('are no tick on Neutral, where the curves carry the number of their mark', () => {
		const tags = (change: Partial<Shape>) =>
			stepOf('construction/mouth', change).lines.flatMap(({ id, tag }) =>
				id.endsWith('-lip-level') ? [tag] : []
			);
		for (const address of ['construction/mouth', 'simple/mouth'])
			for (const id of ['upper-lip-height', 'lower-lip-height']) {
				const { show, drawIn } = stepOf(address, {});
				expect(show).not.toHaveProperty(id);
				expect(drawIn.flat()).not.toContain(id);
			}
		expect(tags({})).toEqual(['1', '3']);
		expect(tags({ upperLip: 0.25 })).toEqual([undefined, '3']);
		// a move that reads 0 R
		expect(tags({ upperLip: 0.02 })).toEqual(['1', '3']);
	});

	it('leave each lip on its curve round the mouth, at the height of its real mark', () => {
		for (const [, values] of LEARNER_SHAPES) {
			const { records } = resolved(values);
			const heights = (id: string) =>
				records.lines.find((line) => line.id === id)!.points!.map(([, y]) => y);
			const real = (id: string) => records.points.find((each) => each.id === id)!.at[1];
			for (const y of heights('upper-lip-level'))
				expect(y).toBeCloseTo(real('upper-lip-height'), 9);
			for (const y of heights('lower-lip-level'))
				expect(y).toBeCloseTo(real('lower-lip-height'), 9);
			expect(Math.max(...heights('upper-lip-edge'))).toBeCloseTo(real('upper-lip-height'), 3);
			expect(Math.min(...heights('lower-lip-edge'))).toBeCloseTo(real('lower-lip-height'), 3);
		}
	});
});
