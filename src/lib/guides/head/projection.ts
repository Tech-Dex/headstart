import { BALL_RADIUS as R } from '#lib/guides/head/field.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

export type Pose = { yaw: number; up: number; roll: number };
export type Camera = { kind: 'orthographic' } | { kind: 'perspective'; fov: number };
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
};

export type EllipseAxes = Record<'major' | 'minor', readonly [ScreenPoint, ScreenPoint]>;

// each pair of dots marks where the circle square to this axis meets the outline
export const END_DOTS: Readonly<Record<string, Vec3>> = {
	'brow-ends': [0, 1, 0],
	'centre-ends': [1, 0, 0]
};

export const ELLIPSE_AXES: Readonly<Record<string, { axis: Vec3; which: keyof EllipseAxes }>> = {
	'brow-major': { axis: [0, 1, 0], which: 'major' },
	'brow-minor': { axis: [0, 1, 0], which: 'minor' },
	'centre-major': { axis: [1, 0, 0], which: 'major' },
	'centre-minor': { axis: [1, 0, 0], which: 'minor' }
};

const FIT = 1.35;

const FAR = 2.5;

const MIN_ACROSS = 1e-9;

// under about 2 degrees from the line of sight a line looks like a dot
const END_ON = 0.03;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

function turn([x, y, z]: Vec3, { yaw, up, roll }: Pose): Vec3 {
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
	(Math.min(size.width, size.height) / 2 / FIT) * zoom;

const focal = (fov: number, size: StageSize, zoom: number) =>
	(size.height / 2 / Math.tan(rad(fov) / 2)) * zoom;

function screen([x, y, z]: Vec3, camera: Camera, size: StageSize, zoom: number): ScreenPoint {
	const scale =
		camera.kind === 'orthographic'
			? flatScale(size, zoom)
			: focal(camera.fov, size, zoom) / (eyeDistance(camera.fov, size) - z);
	return [size.width / 2 + scale * x, size.height / 2 - scale * y];
}

export const project = (point: Vec3, pose: Pose, camera: Camera, size: StageSize, zoom: number) =>
	screen(turn(point, pose), camera, size, zoom);

// the eye sees a point of the ball only when it lies in front of the plane where the sight lines touch
export const facesEye = (point: Vec3, pose: Pose, camera: Camera, size: StageSize) =>
	turn(point, pose)[2] >=
	(camera.kind === 'orthographic' ? 0 : R ** 2 / eyeDistance(camera.fov, size));

export function paperLines(pose: Pose, camera: Camera, size: StageSize, zoom: number): PaperLines {
	const centre = [size.width / 2, size.height / 2] as const;
	const radius =
		camera.kind === 'orthographic'
			? flatScale(size, zoom) * R
			: (focal(camera.fov, size, zoom) * R) /
				Math.sqrt(eyeDistance(camera.fov, size) ** 2 - R ** 2);
	const [c, s] = [Math.cos(rad(pose.roll)), Math.sin(rad(pose.roll))];
	const [ex, ey] = turn([1, 0, 0], pose);
	const across = Math.hypot(ex, ey);
	const at = (dx: number, dy: number) =>
		[centre[0] + radius * dx, centre[1] - radius * dy] as const;
	return {
		circle: { centre, radius },
		upright: [at(s, -c), at(-s, c)],
		level: [at(-c, -s), at(c, s)],
		squareLine:
			across < MIN_ACROSS
				? undefined
				: [at(-ey / across, ex / across), at(ey / across, -ex / across)]
	};
}

export function endDots(
	axis: Vec3,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number
): readonly [ScreenPoint, ScreenPoint] | undefined {
	const [nx, ny, nz] = turn(axis, pose);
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
	zoom: number
): EllipseAxes | undefined {
	const [nx, ny, nz] = turn(axis, pose);
	const across = Math.hypot(nx, ny);
	if (across < MIN_ACROSS) return undefined;
	const [ux, uy] = [nx / across, ny / across];
	const at = (c: number, s: number) =>
		screen(
			[R * (c * uy - s * nz * ux), R * (-c * ux - s * nz * uy), R * s * across],
			camera,
			size,
			zoom
		);
	// a lens shows the ellipse widest a little nearer than the middle of the ball
	const s = camera.kind === 'orthographic' ? 0 : (across * R) / eyeDistance(camera.fov, size);
	const c = Math.sqrt(1 - s ** 2);
	return { major: [at(-c, s), at(c, s)], minor: [at(0, 1), at(0, -1)] };
}

export function readout(
	direction: Vec3,
	pose: Pose,
	camera: Camera,
	size: StageSize,
	zoom: number
): Readout {
	const [dx, dy, dz] = turn(direction, pose);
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

export const facingSide = (pose: Pose): 1 | -1 => (turn([1, 0, 0], pose)[2] >= 0 ? 1 : -1);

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

export function towardEye(point: Vec3, pose: Pose, camera: Camera, size: StageSize): Vec3 {
	const sight: Vec3 = [
		turn([1, 0, 0], pose)[2],
		turn([0, 1, 0], pose)[2],
		turn([0, 0, 1], pose)[2]
	];
	if (camera.kind === 'orthographic') return sight;
	const distance = eyeDistance(camera.fov, size);
	const to = sight.map((s, i) => s * distance - point[i]!);
	const length = Math.hypot(...to);
	return [to[0]! / length, to[1]! / length, to[2]! / length];
}
