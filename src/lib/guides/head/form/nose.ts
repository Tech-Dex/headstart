import type { Vec3 } from '#lib/guides/lesson.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import { BALL_RADIUS, EYE_LEVEL, SLICE_OUT } from './ball.ts';
import type { Levels } from './jaw.ts';
import { bar, clamp, dot, plus, shared, size, soft, surfaceDistance, type Field } from './maths.ts';

const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];

export function noseOn(browsField: Field, faceField: Field, shape: Shape, LEVELS: Levels) {
	const WING_X = (SLICE_OUT / 4) * (1 + shape.noseWidth);
	const NOSE_OUT = 0.25 * BALL_RADIUS * (1 + shape.noseOut);
	const TILT = (shape.noseTip * Math.PI) / 180;
	const [TILT_COS, TILT_SIN] = [Math.cos(TILT), Math.sin(TILT)];
	// a way up and out, turned with the tip of the nose
	const turnedWithTip = (up: number, out: number) =>
		[up * TILT_COS + out * TILT_SIN, out * TILT_COS - up * TILT_SIN] as const;
	const tilted = (up: number, out: number): Vec3 => {
		const [y, z] = turnedWithTip(up, out);
		return [0, LEVELS.nose + y, BALL_RADIUS + z];
	};
	const wingZ = surfaceDistance(faceField, [WING_X, LEVELS.nose, 0], [0, 0, 1]);
	const NOSE = {
		root: [0, EYE_LEVEL, BALL_RADIUS],
		base: [0, LEVELS.nose, BALL_RADIUS],
		tip: tilted(0, NOSE_OUT),
		wing: [WING_X, LEVELS.nose, wingZ]
	} as const satisfies Record<string, Vec3>;
	// square to the side plane of the nose, away from the middle plane
	const noseSide = cross(plus(NOSE.tip, NOSE.root, -1), plus(NOSE.wing, NOSE.root, -1));
	const noseSideLength = size(...noseSide);
	// inside the head, in front of the eye corners
	const NOSE_BACK = 0.76 * BALL_RADIUS;

	// how far below the underside of the nose; behind the face the underside is level
	const noseUnder = ([, y, z]: Vec3) =>
		(LEVELS.nose - y) * TILT_COS + Math.max(0, z - BALL_RADIUS) * TILT_SIN;

	// the field of the brows form with the wedge of the nose
	const noseField: Field = (p) => {
		const from = plus([Math.abs(p[0]), p[1], p[2]], NOSE.root, -1);
		const wedge = Math.max(dot(from, noseSide) / noseSideLength, noseUnder(p), NOSE_BACK - p[2]);
		return Math.min(browsField(p), wedge);
	};

	// one ball between the base and the tip of the nose, and one half as big in each wing
	const TIP_RADIUS = NOSE_OUT / 2;
	const WING_RADIUS = TIP_RADIUS / 2;
	const NOSE_BALLS = {
		tip: { centre: tilted(TIP_RADIUS, TIP_RADIUS), radius: TIP_RADIUS },
		wing: {
			centre: [WING_X - WING_RADIUS, LEVELS.nose + WING_RADIUS, wingZ + WING_RADIUS],
			radius: WING_RADIUS
		}
	} as const satisfies Record<string, { centre: Vec3; radius: number }>;

	const SOFT = { face: 0.08, balls: 0.05 };
	const BRIDGE = { root: 0.055, tip: 0.085 };
	const BRIDGE_TOP: Vec3 = [0, EYE_LEVEL, BALL_RADIUS - BRIDGE.root];
	const SHAPE_SIDE = 0.6 * WING_X;
	// the wedge ends under the centre of the ball, so that its corner stays inside the round tip
	const shapeSide = cross(
		plus(tilted(0, TIP_RADIUS), NOSE.root, -1),
		plus([SHAPE_SIDE, LEVELS.nose, wingZ], NOSE.root, -1)
	);
	const shapeSideLength = size(...shapeSide);
	const SHAPE_MIDDLE: Vec3 = [0, (EYE_LEVEL + LEVELS.nose) / 2, 1.03 * BALL_RADIUS];
	// from there to the furthest place of the rounded nose, with room for its soft join with the face
	const SHAPE_REACH =
		Math.max(
			...[
				{ centre: BRIDGE_TOP, radius: BRIDGE.root },
				{ centre: NOSE.tip, radius: 0 },
				...Object.values(NOSE_BALLS)
			].map(({ centre, radius }) => size(...plus(centre, SHAPE_MIDDLE, -1)) + radius)
		) +
		Math.abs(shape.noseBridge) +
		SOFT.face;
	// a place on the underside, this far out to the side and in front of the wings, on a nose of the standard size
	const onUnderside = (side: number, out: number): Vec3 => {
		const [, y, z] = tilted(0, (wingZ + out - BALL_RADIUS) * (1 + shape.noseOut));
		return [side * (1 + shape.noseWidth), y, z];
	};
	const NOSTRIL = {
		back: onUnderside(0.1, 0.09),
		front: onUnderside(0.05, 0.17),
		radius: 0.028
	} as const;

	// the field of the brows form with a rounded nose, still without nostrils
	const noseBodyField: Field = (p) => {
		const base = browsField(p);
		const near: [number, number, number] = [Math.abs(p[0]), p[1], p[2]];
		if (size(...plus(near, SHAPE_MIDDLE, -1)) - SHAPE_REACH > base + SOFT.face) return base;
		if (shape.noseBridge) {
			const t = clamp((p[1] - EYE_LEVEL) / (NOSE_BALLS.tip.centre[1] - EYE_LEVEL), 0, 1);
			// squared, so that the bend runs out softly at the root and at the tip
			near[2] -= shape.noseBridge * (4 * t * (1 - t)) ** 2;
		}
		// no crease in the middle, where the two sides of the wedge meet and the two wings
		const eased: Vec3 = [shared(p[0], -p[0], 2 * SOFT.balls), near[1], near[2]];
		const sidePlane = dot(plus(eased, NOSE.root, -1), shapeSide) / shapeSideLength;
		const wedge = Math.max(
			shared(sidePlane, noseUnder(p) + SOFT.balls / 2, SOFT.balls),
			NOSE_BACK - p[2],
			// the brow line; without a top the soft join would run up the forehead
			p[1]
		);
		const { tip, wing } = NOSE_BALLS;
		const bridge = bar(near, BRIDGE_TOP, tip.centre, BRIDGE.root, BRIDGE.tip);
		const body = soft(
			soft(wedge, bridge, SOFT.balls),
			size(...plus(near, tip.centre, -1)) - tip.radius,
			SOFT.balls
		);
		const nose = soft(body, size(...plus(eased, wing.centre, -1)) - wing.radius, SOFT.balls);
		return soft(base, nose, SOFT.face);
	};

	const noseShapeField: Field = (p) => {
		const near: Vec3 = [Math.abs(p[0]), p[1], p[2]];
		const { back, front, radius } = NOSTRIL;
		return Math.max(noseBodyField(p), -bar(near, back, front, radius, radius));
	};

	return {
		places: { NOSE, NOSE_BALLS, NOSTRIL, noseBodyField, turnedWithTip },
		forms: { nose: noseField, 'nose-shape': noseShapeField },
		standsOut: [NOSE_BALLS.tip.centre]
	};
}
