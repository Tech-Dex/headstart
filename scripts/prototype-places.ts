// PROTOTYPE: what moves with the slider Cheeks
import { headOf } from '#lib/guides/head/field.ts';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import { NEUTRAL } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const places = (cheeks: number, cheekbones: number) => {
	const { records } = HEAD_MODEL.resolve({ ...NEUTRAL, cheeks, cheekbones });
	const all = new Map<string, Vec3[]>();
	const walk = (id: string, value: unknown, out: Vec3[]) => {
		if (Array.isArray(value)) {
			if (value.length === 3 && value.every((n) => typeof n === 'number')) out.push(value as never);
			else value.forEach((each) => walk(id, each, out));
		} else if (value && typeof value === 'object')
			Object.values(value).forEach((each) => walk(id, each, out));
		return out;
	};
	for (const kind of ['lines', 'points'] as const)
		for (const each of records[kind]) all.set(`${kind} ${each.id}`, walk(each.id, each, []));
	return all;
};
for (const cheekbones of [-1, 0, 1]) {
	const plain = places(0, cheekbones);
	for (const cheeks of [-0.12, 0.15]) {
		const moved = [...places(cheeks, cheekbones)].flatMap(([id, now]) => {
			const old = plain.get(id)!;
			if (old.length !== now.length) return [`${id} ${old.length}->${now.length} places`];
			const far = Math.max(
				0,
				...now.map((p, i) => Math.hypot(...p.map((x, k) => x - old[i]![k]!)))
			);
			return far > 1e-4 ? [`${id} ${far.toFixed(3)}`] : [];
		});
		console.log(`cheekbones ${cheekbones}, cheeks ${cheeks}:`, moved.join(', ') || 'nothing');
	}
	const [a, b, c] = [0, -0.12, 0.15].map((cheeks) => headOf({ ...NEUTRAL, cheekbones, cheeks }));
	for (const [name, h] of [
		['hollow', b!],
		['full', c!]
	] as const)
		console.log(
			' ',
			name,
			'mouth',
			JSON.stringify(h.MOUTH.corner) === JSON.stringify(a!.MOUTH.corner),
			'wing',
			JSON.stringify(h.NOSE.wing) === JSON.stringify(a!.NOSE.wing)
		);
}
