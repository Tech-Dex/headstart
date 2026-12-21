import type { Vec3 } from '#lib/guides/lesson.ts';

export type Pose = { yaw: number; up: number; roll: number };
export type Camera = { kind: 'orthographic' } | { kind: 'perspective'; fov: number };
export type StageSize = { width: number; height: number };
export type Readout =
	{ kind: 'parallel-on-screen' } | { kind: 'vanishing'; at: readonly [number, number] };

const FAR = 2.5;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

function turn([x, y, z]: Vec3, { yaw, up, roll }: Pose): Vec3 {
	const [a, b, c] = [rad(yaw), rad(up), rad(roll)];
	[x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
	[y, z] = [y * Math.cos(b) + z * Math.sin(b), -y * Math.sin(b) + z * Math.cos(b)];
	[x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
	return [x, y, z];
}

export function readout(direction: Vec3, pose: Pose, camera: Camera, size: StageSize): Readout {
	if (camera.kind === 'orthographic') return { kind: 'parallel-on-screen' };
	const [dx, dy, dz] = turn(direction, pose);
	const focal = size.height / 2 / Math.tan(rad(camera.fov) / 2);
	const [ox, oy] = [(-focal * dx) / dz, (focal * dy) / dz];
	// dz = 0 gives NaN or Infinity; both must read as parallel
	if (!(Math.hypot(ox, oy) <= FAR * size.width)) return { kind: 'parallel-on-screen' };
	return { kind: 'vanishing', at: [size.width / 2 + ox, size.height / 2 + oy] };
}
