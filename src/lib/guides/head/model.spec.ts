import { expect, describe, it } from 'vitest';
import { project } from '#lib/guides/head/projection.ts';
import { LINED_UP } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { FINISHED_NECK } from '#lib/guides/head/form/neck-forms.ts';
import { bodyFieldOf } from '#lib/guides/head/form/neck.ts';
import { pick } from '#lib/guides/head/pick.ts';
import { highlightOf } from '#lib/guides/highlight.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { mesh } from '#lib/guides/head/mesher.ts';
import { HEAD_MODEL, resolveHead } from '#lib/guides/head/model.ts';
import { NEUTRAL, SHAPE_SETTINGS, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import {
	plainText,
	settingCases,
	learnerView,
	type Paragraph,
	type SpaceLine,
	type Vec3
} from '#lib/guides/lesson.ts';
import {
	fieldOf,
	lesson,
	lessons,
	line,
	point,
	step,
	close,
	bothOf,
	mix,
	LOW,
	HIGH
} from '#lib/guides/head/spec-helpers.ts';

const VIEWS = [
	...[0, 35, 90, -45, 180].map((yaw) => ({ yaw, up: 0, roll: 0 })),
	// in a level view the edges of a box can lie over each other
	...[-20, 20].map((up) => ({ yaw: -45, up, roll: 0 }))
];

describe('Starting points', () => {
	it('are among the 77 cases of the Claim test', () => {
		const cases = settingCases(HEAD_MODEL).map((values) => ({
			...NEUTRAL,
			...LINED_UP,
			...values
		}));
		expect(cases).toHaveLength(77);
		for (const { shape } of STARTING_POINTS)
			expect(cases).toContainEqual({ ...shape, ...LINED_UP });
	});

	it.each(STARTING_POINTS)('$label is on a step of every slider', ({ shape }) => {
		for (const { id, min, max, step } of SHAPE_SETTINGS) {
			expect(shape[id], id).toBeGreaterThanOrEqual(min);
			expect(shape[id], id).toBeLessThanOrEqual(max);
			expect(shape[id] / step, id).toBeCloseTo(Math.round(shape[id] / step), 6);
		}
	});
});

describe('the Free view with the neck on', () => {
	const guide = resolveHead(NEUTRAL);
	const { figure, free, records } = guide;
	const ofNeck = figure.records.lines.slice(records.lines.length);
	const idsOf = (list: readonly { id: string }[]) => list.map(({ id }) => id);

	it('has the head as it is without the neck, and the figure at the end of the Neck Lesson', () => {
		const end = guide.lessons.find(({ id }) => id === 'neck')!.steps.at(-1)!;
		expect(figure.free.body).toBe(end.body);
		expect(figure.free.show).toMatchObject(free.show);
		const added = Object.keys(figure.free.show).filter((id) => !(id in free.show));
		expect(added.toSorted()).toEqual(
			[
				...['shoulder-line', 'body-plane', 'pit', 'knob', 'throat-front'],
				...bothOf([
					...['side-muscle-front', 'side-muscle-back', 'collarbone', 'trapezius-front'],
					...['side-muscle-end-front', 'side-muscle-end-back']
				])
			].toSorted()
		);
		for (const id of added) expect(figure.free.show[id], id).toBe(end.show[id]);
	});

	it('offers the lines and points of the neck after those of the head', () => {
		expect(figure.records.lines.slice(0, records.lines.length)).toEqual(records.lines);
		expect(figure.records.points.slice(0, records.points.length)).toEqual(records.points);
		expect(idsOf(ofNeck)).toEqual(
			expect.arrayContaining(['shoulder-line', 'trapezius-top-edge', 'vein', 'base-oval'])
		);
		expect(idsOf(figure.records.points)).toEqual(expect.arrayContaining(['pit', 'hollow']));
	});

	it('offers no line that only carries a length', () => {
		expect(ofNeck.filter(({ helper }) => helper)).toEqual([]);
		for (const id of ['part-1', 'part-4', 'far-eye-wide', 'bone-gap', 'far-bone-part-3'])
			expect(idsOf(ofNeck)).not.toContain(id);
	});

	it('has nothing of the neck while the neck is off', () => {
		expect(free.body).toBeUndefined();
		const ids = new Set(idsOf([...records.lines, ...records.points]));
		for (const id of ['pit', 'knob', 'shoulder-line', 'collarbone', 'vein'])
			expect(ids).not.toContain(id);
	});

	it.each([
		['lined up', LINED_UP],
		['turned and leaned', { turn: 40, lean: 15, nod: 0 }]
	])('finds each line of the neck under the pointer and has its card: %s', (_, bend) => {
		const { figure } = resolveHead(NEUTRAL, bend);
		const size = { width: 800, height: 800 };
		const flat = { kind: 'orthographic' } as const;
		const body = bodyFieldOf(NEUTRAL, bend, FINISHED_NECK);
		for (const { id, kind, label, why, bodyBox } of figure.records.lines.slice(
			records.lines.length
		)) {
			// a plane cannot be clicked, that of the head neither
			if (kind === 'plane') continue;
			const shown = learnerView(figure.free, figure.records, {
				layers: { [id]: true },
				chords: 'wrap',
				box: false,
				...(bodyBox && { [bodyBox.on]: true })
			});
			const { points } = shown.lines.find((line) => line.id === id) as SpaceLine;
			const found = VIEWS.some((pose) =>
				[0.15, 0.3, 0.5, 0.7, 0.85].some((share) => {
					const from = share * (points.length - 1);
					const [a, b] = [points[Math.floor(from)]!, points[Math.ceil(from)]!];
					const at = project(mix(a, b, from % 1), pose, flat, size, 1);
					return pick(at, shown, pose, flat, size, 1, body) === id;
				})
			);
			// the edges at the level of the pit lie inside the body, where nothing can be clicked
			const inside = /^(neck-box-.*bottom|torso-box-.*top)/.test(id);
			if (!inside) expect(found, id).toBe(true);
			expect(highlightOf(shown, id), id).toMatchObject({ name: label, why });
		}
	});

	it.each(['pit', 'knob'])('finds the point under the pointer: %s', (id) => {
		const size = { width: 800, height: 800 };
		const flat = { kind: 'orthographic' } as const;
		const body = bodyFieldOf(NEUTRAL, LINED_UP, FINISHED_NECK);
		const pose = { yaw: id === 'pit' ? 0 : 180, up: 0, roll: 0 };
		const { at } = figure.free.points.find((each) => each.id === id)!;
		const place = project(at, pose, flat, size, 1);
		expect(pick(place, figure.free, pose, flat, size, 1, body)).toBe(id);
	});
});

describe('head model', () => {
	it('shows the finished construction in the Free view', () => {
		const { free } = resolveHead(NEUTRAL);
		expect(free.lines.map((l) => l.id)).toContain('up-down-axis');
		for (const { id } of lesson.lines.filter((l) => /-(ends|major|minor)$/.test(l.id)))
			expect(free.show).not.toHaveProperty(id);
		expect(Object.values(free.show)).not.toContain('bold');
	});
});

it('keeps the marks of the brows and the nose on the face when the face chords are straight', () => {
	const record = (id: string) => lesson.points.find((p) => p.id === id)!;
	for (const [id, dot] of [
		['wing', 'nose-wing'],
		['outer-mark', 'eye-outer']
	] as const) {
		expect(record(id)).not.toHaveProperty('wrap');
		expect(close(point(id), record(dot).wrap!, 0.006)).toBe(true);
	}
	for (const { slug, points } of ['brows', 'nose'].map(step))
		for (const { id, wrap } of points) expect(wrap, `${slug} ${id}`).toBeUndefined();
});

describe('outline', () => {
	const outline = step('outline');

	const flat = { kind: 'orthographic' } as const;
	const size = { width: 1000, height: 1000 };
	const onPaper = (p: Vec3, yaw: number, up: number) =>
		project(p, { yaw, up, roll: 0 }, flat, size, 1);
	const [middle, side] = [onPaper([0, 0, 0], 0, 0), onPaper([1, 0, 0], 0, 0)];
	const R = side[0] - middle[0];

	const ON_PAPER = 0.005;

	it('stands out 1.024 R at K on the far side, turned halfway and level', () => {
		const form = fieldOf(outline.form);
		const y = -0.3307;
		const far = Math.max(
			...Array.from({ length: 721 }, (_, i) => {
				const turn = (i * Math.PI) / 720 - Math.PI / 4;
				const way: Vec3 = [Math.sin(turn), 0, Math.cos(turn)];
				const reach = surfaceDistance(form, [0, y, 0], way, 2);
				return (onPaper([reach * way[0], y, reach * way[2]], 45, 0)[0] - middle[0]) / R;
			})
		);
		expect(Math.abs(far - 1.024)).toBeLessThan(ON_PAPER);
	});

	const POSES = [25, 30, 35, 40].flatMap((yaw) => [-20, 0, 20].map((up) => [yaw, up] as const));
	// how far the far side reaches at K, a third of R higher, and one and two thirds lower: about the brow line, the nose base and halfway to the chin
	const farSide = (change: Partial<Shape>) => {
		const { CHEEK_K: k, fieldOf } = headOf({ ...NEUTRAL, ...change });
		const { positions } = mesh(fieldOf('ears-inside'), 0.04, [-1.5, -1.5, -1.5], [1.5, 1.5, 1.5]);
		return (yaw: number, up: number) => {
			// the cheek further to the right on the paper is the far one
			const [near, other] = ([1, -1] as const).map((s) => onPaper([s * k[0], k[1], k[2]], yaw, up));
			const far = near![0] > other![0] ? near! : other!;
			const widest = (height: number) => {
				let most = -Infinity;
				for (let i = 0; i < positions.length; i += 3) {
					const [x, y] = onPaper([positions[i]!, positions[i + 1]!, positions[i + 2]!], yaw, up);
					if (Math.abs(y - height) < 0.03 * R) most = Math.max(most, x);
				}
				return (most - middle[0]) / R;
			};
			return [-0.33, 0, 0.33, 0.66].map((down) => widest(far[1] + down * R)) as [
				number,
				number,
				number,
				number
			];
		};
	};
	it.each([
		['Neutral', {}, true],
		['the strongest cheekbones', { cheekbones: 1 }, true],
		['the flattest cheekbones', { cheekbones: -1 }, false],
		['a hollow cheek', { cheeks: LOW.cheeks }, true],
		// a fuller cheek fills the outline under the bone
		['a full cheek, halfway', { cheeks: 0.09 }, true]
	] as const)(
		'goes in from the cheekbone to the chin on the far side, and stands out there first unless it is flat: %s',
		(_, change, standsOut) => {
			const reach = farSide(change);
			for (const [yaw, up] of POSES) {
				const [brow, cheek, nose] = reach(yaw, up);
				expect(cheek, `yaw ${yaw}, up ${up}`).toBeGreaterThan(nose + 0.03);
				if (standsOut) expect(cheek, `yaw ${yaw}, up ${up}`).toBeGreaterThan(brow + 0.01);
			}
		}
	);

	it('goes in only below the cheek on a full cheek', () => {
		const reach = farSide({ cheeks: HIGH.cheeks });
		for (const [yaw, up] of POSES) {
			const [, cheek, nose, low] = reach(yaw, up);
			expect(nose, `yaw ${yaw}, up ${up}`).toBeGreaterThan(cheek - 0.03);
			expect(low, `yaw ${yaw}, up ${up}`).toBeLessThan(nose - 0.05);
		}
	});

	it('draws only the outline on the form of the ears', () => {
		expect(outline.drawIn).toEqual(['outline']);
		expect(outline.form).toBe('ears-inside');
		expect(line('outline')).toMatchObject({ kind: 'paper' });
		expect(Object.values(outline.show).filter((show) => show === 'bold')).toHaveLength(1);
		expect(outline.show['centre-line']).toBe('normal');
	});

	it('ends in the head of the Free view, with every feature and the outline', () => {
		const { free } = resolveHead(NEUTRAL);
		expect(free.form).toBe('ears-inside');
		for (const id of [
			'outline',
			'mouth-chord',
			'ear',
			'far-ear',
			'ear-ridge',
			'far-ear-flap',
			'mouth-line',
			'upper-lip-edge',
			'lower-lip-edge',
			'nostril',
			'bridge-top',
			'bridge-curve',
			'brow',
			'upper-lid',
			'jaw-curve'
		]) {
			expect(outline.show, id).toHaveProperty(id);
			expect(free.show, id).toHaveProperty(id);
		}
	});
});

describe('caption length', () => {
	const words = (paragraphs: readonly Paragraph[]) => plainText(paragraphs).split(' ').length;

	it.each(lessons.flatMap(({ id, steps }) => steps.map((s) => [`${id}/${s.slug}`, s] as const)))(
		'keeps %s short enough to follow',
		(_, { caption, onPaper }) => {
			expect(words(caption), 'caption').toBeLessThanOrEqual(150);
			for (const paragraph of caption)
				expect(words([paragraph]), 'paragraph').toBeLessThanOrEqual(55);
			expect(words([onPaper]), 'on paper').toBeLessThanOrEqual(35);
		}
	);
});
