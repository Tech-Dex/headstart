import { describe, expect, it } from 'vitest';
import {
	kept,
	drawnPoints,
	learnerView,
	resolveLesson,
	plainText,
	settingCases,
	view,
	type Line,
	type Records
} from '#lib/guides/lesson.ts';

describe('setting cases', () => {
	const settings = [
		{ id: 'a', label: 'A', min: 0, max: 2, step: 0.5, default: 1 },
		{ id: 'b', label: 'B', min: -1, max: 1, step: 0.1, default: 0 }
	];
	const cases = settingCases({ settings });

	it('are the defaults, each setting alone at both ends, all low and all high', () => {
		expect(cases.slice(0, 7)).toEqual([
			{ a: 1, b: 0 },
			{ a: 0, b: 0 },
			{ a: 2, b: 0 },
			{ a: 1, b: -1 },
			{ a: 1, b: 1 },
			{ a: 0, b: -1 },
			{ a: 2, b: 1 }
		]);
	});

	it('end with the starting points', () => {
		const start = { a: 0.5, b: 0.2 };
		expect(settingCases({ settings, startingPoints: [start] })).toEqual([...cases, start]);
	});

	it('then 20 mixed ones, the same every time, all different and spread over each range', () => {
		const mixed = cases.slice(7);
		expect(mixed).toHaveLength(20);
		expect(settingCases({ settings }).slice(7)).toEqual(mixed);
		expect(new Set(mixed.map(({ a, b }) => `${a} ${b}`)).size).toBe(20);
		for (const { id, min, max } of settings) {
			const values = mixed.map((values) => values[id]!);
			expect(Math.min(...values)).toBeGreaterThanOrEqual(min);
			expect(Math.max(...values)).toBeLessThanOrEqual(max);
			expect(Math.min(...values)).toBeLessThan(min + (max - min) / 5);
			expect(Math.max(...values)).toBeGreaterThan(max - (max - min) / 5);
		}
	});
});

describe('kept', () => {
	it('works a value out when it is first read, and only once', () => {
		let made = 0;
		const line = kept({
			id: 'l',
			get points() {
				made++;
				return [this.id];
			}
		});
		expect(made).toBe(0);
		expect([line.points, line.points]).toEqual([['l'], ['l']]);
		expect({ ...line }).toEqual({ id: 'l', points: ['l'] });
		expect(made).toBe(1);
	});
});

const named = { id: 'l', title: '', start: { label: '', text: '' } };

describe('resolveLesson', () => {
	it('fades the form in only on the Step where it first appears from none', () => {
		const step = (form: string) => ({
			slug: form,
			title: '',
			caption: '',
			onPaper: '',
			show: {},
			drawIn: [],
			form
		});
		const records = { values: {}, lines: [], points: [], families: [], numbers: [] };
		const steps = ['none', 'ball', 'ball', 'sliced'].map((form, i) => ({
			...step(form),
			slug: `s${i}`
		}));
		const lesson = resolveLesson({ ...named, steps }, records);
		expect(lesson.steps.map((s) => s.fadeIn)).toEqual([false, true, false, false]);
		const opensWithForm = resolveLesson({ ...named, steps: [step('ball')] }, records);
		expect(opensWithForm.steps[0]!.fadeIn).toBe(true);
	});

	it('refuses a caption with a bare number', () => {
		const step = {
			slug: 's',
			title: '',
			caption: 'Split R in 3.',
			onPaper: '',
			show: {},
			drawIn: [],
			form: 'f'
		};
		const records = { values: {}, lines: [], points: [], families: [], numbers: [] };
		expect(() => resolveLesson({ ...named, steps: [step] }, records)).toThrow(
			'Step s: caption has a bare number; refer to a number by id'
		);
	});

	describe('texts', () => {
		const records: Records = {
			values: {},
			lines: [straight('axis', { colour: '--line-axes' }), straight('chord')],
			points: [],
			families: [],
			numbers: [{ id: 'far', value: 0.5, unit: 'R', ref: 'axis', source: 'loomis' }]
		};
		const texts = (caption: string, onPaper = '') =>
			resolveLesson(
				{
					...named,
					steps: [{ slug: 's', title: '', caption, onPaper, show: {}, drawIn: [], form: 'f' }]
				},
				records
			).steps[0]!;

		it('splits a caption into paragraphs and gives a marked name the colour of its line', () => {
			expect(texts('Draw [the axis](axis), {far} long.\n\nStop.').caption).toEqual([
				[
					{ text: 'Draw ' },
					{ text: 'the axis', line: { id: 'axis', colour: '--line-axes' } },
					{ text: ', 0.5 R long.' }
				],
				[{ text: 'Stop.' }]
			]);
		});

		it('marks a name in an On paper text, which is one paragraph', () => {
			expect(texts('', '[Chord](chord) first.').onPaper).toEqual([
				{ text: 'Chord', line: { id: 'chord', colour: '--line-ink' } },
				{ text: ' first.' }
			]);
			expect(() => texts('', 'One.\n\nTwo.')).toThrow('Step s: On paper is one paragraph');
		});

		it('refuses a name marked for no line, and a bare number inside a marked name', () => {
			expect(() => texts('The [bow](bow).')).toThrow('Step s: no line bow');
			expect(() => texts('The [2 halves](axis).')).toThrow('caption has a bare number');
		});

		it('gives the words the learner reads, without the markup', () => {
			const { caption, onPaper } = texts('Draw [the axis](axis).\n\nStop.', 'A [chord](chord).');
			expect(plainText(caption)).toBe('Draw the axis. Stop.');
			expect(plainText([onPaper])).toBe('A chord.');
		});
	});
});

const straight = (id: string, more: Partial<Line> = {}) =>
	({
		id,
		label: id,
		colour: '--line-ink',
		kind: 'straight',
		why: '',
		points: [
			[-1, 0, 0],
			[1, 0, 0]
		],
		...more
	}) as Exclude<Line, { kind: 'paper' }>;

describe('learnerView', () => {
	const records: Records = {
		values: {},
		lines: [straight('brow'), straight('chord'), straight('jaw')],
		points: [
			{ id: 'm', label: 'M', name: '', why: '', at: [0, 0, 0], lines: ['chord'], middleOf: 'chord' }
		],
		families: [],
		numbers: []
	};
	const step = {
		...view({ brow: 'normal', chord: 'bold', m: 'bold' }, 'ball', records),
		drawIn: ['chord', 'm'],
		fadeIn: true
	};

	it('is the Step as written when the learner overrides nothing', () => {
		expect(learnerView(step, records, { layers: {}, chords: 'wrap', box: false })).toEqual(step);
	});

	it('adds a line the learner shows and drops a line the learner hides', () => {
		const seen = learnerView(step, records, {
			layers: { jaw: true, brow: false },
			chords: 'wrap',
			box: false
		});
		expect(seen.show).toEqual({ chord: 'bold', m: 'bold', jaw: 'normal' });
		expect(seen.lines.map((line) => line.id)).toEqual(['chord', 'jaw']);
		expect(seen.drawIn).toEqual(['chord', 'm']);
	});

	it('leaves a hidden line out of a draw-in group and drops an empty group', () => {
		const grouped = { ...step, drawIn: [['chord', 'brow'], ['chord'], 'brow'] };
		const seen = learnerView(grouped, records, {
			layers: { chord: false },
			chords: 'wrap',
			box: false
		});
		expect(seen.drawIn).toEqual([['brow'], 'brow']);
	});

	it('hides a tick with the line it marks', () => {
		const ticked = {
			...records,
			points: [
				{ id: 't', label: '', name: '', why: '', at: [0, 0, 0], lines: [], tickOn: 'jaw' } as const
			]
		};
		const base = view({ jaw: 'normal', t: 'normal' }, 'ball', ticked);
		const plain = { chords: 'wrap', box: false } as const;
		expect(learnerView(base, ticked, { ...plain, layers: {} }).points).toHaveLength(1);
		expect(learnerView(base, ticked, { ...plain, layers: { jaw: false } }).points).toEqual([]);
	});

	it('keeps the weight the Step gives a line the learner also shows', () => {
		expect(
			learnerView(step, records, { layers: { chord: true }, chords: 'wrap', box: false }).show.chord
		).toBe('bold');
	});

	it('hides the middle point with its line and leaves both out of the draw-in', () => {
		const seen = learnerView(step, records, {
			layers: { chord: false },
			chords: 'wrap',
			box: false
		});
		expect(seen.show).toEqual({ brow: 'normal' });
		expect(seen.points).toEqual([]);
		expect(seen.drawIn).toEqual([]);
		expect(seen.fadeIn).toBe(true);
	});

	it('adds the box as a guide only where every Reference line is in the Step', () => {
		const family = { id: 'x', label: '', why: '', reference: 'jaw' };
		const boxed = {
			...records,
			lines: [
				...records.lines,
				straight('edge', { box: 'ball', family: 'x' }),
				straight('other', { box: 'sliced', family: 'x' })
			],
			families: [family]
		};
		const early = view({ brow: 'normal' }, 'ball', boxed);
		expect(
			learnerView(early, boxed, { layers: { jaw: true }, chords: 'wrap', box: true }).show
		).not.toHaveProperty('edge');
		const late = view({ jaw: 'normal' }, 'ball', boxed);
		expect(learnerView(late, boxed, { layers: {}, chords: 'wrap', box: false }).show).toEqual({
			jaw: 'normal'
		});
		expect(
			learnerView(late, boxed, { layers: { jaw: false }, chords: 'wrap', box: true }).show
		).toEqual({ edge: 'normal' });
		const sliced = view({ jaw: 'normal' }, 'sliced', boxed);
		expect(learnerView(sliced, boxed, { layers: {}, chords: 'wrap', box: true }).show).toEqual({
			jaw: 'normal',
			other: 'normal'
		});
	});

	it('never changes the Step itself', () => {
		learnerView(step, records, {
			layers: { chord: false, jaw: true },
			chords: 'straight',
			box: false
		});
		expect(step.show).toEqual({ brow: 'normal', chord: 'bold', m: 'bold' });
	});
});

describe('chord display', () => {
	const wrap = [
		[-1, 0, 0],
		[0, 0, 1],
		[1, 0, 0]
	] as const;

	it('draws a face chord as its wrap curve, or straight', () => {
		const chord = straight('mouth', { wrap });
		expect(drawnPoints(chord, 'wrap')).toEqual(wrap);
		expect(drawnPoints(chord, 'straight')).toEqual([wrap[0], wrap[2]]);
	});

	it('draws a line with no wrap curve straight in both modes', () => {
		const jaw = straight('jaw-corners');
		expect(drawnPoints(jaw, 'wrap')).toEqual([wrap[0], wrap[2]]);
		expect(drawnPoints(jaw, 'straight')).toEqual([wrap[0], wrap[2]]);
	});
});
