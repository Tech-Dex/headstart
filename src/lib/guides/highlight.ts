import { angleBetween, direction } from '#lib/guides/claims.ts';
import type { Family, Line, View } from '#lib/guides/lesson.ts';

export interface Highlight {
	id: string;
	kind: Line['kind'] | 'point';
	name: string;
	why: string;
	lit: readonly string[];
	family?: Family;
	parallelTo?: readonly string[];
	reference?: { label: string; angle: number; itself: boolean };
	madeBy?: readonly string[];
}

export function highlightOf(view: View, id: string | undefined): Highlight | undefined {
	const point = view.points.find((each) => each.id === id);
	if (point) {
		const makers = view.lines.filter((line) => point.lines.includes(line.id));
		return {
			id: point.id,
			kind: 'point',
			name: `${point.label}, ${point.name[0]!.toLowerCase()}${point.name.slice(1)}`,
			why: point.why,
			lit: [point.id, ...point.lines.filter((made) => makers.some((line) => line.id === made))],
			madeBy: makers.map((line) => line.label)
		};
	}

	const line = view.lines.find((each) => each.id === id);
	if (!line) return undefined;
	const { kind, label: name, why } = line;
	const alone = { id: line.id, kind, name, why, lit: [line.id] };
	if (line.kind !== 'straight') return alone;
	const family = view.families.find((each) => each.id === line.family);
	const members = [...view.lines, ...view.hiddenReferences].filter(
		(each) => family && each.family === family.id
	);
	const reference = members.find((each) => each.id === family?.reference);
	return {
		...alone,
		lit: family ? members.map((each) => each.id) : alone.lit,
		family,
		parallelTo: members.filter((each) => each.id !== line.id).map((each) => each.label),
		reference: reference?.points && {
			label: reference.label,
			angle: angleBetween(direction(line.points), direction(reference.points)),
			itself: reference.id === line.id
		}
	};
}
