import type { Vec3 } from '#lib/guides/lesson.ts';

export type Pose = { yaw: number; up: number; roll: number };
export type Camera = { kind: 'orthographic' } | { kind: 'perspective'; fov: number };
export type Canvas = { width: number; height: number };
export type Readout = { kind: 'parallel' } | { kind: 'vanishing'; at: readonly [number, number] };

const FAR = 2.5;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

function turn([x, y, z]: Vec3, { yaw, up, roll }: Pose): Vec3 {
	const [a, b, c] = [rad(yaw), rad(up), rad(roll)];
	[x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
	[y, z] = [y * Math.cos(b) + z * Math.sin(b), -y * Math.sin(b) + z * Math.cos(b)];
	[x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
	return [x, y, z];
}

export function readout(direction: Vec3, pose: Pose, camera: Camera, canvas: Canvas): Readout {
	if (camera.kind === 'orthographic') return { kind: 'parallel' };
	const [dx, dy, dz] = turn(direction, pose);
	const focal = canvas.height / 2 / Math.tan(rad(camera.fov) / 2);
	const [ox, oy] = [(-focal * dx) / dz, (focal * dy) / dz];
	if (!(Math.hypot(ox, oy) <= FAR * canvas.width)) return { kind: 'parallel' };
	return { kind: 'vanishing', at: [canvas.width / 2 + ox, canvas.height / 2 + oy] };
}
