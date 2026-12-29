import { angleBetween, direction } from '#lib/guides/claims.ts';
import type { Family, Line, Vec3, View } from '#lib/guides/lesson.ts';

export interface Highlight {
	kind: Line['kind'] | 'point';
	name: string;
	why: string;
	lit: readonly string[];
	family?: Family;
	members?: readonly Extract<Line, { kind: 'straight' }>[];
	parallelTo?: readonly string[];
	reference?: { label: string; angle: number; itself: boolean; along: Vec3 };
	// a line that it can be parallel to, but is not now
	angleTo?: { label: string; angle: number };
	// on the paper only
	squareTo?: string;
	carriedAlong?: string;
	madeBy?: readonly string[];
}

export function highlightOf(view: View, id: string | undefined): Highlight | undefined {
	const point = view.points.find((each) => each.id === id);
	if (point) {
		const makers = view.lines.filter((line) => point.lines.includes(line.id));
		return {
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
	const alone = { kind, name, why, lit: [line.id] };
	if (line.kind === 'paper' && line.litWith)
		alone.lit.push(...line.litWith.filter((each) => each in view.show));
	const square = line.kind === 'paper' ? (line.squareTo ?? line.carriedAlong) : undefined;
	if (line.kind === 'paper' && square) {
		const axis = view.lines.find((each) => each.id === square);
		const ruled = view.lines.filter((each) => each.kind === 'paper' && each.squareTo === square);
		return {
			...alone,
			lit: [
				...new Set([...alone.lit, ...[...ruled, ...(axis ? [axis] : [])].map((each) => each.id)])
			],
			parallelTo: ruled.filter((each) => each.id !== line.id).map((each) => each.label),
			[line.squareTo ? 'squareTo' : 'carriedAlong']: axis?.label
		};
	}
	if (line.kind !== 'straight') return alone;
	const compared =
		!line.family &&
		[...view.lines, ...view.hiddenReferences].find((each) => each.id === line.comparedTo);
	if (compared && compared.kind === 'straight')
		return {
			...alone,
			lit: [line.id, compared.id],
			angleTo: {
				label: compared.label,
				angle: angleBetween(direction(line.points), direction(compared.points))
			}
		};
	const family = view.families.find((each) => each.id === line.family);
	const members = [...view.lines, ...view.hiddenReferences].flatMap((each) =>
		each.kind === 'straight' && family && each.family === family.id ? [each] : []
	);
	const reference = members.find((each) => each.id === family?.reference);
	return {
		...alone,
		lit: family ? members.map((each) => each.id) : alone.lit,
		family,
		members,
		parallelTo: members.filter((each) => each.id !== line.id).map((each) => each.label),
		reference: reference && {
			label: reference.label,
			angle: angleBetween(direction(line.points), direction(reference.points)),
			itself: reference.id === line.id,
			along: direction(reference.points)
		}
	};
}
