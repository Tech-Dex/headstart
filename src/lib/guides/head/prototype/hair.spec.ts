import { expect, it } from 'vitest';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { headOf, type Shape } from '../field.ts';
import { curvesOf } from './hair.ts';
import { STYLES } from './looks.ts';
import { NECK, neckOf, toHead, type Neck } from './neck.ts';
import { allAt, MIXED, SETTINGS, STARTS } from './shapes.ts';

const shapes: [string, Partial<Shape>][] = [
	...Object.entries(STARTS),
	['all low', allAt(-1)],
	['all high', allAt(1)],
	...SETTINGS.filter((s) => ['Face', 'Ears'].includes(s.feature)).flatMap(
		(s): [string, Partial<Shape>][] => [
			[`${s.name} low`, { [s.name]: -s.most }],
			[`${s.name} high`, { [s.name]: s.most }]
		]
	),
	...MIXED.map((s, i): [string, Partial<Shape>] => [`mixed ${i}`, s])
];
const poses: Partial<Neck>[] = [
	{},
	{ turn: 60 },
	{ lean: 30 },
	{ turn: 60, lean: 30 },
	{ turn: 60, lean: -30 }
];
// one style per process: STYLE=Long vitest --run hair.spec.ts
const styles = STYLES.slice(1).filter((s) => !process.env.STYLE || s === process.env.STYLE);
// points along the middle of each lock that lie under the skin, and the gap at the root
function faults(style: (typeof STYLES)[number], shape: Partial<Shape>, pose: Partial<Neck>) {
	const neck = { ...NECK, ...pose };
	const started = performance.now();
	const { curves } = curvesOf({ style, way: 'locks', shape, neck });
	const ms = performance.now() - started;
	const face = headOf(shape).fieldOf('ears-inside');
	const { body } = neckOf(shape, neck);
	const [all, bad] = [{ n: 0 }, { n: 0, deep: 0, neck: 0 }];
	let root = 0;
	for (const { points } of curves) {
		if (style !== 'Tied back')
			root = Math.max(root, Math.abs(face(toHead(points[0]!, neck.turn, neck.lean))));
		points.forEach((p, i) => {
			const q = points[i + 1];
			for (const at of q
				? [p, [0, 1, 2].map((k) => (p[k]! + q[k]!) / 2) as unknown as Vec3]
				: [p]) {
				all.n++;
				const [a, b] = [face(toHead(at, neck.turn, neck.lean)), body(at)];
				const d = Math.min(a, b);
				if (d > -0.004) continue;
				bad.n++;
				if (b < a) bad.neck++;
				bad.deep = Math.max(bad.deep, -d);
			}
		});
	}
	return { ms, share: bad.n / all.n, deep: bad.deep, neck: bad.neck, root };
}
it('hair stays out of the head on every shape', () => {
	for (const style of styles) {
		const all = shapes.map(([name, shape]) => ({ name, ...faults(style, shape, {}) }));
		const worst = all.toSorted((a, b) => b.deep - a.deep)[0]!;
		expect(worst.deep).toBeLessThan(0.2);
		const most = all.toSorted((a, b) => b.share - a.share)[0]!;
		console.log(
			`${style}: worst ${worst.deep.toFixed(3)} R (${worst.name}), most ${(most.share * 100).toFixed(2)}% (${most.name}), Neutral ${(all[0]!.share * 100).toFixed(2)}%/${all[0]!.deep.toFixed(3)}, root gap ${Math.max(...all.map((a) => a.root)).toFixed(3)}, median ${all
				.map((a) => a.ms)
				.toSorted((a, b) => a - b)
				[all.length >> 1]!.toFixed(0)} ms`
		);
	}
}, 100000);
it('hair stays out of the neck in every pose', () => {
	for (const style of styles)
		for (const pose of poses) {
			const f = faults(style, {}, pose);
			expect(f.deep).toBeLessThan(0.2);
			console.log(
				`${style} ${JSON.stringify(pose)}: ${(f.share * 100).toFixed(2)}% inside, deepest ${f.deep.toFixed(3)} R, neck points ${f.neck}, ${f.ms.toFixed(0)} ms`
			);
		}
}, 100000);
