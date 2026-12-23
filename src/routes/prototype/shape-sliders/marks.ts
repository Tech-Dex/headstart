// PROTOTYPE: a real Step with pale Standard marks, the learner's own marks and the bars between them
import { headOf, surfaceDistance, SLICE_OUT, LEVELS, type Shape } from '#lib/guides/head/field.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import type { Line, Point, Show, Vec3, View } from '#lib/guides/lesson.ts';
import { formOf } from './heads.ts';

const guide = resolveHead();
const steps = guide.lessons.find(({ steps }) => steps.length > 20)!.steps;
export type Way = 'ticks' | 'bar-and-tag';

const LIFT = 0.004;
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function marksOf(step: 'brows' | 'jaw-near-side', shape: Partial<Shape>) {
	const head = headOf(shape);
	const front = (x: number, y: number): Vec3 => [
		x,
		y,
		surfaceDistance(head.fieldOf('cheekbone'), [x, y, 0], [0, 0, 1]) + 0.04 + LIFT
	];
	if (step === 'brows') {
		const { BROW, browHeight } = head;
		const curve = Array.from({ length: 25 }, (_, i) => {
			const x = BROW.start[0] + (i / 24) * (BROW.tail[0] - BROW.start[0]);
			return front(x, browHeight(x));
		});
		return {
			marks: (
				[
					['brow-start', 'Start', BROW.start],
					['brow-peak', 'Peak', BROW.peak],
					['brow-tail', 'Tail', BROW.tail]
				] as const
			).map(([id, label, [x, y]]) => ({ id, label, at: front(x, y) })),
			curve,
			replaces: ['brow', 'far-brow'],
			colour: '--line-brows' as const
		};
	}
	const { corner, chinEnd } = head.JAW;
	return {
		marks: [
			{ id: 'chin-point', label: 'C', at: [0, chinEnd[1], chinEnd[2]] as Vec3 },
			{ id: 'chin-end', label: 'End', at: chinEnd as Vec3 },
			{ id: 'jaw-corner', label: 'J', at: corner as Vec3 }
		],
		curve: [[SLICE_OUT, LEVELS.nose, 0], corner, chinEnd, [0, chinEnd[1], chinEnd[2]]] as Vec3[],
		replaces: ['jaw-line', 'far-jaw-line', 'chin-half'],
		colour: '--line-jaw' as const
	};
}

export function markView(slug: 'brows' | 'jaw-near-side', shape: Partial<Shape>, way: Way) {
	const step = steps.find((s) => s.slug === slug)!;
	const { marks, curve, replaces, colour } = marksOf(slug, shape);
	const standard = marksOf(slug, {});
	const show: Record<string, Show> = { ...step.show };
	const lines: Line[] = step.lines.filter(({ id }) => !replaces.includes(id));
	const points: Point[] = [...step.points];
	const common = { why: 'prototype', colour } as const;
	const moved: string[] = [];
	lines.push({
		...common,
		id: 'standard-curve',
		label: 'Standard',
		kind: 'curve',
		points: standard.curve
	});
	show['standard-curve'] = 'faint';
	lines.push({ ...common, id: 'real-curve', label: 'Yours', kind: 'curve', points: curve });
	show['real-curve'] = 'bold';
	if (way === 'ticks') {
		const out = 0.02;
		marks.forEach(({ id, label, at }, i) => {
			const from = standard.marks[i]!.at;
			// one bar for each direction the learner measures: level first, then up or down
			const z = Math.max(from[2], at[2]) + out;
			const turn: Vec3 = [at[0], from[1], z];
			const legs = [
				{ axis: 0 as const, a: [from[0], from[1], z] as Vec3, b: turn },
				{ axis: 1 as const, a: turn, b: [at[0], at[1], z] as Vec3 }
			].filter(({ a, b }) => distance(a, b) > 0.002);
			if (!legs.length) return;
			for (const own of [id, `far-${id}`]) {
				const n = points.findIndex((p) => p.id === own);
				if (n >= 0) points.splice(n, 1);
			}
			const said: string[] = [];
			legs.forEach(({ axis, a, b }, n) => {
				const far = distance(a, b);
				const words =
					axis === 0
						? b[0] > a[0]
							? 'further out'
							: 'further in'
						: b[1] > a[1]
							? 'higher'
							: 'lower';
				said.push(`${far.toFixed(2)} R ${words}`);
				const half = 0.05;
				const tick = (name: string, [x, y, z]: Vec3, how: Show, tag?: string) => {
					lines.push({
						id: name,
						label,
						colour: '--line-ink',
						why: 'prototype',
						kind: 'straight',
						points:
							axis === 1
								? [
										[x - half, y, z],
										[x + half, y, z]
									]
								: [
										[x, y - half, z],
										[x, y + half, z]
									],
						...(tag && { tag, ...(i === 0 && { tagLeft: true as const }) })
					});
					show[name] = how;
				};
				if (n === 0) tick(`std-${id}`, a, 'faint');
				tick(`real-${id}-${n}`, b, 'bold', `${n === 0 ? `${label} ` : ''}${far.toFixed(2)} R`);
				lines.push({
					id: `bar-${id}-${n}`,
					label: 'Moved by',
					colour: '--line-ink',
					kind: 'straight',
					why: 'prototype',
					points: [a, b]
				});
				show[`bar-${id}-${n}`] = 'normal';
			});
			moved.push(`${label}: ${said.join(' and ')} than the standard place.`);
		});
	} else
		marks.forEach(({ id, label, at }, i) => {
			const from = standard.marks[i]!.at;
			const far = distance(from, at);
			if (far < 0.002) return;
			// the Stage writes the Standard mark pale, without its name: the learner's mark has it
			for (const own of [id, `far-${id}`]) {
				const at = points.findIndex((p) => p.id === own);
				if (at >= 0) {
					points[at] = { ...points[at]!, unwritten: true };
					show[own] = 'faint';
				}
			}
			if (!points.some((p) => p.id === id)) {
				points.push({ id, label, name: label, why: '', at: from, unwritten: true, lines: [] });
				show[id] = 'faint';
			}
			points.push({
				id: `real-${id}`,
				label,
				name: label,
				why: 'prototype',
				at,
				faces: [0, 0, 1],
				labelAt: slug === 'brows' ? 'above' : 'out',
				lines: ['real-curve']
			});
			show[`real-${id}`] = 'bold';
			{
				lines.push({
					id: `bar-${id}`,
					label: 'Moved by',
					colour: '--line-ink',
					kind: 'straight',
					why: 'prototype',
					points: [from, at],
					tag: `${far.toFixed(2)} R`
				});
				show[`bar-${id}`] = 'bold';
			}
			moved.push(`${label}: ${far.toFixed(2)} R from the standard place.`);
		});
	const view: View = {
		...step,
		show,
		lines,
		points,
		form: formOf(shape, step.form),
		drawIn: [],
		fadeIn: false
	};
	return { view, notes: moved };
}
