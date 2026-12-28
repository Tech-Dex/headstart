import { describe, expect, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import { GRID, neckMesh, torsoMesh } from '#lib/guides/head/form-mesh.ts';
import { surfaceDistance } from '#lib/guides/head/form/maths.ts';
import { between, neckOn, PIVOT, PLAIN_NECK } from '#lib/guides/head/form/neck.ts';
import { rotated } from '#lib/guides/head/projection.ts';
import { faceOnly, NEUTRAL, shapeKey, type Shape } from '#lib/guides/head/shape.ts';
import {
	close,
	head,
	HIGH,
	LEARNER_SHAPES,
	LOW,
	neutral,
	openEdges,
	sub
} from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const neckOf = (change: Partial<Shape>) => neckOn(head(change), PLAIN_NECK);
const plain = neckOf({});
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
		const long = neckOf({ chinLength: 0.1 }).places;
		const wide = neckOf({ jawWidth: 0.1 }).places;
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
		const { toBody } = between({ turn: 40, lean: 20 });
		expect(close(places.NECK_SIDE.jaw, toBody(plain.places.NECK_SIDE.jaw))).toBe(true);
	});
});

it('turns and leans the head as the pose of the Stage does, and back', () => {
	const { toBody, toHead } = between({ turn: 50, lean: -20 });
	const place: Vec3 = [0.3, -0.8, 0.4];
	const wanted = rotated(sub(place, PIVOT), { yaw: 50, up: 0, roll: -20 });
	expect(close(sub(toBody(place), PIVOT), wanted)).toBe(true);
	expect(close(toHead(toBody(place)), place)).toBe(true);
});

describe('form of the neck', () => {
	it.each([1.12, 1.2, 1.27])('is %s R wide halfway from the jaw to the shoulders', (width) => {
		const { forms } = neckOn(neutral, { ...PLAIN_NECK, width });
		expect(2 * surfaceDistance(forms.neck, [0, -1.3, -0.13], [1, 0, 0])).toBeCloseTo(width, 1);
	});

	it('leaves the torso the same, only higher or lower with the pit', () => {
		for (const shape of [LOW, HIGH]) {
			const other = neckOf(shape);
			for (const [x, y, z] of SKIN) {
				const [here, there] = [plain, other].map(({ forms, places }) =>
					forms.torso([x, y + 1.5 + places.PIT[1], z])
				);
				expect(there).toBeCloseTo(here!, 9);
			}
		}
	});

	it('is the same for two heads that differ only above the jaw', () => {
		const same = neckOn(headOf(faceOnly(HIGH)), PLAIN_NECK);
		for (const place of SKIN) expect(same.forms.neck(place)).toBe(neckOf(HIGH).forms.neck(place));
	});
});

const byFace = new Map(
	LEARNER_SHAPES.map(([, values]) => {
		const shape = faceOnly({ ...NEUTRAL, ...values });
		return [shapeKey(shape), shape] as const;
	})
);

describe('meshes of the neck and the torso', () => {
	it('cover every shape case that moves the neck', () => {
		expect(byFace.size).toBeGreaterThan(30);
	});

	it.each([...byFace])('are closed: %s', (_, shape) => {
		const made = neckOf(shape);
		expect(openEdges(neckMesh(made, GRID.rough)), 'rough').toBe(0);
		expect(openEdges(neckMesh(made, GRID.full)), 'full').toBe(0);
		expect(openEdges(torsoMesh(made)), 'torso').toBe(0);
	});
});
