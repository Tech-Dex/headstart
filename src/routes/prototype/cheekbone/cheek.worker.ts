// PROTOTYPE: one worker per variant, because field.ts reads the variant when it loads
import { CatmullRomCurve3, Vector3 } from 'three';
import { mesh } from '#lib/guides/head/mesher.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const H = 0.03;

onmessage = async ({ data }: MessageEvent<{ soft: boolean; bump: number; form: string }>) => {
	(globalThis as { CHEEK?: unknown }).CHEEK = data;
	const f = await import('#lib/guides/head/field.ts');
	const field = f.fieldOf(data.form);
	const skin = f.fieldOf('jaw-shape');
	const top = f.BALL_RADIUS + 2 * H;
	const floor = -f.reachOf(data.form, 1, -1) - 2 * H;
	const front = f.reachOf(data.form, 2, 1) + 2 * H;
	const built = mesh(field, H, [-top, floor, -top], [top, top, front]);

	const LIFT = 0.006;
	// from the middle of the head at this height out to the skin
	const lift = ([x, y, z]: Vec3): Vec3 => {
		const inner: Vec3 = [0, y, 0.2 + 0.6 * Math.min(1, Math.max(0, (-0.8 - y) / 0.4))];
		const way: Vec3 = [x, 0, z - inner[2]];
		const t = f.surfaceDistance(skin, inner, way, 3) + LIFT;
		const l = Math.hypot(way[0], way[2]);
		return [(way[0] * t) / l, y, inner[2] + (way[2] * t) / l];
	};
	const curve = (points: Vec3[]) =>
		new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal')
			.getPoints(48)
			.map(({ x, y, z }) => lift([x, y, z]));
	const arc = (x: number, radius: number): Vec3[] =>
		Array.from({ length: 121 }, (_, i) => (i / 60 - 1) * Math.acos(-0.5 / radius < -1 ? -1 : -0.5 / radius))
			.map((a): Vec3 => [x, radius * Math.cos(a), radius * Math.sin(a)])
			.map((p) => (x === f.SLICE_OUT ? [x + LIFT, p[1], p[2]] : lift(p)));

	const { k, back, low } = f.CHEEK_MARKS;
	const { SLICE_OUT, SLICE_RADIUS, SOFT_MARK, SOFT_RING } = f;
	const flatMark: Vec3 = [SLICE_OUT, 0, SLICE_RADIUS - SOFT_MARK];
	const ballMark: Vec3 = [SOFT_RING.x, 0, SOFT_RING.radius];
	const jawMark: Vec3 = [
		f.JAW.chinEnd[0] + (f.JAW.corner[0] - f.JAW.chinEnd[0]) / 4,
		f.JAW.chinEnd[1] + (f.JAW.corner[1] - f.JAW.chinEnd[1]) / 4,
		f.JAW.chinEnd[2] * 0.75
	];
	const mouth: Vec3 = [f.MOUTH.corner[0], f.MOUTH.corner[1], f.MOUTH.corner[2]];
	const out = (p: Vec3): Vec3 => [p[0] + LIFT, p[1], p[2]];
	const quarters = [0, 1, 2, 3, 4].map((i): Vec3 => out([SLICE_OUT, 0, (i * SLICE_RADIUS) / 4]));
	const lines = {
		soft: [[quarters[0]!, quarters[4]!], [flatMark, ballMark].map(out), arc(SLICE_OUT, SLICE_RADIUS - SOFT_MARK), arc(SOFT_RING.x, SOFT_RING.radius)],
		bone: [curve([back, [SLICE_OUT, k[1], 0.45], k]), curve([k, low]), curve([low, [SLICE_OUT - 0.02, -0.5, 0.35], back])],
		loomis: [curve([ballMark, k, jawMark])],
		reilly: [curve([ballMark, k, mouth])]
	};
	const dots = {
		soft: [...quarters, lift(ballMark)],
		bone: [k, back, low].map((p) => lift([p[0], p[1], p[2]])),
		loomis: [lift(ballMark), lift([k[0], k[1], k[2]]), lift(jawMark)],
		reilly: [lift(ballMark), lift([k[0], k[1], k[2]]), lift(mouth)]
	};
	postMessage({ ...built, lines, dots });
};
