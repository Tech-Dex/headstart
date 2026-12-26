import { describe, expect, it } from 'vitest';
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
