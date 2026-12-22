import { fieldOf } from '#lib/guides/head/field.ts';
import {
	ELLIPSE_AXES,
	ellipseAxes,
	END_DOTS,
	endDots,
	EYE_BALLS,
	eyeballOutline,
	paperLines,
	paperPath,
	onNearSide,
	placed,
	project,
	towardEye,
	type ScreenPoint,
	type Seen
} from '#lib/guides/head/projection.ts';
import {
	carrierOf,
	drawnPoints,
	pointAt,
	type Show,
	type Vec3,
	type View
} from '#lib/guides/lesson.ts';

const REACH = { point: 10, line: 8 };
// what lies in front wins, however near the pointer the others are
const TIER = { point: 0, visible: 1, inside: 2, paper: 3, behind: 4 };
const TIER_GAP = 100;
// decides between lines drawn on each other
const LEAD: Record<Show, number> = { bold: 1, normal: 0.5, faint: 0 };
const PIECE = 0.05;
const SKIN = 0.01;
// shortcut: fixed steps can miss a part of the form thinner than one step; use sphere tracing when the form gets thin parts.
const SIGHT = { step: 0.05, far: 3 };

function nearest([x, y]: ScreenPoint, a: ScreenPoint, b: ScreenPoint) {
	const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const along = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx ** 2 + dy ** 2 || 1);
	const t = Math.min(1, Math.max(0, along));
	return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y);
}

function tierOf(point: Vec3, [pose, camera, size]: Seen, form: string) {
	if (form === 'none') return TIER.visible;
	const field = fieldOf(form);
	if (field(point) < -SKIN) return TIER.inside;
	const eye = towardEye(point, pose, camera, size);
	for (let t = SIGHT.step; t < SIGHT.far; t += SIGHT.step)
		if (field([point[0] + t * eye[0], point[1] + t * eye[1], point[2] + t * eye[2]]) < -SKIN)
			return TIER.behind;
	return TIER.visible;
}

const OUTLINE_PIECES = 48;

function outlinePoints(ball: number, seen: Seen): ScreenPoint[] {
	const { centre, radial, across, angle } = eyeballOutline(ball, ...seen);
	return Array.from({ length: OUTLINE_PIECES + 1 }, (_, i): ScreenPoint => {
		const a = (i / OUTLINE_PIECES) * 2 * Math.PI;
		const [u, v] = [radial * Math.cos(a), across * Math.sin(a)];
		return [
			centre[0] + u * Math.cos(angle) - v * Math.sin(angle),
			centre[1] + u * Math.sin(angle) + v * Math.cos(angle)
		];
	});
}

function paperDistance(id: string, at: ScreenPoint, seen: Seen) {
	const sheet = paperLines(...seen);
	const { circle } = sheet;
	if (id === 'circle')
		return Math.abs(Math.hypot(at[0] - circle.centre[0], at[1] - circle.centre[1]) - circle.radius);
	const ellipse = ELLIPSE_AXES[id];
	const path = ellipse
		? ellipseAxes(ellipse.axis, ...seen, ellipse.cut)?.[ellipse.which]
		: EYE_BALLS[id]
			? outlinePoints(EYE_BALLS[id], seen)
			: paperPath(id, sheet);
	const along = (points: readonly ScreenPoint[] = []) =>
		points.slice(1).map((end, i) => nearest(at, points[i]!, end));
	return Math.min(Infinity, ...along(path), ...(id === 'carry-h' ? along(sheet.carryBack) : []));
}

export function pick(at: ScreenPoint, view: View, ...seen: Seen): string | undefined {
	const [pose] = seen;
	const away = (id: string, at: Vec3) => view.nearOnly.includes(id) && !onNearSide(at, pose);
	let best: { id: string; score: number } | undefined;
	const offer = (id: string, distance: number, reach: number, tier: () => number) => {
		if (distance > reach) return;
		const score = tier() * TIER_GAP + distance - LEAD[view.show[id]!];
		if (!best || score < best.score) best = { id, score };
	};

	for (const point of view.points) {
		if (away(point.id, point.at)) continue;
		const carrier = view.lines.find((line) => line.id === carrierOf(point));
		const home = carrier ? placed(point.at, carrier, pose) : pointAt(point, view.chords);
		const [x, y] = project(home, ...seen);
		offer(point.id, Math.hypot(x - at[0], y - at[1]), REACH.point, () =>
			tierOf(home, seen, view.form) === TIER.behind ? TIER.behind : TIER.point
		);
	}

	for (const line of view.lines) {
		if (line.kind === 'plane') continue;
		if (line.kind === 'paper') {
			const dots = END_DOTS[line.id];
			if (dots)
				for (const [x, y] of endDots(dots, ...seen) ?? [])
					offer(line.id, Math.hypot(x - at[0], y - at[1]), REACH.point, () => TIER.point);
			else offer(line.id, paperDistance(line.id, at, seen), REACH.line, () => TIER.paper);
			continue;
		}
		if (away(line.id, line.points[0]!)) continue;
		const points = drawnPoints(line, view.chords).map((p) => placed(p, line, pose));
		for (const [i, end] of points.slice(1).entries()) {
			const start = points[i]!;
			const span = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
			const pieces = Math.ceil(span / PIECE);
			const on = (t: number): Vec3 => [
				start[0] + t * (end[0] - start[0]),
				start[1] + t * (end[1] - start[1]),
				start[2] + t * (end[2] - start[2])
			];
			for (let k = 0; k < pieces; k++) {
				const distance = nearest(
					at,
					project(on(k / pieces), ...seen),
					project(on((k + 1) / pieces), ...seen)
				);
				offer(line.id, distance, REACH.line, () =>
					line.facing ? TIER.visible : tierOf(on((k + 0.5) / pieces), seen, view.form)
				);
			}
		}
	}
	return best?.id;
}
