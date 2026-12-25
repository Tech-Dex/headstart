import { describe, expect, it } from 'vitest';
import { claimErrors } from '#lib/guides/claims.ts';
import {
	EYE_LEVEL,
	headOf,
	normal,
	SLICE_OUT,
	surfaceDistance,
	type Field
} from '#lib/guides/head/field.ts';
import { formMesh, GRID } from '#lib/guides/head/form-mesh.ts';
import { HEAD_MODEL, resolveHead } from '#lib/guides/head/model.ts';
import { pick } from '#lib/guides/head/pick.ts';
import { ballsOf, ellipsesOf, project, type Seen } from '#lib/guides/head/projection.ts';
import { fromNeutral, NEUTRAL, SHAPE_SETTINGS, type Shape } from '#lib/guides/head/shape.ts';
import { close, mix, foldedNear, openEdges, sub } from '#lib/guides/head/spec-helpers.ts';
import {
	drawnPoints,
	settingCases,
	type ResolvedGuide,
	type ResolvedStep,
	type Vec3
} from '#lib/guides/lesson.ts';

const head = (change: Partial<Shape>) => headOf({ ...NEUTRAL, ...change });
const HIGH: Shape = {
	chinLength: 0.1,
	chinWidth: 0.2,
	chinForward: 0.1,
	jawWidth: 0.1,
	cheekbones: 1,
	eyeOpening: 0.25,
	hollowSize: 0.1,
	eyeSpacing: 0.1,
	browHeight: 0.5,
	browArch: 1,
	browThickness: 0.5,
	noseWidth: 0.15,
	noseOut: 0.15,
	noseTip: 15,
	noseBridge: 0.04,
	mouthWidth: 0.15,
	upperLip: 0.25,
	lowerLip: 0.25,
	mouthForward: 0.25,
	earLength: 0.15,
	earsOut: 0.5
};
const LOW = Object.fromEntries(Object.entries(HIGH).map(([name, most]) => [name, -most])) as Shape;

const numbers = (value: unknown): number[] =>
	typeof value === 'number' ? [value] : Object.values(value as object).flatMap(numbers);
const expectPlaces = (real: object, expected: object, digits = 5) => {
	const [a, b] = [numbers(real), numbers(expected)];
	expect(a).toHaveLength(b.length);
	a.forEach((n, i) => expect(n).toBeCloseTo(b[i]!, digits));
};

const LEARNER_SHAPES = settingCases(HEAD_MODEL).map(
	(values) => [JSON.stringify(values), values] as const
);

describe('Neutral', () => {
	const neutral = headOf(NEUTRAL);

	it.each([
		['LEVELS', { hairline: 0.661438, nose: -0.661438, chin: -1.322876 }],
		['JAW', { corner: [0.5625, -0.992157, 0], chinEnd: [0.25, -1.322876, 1] }],
		['JAW_ROUND', { chin: [0.09, -1.157516, 0.834641], corner: [0.463284, -0.859869, 0] }],
		['CHEEK_K', [0.630892, -0.330719, 0.74629]],
		['EYE', { centre: [0.375, -0.161438, 0.75], radius: 0.1875 }],
		['HOLLOW', { inner: 0.09375, outer: 0.65625, top: -0.040359, bottom: -0.322876, back: 0.75 }],
		['LID', { up: 0.080719, down: 0.040359, thick: 0.046875 }],
		['BROW', { start: [0.1875, -0.040359], peak: [0.46875, 0], tail: [0.653309, -0.040359] }],
		[
			'NOSE',
			{
				root: [0, -0.161438, 1],
				base: [0, -0.661438, 1],
				tip: [0, -0.661438, 1.25],
				wing: [0.1875, -0.661438, 0.997194]
			}
		],
		[
			'NOSE_BALLS',
			{
				tip: { centre: [0, -0.536438, 1.125], radius: 0.125 },
				wing: { centre: [0.125, -0.598938, 1.059694], radius: 0.0625 }
			}
		],
		[
			'NOSTRIL',
			{ back: [0.1, -0.661438, 1.087194], front: [0.05, -0.661438, 1.167194], radius: 0.028 }
		],
		['MOUTH_LEVEL', -0.881917],
		[
			'MOUTH',
			{
				percent: 45,
				half: 0.283772,
				corner: [0.283772, -0.881917, 0.97881],
				front: [0, -0.881917, 1.083333],
				lip: 0.11024,
				lips: { upper: 0.11024, lower: 0.11024 }
			}
		],
		['EAR', { corner: [0.875, 0, -0.330719], rim: 0.05 }],
		[
			'EAR_INSIDE',
			{
				stem: { from: [0.14, 0.440959], to: [0.225, 0.220479], thick: 0.027 },
				upper: { from: [0.225, 0.220479], to: [0.17, 0.095], thick: 0.027 },
				lower: { from: [0.225, 0.220479], to: [0.08, 0.17], thick: 0.02 },
				root: { from: [0.03, 0.264575], to: [0.12, 0.319695], thick: 0.02 },
				flap: { from: [0.02, 0.365719], to: [0.035, 0.396863], thick: 0.035 },
				knob: { from: [0.14, 0.440959], to: [0.125, 0.451983], thick: 0.033 }
			}
		]
	] as const)('keeps %s where it is', (name, places) => {
		expectPlaces({ at: neutral[name] }, { at: places });
	});

	it('keeps the edges of the brow, the hollow and the lips where they are', () => {
		const { browHeight, hollowEdge, lipEdges } = neutral;
		expectPlaces([0.1875, 0.46875, 0.653309].map(browHeight), [-0.040359, 0, -0.040359]);
		expectPlaces(hollowEdge(Math.PI / 2), [0.375, -0.040359]);
		expectPlaces(hollowEdge(-Math.PI / 2), [0.375, -0.322876]);
		expectPlaces(lipEdges(0), { upper: 0.088192, lower: 0.11024 });
		expectPlaces(lipEdges(0.283772), { upper: 0, lower: 0 });
	});

	it('keeps the furthest places of the finished head', () => {
		const reach = ([0, 1, 2] as const).flatMap((axis) =>
			([1, -1] as const).map((side) => neutral.reachOf('ears-inside', axis, side))
		);
		// the box of 2026-12-24, before the form followed a shape, with the round tip of the nose of 2026-12-25
		[0.87038, 0.87038, 1, 1.32288, 1.2505, 1].forEach((n, i) =>
			expect(Math.abs(reach[i]! - n)).toBeLessThan(0.0005)
		);
	});
});

describe('the readout of a slider', () => {
	it.each([
		[0, undefined, '0%'],
		[0.07, undefined, '+7%'],
		[-0.15, undefined, '-15%'],
		[15, '°', '+15°'],
		[-4, '°', '-4°'],
		[0.005, 'R', '+0.005 R'],
		[-0.04, 'R', '-0.04 R']
	] as const)('gives the change from Neutral in its own unit: %d %s', (value, unit, text) => {
		expect(fromNeutral(value, unit)).toBe(text);
	});
});

describe('a changed shape', () => {
	it.each([
		['chinLength', 0.1, 'LEVELS', { hairline: 0.6614, nose: -0.6614, chin: -1.389 }],
		['chinWidth', 0.2, 'JAW', { corner: [0.5625, -0.9922, 0], chinEnd: [0.3, -1.3229, 1] }],
		['chinForward', 0.1, 'JAW', { corner: [0.5625, -0.9922, 0], chinEnd: [0.25, -1.3229, 1.1] }],
		['jawWidth', 0.1, 'JAW', { corner: [0.6188, -0.9922, 0], chinEnd: [0.25, -1.3229, 1] }],
		['eyeOpening', 0.25, 'LID', { up: 0.1009, down: 0.0504, thick: 0.0469 }],
		['eyeSpacing', 0.1, 'EYE', { centre: [0.4125, -0.1614, 0.75], radius: 0.1875 }]
	] as const)('moves with %s', (name, value, place, expected) => {
		expectPlaces(head({ [name]: value })[place], expected, 3);
	});

	it('bends the brow at its peak only and lifts all of it with its height', () => {
		expectPlaces(
			{ at: head({ browArch: 1 }).BROW },
			{
				at: { start: [0.1875, -0.0404], peak: [0.4688, 0.0404], tail: [0.6533, -0.0404] }
			},
			3
		);
		expectPlaces(
			{ at: head({ browHeight: -0.5 }).BROW },
			{
				at: { start: [0.1875, -0.0807], peak: [0.4688, -0.0404], tail: [0.6533, -0.0807] }
			},
			3
		);
	});

	it('leaves the mouth its width under every jaw, chin and cheekbone', () => {
		for (const by of [-1, 1])
			expect(
				head({ jawWidth: 0.1 * by, chinWidth: 0.2 * by, chinLength: 0.1 * by, cheekbones: by })
					.MOUTH.half
			).toBeCloseTo(0.283772, 5);
	});

	it('keeps the top of a longer ear at the brow line and moves the lobe', () => {
		for (const [earLength, lobe] of [
			[0, 0.6614],
			[0.15, 0.7607]
		] as const) {
			const { earEdge } = head({ earLength });
			expect(earEdge([0.1768, 0, 0])).toBeCloseTo(0, 3);
			expect(earEdge([0.0884, lobe, 0])).toBeCloseTo(0, 3);
		}
	});

	it.each([
		['Neutral', NEUTRAL],
		['all high', HIGH],
		['all low', LOW]
	])('has forms that reach exactly as far as they say: %s', (_, shape) => {
		const { fieldOf, reachOf } = headOf(shape);
		for (const form of ['jaw', 'cheekbone', 'brows', 'nose-shape', 'ears-inside'])
			for (const [axis, side] of [
				[0, 1],
				[1, -1],
				[2, 1]
			] as const) {
				const field = fieldOf(form);
				const reach = reachOf(form, axis, side);
				const [across, up] = ([0, 1, 2] as const).filter((other) => other !== axis);
				let [touches, beyond] = [false, false];
				for (let u = -1.5; u < 1.5; u += 0.025)
					for (let v = -1.5; v < 1.5; v += 0.025) {
						const p: [number, number, number] = [0, 0, 0];
						[p[across!], p[up!]] = [u, v];
						p[axis] = side * (reach + 0.001);
						beyond ||= field(p) < 0;
						p[axis] = side * (reach - 0.02);
						touches ||= field(p) < 0;
					}
				expect(beyond, `${form} past ${axis}`).toBe(false);
				expect(touches, `${form} up to ${axis}`).toBe(true);
			}
	});
});

describe('the lines of a changed shape', () => {
	// another part may cover a line a little, as the ear covers the side slice, but no line hangs in the air
	const [DEEP, NEAR] = [-0.05, 0.02];
	// a dot that only passes near the form is no mark on it
	const DOT = 0.005;
	const neutral = resolveHead(NEUTRAL);

	// the lines and marks of a Step that lie on its form, all but those that only measure
	const linesOn = ({ lessons, records }: ResolvedGuide) => {
		const { fieldOf } = headOf(records.values as Shape);
		return lessons.flatMap(({ id: lesson, steps }) =>
			steps.flatMap(({ slug, form, lines, points }) => {
				if (form === 'none') return [];
				const field = fieldOf(form);
				const drawn = [
					...lines.flatMap((line) =>
						line.kind === 'paper' ||
						line.kind === 'plane' ||
						line.facing ||
						(line.kind === 'straight' && line.helper)
							? []
							: [{ id: line.id, at: drawnPoints(line, 'wrap'), near: NEAR }]
					),
					...points.map((point) => ({ id: point.id, at: [point.wrap ?? point.at], near: DOT }))
				];
				return drawn
					.filter(({ at, near }) => at.map(field).every((far) => far > DEEP && far < near))
					.map(({ id }) => `${lesson}/${slug} ${id}`);
			})
		);
	};
	// the line down from F ends at the standard place of C, off the form when the chin has moved, and the bars of
	// the mouth run through the head, near the skin on some shapes only
	const expected = linesOn(neutral).filter((line) => !/ (face-drop|(far-)?mouth-bar)$/.test(line));

	it.each([
		...Object.entries(HIGH).flatMap(([name, most]) =>
			[most, -most].map((change) => [`${name} ${change}`, { [name]: change }] as const)
		),
		['all high', HIGH] as const,
		['all low', LOW] as const,
		...LEARNER_SHAPES
	])('lie on that form where they lie on Neutral, and make only true Claims: %s', (_, change) => {
		const changed = resolveHead({ ...NEUTRAL, ...change });
		const lying = new Set(linesOn(changed));
		const off = expected.filter((line) => !lying.has(line));
		expect(off).toEqual([]);
		expect(changed.lessons.flatMap(claimErrors)).toEqual([]);
	});

	it('leaves out nothing that a learner sees on the finished head', () => {
		for (const id of ['brow', 'bridge-top', 'nostril', 'mouth-line', 'ear', 'upper-lid'])
			expect(expected).toContain(`construction/outline ${id}`);
	});
});

describe('a slider', () => {
	// what each one may change: its lines and marks, and the part of the form where it is
	type Own = {
		records: RegExp;
		form: (p: Vec3) => boolean;
		onSkin: readonly (readonly [RegExp, number])[];
	};
	const EARS: Own = {
		records: /^(far-)?ear-(corner|back|lobe|rim|ridge|ridge-arm|root|flap|heights)$|^(far-)?ear$/,
		form: ([x]: Vec3) => Math.abs(x) > SLICE_OUT - 0.1,
		onSkin: []
	};
	const CHIN: Own = {
		records:
			/^(far-)?((chin|mouth|lip|upper-lip|lower-lip|half|head|jaw-(line|curve|side|turn|low))-.*|jaw-(line|curve)|cheek-(down|under|low-mark|line|jaw-in|jaw-mark)|soft-ball-ring|proportion-line|gap-chin|tick-(chin|mouth)|up-down-drop|face-drop|quarter-down|nose-to-chin)$/,
		form: ([, y]: Vec3) => y < -0.35,
		// the skin from the ball to the chin turns a little, with the marks that lie on it
		onSkin: [
			[/^(far-)?(side-slice-on-skin|cheek-(edge|level|point))$/, 0.0025],
			[
				/^(far-)?(eye-(inner|pupil|outer)-forward|outer-mark|hollow-.*|brow|brow-.*|nose-(wing-forward|side|edge)|wing|wing-(chord|curve)|nostril|tip-curve|bridge-(top|curve))$/,
				0.001
			]
		]
	};
	const CHIN_WIDTH: Own = {
		records:
			/^(far-)?(chin-(edge|end|cut|half-parts|side-parts)|jaw-(line|curve)|jaw-(side|turn|low)-(line|tone)|cheek-(down|under|low-mark|line|jaw-in|jaw-mark)|soft-ball-ring)$/,
		form: ([, y]) => y < -0.35,
		// the skin from the ball to the chin turns a little, with the marks that lie on it
		onSkin: [
			[/^lower-lip-level$/, 0.03],
			[/^(far-)?(jaw-(turn|low)-out|mouth-(end|bar|corner-forward))$/, 0.016],
			[/^(mouth-(chord|bend|line)|upper-lip-(edge|level)|lower-lip-edge)$/, 0.016],
			[/^(far-)?(cheek-(edge|level|point)|hollow-(rim|bottom))$/, 0.011],
			[
				/^(far-)?(side-slice-on-skin|eye-(inner|pupil|outer)-forward|outer-mark|hollow-.*|brow|brow-.*|nose-(wing-forward|side|edge)|wing|wing-(chord|curve)|nostril|tip-curve|bridge-(top|curve))$/,
				0.005
			]
		]
	};
	const CHIN_FORWARD: Own = {
		records:
			/^(far-)?(chin-(point|edge|end|cut|roll|half-parts|side-parts)|jaw-(line|curve)|jaw-(side|turn|low)-(line|tone)|cheek-(line|jaw-in|jaw-mark)|soft-ball-ring)$/,
		// from the mouth down, in front of the jaw corners
		form: ([, y, z]) => y < -0.88 && z > 0,
		// the skin under the lower lip bends towards the chin
		onSkin: [
			[/^lower-lip-level$/, 0.045],
			[/^lower-lip-edge$/, 0.025]
		]
	};
	const JAW_WIDTH: Own = {
		records:
			/^(far-)?(jaw-(corner|corners|line|curve)|chin-(cut|side-parts)|cheek-(line|jaw-in|jaw-mark)|soft-ball-ring|mouth-(rule|half))$/,
		form: ([, y]) => y < -0.6,
		onSkin: [[/^(far-)?(side-slice-on-skin|jaw-low-(out|line)|jaw-turn-tone)$/, 0.009]]
	};
	const CHEEKBONES: Own = {
		records:
			/^(far-)?(cheek-(line|down|under|level|edge|point|back-mark)|side-slice-on-skin|hollow-(rim|bottom))$/,
		form: ([x, y]) => Math.abs(x) > 0.2 && y < 0 && y > -0.8,
		onSkin: [
			[/^(far-)?(hollow-out-(forward|mark)|eye-outer-forward|outer-mark)$/, 0.013],
			[
				/^(far-)?(eye-pupil-forward|brow-reach|nose-(wing-forward|side|edge)|wing|wing-(chord|curve)|nostril|tip-curve|bridge-(top|curve))$/,
				0.0012
			]
		]
	};
	const EYE_OPENING: Own = {
		records: /^(far-)?(upper|lower)-lid(-front|-height)?$/,
		form: ([x, y]) => Math.abs(x) > 0.1 && y < 0 && y > -0.35,
		// the soft join of the lids reaches the brow
		onSkin: [[/^(far-)?brow$/, 0.001]]
	};
	const HOLLOW_SIZE: Own = {
		records: /^(far-)?hollow-(rim|depth|bottom|(in|out)-(mark|forward))$/,
		form: ([, y]) => y < 0 && y > -0.45,
		// the hollow runs out beside the bridge of the nose
		onSkin: [[/^(far-)?bridge-curve$/, 0.006]]
	};
	const EYE_SPACING: Own = {
		records:
			/^(far-)?(eye-(inner|pupil|outer|chord)(-forward)?|eye-half-out|(inner|middle|outer)-mark-back|(inner|outer)-corner|outer-mark|pupil|(upper|lower)-lid.*|eye-heights|heights-.*|hollow-.*|brow|brow-(start|peak|tail|reach).*)$/,
		form: ([, y]) => y < 0.1 && y > -0.45,
		onSkin: [[/^(far-)?bridge-curve$/, 0.008]]
	};
	const BROW_HEIGHT: Own = {
		records: /^(far-)?brow(-(start|peak|tail)(-forward)?|-reach)?$/,
		form: ([x, y]) => Math.abs(x) > 0.1 && Math.abs(x) < 0.75 && y < 0.15 && y > -0.2,
		// the lines of the rules end as far forward as the marks
		onSkin: []
	};
	const BROW_ARCH: Own = {
		records: /^(far-)?brow(-peak(-forward)?)?$/,
		form: BROW_HEIGHT.form,
		// the end of the ridge turns with the arch
		onSkin: [[/^(far-)?brow-(start|tail|start-forward|reach)$/, 0.002]]
	};
	const NOSE_FORM: Own['form'] = ([x, y, z]) =>
		Math.abs(x) < 0.4 && y < EYE_LEVEL && y > -0.8 && z > 0.85;
	const NOSE_WIDTH: Own = {
		records:
			/^(far-)?(nose-(wing|wing-forward|side|edge)|wing|wing-(chord|curve)|nostril|brow-reach)$/,
		form: NOSE_FORM,
		// the soft joins with the wings
		onSkin: [[/^(tip-curve|bridge-top|(far-)?bridge-curve)$/, 0.002]]
	};
	const NOSE_OUT: Own = {
		records:
			/^(far-)?(nose-(tip|edge|out-thirds)|bridge|bridge-(top|curve)|tip-curve|wing-curve|nostril|mouth-drop)$/,
		form: NOSE_FORM,
		onSkin: []
	};
	const NOSE_TIP: Own = {
		records:
			/^(far-)?(nose-(tip|edge|out-thirds)|bridge|bridge-(top|curve)|tip-curve|nostril|mouth-drop)$/,
		form: NOSE_FORM,
		onSkin: [[/^(far-)?wing-curve$/, 0.004]]
	};
	const NOSE_BRIDGE: Own = {
		records: /^(bridge-top|(far-)?bridge-curve)$/,
		form: NOSE_FORM,
		onSkin: []
	};
	const MOUTH_FORM: Own['form'] = ([x, y, z]) =>
		Math.abs(x) < 0.4 && y < -0.6 && y > -1.2 && z > 0.85;
	const LIP_LINES = 'mouth-line|(upper|lower)-lip-(edge|level)';
	const MOUTH_WIDTH: Own = {
		records: new RegExp(
			`^((far-)?mouth-(corner|corner-forward|end|bar)|mouth-(chord|bend)|${LIP_LINES})$`
		),
		form: MOUTH_FORM,
		onSkin: []
	};
	const MOUTH_FORWARD: Own = {
		records: new RegExp(
			`^(mouth-(front|bend)|lip-(heights|carry)|(upper|lower)-lip-height|${LIP_LINES})$`
		),
		form: MOUTH_FORM,
		onSkin: []
	};
	const UPPER_LIP: Own = {
		records: /^upper-lip-(edge|level|height)$/,
		form: MOUTH_FORM,
		// the soft join of the two lips
		onSkin: [[/^(mouth-line|lower-lip-edge)$/, 0.0012]]
	};
	const LOWER_LIP: Own = {
		records: /^lower-lip-(edge|level|height)$/,
		form: MOUTH_FORM,
		onSkin: [[/^(mouth-line|upper-lip-edge)$/, 0.0012]]
	};
	const OWN: Record<keyof Shape, Own> = {
		mouthWidth: MOUTH_WIDTH,
		upperLip: UPPER_LIP,
		lowerLip: LOWER_LIP,
		mouthForward: MOUTH_FORWARD,
		noseWidth: NOSE_WIDTH,
		noseOut: NOSE_OUT,
		noseTip: NOSE_TIP,
		noseBridge: NOSE_BRIDGE,
		browHeight: BROW_HEIGHT,
		browArch: BROW_ARCH,
		browThickness: BROW_HEIGHT,
		eyeOpening: EYE_OPENING,
		hollowSize: HOLLOW_SIZE,
		eyeSpacing: EYE_SPACING,
		chinLength: CHIN,
		chinWidth: CHIN_WIDTH,
		chinForward: CHIN_FORWARD,
		jawWidth: JAW_WIDTH,
		cheekbones: CHEEKBONES,
		earLength: EARS,
		earsOut: EARS
	};
	const neutral = resolveHead(NEUTRAL).records;
	const placesOf = ({ lines, points }: typeof neutral) =>
		new Map<string, unknown>([
			...lines
				// the box fits the whole form
				.filter(({ box }) => !box)
				.map(({ id, points }) => [id, points] as const),
			...points.map(({ id, at }) => [id, at] as const)
		]);
	const before = placesOf(neutral);
	const steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.14);
	const grid = steps.flatMap((x) => steps.flatMap((y) => steps.map((z): Vec3 => [x, y, z])));

	it.each(SHAPE_SETTINGS.flatMap(({ id, min, max }) => [[id, min] as const, [id, max] as const]))(
		'moves only its own feature: %s %d',
		(id, value) => {
			const own = OWN[id];
			const shape = { ...NEUTRAL, [id]: value };
			const changed = [...placesOf(resolveHead(shape).records)]
				.filter(([name, at]) => {
					const [a, b] = [numbers(at ?? []), numbers(before.get(name) ?? [])];
					const most = own.onSkin.find(([ids]) => ids.test(name))?.[1] ?? 1e-6;
					return a.length !== b.length || a.some((n, i) => Math.abs(n - b[i]!) > most);
				})
				.map(([name]) => name);
			expect(changed.length).toBeGreaterThan(0);
			expect(changed.filter((name) => !own.records.test(name))).toEqual([]);

			const [is, was] = [shape, NEUTRAL].map((each) => headOf(each).fieldOf('ears-inside'));
			const inside = (p: Vec3) => [is!(p) < 0, was!(p) < 0];
			const moved = grid.filter((p) => inside(p)[0] !== inside(p)[1]);
			expect(moved.filter((p) => !own.form(p))).toEqual([]);
		}
	);
});

describe('what the jaw Steps say', () => {
	const turned = (field: Field, p: Vec3) => (Math.acos(normal(field, p)[2]) * 180) / Math.PI;

	const read = (values: Partial<Shape>) => {
		const shape = { ...NEUTRAL, ...values };
		const { records } = resolveHead(shape);
		const line = (id: string) => records.lines.find((each) => each.id === id)!;
		return {
			fieldOf: headOf(shape).fieldOf,
			line,
			along: (id: string, t: number) => {
				const points = line(id).points!;
				const at = t * (points.length - 1);
				const from = Math.min(Math.floor(at), points.length - 2);
				return mix(points[from]!, points[from + 1]!, at - from);
			},
			ends: (id: string) => [line(id).points![0]!, line(id).points!.at(-1)!] as const,
			at: (id: string) => records.points.find((point) => point.id === id)!.at
		};
	};

	it.each(LEARNER_SHAPES)(
		'turns halfway to the side, halfway again and almost to the side: %s',
		(_, values) => {
			const { fieldOf, along } = read(values);
			const block = fieldOf('jaw');
			for (const [id, least, most] of [
				['jaw-side-line', 42, 50],
				['jaw-turn-line', 64, 71],
				['jaw-low-line', 78, 87]
			] as const)
				for (const t of [0.1, 0.5, 0.9]) {
					const p = along(id, t);
					expect(Math.abs(block(p)), id).toBeLessThan(0.006);
					expect(turned(block, p), id).toBeGreaterThan(least);
					expect(turned(block, p), id).toBeLessThan(most);
				}
		}
	);

	it.each(LEARNER_SHAPES)('runs the round jaw line just inside the cut: %s', (_, values) => {
		const { fieldOf, ends } = read(values);
		for (const t of [0.25, 0.5, 0.75]) {
			const outside = fieldOf('jaw-shape')(mix(...ends('chin-cut'), t));
			expect(outside).toBeGreaterThan(0.005);
			expect(outside).toBeLessThan(0.06);
		}
		expect(Math.hypot(...sub(...ends('cheek-jaw-in')))).toBeLessThan(0.11);
	});

	it.each(LEARNER_SHAPES)('shades without going back over itself: %s', (_, values) => {
		const { line } = read(values);
		for (const id of ['jaw-side-tone', 'jaw-turn-tone']) {
			const { points, band } = line(id);
			// from here on the strip runs to the end of the chin
			const from = points!.findIndex(
				(p, i) => i > 0 && close(p, points!.at(-1)!) && close(points![i - 1]!, p)
			);
			expect(from, id).toBeGreaterThan(0);
			const edge = band!.slice(from).map(([, y]) => y);
			edge.slice(1).forEach((y, i) => expect(y, id).toBeLessThan(edge[i]! + 1e-9));
		}
	});

	it.each(LEARNER_SHAPES)('closes the soft edge above the jaw corner: %s', (_, values) => {
		const { line, at } = read(values);
		const lowest = Math.min(...line('soft-ball-ring').points!.map(([, y]) => y));
		expect(lowest).toBeGreaterThan(at('jaw-corner')[1] + 0.01);
	});
});

describe('the mesh of every shape a learner can set', () => {
	it.each(LEARNER_SHAPES)('is closed, rough and full: %s', (_, values) => {
		const shaped = headOf({ ...NEUTRAL, ...values });
		for (const h of [GRID.rough, GRID.full])
			expect(openEdges(formMesh(shaped, 'ears-inside', h)), `grid ${h}`).toBe(0);
	});
});

describe('the lids on the form', () => {
	it.each([-0.25, 0, 0.25])(
		'open the eyeball up to their two heights: eye opening %d',
		(change) => {
			const { EYE, LID, fieldOf } = head({ eyeOpening: change });
			const [x, y, z] = EYE.centre;
			// just off the eyeball, in the middle of the eye
			const covered = (height: number) => {
				const [up, out] = [height, Math.sqrt(EYE.radius ** 2 - height ** 2)].map(
					(n) => n * (1 + 0.006 / EYE.radius)
				) as [number, number];
				return fieldOf('lids')([x, y + up, z + out]) < 0;
			};
			for (const [edge, side] of [
				[LID.up, 1],
				[LID.down, -1]
			] as const) {
				expect(covered(side * (edge - 0.003))).toBe(false);
				expect(covered(side * (edge + 0.003))).toBe(true);
			}
		}
	);
});

describe('the eyes of every shape a learner can set', () => {
	it.each(LEARNER_SHAPES)('fill the way from corner to corner: %s', (_, values) => {
		const { records } = resolveHead({ ...NEUTRAL, ...values });
		const { EYE, fieldOf } = head(values);
		const at = (id: string) => records.points.find((point) => point.id === id)!.at;
		expect(EYE.radius).toBe(0.1875);
		for (const side of ['', 'far-']) {
			const [inner, outer] = [at(`${side}inner-corner`), at(`${side}outer-corner`)];
			expect(Math.hypot(...sub(outer, inner))).toBeCloseTo(2 * EYE.radius, 9);
			expect(close(mix(inner, outer, 0.5), at(`${side}middle-mark-back`), 1e-9)).toBe(true);
			for (const corner of [inner, outer])
				expect(Math.abs(fieldOf('lids')(corner))).toBeLessThan(0.005);
		}
	});

	it.each(LEARNER_SHAPES)('show neither lid nor hollow above the brow: %s', (_, values) => {
		const { fieldOf, browHeight, BROW } = head(values);
		const [skin, brows] = [fieldOf('cheekbone'), fieldOf('brows')];
		for (let x = BROW.start[0]; x <= BROW.tail[0]; x += 0.02)
			// clear of the ridge and its soft join
			for (let up = 0.04 * (1 + (values.browThickness ?? 0)) + 0.02; up < 0.2; up += 0.01) {
				const y = browHeight(x) + up;
				const z = surfaceDistance(skin, [x, y, 0], [0, 0, 1]);
				expect(Math.abs(brows([x, y, z])), `${x} ${up}`).toBeLessThan(0.004);
			}
	});

	it.each(LEARNER_SHAPES)('keep the lids under the middle of the brow: %s', (_, values) => {
		const { records } = resolveHead({ ...NEUTRAL, ...values });
		const { browHeight, BROW } = head(values);
		const lid = records.lines.find(({ id }) => id === 'upper-lid-front')!.points!;
		for (const [x, y] of lid.filter(([x]) => x > BROW.start[0] && x < BROW.tail[0]))
			// 0.01 on the form; the line is lifted a little off it
			expect(y).toBeLessThan(browHeight(x) - 0.008);
	});

	it.each(LEARNER_SHAPES)('have hollows apart and inside the flat sides: %s', (_, values) => {
		const { hollowEdge, fieldOf } = head(values);
		const across = Array.from({ length: 73 }, (_, i) => hollowEdge((i / 36) * Math.PI)[0]);
		expect(Math.min(...across)).toBeGreaterThan(0.015);
		expect(Math.max(...across)).toBeLessThan(SLICE_OUT - 0.015);
		// the skin between them stays
		for (const y of [-0.1, -0.2, -0.3]) expect(fieldOf('eyes')([0, y, 0.97])).toBeLessThan(0);
	});
});

describe('the nose of every shape a learner can set', () => {
	it.each(LEARNER_SHAPES)('keeps each nostril in its underside: %s', (_, values) => {
		const { NOSTRIL, NOSE, LEVELS } = head(values);
		const { records } = resolveHead({ ...NEUTRAL, ...values });
		// a wall stays between the two
		expect(NOSTRIL.front[0] - NOSTRIL.radius).toBeGreaterThan(0.01);
		const [, up, out] = sub(NOSE.tip, NOSE.base);
		const long = Math.hypot(up, out);
		// on Neutral the edge goes up to 0.036 R above the flat underside of the wedge
		for (const [, y, z] of records.lines.find(({ id }) => id === 'nostril')!.points!)
			expect(((y - LEVELS.nose) * out - (z - 1) * up) / long).toBeLessThan(0.04);
	});

	it.each(LEARNER_SHAPES)(
		'keeps each nostril clear of the curve under the tip: %s',
		(_, values) => {
			const { records } = resolveHead({ ...NEUTRAL, ...values });
			const { fieldOf, noseBodyField } = head(values);
			const curve = records.lines.find(({ id }) => id === 'tip-curve')!.points!;
			for (const p of curve)
				expect(Math.abs(fieldOf('nose-shape')(p) - noseBodyField(p))).toBeLessThan(1e-9);
		}
	);
});

describe('the tip of the nose', () => {
	it.each(LEARNER_SHAPES)('is round, with no corner or crease: %s', (_, values) => {
		const { fieldOf, NOSE_BALLS } = head(values);
		const { centre } = NOSE_BALLS.tip;
		const skin = fieldOf('nose-shape');
		const step = Math.PI / 45;
		const wayOf = {
			down: (a: number): Vec3 => [0, Math.sin(a), Math.cos(a)],
			across: (a: number): Vec3 => [Math.sin(a), 0, Math.cos(a)]
		};
		for (const [name, way] of Object.entries(wayOf)) {
			const facing = Array.from({ length: 21 }, (_, i) => {
				const to = way((i - 11) * step);
				const far = surfaceDistance(skin, centre, to, 1);
				return normal(skin, [
					centre[0] + to[0] * far,
					centre[1] + to[1] * far,
					centre[2] + to[2] * far
				]);
			});
			// a ball turns 4° from one place to the next
			for (let i = 1; i < facing.length; i++) {
				const [a, b] = [facing[i - 1]!, facing[i]!];
				const turn = (Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * 180) / Math.PI;
				expect(turn, `${name} ${i}`).toBeLessThan(10);
			}
		}
	});
});

describe('the lips', () => {
	it.each(LEARNER_SHAPES)('are round from the middle to the corners, with no ridge: %s', (_, v) => {
		const { fieldOf, lipEdges, MOUTH, MOUTH_LEVEL } = head(v);
		const skin = fieldOf('mouth');
		for (const [lip, side] of [
			['upper', 1],
			['lower', -1]
		] as const) {
			const facing = Array.from({ length: 51 }, (_, i) => {
				const x = 0.02 * i * MOUTH.half;
				const y = MOUTH_LEVEL + (side * lipEdges(x)[lip]) / 2;
				const z = 0.5 + surfaceDistance(skin, [x, y, 0.5], [0, 0, 1], 1);
				const [out, , ahead] = normal(skin, [x, y, z], 0.002);
				return (Math.atan2(out, ahead) * 180) / Math.PI;
			});
			// a ridge turns the skin fast in one place and slowly beside it: 7° to 23° on lips made of straight pieces
			// at the corner the lips end in a soft crease
			for (let i = 2; i < facing.length; i++)
				expect(
					Math.abs(facing[i]! - 2 * facing[i - 1]! + facing[i - 2]!),
					`${lip} ${i}`
				).toBeLessThan(i <= 35 ? 3 : 7);
		}
	});
});

describe('the chin', () => {
	const MOST_TURN = 12;
	it.each([-0.1, 0.1])('takes the whole front of the round chin along: %d', (chinForward) => {
		const front = (change: Partial<Shape>, y: number) =>
			surfaceDistance(head(change).fieldOf('ears-inside'), [0, y, 0.3], [0, 0, 1]);
		for (const y of [-1.16, -1.2])
			expect(front({ chinForward }, y) - front({}, y)).toBeCloseTo(chinForward, 2);
	});

	it('leaves the fold under the lower lip when it comes forward', () => {
		const { fieldOf, MOUTH_LEVEL } = head({ chinForward: 0.1 });
		const out = (y: number) => surfaceDistance(fieldOf('ears-inside'), [0, y, 0], [0, 0, 1]);
		const fold = Math.min(...Array.from({ length: 30 }, (_, i) => out(MOUTH_LEVEL - i / 100)));
		const [lip, chin] = [out(MOUTH_LEVEL - 0.055), out(-1.16)];
		expect(Math.min(lip, chin) - fold).toBeGreaterThan(0.02);
	});

	it.each([
		...[-0.1, 0.1].map((chinForward) => [`${chinForward}`, { chinForward }] as const),
		...LEARNER_SHAPES
	])('runs from the lower lip round into the underside with no ridge or kink: %s', (_, values) => {
		const { fieldOf, lipEdges, MOUTH_LEVEL, JAW_ROUND } = head(values);
		const [, middle, out] = JAW_ROUND.chin;
		for (const form of ['cheekbone', 'ears-inside'])
			for (const x of [0, 0.08, 0.16, 0.24]) {
				const skin = fieldOf(form);
				// clear of the soft join under the lip
				const under = MOUTH_LEVEL - lipEdges(x).lower - 0.02;
				const ways: [Vec3, Vec3][] = [
					...Array.from({ length: 40 }, (_, i): [Vec3, Vec3] => [
						[x, under + (i / 40) * (middle - under), out],
						[0, 0, 1]
					]),
					...Array.from({ length: 28 }, (_, i): [Vec3, Vec3] => {
						const turn = ((i / 27) * Math.PI) / 2;
						return [
							[x, middle, out],
							[0, -Math.sin(turn), Math.cos(turn)]
						];
					})
				];
				const facing = ways.map(([from, way]) => {
					const far = surfaceDistance(skin, from, way, 1);
					const p: Vec3 = [x, from[1] + way[1] * far, from[2] + way[2] * far];
					return { p, up: normal(skin, p, 0.002) };
				});
				for (let i = 1; i < facing.length; i++) {
					const [a, b] = [facing[i - 1]!, facing[i]!];
					const dot = a.up[0] * b.up[0] + a.up[1] * b.up[1] + a.up[2] * b.up[2];
					const turn = (Math.acos(Math.min(1, dot)) * 180) / Math.PI;
					expect(turn, `${form} ${x} ${i}`).toBeLessThan(MOST_TURN);
					// up or down: a ledge faces almost straight down
					if (i < 40)
						expect(b.up[2] / Math.hypot(b.up[1], b.up[2]), `${form} ${x} ${i}`).toBeGreaterThan(
							0.5
						);
				}
			}
	});
});

describe('the skin above the nose', () => {
	it.each(LEARNER_SHAPES)('runs on into the forehead without a step: %s', (_, values) => {
		const skin = head(values).fieldOf('nose-shape');
		const depths = Array.from({ length: 200 }, (_, i) =>
			surfaceDistance(skin, [0, 0.002 * i - 0.1, 0.5], [0, 0, 1], 1)
		);
		for (let i = 2; i < depths.length; i++)
			expect(Math.abs(depths[i]! - 2 * depths[i - 1]! + depths[i - 2]!)).toBeLessThan(0.002);
	});
});

describe('the hollow before the brow is drawn', () => {
	it('is the same under every brow, so that its top stays at its mark', () => {
		const places = Array.from({ length: 40 }, (_, i): Vec3 => [0.2 + 0.01 * i, -0.06, 0.9]);
		const before = places.map(head({}).fieldOf('eyes'));
		for (const browHeight of [-0.5, 0.5])
			for (const browArch of [-1, 1])
				expect(places.map(head({ browHeight, browArch }).fieldOf('eyes'))).toEqual(before);
	});
});

describe('the bowl of the ears', () => {
	it.each(LEARNER_SHAPES)('is the deepest place of the ear: %s', (_, change) => {
		const { fieldOf, onEar, earEdge, EAR_TALL } = head(change);
		const skin = fieldOf('ears-inside');
		const mark = EAR_TALL / 6;
		const deepest = { bowl: 0, rest: 0 };
		for (let back = 0.01; back < 0.36; back += 0.01)
			for (let down = 0.01; down < EAR_TALL; down += 0.01) {
				if (earEdge([back, down, 0]) > -0.02) continue;
				let deep = -0.01;
				while (deep < 0.2 && skin(onEar(back, down, -deep)) > 0) deep += 0.001;
				// in front of the Y ridge, between the marks where it splits and where it starts
				const part = back < 0.17 && down > 2 * mark && down < 4 * mark ? 'bowl' : 'rest';
				deepest[part] = Math.max(deepest[part], deep);
			}
		expect(deepest.bowl).toBeGreaterThan(0.06);
		// the rest holds the low end of the bowl too, just under the fourth mark
		expect(deepest.bowl - deepest.rest).toBeGreaterThan(0.005);
	});

	it.each([-0.5, 0, 0.5])('has no air under the start of the rim: ears out %d', (earsOut) => {
		const { fieldOf, onEar, EAR_INSIDE } = head({ earsOut });
		const { from, to, thick } = EAR_INSIDE.root;
		for (const t of [0.25, 0.5, 0.75])
			for (let deep = thick; deep < 0.08; deep += 0.005) {
				const [back, down] = [from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])];
				expect(fieldOf('ears-inside')(onEar(back, down, -deep)), `${t} ${deep}`).toBeLessThan(0);
			}
	});
});

describe('the edges of the ears', () => {
	it.each(LEARNER_SHAPES)('have no teeth: %s', (_, change) => {
		const shaped = head(change);
		const middle = shaped.onEar(0.18, shaped.EAR_TALL / 2, 0);
		for (const form of ['ears', 'ears-inside'])
			expect(foldedNear(formMesh(shaped, form, GRID.full), middle, 0.4), form).toBeLessThan(0.015);
	});
});

describe('the edges of the eyes', () => {
	const eyeSettings = ['eyeOpening', 'hollowSize', 'eyeSpacing'] as const;
	it.each([
		...eyeSettings.flatMap((name) =>
			[LOW, HIGH].map((all) => [`${name} ${all[name]}`, { [name]: all[name] }] as const)
		),
		['all high', HIGH] as const,
		['all low', LOW] as const,
		['open under a low, flat brow', { eyeOpening: 0.25, browHeight: -0.5, browArch: -1 }] as const,
		...LEARNER_SHAPES
	])('are closed and have no teeth: %s', (_, change) => {
		const shaped = head(change);
		for (const form of ['eyes', 'lids', 'ears-inside']) {
			const made = formMesh(shaped, form, GRID.full);
			expect(openEdges(made), form).toBe(0);
			expect(foldedNear(made, shaped.EYE.centre, 2 * shaped.EYE.radius), form).toBeLessThan(0.015);
		}
	});
});

describe('the lines of a longer or shorter ear', () => {
	it.each([
		[0.15, -0.7607],
		[-0.15, -0.5622]
	])('run from the brow line to its own lobe: %d', (earLength, lobe) => {
		const { records } = resolveHead({ ...NEUTRAL, earLength });
		const heights = (id: string) =>
			records.lines.find((line) => line.id === id)!.points!.map(([, y]) => y);
		for (const id of ['ear', 'far-ear']) {
			expect(Math.abs(Math.max(...heights(id)))).toBeLessThan(0.01);
			expect(Math.abs(Math.min(...heights(id)) - lobe)).toBeLessThan(0.01);
		}
		expect(heights('ear-heights')[1]).toBeCloseTo(lobe, 3);
		// the rule of the standard place stays
		expect(heights('ear-back')[1]).toBeCloseTo(-0.6614, 3);
	});
});

describe('the numbers of a changed shape', () => {
	const { records } = resolveHead(HIGH);
	const value = (id: string) => records.numbers.find((number) => number.id === id)!.value;

	it('keep the drawing rules and measure the rest on that head', () => {
		expect(['eye-inner', 'eye-pupil', 'eye-outer', 'nose-wing', 'mouth-corner'].map(value)).toEqual(
			[25, 50, 75, 25, 45]
		);
		expect([value('chin-half'), value('nose-out')]).toEqual([0.25, 0.25]);
		expect(value('mouth-half')).toBeCloseTo(1.15 * 0.283772, 5);
	});

	it('name a dot by the place it has', () => {
		expect(records.points.find(({ id }) => id === 'eye-inner')!.label).toBe('30%');
	});
});

describe('the Stage on a changed shape', () => {
	const side = [{ yaw: 90, up: 0, roll: 0 }, { kind: 'orthographic' }] as const;
	const seen: Seen = [...side, { width: 800, height: 800 }, 1];
	const shape = { ...NEUTRAL, chinLength: 0.1 };
	const [longer, neutral] = [resolveHead(shape), resolveHead(NEUTRAL)].map(({ lessons }) =>
		lessons.at(-1)!.steps.at(-1)!
	) as [ResolvedStep, ResolvedStep];

	it('finds the outline where the form of that shape is', () => {
		const chin = project([0, -1.389, 0.83], ...seen);
		expect(pick(chin, longer, ...seen)).toBe('outline');
		expect(pick(chin, neutral, ...seen)).not.toBe('outline');
	});

	it('fits the box to it', () => {
		const lowest = ({ records }: ResolvedGuide) =>
			records.lines.find(({ id }) => id === 'ears-inside-box-front-bottom')!.points![0]![1];
		expect(lowest(resolveHead(NEUTRAL))).toBeCloseTo(-1.3229, 3);
		expect(lowest(resolveHead(shape))).toBeCloseTo(-1.389, 3);
	});

	it('draws the balls and the ring of the chin on it', () => {
		const wide = headOf({ ...NEUTRAL, eyeSpacing: 0.1, chinLength: 0.1 });
		expect(ballsOf(wide).eyeball!.centre[0]).toBeCloseTo(0.4125, 6);
		expect(ellipsesOf(wide)['chin-major']!.cut!.out).toBeCloseTo(-1.389, 3);
	});
});
