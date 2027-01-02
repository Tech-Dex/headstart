import { describe, expect, it } from 'vitest';
import { onPage, PAGES } from '#lib/ora/page.ts';
import { Vector3 } from 'three';
import { project, slideOf } from './projection.ts';
import { makeCamera } from './scene.ts';

const size = { width: 800, height: 600 };
const front = { yaw: 0, up: 0, roll: 0 };
const POINTS = [
	[0, 0, 1],
	[0.8, 0.2, 0.3],
	[-0.4, -1.6, 0.7],
	[0.2, 0.9, -0.9]
] as const;

describe('camera of the Stage', () => {
	it.each([
		['flat', { kind: 'orthographic' }],
		['mild', { kind: 'perspective', fov: 28 }],
		['strong', { kind: 'perspective', fov: 60 }]
	] as const)(
		'slides the whole drawing when the picture is moved, near and far points alike: %s',
		(_, camera) => {
			const eye = makeCamera(camera, size, 2, slideOf({ right: 0.7, up: -0.4 }, camera, size, 2));
			eye.updateMatrixWorld();
			const slides = POINTS.map((point) => {
				const seen = new Vector3(...point).project(eye);
				const [x, y] = project(point, front, camera, size, 2);
				return [((seen.x + 1) / 2) * size.width - x, ((1 - seen.y) / 2) * size.height - y];
			});
			for (const [right, down] of slides) {
				expect(right).toBeCloseTo(slides[0]![0]!, 4);
				expect(down).toBeCloseTo(slides[0]![1]!, 4);
				expect(right).toBeGreaterThan(150);
				expect(down).toBeGreaterThan(80);
			}
		}
	);
});

describe('camera of a page', () => {
	const stages = [
		['wide', { width: 930, height: 500 }],
		['square', { width: 400, height: 400 }],
		['tall', { width: 300, height: 800 }]
	] as const;
	const cameras = [
		['flat', { kind: 'orthographic' }],
		['strong', { kind: 'perspective', fov: 50 }]
	] as const;
	const cases = stages.flatMap(([shape, stage]) =>
		cameras.flatMap(([lens, camera]) =>
			Object.entries(PAGES).map(([name, page]) => ({ shape, stage, lens, camera, name, page }))
		)
	);
	it.each(cases)(
		'has the points of the head where a $shape Stage has them: $lens, $name',
		({ stage, camera, page }) => {
			const shift = slideOf({ right: 0.3, up: -0.2 }, camera, stage, 1.3);
			const { scale, window } = onPage(stage, page);
			const onStage = makeCamera(camera, stage, 1.3, shift);
			const eye = makeCamera(camera, stage, 1.3, shift, undefined, window);
			for (const each of [onStage, eye]) each.updateMatrixWorld();
			const at = (
				point: readonly [number, number, number],
				through: typeof eye,
				size: typeof page
			) => {
				const { x, y } = new Vector3(...point).project(through);
				return [((x + 1) / 2) * size.width, ((1 - y) / 2) * size.height] as const;
			};
			const middle = [stage.width / 2, stage.height / 2] as const;
			for (const point of POINTS) {
				const [x, y] = at(point, onStage, stage);
				const [pageX, pageY] = at(point, eye, page);
				expect(pageX).toBeCloseTo(page.width / 2 + (x - middle[0]) * scale, 3);
				expect(pageY).toBeCloseTo(page.height / 2 + (y - middle[1]) * scale, 3);
			}
		}
	);
});
