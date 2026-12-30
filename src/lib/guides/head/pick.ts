import { headIn, type Head } from '#lib/guides/head/field.ts';
import type { Field } from '#lib/guides/head/form/maths.ts';
import {
	ellipsesOf,
	ellipseAxes,
	END_DOTS,
	endDots,
	eyeDistance,
	ballsOf,
	ballOutline,
	paperLines,
	paperPath,
	onNearSide,
	placed,
	project,
	ringAxis,
	rotated,
	towardEye,
	underPointer,
	type Ball,
	type Pose,
	type ScreenPoint,
	type Seen
} from '#lib/guides/head/projection.ts';
import {
	carrierOf,
	drawnPoints,
	pointAt,
	type Line,
	type Point,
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
const MIN_VISIBLE = 0.1;
// shortcut: a part of the form thinner than one step can be missed; make the steps shorter when the form gets thin parts.
const STEP = 0.03;
// the whole form lies this near to the middle of the ball, without and with the body
const FORM = { head: 2, figure: 5 };

function nearest([x, y]: ScreenPoint, a: ScreenPoint, b: ScreenPoint) {
	const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const along = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx ** 2 + dy ** 2 || 1);
	const t = Math.min(1, Math.max(0, along));
	return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y);
}

// the neck and the torso cover lines too while they are on the Stage
type SeenWith = readonly [...Seen, body?: Field];
type Form = { field: Field; reach: number };

// whether the sight line through this place enters the form this deep, from here on towards the eye
function enters(point: Vec3, from: number, to: number, deep: number, form: Form, seen: Seen) {
	const [pose, camera, size] = seen;
	const [x, y, z] = towardEye(point, pose, camera, size);
	const [right, up, near] = rotated(point, pose);
	// nothing behind the eye is seen
	const eye =
		camera.kind === 'perspective'
			? Math.hypot(right, up, eyeDistance(camera.fov, size) - near)
			: Infinity;
	for (let t = from; t < Math.min(to, eye);) {
		const away = form.field([point[0] + t * x, point[1] + t * y, point[2] + t * z]);
		if (away < -deep) return true;
		// half the way, because far from the torso its field says a little too much
		t += Math.max(STEP, away / 2);
	}
	return false;
}

function tierOf(point: Vec3, seen: Seen, form?: Form) {
	if (!form) return TIER.visible;
	if (form.field(point) < -SKIN) return TIER.inside;
	const past = Math.hypot(...point) + form.reach;
	return enters(point, STEP, past, SKIN, form, seen) ? TIER.behind : TIER.visible;
}

const OUTLINE_PIECES = 48;

function outlinePoints(ball: Ball, seen: Seen): ScreenPoint[] {
	const { centre, radial, across, angle } = ballOutline(ball, ...seen);
	return Array.from({ length: OUTLINE_PIECES + 1 }, (_, i): ScreenPoint => {
		const a = (i / OUTLINE_PIECES) * 2 * Math.PI;
		const [u, v] = [radial * Math.cos(a), across * Math.sin(a)];
		return [
			centre[0] + u * Math.cos(angle) - v * Math.sin(angle),
			centre[1] + u * Math.sin(angle) + v * Math.cos(angle)
		];
	});
}

function paperDistance(id: string, at: ScreenPoint, seen: Seen, head: Head) {
	const sheet = paperLines(...seen, head);
	const { circle } = sheet;
	if (id === 'circle')
		return Math.abs(Math.hypot(at[0] - circle.centre[0], at[1] - circle.centre[1]) - circle.radius);
	const ellipse = ellipsesOf(head)[id];
	const ball = ballsOf(head)[id];
	const path = ellipse
		? ellipseAxes(ellipse.axis, ...seen, ellipse.cut)?.[ellipse.which]
		: ball
			? outlinePoints(ball, seen)
			: paperPath(id, sheet);
	const along = (points: readonly ScreenPoint[] = []) =>
		points.slice(1).map((end, i) => nearest(at, points[i]!, end));
	return Math.min(Infinity, ...along(path), ...(id === 'carry-h' ? along(sheet.carryBack) : []));
}

const hitsForm = (at: ScreenPoint, seen: Seen, form: Form) =>
	enters(underPointer(at, ...seen), -form.reach, form.reach, 0, form, seen);

// shortcut: finds only the outer edge, not the edges of the nose and the ears in front of the head; read the drawn contour when those need a highlight.
function onOutline([x, y]: ScreenPoint, seen: Seen, form: Form) {
	const hit = hitsForm([x, y], seen, form);
	return [0, 1, 2, 3, 4, 5, 6, 7].some((i) => {
		const turn = (i * Math.PI) / 4;
		const near = [x + REACH.line * Math.cos(turn), y + REACH.line * Math.sin(turn)] as const;
		return hitsForm(near, seen, form) !== hit;
	});
}

// the head, with the neck and the torso that it stands on
function formOn(field: Field, body?: Field): Form {
	if (!body) return { field, reach: FORM.head };
	return { field: (p) => Math.min(field(p), body(p)), reach: FORM.figure };
}
const formIn = (view: View, body?: Field) =>
	view.form === 'none' ? undefined : formOn(headIn(view).fieldOf(view.form), body);

const undrawn = (
	{ id, outward }: Pick<Line | Point, 'id' | 'outward'>,
	at: Vec3,
	view: View,
	pose: Pose
) => view.nearOnly.includes(id) && !onNearSide(at, pose, outward);

function* piecesOf(
	line: Exclude<Line, { kind: 'paper' }>,
	view: View,
	...[pose, camera, size]: Seen
) {
	const drawn = drawnPoints(line, view.chords);
	const points = (line.ringAxis ? ringAxis(drawn, line.ringAxis, pose, camera, size) : drawn).map(
		(p) => placed(p, line, pose)
	);
	for (const [i, end] of points.slice(1).entries()) {
		const start = points[i]!;
		const span = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
		const pieces = Math.ceil(span / PIECE);
		const on = (t: number): Vec3 => [
			start[0] + t * (end[0] - start[0]),
			start[1] + t * (end[1] - start[1]),
			start[2] + t * (end[2] - start[2])
		];
		for (let k = 0; k < pieces; k++)
			yield { from: on(k / pieces), middle: on((k + 0.5) / pieces), to: on((k + 1) / pieces) };
	}
}

// the bold lines that the form covers, all but a small part; a far line of a nearOnly pair is not drawn at all
export function hiddenLines(view: View, ...[pose, camera, size, zoom, body]: SeenWith): string[] {
	const seen: Seen = [pose, camera, size, zoom];
	const form = formIn(view, body);
	return view.lines
		.filter((line) => {
			if (view.show[line.id] !== 'bold' || line.facing) return false;
			if (line.kind === 'paper' || line.kind === 'plane' || line.kind === 'tube') return false;
			if (undrawn(line, line.points[0]!, view, pose)) return false;
			let [visible, whole] = [0, 0];
			for (const { from, middle, to } of piecesOf(line, view, ...seen)) {
				const [a, b] = [project(from, ...seen), project(to, ...seen)];
				const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
				whole += length;
				if (tierOf(middle, seen, form) === TIER.visible) visible += length;
			}
			return whole > 0 && visible <= MIN_VISIBLE * whole;
		})
		.map(({ id }) => id);
}

export function pick(
	at: ScreenPoint,
	view: View,
	...[pose, camera, size, zoom, body]: SeenWith
): string | undefined {
	const seen: Seen = [pose, camera, size, zoom];
	const head = headIn(view);
	const form = formIn(view, body);
	const away = (each: Line | Point, at: Vec3) => undrawn(each, at, view, pose);
	let best: { id: string; score: number } | undefined;
	const offer = (id: string, distance: number, reach: number, tier: () => number) => {
		if (distance > reach) return;
		const score = tier() * TIER_GAP + distance - LEAD[view.show[id]!];
		if (!best || score < best.score) best = { id, score };
	};

	for (const point of view.points) {
		if (away(point, point.at)) continue;
		const carrier = view.lines.find((line) => line.id === carrierOf(point));
		const home = carrier ? placed(point.at, carrier, pose) : pointAt(point, view.chords);
		const [x, y] = project(home, ...seen);
		offer(point.id, Math.hypot(x - at[0], y - at[1]), REACH.point, () =>
			tierOf(home, seen, form) === TIER.behind ? TIER.behind : TIER.point
		);
	}

	for (const line of view.lines) {
		if (line.kind === 'plane' || line.kind === 'tube') continue;
		if (line.kind === 'paper') {
			const dots = END_DOTS[line.id];
			if (dots)
				for (const [x, y] of endDots(dots, ...seen) ?? [])
					offer(line.id, Math.hypot(x - at[0], y - at[1]), REACH.point, () => TIER.point);
			else offer(line.id, paperDistance(line.id, at, seen, head), REACH.line, () => TIER.paper);
			continue;
		}
		if (away(line, line.points[0]!)) continue;
		for (const { from, middle, to } of piecesOf(line, view, ...seen))
			offer(line.id, nearest(at, project(from, ...seen), project(to, ...seen)), REACH.line, () =>
				line.facing ? TIER.visible : tierOf(middle, seen, form)
			);
	}
	// the paper circle lies on most of the outline
	const behind = !best || best.score > TIER.paper * TIER_GAP - 1;
	if (
		behind &&
		'outline' in view.show &&
		onOutline(at, seen, form ?? formOn(head.fieldOf(view.form)))
	)
		return 'outline';
	return best?.id;
}
