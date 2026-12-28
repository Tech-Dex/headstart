import { describe, expect, it } from 'vitest';
import { fieldOf, lopsided, LUMP, openEdges } from '#lib/guides/head/spec-helpers.ts';
import { normal } from '#lib/guides/head/form/maths.ts';
import { mesh } from './mesher.ts';

describe('mesh', () => {
	const h = 0.05;
	const ball = mesh(fieldOf('ball'), h, [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2]);

	it('puts every vertex of the bare ball within one grid step of its surface', () => {
		expect(ball.positions.length).toBeGreaterThan(0);
		for (let n = 0; n < ball.positions.length; n += 3) {
			const r = Math.hypot(ball.positions[n]!, ball.positions[n + 1]!, ball.positions[n + 2]!);
			expect(Math.abs(r - 1)).toBeLessThan(h);
		}
	});

	it('faces every triangle outward', () => {
		const p = (i: number) => [0, 1, 2].map((k) => ball.positions[3 * i + k]!);
		for (let t = 0; t < ball.index.length; t += 3) {
			const [a, b, c] = [p(ball.index[t]!), p(ball.index[t + 1]!), p(ball.index[t + 2]!)];
			const [u, v] = [b.map((x, k) => x - a[k]!), c.map((x, k) => x - a[k]!)];
			const cross = [
				u[1]! * v[2]! - u[2]! * v[1]!,
				u[2]! * v[0]! - u[0]! * v[2]!,
				u[0]! * v[1]! - u[1]! * v[0]!
			];
			expect(cross[0]! * a[0]! + cross[1]! * a[1]! + cross[2]! * a[2]!).toBeGreaterThan(-1e-7);
		}
	});
});

describe('mesh of the finished head', () => {
	const h = 0.03;
	const head = mesh(fieldOf('ears-inside'), h, [-1.1, -1.4, -1.1], [1.1, 1.1, 1.35]);
	const { positions, normals } = head;

	it('is closed: no edge has an open side', () => {
		expect(openEdges(head)).toBe(0);
	});

	it('has as many vertices on the left as on the right', () => {
		const xs = [...positions].filter((_, i) => i % 3 === 0);
		const [left, right] = [xs.filter((x) => x < -1e-4), xs.filter((x) => x > 1e-4)];
		expect(Math.abs(left.length / right.length - 1)).toBeLessThan(0.01);
		expect(normals).toHaveLength(positions.length);
	});
});

describe('mesh of a form with two different sides', () => {
	const h = 0.05;
	const made = mesh(lopsided, h, [-1.3, -1, -1], [1, 1, 1], [0, 0], false);
	const places = Array.from({ length: made.positions.length / 3 }, (_, n) => [
		...made.positions.slice(3 * n, 3 * n + 3)
	]) as [number, number, number][];

	it('is closed', () => {
		expect(made.index.length).toBeGreaterThan(0);
		expect(openEdges(made)).toBe(0);
	});

	it('lies on the form on both sides', () => {
		for (const place of places) expect(Math.abs(lopsided(place))).toBeLessThan(h / 4);
	});

	it('has the lump on the left side only, even where the left reaches further than the right', () => {
		const xs = places.map(([x]) => x);
		expect(Math.min(...xs)).toBeCloseTo(LUMP.centre[0] - LUMP.radius, 2);
		expect(Math.max(...xs)).toBeCloseTo(0.8, 2);
	});
});

it('looks at one half only of a form with two equal sides', () => {
	const samples = (mirrored: boolean) => {
		let count = 0;
		const ball = fieldOf('ball');
		const counted = (p: Parameters<typeof ball>[0]) => (count++, ball(p));
		mesh(counted, 0.05, [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2], [0, 0], mirrored);
		return count;
	};
	expect(samples(true) / samples(false)).toBeLessThan(0.6);
});

describe('sliced form', () => {
	const { positions } = mesh(fieldOf('sliced'), 0.05, [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2]);
	const onSide = Array.from({ length: positions.length / 3 }, (_, i) => [
		...positions.slice(3 * i, 3 * i + 3)
	]).filter(([x]) => Math.abs(x!) > 0.749);

	it('loses both sides of the ball at three quarters of the radius', () => {
		for (let n = 0; n < positions.length; n += 3)
			expect(Math.abs(positions[n]!)).toBeLessThanOrEqual(0.75 + 1e-4);
		expect(onSide.some(([x]) => x! > 0)).toBe(true);
		expect(onSide.some(([x]) => x! < 0)).toBe(true);
	});

	it('has a flat side about two thirds of R from its middle to its edge', () => {
		const reach = Math.max(...onSide.map(([, y, z]) => Math.hypot(y!, z!)));
		expect(Math.abs(reach - 0.66)).toBeLessThan(0.05);
	});
});

it('refuses a form it does not know', () => {
	expect(() => fieldOf('cube')).toThrow('no form "cube"');
});

describe('normal', () => {
	it('points straight out of the ball', () => {
		const [x, y, z] = normal(fieldOf('ball'), [0.6, 0, 0.8]);
		expect(x).toBeCloseTo(0.6, 4);
		expect(y).toBeCloseTo(0, 4);
		expect(z).toBeCloseTo(0.8, 4);
	});
});
