import { expect, it } from 'vitest';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { mesh } from '../mesher.ts';
import { fieldOf } from '../field.ts';
import { neckOf, toBody, toHead, type Neck } from './neck.ts';
import { STARTS, allAt } from './shapes.ts';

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
it('goes to the body and back', () => {
	const p: Vec3 = [0.3, -0.8, 0.4];
	toHead(toBody(p, 50, -20), 50, -20).forEach((v, i) => expect(v).toBeCloseTo(p[i]!));
});
const cases: [string, object, Partial<Neck>][] = [
	['rest', {}, {}],
	['turned', {}, { turn: 60 }],
	['leaning', {}, { lean: 30 }],
	['together', {}, { turn: 60, lean: 30 }],
	['together, other way', {}, { turn: 60, lean: -30 }],
	['widest', {}, { turn: 75, lean: 45 }],
	['Man', STARTS.Man, { width: 1.27 }],
	['all low', allAt(-1), { width: 1.1 }],
	['all high', allAt(1), { width: 1.35 }]
];
it.each(cases)('%s closes, and tells its time', (name, shape, options) => {
	const { field, whole, symmetric } = neckOf(shape, options);
	expect(open(mesh(field, 0.06, whole[0], whole[1], symmetric))).toBe(0);
	const times = [0.06, 0.04, 0.03].map((h) => {
		const started = performance.now();
		const neck = neckOf(shape, options);
		const built = mesh(neck.field, h, neck.box[0], neck.box[1], neck.symmetric);
		const ms = performance.now() - started;
		return `${h}: ${ms.toFixed(0)} ms, ${built.positions.length / 3} points`;
	});
	console.log(name, times.join(' | '));
});

// how far the head's skin stays from the torso, in R; below 0 they cut into each other
it('keeps the jaw off the shoulder', () => {
	const head = fieldOf('cheekbone');
	const skin = mesh(head, 0.06, [-1.1, -1.5, -1.1], [1.1, 1.1, 1.2]).positions;
	const { torso } = neckOf({}, {});
	const gap = (turn: number, lean: number) => {
		let least = Infinity;
		for (let i = 0; i < skin.length; i += 3)
			least = Math.min(least, torso(toBody([skin[i]!, skin[i + 1]!, skin[i + 2]!], turn, lean)));
		return least.toFixed(2);
	};
	expect(Number(gap(60, -30))).toBeGreaterThan(0.1);
	for (const turn of [0, 45, 60, 70, 75])
		console.log(
			'gap ms turn',
			turn,
			[0, 20, 30, 40, 45, -20, -30, -40, -45].map((l) => `${l}: ${gap(turn, l)}`).join(', ')
		);
});
