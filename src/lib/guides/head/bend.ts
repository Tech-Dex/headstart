import { clamp, plus } from '#lib/guides/head/form/maths.ts';
import { rotated, type Pose } from '#lib/guides/head/projection.ts';
import type { Setting, Vec3 } from '#lib/guides/lesson.ts';

// the head against the body, in degrees: from the body's frame the head turns first, then leans to its shoulder
export type Bend = { turn: number; lean: number };
export const LINED_UP: Bend = { turn: 0, lean: 0 };
export const isLinedUp = ({ turn, lean }: Bend) => turn === 0 && lean === 0;
export type Figure = { head: Pose; bend: Bend };

// the same angle, from -180 to 180
export const halfTurn = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

export const BEND_LIMITS: Bend = { turn: 60, lean: 30 };

// the model resolves its lines for a turn and a lean, next to the shape
export const BEND_SETTINGS: readonly Setting[] = (
	[
		['turn', 'Turn'],
		['lean', 'Lean']
	] as const
).map(([id, label]) => ({
	id,
	label,
	min: -BEND_LIMITS[id],
	max: BEND_LIMITS[id],
	step: 1,
	default: 0
}));

type Rotation = readonly [Vec3, Vec3, Vec3];

const degrees = (angle: number) => (angle * 180) / Math.PI;
const radians = (angle: number) => (angle * Math.PI) / 180;

// the head turns and leans about this place inside the neck
export const PIVOT: Vec3 = [0, -1.25, -0.2];

// From the frame of the head to that of the body and back, as the poses turn and lean. The mesher calls this for
// every sample, so the angles are worked out once.
export function framesOf({ turn, lean }: Bend) {
	const [c, s] = [Math.cos(radians(turn)), Math.sin(radians(turn))];
	const [d, t] = [Math.cos(radians(lean)), Math.sin(radians(lean))];
	return {
		toBody: (p: Vec3): Vec3 => {
			const [x, y, z] = plus(p, PIVOT, -1);
			const turned = c * x + s * z;
			return plus([d * turned - t * y, t * turned + d * y, c * z - s * x], PIVOT, 1);
		},
		toHead: (p: Vec3): Vec3 => {
			const [x, y, z] = plus(p, PIVOT, -1);
			const upright = d * x + t * y;
			return plus([c * upright - s * z, d * y - t * x, s * upright + c * z], PIVOT, 1);
		}
	};
}

export const withinLimits = ({ turn, lean }: Bend): Bend => ({
	turn: clamp(turn, -BEND_LIMITS.turn, BEND_LIMITS.turn),
	lean: clamp(lean, -BEND_LIMITS.lean, BEND_LIMITS.lean)
});

const rotationOf = (pose: Pose): Rotation => [
	rotated([1, 0, 0], pose),
	rotated([0, 1, 0], pose),
	rotated([0, 0, 1], pose)
];
const bendRotation = ({ turn, lean }: Bend) => rotationOf({ yaw: turn, up: 0, roll: lean });

const after = (first: Rotation, [x, y, z]: Rotation) =>
	first.map(([a, b, c]) =>
		[0, 1, 2].map((i) => a * x[i]! + b * y[i]! + c * z[i]!)
	) as unknown as Rotation;
const inverse = (rotation: Rotation) =>
	[0, 1, 2].map((i) => rotation.map((axis) => axis[i])) as unknown as Rotation;

// straight up and straight down yaw and roll are one movement, so roll is given and yaw takes the rest
function poseOf([x, y, z]: Rotation, rollAtPole: number): Pose {
	const level = Math.hypot(y[0], y[1]);
	const roll = level < 1e-6 ? rollAtPole : degrees(Math.atan2(-y[0], y[1]));
	const [c, s] = [Math.cos(radians(roll)), Math.sin(radians(roll))];
	return {
		yaw: degrees(Math.atan2(c * z[0] + s * z[1], c * x[0] + s * x[1])),
		up: degrees(Math.atan2(-y[2], level)),
		roll
	};
}

// what is left over is a nod about the ear-to-ear axis of the body
const bendOf = ([x, y, z]: Rotation): Bend => ({
	turn: degrees(Math.atan2(z[0], x[0])),
	lean: degrees(Math.atan2(-y[0], Math.hypot(x[0], z[0])))
});

const bodyRotation = ({ head, bend }: Figure) =>
	after(inverse(bendRotation(bend)), rotationOf(head));

export const bodyOf = (figure: Figure): Pose => poseOf(bodyRotation(figure), 0);

const headOn = (body: Rotation, bend: Bend, before: Pose) =>
	poseOf(after(bendRotation(bend), body), before.roll);

// past a limit the moved part goes on and pulls the other along, unless that one is locked
export function moveHead(figure: Figure, to: Bend, bodyLocked: boolean): Figure {
	const bend = withinLimits(to);
	return { head: headOn(bodyRotation(figure), bodyLocked ? bend : to, figure.head), bend };
}

export function moveBody({ head }: Figure, to: Bend, headLocked: boolean): Figure {
	const bend = withinLimits(to);
	if (headLocked || (bend.turn === to.turn && bend.lean === to.lean)) return { head, bend };
	return { head: headOn(bodyRotation({ head, bend: to }), bend, head), bend };
}

// the head takes the wanted angle; a locked body lets it come as near as the neck allows
export function placeHead(figure: Figure, wanted: Pose, bodyLocked: boolean): Figure {
	const body = bodyRotation(figure);
	const head = rotationOf(wanted);
	const stays = bendOf(after(head, inverse(body)));
	if (bodyLocked) {
		const bend = withinLimits(stays);
		return { head: headOn(body, bend, figure.head), bend };
	}
	const turnedBy = angleOf(after(head, inverse(rotationOf(figure.head))));
	const bend = tippedBend(bodyOf(figure), head, turnedBy) ?? stays;
	return { head: wanted, bend: withinLimits(bend) };
}

const angleOf = ([x, y, z]: Rotation) =>
	degrees(Math.acos(clamp((x[0] + y[1] + z[2] - 1) / 2, -1, 1)));

// The neck cannot nod, so the body keeps its yaw and roll on the Stage and tips up or down until the
// head needs no nod. Near a side view that tip can be large or missing: never tip further than the head turned.
function tippedBend(body: Pose, head: Rotation, turnedBy: number): Bend | undefined {
	const nod = after(head, inverse(rotationOf(body)))[1][2];
	if (Math.abs(nod) < 1e-8) return undefined;
	const [x, y, z] = rotated(head[1], { yaw: 0, up: 0, roll: -body.roll });
	const sine = (-x * Math.tan(radians(body.yaw))) / Math.hypot(y, z);
	if (!(Math.abs(sine) <= 1)) return undefined;
	const [near, from] = [degrees(Math.asin(sine)), degrees(Math.atan2(z, y))];
	const tips = [near - from, 180 - near - from].map((up) => halfTurn(up - body.up));
	const tip = Math.abs(tips[0]!) <= Math.abs(tips[1]!) ? tips[0]! : tips[1]!;
	if (Math.abs(tip) > turnedBy + 1e-3) return undefined;
	const bent = after(head, inverse(rotationOf({ ...body, up: body.up + tip })));
	// a head upside down on the body is no neck
	return bent[1][1] > 0 ? bendOf(bent) : undefined;
}
