import { inFrameOf, type MovedMark, type ResolvedLesson, type Vec3 } from '#lib/guides/lesson.ts';

export function claimErrors(lesson: ResolvedLesson): string[] {
	const errors: string[] = [];
	const at = (text: string) => errors.push(`${lesson.id}: ${text}`);

	const ids = new Set([...lesson.lines, ...lesson.points].map((record) => record.id));
	const slugs = new Set<string>();
	const shownBefore = new Set<string>();
	// lines shown before, but only on the side of the learner: the other one of the pair is still to draw
	const nearBefore = new Set<string>();
	for (const step of lesson.steps) {
		if (slugs.has(step.slug)) at(`Step slug "${step.slug}" is not unique`);
		slugs.add(step.slug);
		for (const id of Object.keys(step.show))
			if (!ids.has(id)) at(`Step "${step.slug}" shows "${id}", which is no line or point`);
		for (const id of step.drawIn.flat())
			if (step.show[id] !== 'bold')
				at(`Step "${step.slug}" draws in "${id}", which is not bold there`);
		for (const number of step.numbers)
			if (!(number.ref in step.show))
				at(
					`Step "${step.slug}" uses number "${number.id}" but does not show its reference "${number.ref}"`
				);
		for (const [name, paragraphs] of [
			['caption', step.caption],
			['On paper text', [step.onPaper]]
		] as const) {
			const named = paragraphs.flat().flatMap(({ line }) => line?.id ?? []);
			const drawn = step.drawIn
				.flat()
				.filter(
					(id) => !shownBefore.has(id) && !(nearBefore.has(id) && step.nearOnly.includes(id))
				);
			for (const id of new Set(named)) {
				if (!drawn.includes(id))
					at(`Step "${step.slug}" marks "${id}" in its ${name}, but does not newly draw it`);
				if (named.indexOf(id) !== named.lastIndexOf(id))
					at(`Step "${step.slug}" marks "${id}" twice in its ${name}`);
			}
		}
		for (const id of Object.keys(step.show))
			(step.nearOnly.includes(id) ? nearBefore : shownBefore).add(id);
		const marks = step.moved.length;
		if (marks > MAX_MOVED)
			at(`Step "${step.slug}" has ${marks} moved marks, more than ${MAX_MOVED}`);
		for (const mark of step.moved)
			for (const wrong of movedErrors(mark, lesson))
				at(`Step "${step.slug}" moves "${mark.standard.id}", but ${wrong}`);
	}

	if (lesson.middle) {
		const { plane, centre, allowedBefore } = lesson.middle;
		let drawn = false;
		for (const step of lesson.steps) {
			drawn ||= plane in step.show && centre in step.show;
			if (drawn) {
				for (const id of [plane, centre])
					if (!(id in step.show)) at(`Step "${step.slug}" hides "${id}"`);
			} else {
				for (const id of Object.keys(step.show))
					if (![plane, centre, ...allowedBefore].includes(id))
						at(`Step "${step.slug}" shows "${id}" before the middle plane and centre line`);
			}
		}
	}

	for (const line of lesson.lines) {
		const square = line.kind === 'paper' && (line.squareTo ?? line.carriedAlong);
		if (!square) continue;
		if (lesson.lines.find((l) => l.id === square)?.kind !== 'straight')
			at(`"${line.id}" is square to "${square}", which is no straight line`);
	}

	for (const line of lesson.lines) {
		const familyId: string | undefined = line.family;
		if (!familyId) continue;
		if (line.kind !== 'straight') {
			at(`"${line.id}" is not straight but has family "${familyId}"`);
			continue;
		}
		const family = lesson.families.find((f) => f.id === familyId);
		const reference = lesson.lines.find((l) => l.id === family?.reference);
		if (reference?.kind !== 'straight') {
			at(`"${line.id}" has family "${familyId}" with no straight Reference line`);
			continue;
		}
		const angle = angleBetween(direction(line.points), direction(reference.points));
		if (angle > MAX_PARALLEL_DEGREES)
			at(`"${line.id}" is ${angle.toFixed(1)}° from its Reference line "${reference.id}"`);
	}

	for (const number of lesson.numbers) {
		if (number.source !== 'measured') continue;
		const fresh = number.measure();
		if (Math.abs(fresh - number.value) > MEASURE_TOLERANCE)
			at(
				`number "${number.id}" is ${number.value} but measures ${Number(fresh.toFixed(3))} (tolerance ${MEASURE_TOLERANCE})`
			);
	}

	return errors;
}

const MAX_MOVED = 3;
// a direction that reads 0 R gets no bar, and two of them can be left out
const SAME_PLACE = 0.005 * Math.sqrt(2);
const gap = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// the words of the note against the bars that the Stage draws
function movedErrors({ standard, real, bars, said, tag }: MovedMark, { points }: ResolvedLesson) {
	const errors: string[] = [];
	const drawn = bars.map(([a, b]) => {
		const [out, up, front] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
		const ways = [
			...(out ? [out > 0 ? 'further out' : 'further in'] : []),
			...(up ? [up > 0 ? 'higher' : 'lower'] : []),
			...(front ? [front > 0 ? 'further forward' : 'further back'] : [])
		];
		return `${Number(gap(a, b).toFixed(2))} R ${ways.join(' and ')}`;
	});
	const shown = drawn.join(' and ');
	if (said !== shown) errors.push(`its note says "${said}" and its bars say "${shown}"`);

	const label = `${standard.name}: ${drawn.join(', ').replaceAll('further ', '')}`;
	if (tag !== label) errors.push(`its label says "${tag}" and its bars say "${label}"`);

	const ends = [standard.at, ...bars.flat(), real];
	for (let i = 0; i < ends.length; i += 2)
		if (gap(ends[i]!, ends[i + 1]!) > SAME_PLACE)
			errors.push('its bars do not run from the standard place to the real one');
	const [x, y, z] = real;
	standard.points.forEach((id, i) => {
		const place = points.find((point) => point.id === id)?.at;
		if (!place || gap(inFrameOf(standard, place), [i === 0 ? x : -x, y, z]) > 1e-9)
			errors.push(`its real place is not that of "${id}"`);
	});
	return errors;
}

export const MAX_PARALLEL_DEGREES = 0.5;
const MEASURE_TOLERANCE = 0.005;

export const direction = (points: readonly Vec3[]): Vec3 => {
	const [a, b] = [points[0]!, points.at(-1)!];
	return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
};

export function angleBetween(u: Vec3, v: Vec3) {
	const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
	const cos = Math.abs(dot) / (Math.hypot(...u) * Math.hypot(...v));
	return (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
}
