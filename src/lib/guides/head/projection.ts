import type { Head } from '#lib/guides/head/field.ts';
import {
	BALL_RADIUS as R,
	LEVEL_RADIUS,
	SLICE_OUT,
	SLICE_RADIUS
} from '#lib/guides/head/form/ball.ts';
import { SOFT_SIDE } from '#lib/guides/head/form/soft-side.ts';
import type { Mesh } from '#lib/guides/head/mesher.ts';
import { mirrored } from '#lib/guides/head/parts/marks.ts';
import type { LineBase, Vec3 } from '#lib/guides/lesson.ts';

export type Pose = { yaw: number; up: number; roll: number };
export type Camera = { kind: 'orthographic' } | { kind: 'perspective'; fov: number };
// how far the picture is moved over the Stage, in R at the middle of the ball
export type Shift = { right: number; up: number };
export type StageSize = { width: number; height: number };
export type Seen = readonly [pose: Pose, camera: Camera, size: StageSize, zoom: number];
export type Readout =
	| { kind: 'parallel-on-screen' | 'almost-parallel-on-screen' | 'end-on' }
	| { kind: 'vanishing'; at: readonly [number, number] };
export type ScreenPoint = readonly [number, number];
export type PaperLines = {
	circle: { centre: ScreenPoint; radius: number };
	upright: readonly [ScreenPoint, ScreenPoint];
	level: readonly [ScreenPoint, ScreenPoint];
	squareLine?: readonly [ScreenPoint, ScreenPoint];
	// the radius of the circle, along the square line
	thirds?: readonly [ScreenPoint, ScreenPoint];
	// from the nearer ear point to the circle, along the square line
	h?: readonly [ScreenPoint, ScreenPoint];
	// two thirds of R and of h brought to the ends of the slice's axes, in the flat view only
	carryR?: readonly ScreenPoint[];
	carryH?: readonly ScreenPoint[];
	// the same swing the other way, to the end away from the middle of the ball
	carryBack?: readonly ScreenPoint[];
	slice?: ScreenPoint;
	// R split in four, three of those parts split in four again, and one of the last carried to the eyeball, in the flat view only
	ball?: Record<'rule' | 'parts' | 'source' | 'copy' | 'lids', readonly [ScreenPoint, ScreenPoint]>;
};

export type EllipseAxes = Record<'major' | 'minor', readonly [ScreenPoint, ScreenPoint]>;

// each pair of dots marks where the circle square to this axis meets the outline
export const END_DOTS: Readonly<Record<string, Vec3>> = {
	'brow-ends': [0, 1, 0],
	'centre-ends': [1, 0, 0]
};

// where a flat cut square to an axis leaves a smaller circle than the ball's own
export type Cut = { out: number; radius: number; nearer?: true };
const WHOLE: Cut = { out: 0, radius: R };
const SLICE: Cut = { out: SLICE_OUT, radius: SLICE_RADIUS, nearer: true };
const SOFT: Cut = { out: SLICE_OUT, radius: SOFT_SIDE.flat[1], nearer: true };
const level = (out: number): Cut => ({ out, radius: LEVEL_RADIUS });

type EllipseAxis = { axis: Vec3; which: keyof EllipseAxes; cut?: Cut };
export const ellipsesOf = ({ LEVELS }: Head): Readonly<Record<string, EllipseAxis>> => ({
	'brow-major': { axis: [0, 1, 0], which: 'major' },
	'brow-minor': { axis: [0, 1, 0], which: 'minor' },
	'centre-major': { axis: [1, 0, 0], which: 'major' },
	'centre-minor': { axis: [1, 0, 0], which: 'minor' },
	'slice-major': { axis: [1, 0, 0], which: 'major', cut: SLICE },
	'slice-minor': { axis: [1, 0, 0], which: 'minor', cut: SLICE },
	'soft-major': { axis: [1, 0, 0], which: 'major', cut: SOFT },
	'soft-minor': { axis: [1, 0, 0], which: 'minor', cut: SOFT },
	'hairline-major': { axis: [0, 1, 0], which: 'major', cut: level(LEVELS.hairline) },
	'hairline-minor': { axis: [0, 1, 0], which: 'minor', cut: level(LEVELS.hairline) },
	'nose-major': { axis: [0, 1, 0], which: 'major', cut: level(LEVELS.nose) },
	'nose-minor': { axis: [0, 1, 0], which: 'minor', cut: level(LEVELS.nose) },
	'chin-major': { axis: [0, 1, 0], which: 'major', cut: level(LEVELS.chin) },
	'chin-minor': { axis: [0, 1, 0], which: 'minor', cut: level(LEVELS.chin) }
});

export type Ball = { centre: Vec3; radius: number; facing?: true };
// the balls whose outline the Stage draws; a facing one sits on the side facing the learner
export const ballsOf = ({ EYE, LID, NOSE_BALLS }: Head): Readonly<Record<string, Ball>> => ({
	eyeball: { centre: EYE.centre, radius: EYE.radius, facing: true },
	'lid-ball': { centre: EYE.centre, radius: EYE.radius + LID.thick, facing: true },
	'tip-ball': NOSE_BALLS.tip,
	'wing-ball': NOSE_BALLS.wing,
	'far-wing-ball': { ...NOSE_BALLS.wing, centre: mirrored(NOSE_BALLS.wing.centre, -1) }
});

const FIT = 1.35;

// the drawing is this much smaller than FIT, for the chin and the proportion line; the eye stays where it was
export const ROOM = 0.8;

const FAR = 2.5;

const MIN_ACROSS = 1e-9;

// under about 2 degrees from the line of sight a line looks like a dot
const END_ON = 0.03;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

export function rotated([x, y, z]: Vec3, { yaw, up, roll }: Pose): Vec3 {
	const [a, b, c] = [rad(yaw), rad(up), rad(roll)];
	[x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
	[y, z] = [y * Math.cos(b) + z * Math.sin(b), -y * Math.sin(b) + z * Math.cos(b)];
	[x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
	return [x, y, z];
}

const fitAngle = (fov: number, { width, height }: StageSize) =>
	width >= height ? rad(fov) : 2 * Math.atan((Math.tan(rad(fov) / 2) * width) / height);

export const eyeDistance = (fov: number, size: StageSize) =>
	FIT / Math.sin(fitAngle(fov, size) / 2);

export const flatScale = (size: StageSize, zoom: number) =>
	(Math.min(size.width, size.height) / 2 / FIT) * ROOM * zoom;

const focal = (fov: number, size: StageSize, zoom: number) =>
	(size.height / 2 / Math.tan(rad(fov) / 2)) * ROOM * zoom;

// PROTOTYPE: the radius of the circle in which a cone of vision this wide meets the picture
export const coneRadius = (cone: number, fov: number, size: StageSize, zoom: number) =>
	focal(fov, size, zoom) * Math.tan(rad(cone) / 2);

// the length of R on the plane through the middle of the ball that faces the learner
export const pixelsPerR = (camera: Camera, size: StageSize, zoom: number) =>
	camera.kind === 'orthographic'
		? flatScale(size, zoom)
		: focal(camera.fov, size, zoom) / eyeDistance(camera.fov, size);

// every point of the drawing moves by this much, near or far, so its shape stays as it was
export function slideOf({ right, up }: Shift, ...seen: Parameters<typeof pixelsPerR>): ScreenPoint {
	const scale = pixelsPerR(...seen);
	return [right * scale, -up * scale];
}

// the shift that brings the middle of these points to the middle of the Stage
export function shiftTo(points: readonly Vec3[], pose: Pose, camera: Camera): Shift {
	// the size and the zoom cancel out while the Stage is not taller than wide
	const size = { width: 2, height: 2 };
	const scale = pixelsPerR(camera, size, 1) * points.length;
	const seen = points.map((point) => project(point, pose, camera, size, 1));
	return {
		right: seen.reduce((sum, [x]) => sum + 1 - x, 0) / scale,
		up: seen.reduce((sum, [, y]) => sum + y - 1, 0) / scale
	};
}

export function screen(
	[x, y, z]: Vec3,
	camera: Camera,
	size: StageSize,
	zoom: number
): ScreenPoint {
	const scale =
		camera.kind === 'orthographic'
			? flatScale(size, zoom)
			: focal(camera.fov, size, zoom) / (eyeDistance(camera.fov, size) - z);
	return [size.width / 2 + scale * x, size.height / 2 - scale * y];
}

export const project = (point: Vec3, pose: Pose, camera: Camera, size: StageSize, zoom: number) =>
	screen(rotated(point, pose), camera, size, zoom);

// the eye sees a point of the ball only when it lies in front of the plane where the sight lines touch
export const facesEye = (point: Vec3, pose: Pose, camera: Camera, size: StageSize) =>
	rotated(point, pose)[2] >=
	(camera.kind === 'orthographic' ? 0 : R ** 2 / eyeDistance(camera.fov, size));

const ARC_PIECES = 16;

function carry(centre: ScreenPoint, ear: ScreenPoint, topOfR: ScreenPoint, topOfH: ScreenPoint) {
	const between = (a: ScreenPoint, b: ScreenPoint, t: number): ScreenPoint => [
		a[0] + t * (b[0] - a[0]),
		a[1] + t * (b[1] - a[1])
	];
	const slice = between(centre, ear, SLICE_OUT);
	const over = (from: ScreenPoint, to: ScreenPoint): ScreenPoint => [
		slice[0] + (2 / 3) * (to[0] - from[0]),
		slice[1] + (2 / 3) * (to[1] - from[1])
	];
	const corner = over(ear, topOfH);
	const up = [corner[0] - slice[0], corner[1] - slice[1]] as const;
	const out = Math.hypot(centre[0] - ear[0], centre[1] - ear[1]);
	const along = [
		((centre[0] - ear[0]) / out) * Math.hypot(...up),
		((centre[1] - ear[1]) / out) * Math.hypot(...up)
	] as const;
	const swing = (way: 1 | -1) =>
		Array.from({ length: ARC_PIECES + 1 }, (_, i): ScreenPoint => {
			const t = (i / ARC_PIECES) * (Math.PI / 2);
			return [
				slice[0] + Math.cos(t) * up[0] + way * Math.sin(t) * along[0],
				slice[1] + Math.cos(t) * up[1] + way * Math.sin(t) * along[1]
			];
		});
	return {
		slice,
		carryR: [between(centre, topOfR, 2 / 3), over(centre, topOfR)],
		carryH: [between(ear, topOfH, 2 / 3), ...swing(1)],
		carryBack: swing(-1)
	};
}

// the second ruler lies beside the first, this far out in R
const RULER_GAP = 0.09;
// both run up through the back of the skull, clear of the face
const RULER_WAY = [-Math.cos(Math.PI / 3), Math.sin(Math.PI / 3)] as const;

function ballRulers(
	{ EYE, LID }: Head,
	centre: ScreenPoint,
	radius: number,
	...seen: Seen
): PaperLines['ball'] {
	const [pose] = seen;
	const back = rotated([0, 0, 1], pose)[0] >= 0 ? 1 : -1;
	const [ux, uy] = [back * RULER_WAY[0], -RULER_WAY[1]];
	const from = (start: ScreenPoint, length: number) =>
		[start, [start[0] + length * radius * ux, start[1] + length * radius * uy]] as const;
	const beside: ScreenPoint = [
		centre[0] + back * RULER_GAP * radius * uy,
		centre[1] - back * RULER_GAP * radius * ux
	];
	const [ex, ey, ez] = EYE.centre;
	const eye = project([facingSide(pose) * ex, ey, ez], ...seen);
	return {
		rule: from(centre, 1),
		parts: from(beside, 3 / 4),
		source: from(beside, 3 / 16),
		copy: from(eye, 3 / 16),
		lids: from(eye, (EYE.radius + LID.thick) / R)
	};
}

// without a head it leaves out the rulers of the eyeball
export function paperLines(
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number,
	head?: Head
): PaperLines {
	const centre = [size.width / 2, size.height / 2] as const;
	const radius =
		camera.kind === 'orthographic'
			? flatScale(size, zoom) * R
			: (focal(camera.fov, size, zoom) * R) /
				Math.sqrt(eyeDistance(camera.fov, size) ** 2 - R ** 2);
	const [c, s] = [Math.cos(rad(pose.roll)), Math.sin(rad(pose.roll))];
	const [ex, ey] = rotated([1, 0, 0], pose);
	const across = Math.hypot(ex, ey);
	const at = (dx: number, dy: number) =>
		[centre[0] + radius * dx, centre[1] - radius * dy] as const;
	const flat = {
		circle: { centre, radius },
		upright: [at(s, -c), at(-s, c)],
		level: [at(-c, -s), at(c, s)],
		...(head &&
			camera.kind === 'orthographic' && {
				ball: ballRulers(head, centre, radius, pose, camera, size, zoom)
			})
	} as const;
	if (across < MIN_ACROSS) return flat;
	const [ux, uy] = [-ey / across, ex / across];
	const up = uy < 0 ? -1 : 1;
	const ear = project([facingSide(pose) * R, 0, 0], pose, camera, size, zoom);
	const out = Math.hypot(ear[0] - centre[0], ear[1] - centre[1]);
	const reach = Math.sqrt(radius ** 2 - out ** 2);
	const h =
		reach >= 0 ? ([ear, [ear[0] + up * reach * ux, ear[1] - up * reach * uy]] as const) : undefined;
	const carried =
		camera.kind === 'orthographic' && h && carry(centre, ear, at(up * ux, up * uy), h[1]);
	return {
		...flat,
		...carried,
		squareLine: [at(ux, uy), at(-ux, -uy)],
		thirds: [centre, at(up * ux, up * uy)],
		// NaN when a lens shows the ear point outside the circle
		h
	};
}

export const paperPath = (id: string, sheet: PaperLines): readonly ScreenPoint[] | undefined =>
	({
		'cross-upright': sheet.upright,
		'cross-level': sheet.level,
		'square-line': sheet.squareLine,
		'radius-thirds': sheet.thirds,
		h: sheet.h,
		'carry-r': sheet.carryR,
		'carry-h': sheet.carryH,
		'ball-rule': sheet.ball?.rule,
		'ball-parts': sheet.ball?.parts,
		'lid-rule': sheet.ball?.lids,
		'carry-ball': sheet.ball && [sheet.ball.source[1], sheet.ball.copy[1]]
	})[id];

// the carried length, marked on its source and on each line it is brought to
export function carryBars(
	id: string,
	{ thirds, h, slice, carryR, carryH, carryBack, ball }: PaperLines
): (readonly [ScreenPoint, ScreenPoint])[] | undefined {
	if (id === 'carry-ball') return ball && [ball.source, ball.copy];
	if (!thirds || !h || !slice || !carryR || !carryH || !carryBack) return undefined;
	return id === 'carry-r'
		? [
				[thirds[0], carryR[0]!],
				[slice, carryR[1]!]
			]
		: [
				[h[0], carryH[0]!],
				[slice, carryH[1]!],
				[slice, carryH.at(-1)!],
				[slice, carryBack.at(-1)!]
			];
}

// The two diameters of a ring that are the long and the short axis of its ellipse on the paper. Exact in the
// flat view; with a lens within 4% of the widest and the narrowest width of a small ring.
export function ringAxis(
	ring: readonly Vec3[],
	which: keyof EllipseAxes,
	pose: Pose,
	camera: Camera,
	size: StageSize
): readonly [Vec3, Vec3] {
	const quarter = (ring.length - 1) / 4;
	const [from, side, to] = [ring[0]!, ring[quarter]!, ring[2 * quarter]!];
	const centre = from.map((x, i) => (x + to[i]!) / 2) as unknown as Vec3;
	const [a, b] = [from, side].map((at) => at.map((x, i) => x - centre[i]!) as unknown as Vec3) as [
		Vec3,
		Vec3
	];
	const [x, y, z] = rotated(centre, pose);
	const toEye: Vec3 =
		camera.kind === 'orthographic' ? [0, 0, 1] : [-x, -y, eyeDistance(camera.fov, size) - z];
	const [awayA, awayB] = [a, b].map((way) => {
		const [p, q, r] = rotated(way, pose);
		return p * toEye[0] + q * toEye[1] + r * toEye[2];
	}) as [number, number];
	const most = Math.hypot(awayA, awayB);
	// seen square on, the ring is a circle and each width is the longest
	const [cos, sin] = most < MIN_ACROSS ? [1, 0] : [awayB / most, -awayA / most];
	const [onA, onB] = which === 'major' ? [cos, sin] : [-sin, cos];
	const end = (sign: number) =>
		centre.map((x, i) => x + sign * (onA * a[i]! + onB * b[i]!)) as unknown as Vec3;
	return [end(-1), end(1)];
}

export function endDots(
	axis: Vec3,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number
): readonly [ScreenPoint, ScreenPoint] | undefined {
	const [nx, ny, nz] = rotated(axis, pose);
	const depth = camera.kind === 'orthographic' ? 0 : R ** 2 / eyeDistance(camera.fov, size);
	const across = Math.hypot(nx, ny);
	if (across < MIN_ACROSS) return undefined;
	const reach = Math.sqrt(R ** 2 - depth ** 2);
	const offset = (-nz * depth) / across;
	const half = Math.sqrt(reach ** 2 - offset ** 2);
	// NaN also when the curve lies wholly inside the outline: no crossing
	if (!(half >= 0)) return undefined;
	const [ux, uy] = [nx / across, ny / across];
	const end = (side: number): Vec3 => [
		offset * ux + side * half * uy,
		offset * uy - side * half * ux,
		depth
	];
	return [screen(end(-1), camera, size, zoom), screen(end(1), camera, size, zoom)];
}

export function ellipseAxes(
	axis: Vec3,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number,
	{ out, radius, nearer }: Cut = WHOLE
): EllipseAxes | undefined {
	const [nx, ny, nz] = rotated(axis, pose);
	const across = Math.hypot(nx, ny);
	if (across < MIN_ACROSS) return undefined;
	const [ux, uy] = [nx / across, ny / across];
	const k = nearer ? out * facingSide(pose) : out;
	const at = (c: number, s: number) =>
		screen(
			[
				k * nx + radius * (c * uy - s * nz * ux),
				k * ny + radius * (-c * ux - s * nz * uy),
				k * nz + radius * s * across
			],
			camera,
			size,
			zoom
		);
	// a lens shows the ellipse widest a little nearer than its middle
	const s =
		camera.kind === 'orthographic'
			? 0
			: (across * radius) / (eyeDistance(camera.fov, size) - k * nz);
	const c = Math.sqrt(1 - s ** 2);
	return { major: [at(-c, s), at(c, s)], minor: [at(0, 1), at(0, -1)] };
}

// the ellipse that a ball fills on the screen; a circle in the flat view
export function ballOutline(
	{ centre, radius: ball, facing }: Ball,
	...[pose, camera, size, zoom]: Seen
) {
	const [bx, by, bz] = centre;
	const [x, y, z] = rotated([facing ? facingSide(pose) * bx : bx, by, bz], pose);
	const angle = Math.atan2(-y, x);
	const at = (out: number): ScreenPoint => [
		size.width / 2 + out * Math.cos(angle),
		size.height / 2 + out * Math.sin(angle)
	];
	const off = Math.hypot(x, y);
	if (camera.kind === 'orthographic') {
		const scale = flatScale(size, zoom);
		const radius = scale * ball;
		return { centre: at(scale * off), radial: radius, across: radius, angle };
	}
	const f = focal(camera.fov, size, zoom);
	const deep = eyeDistance(camera.fov, size) - z;
	const middle = Math.atan2(off, deep);
	const half = Math.asin(ball / Math.hypot(off, deep));
	const [near, far] = [f * Math.tan(middle - half), f * Math.tan(middle + half)];
	return {
		centre: at((near + far) / 2),
		radial: (far - near) / 2,
		across: (f * Math.sin(half)) / Math.sqrt(Math.cos(middle) ** 2 - Math.sin(half) ** 2),
		angle
	};
}

export function readout(
	direction: Vec3,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number
): Readout {
	const [dx, dy, dz] = rotated(direction, pose);
	if (camera.kind === 'orthographic')
		return Math.hypot(dx, dy) < END_ON * Math.hypot(dx, dy, dz)
			? { kind: 'end-on' }
			: { kind: 'parallel-on-screen' };
	const f = focal(camera.fov, size, zoom);
	const [ox, oy] = [(-f * dx) / dz, (f * dy) / dz];
	// dz = 0 gives NaN or Infinity; both must read as almost parallel
	if (!(Math.hypot(ox, oy) <= FAR * size.width * zoom))
		return { kind: 'almost-parallel-on-screen' };
	return { kind: 'vanishing', at: [size.width / 2 + ox, size.height / 2 + oy] };
}

export const facingSide = (pose: Pose): 1 | -1 => (rotated([1, 0, 0], pose)[2] >= 0 ? 1 : -1);

// `outward` is given for what belongs to the body, whose sides turn away from those of the head
export function onNearSide([x]: Vec3, pose: Pose, outward?: Vec3) {
	if (!outward) return x * facingSide(pose) > 0;
	const nearer = rotated(outward, pose)[2];
	// seen squarely no side is nearer, and the one of E is taken, as on the head
	return Math.abs(nearer) < 1e-9 ? outward[0] > 0 : nearer > 0;
}

// from this yaw on the face points at the right of the Stage, where the lines beside the head stand
const FACE_RIGHT = 50;
// 1: the lines beside the head stand on its right on the screen, -1: on its left, behind the head
export const besideSide = ({ yaw }: Pose): 1 | -1 => (yaw > FACE_RIGHT ? -1 : 1);

export function placed(
	point: Vec3,
	{ facing, beside }: Pick<LineBase, 'facing' | 'beside'>,
	pose: Pose
): Vec3 {
	const [x, y, z] = point;
	if (facing) return [x * facingSide(pose), y, z];
	if (!beside) return point;
	const [c, s] = [Math.cos(rad(pose.yaw)), Math.sin(rad(pose.yaw))];
	const out = x * besideSide(pose);
	return [out * c - z * s, y, out * s + z * c];
}

export function extension(
	points: readonly Vec3[],
	at: ScreenPoint,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number
): readonly [ScreenPoint, ScreenPoint] {
	const [a, b] = [points[0]!, points.at(-1)!].map((p) => project(p, pose, camera, size, zoom));
	const away = ([x, y]: ScreenPoint) => Math.hypot(x - at[0], y - at[1]);
	return [away(a!) < away(b!) ? a! : b!, at];
}

const sightOf = (pose: Pose): Vec3 => [
	rotated([1, 0, 0], pose)[2],
	rotated([0, 1, 0], pose)[2],
	rotated([0, 0, 1], pose)[2]
];

// Where the surface turns away from the eye: pairs of points, one pair for each triangle it crosses. They are in the
// frame of the mesh; when that is not the frame of the head, `toMesh` leads from the head to it.
export function contour(
	{ positions, normals, index }: Mesh,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	toMesh: (p: Vec3) => Vec3 = (p) => p
): Float32Array {
	const middle = toMesh([0, 0, 0]);
	const towards = toMesh(sightOf(pose));
	const [sx, sy, sz] = [towards[0] - middle[0], towards[1] - middle[1], towards[2] - middle[2]];
	const flat = camera.kind === 'orthographic';
	const far = flat ? 1 : eyeDistance(camera.fov, size);
	const facing = new Float32Array(positions.length / 3);
	const away = new Uint8Array(facing.length);
	for (let i = 0, n = 0; i < facing.length; i++, n += 3) {
		const x = normals[n]!;
		const y = normals[n + 1]!;
		const z = normals[n + 2]!;
		let toEye = far * (x * sx + y * sy + z * sz);
		if (!flat)
			toEye -=
				x * (positions[n]! - middle[0]) +
				y * (positions[n + 1]! - middle[1]) +
				z * (positions[n + 2]! - middle[2]);
		facing[i] = toEye;
		away[i] = facing[i]! < 0 ? 1 : 0;
	}
	const pairs: number[] = [];
	const cross = (a: number, b: number) => {
		const t = facing[a]! / (facing[a]! - facing[b]!);
		for (let k = 0; k < 3; k++) {
			const from = positions[3 * a + k]!;
			pairs.push(from + t * (positions[3 * b + k]! - from));
		}
	};
	for (let i = 0; i < index.length; i += 3) {
		const a = index[i]!;
		const b = index[i + 1]!;
		const c = index[i + 2]!;
		// nearly every triangle has its three corners on one side
		const turned = away[a]! + away[b]! + away[c]!;
		if (turned === 0 || turned === 3) continue;
		if (away[a] !== away[b]) cross(a, b);
		if (away[b] !== away[c]) cross(b, c);
		if (away[c] !== away[a]) cross(c, a);
	}
	return new Float32Array(pairs);
}

// the point under this place on the screen, on the plane through the middle of the ball that faces the learner
export function underPointer([x, y]: ScreenPoint, ...[pose, camera, size, zoom]: Seen): Vec3 {
	const scale = pixelsPerR(camera, size, zoom);
	const [dx, dy] = [(x - size.width / 2) / scale, (size.height / 2 - y) / scale];
	const along = (axis: Vec3) => {
		const [right, up] = rotated(axis, pose);
		return dx * right + dy * up;
	};
	return [along([1, 0, 0]), along([0, 1, 0]), along([0, 0, 1])];
}

export function towardEye(point: Vec3, pose: Pose, camera: Camera, size: StageSize): Vec3 {
	const sight = sightOf(pose);
	if (camera.kind === 'orthographic') return sight;
	const distance = eyeDistance(camera.fov, size);
	const to = sight.map((s, i) => s * distance - point[i]!);
	const length = Math.hypot(...to);
	return [to[0]! / length, to[1]! / length, to[2]! / length];
}
