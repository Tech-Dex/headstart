import { expect, it } from 'vitest';
import { headOf, surfaceDistance, SLICE_OUT, type Field, type Shape } from '../field.ts';
import * as original from './original-field.ts';
import { mesh } from '../mesher.ts';
import { SETTINGS, STARTS, MIXED, allAt } from './shapes.ts';

const cases: [string, Partial<Shape>][] = [
	...Object.entries(STARTS),
	...SETTINGS.flatMap((s): [string, Partial<Shape>][] => [
		[`${s.name} low`, { [s.name]: -s.most }],
		[`${s.name} high`, { [s.name]: s.most }]
	]),
	['all low', allAt(-1)],
	['all high', allAt(1)],
	...MIXED.map((m, i): [string, Partial<Shape>] => [`mixed ${i}`, m])
];
const build = (f: Field, h: number, chin: number, front: number) =>
	mesh(f, h, [-1 - 2 * h, chin - 2 * h, -1 - 2 * h], [1 + 2 * h, 1 + 2 * h, front + 2 * h]);
const open = ({ index, positions }: ReturnType<typeof mesh>) => {
	const uses = new Map<number, number>();
	for (let t = 0; t < index.length; t += 3)
		for (const [a, b] of [
			[0, 1],
			[1, 2],
			[2, 0]
		] as const) {
			const [m, n] = [index[t + a]!, index[t + b]!];
			const key = Math.min(m, n) * positions.length + Math.max(m, n);
			uses.set(key, (uses.get(key) ?? 0) + 1);
		}
	return [...uses.values()].filter((n) => n % 2).length;
};
const time = (run: () => unknown) => {
	const all = Array.from({ length: 1 }, () => {
		const t = performance.now();
		run();
		return performance.now() - t;
	}).sort((a, b) => a - b);
	return all[0]!;
};
it('prints the numbers', () => {
	const rows: string[] = [];
	const old = original.fieldOf('ears-inside');
	for (let i = 0; i < 3; i++) build(old, 0.03, original.LEVELS.chin, 1.25);
	rows.push(`original ${time(() => build(old, 0.03, original.LEVELS.chin, 1.25)).toFixed(0)} ms`);
	for (const [name, shape] of cases) {
		const head = headOf(shape);
		const f = head.fieldOf('ears-inside');
		const [chin, front] = [-head.reachOf('ears-inside', 1, -1), head.reachOf('ears-inside', 2, 1)];
		const full = build(f, 0.03, chin, front);
		// where a skipped block would hide the surface: the field changes faster than the distance walked
		let steep = 0;
		for (let i = 0; i < 60000; i++) {
			const r = (n: number) => (((Math.sin(n * 12.9898 + i * 78.233) * 43758.5453) % 1) + 1) % 1;
			const p = [r(1) * 1.05, chin + r(2) * (1 - chin), r(3) * front] as const;
			const q = [
				p[0] + 0.13 * (r(4) - 0.5),
				p[1] + 0.13 * (r(5) - 0.5),
				p[2] + 0.13 * (r(6) - 0.5)
			] as const;
			const [a, b] = [f(p), f(q)];
			if (a < 0 === b < 0) continue;
			steep = Math.max(steep, Math.abs(a) / Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
		}
		const { HOLLOW, hollowEdge, BROW, EYE, LID, browHeight, ridge } = head as never as {
			HOLLOW: typeof original.HOLLOW;
			hollowEdge: typeof original.hollowEdge;
			BROW: typeof original.BROW;
			EYE: typeof original.EYE;
			LID: typeof original.LID;
			browHeight: (x: number) => number;
			ridge: never;
		};
		void HOLLOW;
		void ridge;
		void surfaceDistance;
		const thick = 1 + (shape.browThickness ?? 0);
		// the gap in height from the brow's lower edge to the outer edge of the upper lid
		let gap = Infinity;
		for (let i = 0; i <= 40; i++) {
			const t = i / 40;
			const x = BROW.start[0] + t * (BROW.tail[0] - BROW.start[0]);
			const u = Math.max(-1, Math.min(1, (x - EYE.centre[0]) / EYE.radius));
			const lid = EYE.centre[1] + LID.up * (1 - u * u);
			gap = Math.min(gap, browHeight(x) - thick * (0.04 - 0.02 * t) - lid);
		}
		rows.push(
			[
				name.padEnd(20),
				`full ${time(() => build(f, 0.03, chin, front)).toFixed(0)}`,
				`rough.06 ${time(() => build(f, 0.06, chin, front)).toFixed(0)}`,
				`make ${time(() => headOf(shape).fieldOf('ears-inside')([0, 0, 0])).toFixed(1)}`,
				`open ${open(full)}`,
				`steep ${steep.toFixed(2)}`,
				`hollow ${hollowEdge(Math.PI)[0].toFixed(3)}..${(SLICE_OUT - hollowEdge(0)[0]).toFixed(3)}`,
				`brow-lid ${gap.toFixed(3)}`
			].join('  ')
		);
	}
	console.log(rows.join('\n'));
	expect(rows.filter((row) => / open [1-9]/.test(row))).toEqual([]);
}, 600000);
