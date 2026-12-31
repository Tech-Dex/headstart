import { describe, expect, it } from 'vitest';
import { framesOf, LINED_UP, PIVOT } from '#lib/guides/head/bend.ts';
import { headOf } from '#lib/guides/head/field.ts';
import { addedTo, GRID, neckMesh } from '#lib/guides/head/form-mesh.ts';
import { plus, size, surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { neckOf, neckOn, PLAIN_NECK, type Neck } from '#lib/guides/head/form/neck.ts';
import { collarboneAt } from '#lib/guides/head/form/neck-parts.ts';
import { FINISHED_NECK, NECK_FORMS, type NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import { TO_TOP } from '#lib/guides/head/form/skin-lines.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { rotated } from '#lib/guides/head/projection.ts';
import { faceOnly, NEUTRAL, STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import { close, head, HIGH, LOW, neutral, sub, CHEEK_ENDS } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const changed = (change: Partial<Shape>) => neckOn(head(change), PLAIN_NECK);
const plain = changed({});
const SKIN: readonly Vec3[] = [
	[0.6, -1.2, -0.1],
	[0, -1.5, 0.45],
	[0.3, -0.7, -0.7],
	[1, -2, -0.4],
	[0.4, -1, 0.3]
];

describe('places of the neck', () => {
	it('stand where the drawing rules put them on Neutral', () => {
		const { PIT, KNOB, SHOULDER, NECK_SIDE } = plain.places;
		const { chin } = neutral.LEVELS;
		expect(PIT[1]).toBeCloseTo(chin - (1 - chin) / 3, 9);
		expect(PIT[2]).toBe(0.3);
		expect(2 * SHOULDER[0]).toBe(4);
		expect(SHOULDER[1]).toBe(PIT[1]);
		expect(KNOB[1]).toBeGreaterThan(PIT[1]);
		expect(NECK_SIDE.base[0]).toBe(0.6);
	});

	it('follow the chin and the jaw corners, and the shoulder points keep their distance', () => {
		const long = changed({ chinLength: 0.1 }).places;
		const wide = changed({ jawWidth: 0.1 }).places;
		const down = head({ chinLength: 0.1 }).LEVELS.chin - neutral.LEVELS.chin;
		const out = head({ jawWidth: 0.1 }).JAW.corner[0] - neutral.JAW.corner[0];
		expect(long.PIT[1] - plain.places.PIT[1]).toBeCloseTo((4 / 3) * down, 9);
		expect(long.KNOB[1] - plain.places.KNOB[1]).toBeCloseTo(down, 9);
		expect(wide.NECK_SIDE.jaw[0] - plain.places.NECK_SIDE.jaw[0]).toBeCloseTo(out, 9);
		for (const places of [long, wide]) {
			expect(places.SHOULDER[0]).toBe(2);
			expect(places.PIT[2]).toBe(0.3);
		}
	});

	it('of the body stay still when the head turns and leans, and the side at the jaw goes along', () => {
		const { places } = neckOn(neutral, { ...PLAIN_NECK, turn: 40, lean: 20 });
		for (const name of ['PIT', 'KNOB', 'SHOULDER'] as const)
			expect(places[name]).toEqual(plain.places[name]);
		expect(places.NECK_SIDE.base).toEqual(plain.places.NECK_SIDE.base);
		const { toBody } = framesOf({ turn: 40, lean: 20, nod: 0 });
		expect(close(places.NECK_SIDE.jaw, toBody(plain.places.NECK_SIDE.jaw))).toBe(true);
	});
});

it('turns and leans the head as the pose of the Stage does, and back', () => {
	const { toBody, toHead } = framesOf({ turn: 50, lean: -20, nod: 0 });
	const place: Vec3 = [0.3, -0.8, 0.4];
	const wanted = rotated(sub(place, PIVOT), { yaw: 50, up: 0, roll: -20 });
	expect(close(sub(toBody(place), PIVOT), wanted)).toBe(true);
	expect(close(toHead(toBody(place)), place)).toBe(true);
});

describe('form of the neck', () => {
	// how wide each neck is, and the distance round it in the survey (ANSUR II, 2012)
	const SURVEY = { neutral: [1.2, 3.75], man: [1.27, 3.98], woman: [1.12, 3.52] } as const;

	it.each(STARTING_POINTS.map(({ id, shape }) => [id, shape] as const))(
		'is as wide and as big round below the chin as measured people: %s',
		(id, shape) => {
			const [width, round] = SURVEY[id];
			const made = neckOf(shape);
			const { neck } = made.formsOf(FINISHED_NECK);
			// a tape lies across the neck, which leans forward
			const from: Vec3 = [0, made.places.KNOB[1], -0.15];
			const tape = Array.from({ length: 121 }, (_, i): Vec3 => {
				const turned = (i / 60) * Math.PI;
				const way: Vec3 = [Math.sin(turned), -0.3 * Math.cos(turned), Math.cos(turned)];
				return plus(from, way, surfaceDistance(neck, from, way) / size(...way));
			});
			const long = tape.slice(1).reduce((sum, at, i) => sum + size(...sub(at, tape[i]!)), 0);
			expect(Math.abs(long / round - 1)).toBeLessThan(0.05);
			expect(Math.abs(2 * Math.max(...tape.map(([x]) => x)) - width)).toBeLessThan(0.06);
		}
	);

	it('leaves the torso the same, only higher or lower with the pit', () => {
		for (const shape of [LOW, HIGH]) {
			const other = changed(shape);
			for (const [x, y, z] of SKIN) {
				const [here, there] = [plain, other].map(({ formsOf, places }) =>
					formsOf(FINISHED_NECK).torso([x, y + 1.5 + places.PIT[1], z])
				);
				expect(there).toBeCloseTo(here!, 9);
			}
		}
	});

	it.each(STARTING_POINTS.map(({ id, shape }) => [id, shape] as const))(
		'is the same for every soft cheek, with its lines: %s',
		(_, shape) => {
			const bodyLines = (cheeks: number) => {
				const { lines } = resolveHead({ ...shape, cheeks }).lessons.at(-1)!;
				const ofHead = new Set(resolveHead(shape).records.lines.map(({ id }) => id));
				return lines.filter(({ id }) => !ofHead.has(id)).map(({ id, points }) => [id, points]);
			};
			const lines = bodyLines(0);
			expect(lines.length).toBeGreaterThan(50);
			const [neck, ...others] = [0, ...CHEEK_ENDS].map(
				(cheeks) => neckOf({ ...shape, cheeks }).formsOf(FINISHED_NECK).neck
			);
			for (const other of others)
				for (const place of SKIN) expect(other(place)).toBeCloseTo(neck!(place), 4);
			for (const cheeks of CHEEK_ENDS) expect(bodyLines(cheeks)).toEqual(lines);
		}
	);

	it('is the same for two heads that differ only above the jaw', () => {
		const same = neckOn(headOf(faceOnly(HIGH)), PLAIN_NECK);
		const [one, other] = [same, changed(HIGH)].map((made) => made.formsOf(FINISHED_NECK).neck);
		for (const place of SKIN) expect(one!(place)).toBe(other!(place));
	});
});

// how far the skin lies from the middle of the neck at this height, towards a place this far round from the front
const MIDDLE_FORWARD = -0.15;
const reach = (made: Neck, form: NeckForm, up: number, round: number) => {
	const turned = (round * Math.PI) / 180;
	const from: Vec3 = [0, made.places.PIT[1] + up, MIDDLE_FORWARD];
	return surfaceDistance(made.formsOf(form).neck, from, [Math.sin(turned), 0, Math.cos(turned)]);
};
const grownAt = (made: Neck, form: NeckForm, up: number, round: number) =>
	reach(made, form, up, round) - reach(made, NECK_FORMS[NECK_FORMS.indexOf(form) - 1]!, up, round);

describe('the form grows one part at a time', () => {
	it('in the order of the Lesson', () => {
		expect(NECK_FORMS).toEqual([
			'tube',
			'torso',
			'collarbones',
			'side-muscle',
			'side-muscle-end',
			'trapezius',
			'throat',
			'vein'
		]);
	});

	it('and the muscles, the throat and the vein never cut into the form before', () => {
		for (const form of ['side-muscle', 'side-muscle-end', 'trapezius', 'throat', 'vein'] as const)
			for (const up of [0.2, 0.4, 0.6])
				for (let round = 0; round <= 180; round += 15)
					expect(grownAt(plain, form, up, round), `${form} ${up} ${round}`).toBeGreaterThan(-1e-6);
	});

	it('with each collarbone on the front of the torso, one eyeball apart', () => {
		const { PIT } = plain.places;
		const outAt = (form: NeckForm, x: number, up: number) => {
			const { neck, torso } = plain.formsOf(form);
			const field = (p: Vec3) => Math.min(neck(p), torso(p));
			return surfaceDistance(field, [x, PIT[1] + up, -0.3], [0, 0, 1]);
		};
		const added = (x: number) =>
			Math.max(
				...[-0.1, -0.05, 0, 0.05, 0.1].map(
					(up) => outAt('collarbones', x, up) - outAt('torso', x, up)
				)
			);
		// the skin rises half an eyeball from the middle, 0.19
		for (const x of [0, 0.1, 0.15]) expect(added(x), `${x}`).toBeLessThan(0.005);
		for (const x of [0.23, 0.3, 0.6, 0.9]) expect(added(x), `${x}`).toBeGreaterThan(0.01);
	});

	it.each([1.12, 1.2, 1.27])('with a second end that shows on a neck %s R wide', (width) => {
		const made = neckOn(neutral, { ...PLAIN_NECK, width });
		const lifts = [0.1, 0.2, 0.3].flatMap((up) =>
			[45, 55, 65, 75, 85].map((round) => grownAt(made, 'side-muscle-end', up, round))
		);
		expect(Math.max(...lifts)).toBeGreaterThan(0.01);
	});

	it('with a side muscle that hardly shows while the head looks ahead', () => {
		for (const up of [0.4, 0.6, 0.8])
			for (let round = 20; round <= 120; round += 10)
				expect(grownAt(plain, 'side-muscle', up, round), `${up} ${round}`).toBeLessThan(0.045);
	});

	it('and stands out on the side away from the face when the head turns', () => {
		const turned = neckOn(neutral, { ...PLAIN_NECK, turn: 60 });
		const most = (made: Neck, side: number) =>
			Math.max(
				...[5, 15, 25, 35, 45, 55, 65].map((round) =>
					grownAt(made, 'side-muscle', 0.4, side * round)
				)
			);
		// a turn above 0 brings the face to the right
		expect(most(turned, -1)).toBeGreaterThan(most(plain, -1) + 0.03);
		expect(most(turned, 1)).toBeLessThan(most(plain, 1) + 0.001);
	});

	it.each(STARTING_POINTS.map(({ id, shape }) => [id, shape] as const))(
		'with an Adam’s apple on Man only: %s',
		(id, shape) => {
			const made = neckOf(shape);
			const { neck } = made.formsOf(FINISHED_NECK);
			const { PIT } = made.places;
			const front = Array.from({ length: 15 }, (_, i) =>
				surfaceDistance(neck, [0, PIT[1] + 0.05 + i * 0.05, -0.15], [0, 0, 1])
			);
			// without one the throat only goes forward on its way up to the corner under the chin
			const back = Math.max(...front.slice(1).map((z, i) => front[i]! - z));
			if (id === 'man') expect(back).toBeGreaterThan(0.008);
			else expect(back).toBeLessThan(0.004);
		}
	);

	it('with an Adam’s apple that is small and lies in the middle of the throat', () => {
		const made = neckOn(neutral, { ...PLAIN_NECK, adamsApple: true });
		const lift = (up: number, round: number) =>
			reach(made, FINISHED_NECK, up, round) - reach(plain, FINISHED_NECK, up, round);
		const heights = Array.from({ length: 16 }, (_, i) => 0.05 * i);
		const most = Math.max(...heights.map((up) => lift(up, 0)));
		expect(most).toBeGreaterThan(0.04);
		expect(most).toBeLessThan(0.08);
		for (const up of heights) expect(Math.abs(lift(up, 25)), `${up}`).toBeLessThan(0.005);
	});

	it('with a vein that is a low ridge', () => {
		const heights = [0.3, 0.5].map((up) =>
			Math.max(...Array.from({ length: 90 }, (_, i) => grownAt(plain, 'vein', up, 30 + i)))
		);
		for (const height of heights) {
			expect(height).toBeGreaterThan(0.004);
			expect(height).toBeLessThan(0.02);
		}
	});
});

describe('the shade over what a form adds', () => {
	it('covers all of the trapezius that stands out from the form before it, and nothing else', () => {
		for (const [name, shape, bend] of [
			['neutral', NEUTRAL, LINED_UP],
			['turned', NEUTRAL, { turn: 40, lean: 10, nod: 0 }]
		] as const) {
			const made = neckOf(shape, bend);
			const before = made.formsOf('side-muscle-end').neck;
			const built = neckMesh(made, GRID.rough, 'trapezius');
			const colours = addedTo(before, made.ownSkin.neck, built);
			let shaded = 0;
			for (let i = 0; i < built.positions.length / 3; i++) {
				const [x, y, z] = built.positions.subarray(3 * i, 3 * i + 3);
				const out = before([x!, y!, z!]);
				const solid = colours[4 * i + 3]!;
				if (out > 0.03 && made.ownSkin.neck([x!, y!, z!])) expect(solid, name).toBe(255);
				if (out < 0.005) expect(solid, name).toBe(0);
				if (solid > 0) shaded++;
			}
			expect(shaded, name).toBeGreaterThan(200);
			expect(shaded, name).toBeLessThan(built.positions.length / 3 / 3);
		}
	});
});

describe('the round and the flat parts of the skin', () => {
	// how far a cut turns over the part that stands out most, in degrees
	const overTop = (cut: readonly (readonly [number, number])[]) => {
		const ways = cut
			.slice(1)
			.map(([x, y], i) => (Math.atan2(y - cut[i]![1], x - cut[i]![0]) * 180) / Math.PI);
		let [most, run] = [0, 0];
		for (const [i, way] of ways.slice(1).entries()) {
			const turn = ways[i]! - way;
			run = turn > 0 ? run + turn : 0;
			most = Math.max(most, run);
		}
		return most;
	};
	const skinOf = (made: Neck, form: NeckForm) => {
		const { neck, torso } = made.formsOf(form);
		return (p: Vec3) => Math.min(neck(p), torso(p));
	};

	it('the collarbone stands out by about half its thickness in the middle, and is flatter at the shoulder', () => {
		const { PIT } = plain.places;
		const [before, after] = (['torso', 'collarbones'] as const).map((form) => skinOf(plain, form));
		const rise = (along: number) => {
			const from = plus(plus(PIT, collarboneAt(along), 1), TO_TOP, -0.2);
			const [low, high] = [before!, after!].map((skin) => surfaceDistance(skin, from, TO_TOP, 0.8));
			return high! - low!;
		};
		const middle = rise(1.9);
		// the bone is 0.12 to 0.13 thick there
		expect(middle).toBeGreaterThan(0.055);
		expect(middle).toBeLessThan(0.075);
		expect(rise(3.3)).toBeLessThan(0.75 * middle);
	});

	it.each([
		[-0.15, 0],
		[0, 0],
		[0.15, 0],
		[0, 45],
		[0, -45]
	])(
		'the first end of the side muscle is rounder than the second: neck width %s, turn %s',
		(neckWidth, turn) => {
			const made = neckOf({ ...NEUTRAL, neckWidth }, { turn, lean: 0, nod: 0 });
			const skin = skinOf(made, 'side-muscle-end');
			const cutOf = (from: number, to: number) =>
				Array.from({ length: 26 }, (_, i): readonly [number, number] => {
					const round = ((from + (i / 25) * (to - from)) * Math.PI) / 180;
					const way: Vec3 = [Math.sin(round), 0, Math.cos(round)];
					const far = surfaceDistance(skin, [0, made.places.PIT[1] + 0.16, MIDDLE_FORWARD], way);
					return [far * way[0], far * way[2]];
				});
			expect(overTop(cutOf(5, 50))).toBeGreaterThan(1.3 * overTop(cutOf(52, 75)));
		}
	);
});
