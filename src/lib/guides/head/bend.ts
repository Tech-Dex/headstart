import { turn as turned, type Pose } from '#lib/guides/head/projection.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

// the head against the body, in degrees: from the body's frame the head turns first, then leans to its shoulder
export type Bend = { turn: number; lean: number };
export type Figure = { head: Pose; bend: Bend };

const LIMITS: Bend = { turn: 60, lean: 30 };

// where a rotation takes the three axes
type Rotation = readonly [Vec3, Vec3, Vec3];

const degrees = (radians: number) => (radians * 180) / Math.PI;
const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

export const withinLimits = ({ turn, lean }: Bend): Bend => ({
	turn: clamp(turn, LIMITS.turn),
	lean: clamp(lean, LIMITS.lean)
});

const rotationOf = (pose: Pose): Rotation => [
	turned([1, 0, 0], pose),
	turned([0, 1, 0], pose),
	turned([0, 0, 1], pose)
];
const bendRotation = ({ turn, lean }: Bend) => rotationOf({ yaw: turn, up: 0, roll: lean });

const then = (first: Rotation, [x, y, z]: Rotation) =>
	first.map(([a, b, c]) =>
		[0, 1, 2].map((i) => a * x[i]! + b * y[i]! + c * z[i]!)
	) as unknown as Rotation;
const back = (rotation: Rotation) =>
	[0, 1, 2].map((i) => rotation.map((axis) => axis[i])) as unknown as Rotation;

// straight up and straight down yaw and roll are one movement, so roll is given and yaw takes the rest
function poseOf([x, y, z]: Rotation, rollAtPole: number): Pose {
	const level = Math.hypot(y[0], y[1]);
	const roll = level < 1e-6 ? rollAtPole : degrees(Math.atan2(-y[0], y[1]));
	const [c, s] = [Math.cos((roll * Math.PI) / 180), Math.sin((roll * Math.PI) / 180)];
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

const bodyRotation = ({ head, bend }: Figure) => then(back(bendRotation(bend)), rotationOf(head));

export const bodyOf = (figure: Figure): Pose => poseOf(bodyRotation(figure), 0);

const headOn = (body: Rotation, bend: Bend, before: Pose) =>
	poseOf(then(bendRotation(bend), body), before.roll);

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
	const stays = bendOf(then(head, back(body)));
	if (bodyLocked) {
		const bend = withinLimits(stays);
		return { head: headOn(body, bend, figure.head), bend };
	}
	const tipped = bendOfTipped(bodyOf(figure), head);
	const straighter =
		tipped && Math.hypot(tipped.turn, tipped.lean) < Math.hypot(stays.turn, stays.lean);
	return { head: wanted, bend: withinLimits(straighter ? tipped : stays) };
}

// the body keeps its yaw and roll on the Stage and tips up or down until the head needs no nod;
// near a side view no tip may be enough
function bendOfTipped(body: Pose, head: Rotation): Bend | undefined {
	const [x, y, z] = turned(head[1], { yaw: 0, up: 0, roll: -body.roll });
	const yaw = (body.yaw * Math.PI) / 180;
	const sine = (-x * Math.tan(yaw)) / Math.hypot(y, z);
	if (!(Math.abs(sine) <= 1)) return undefined;
	const [near, from] = [degrees(Math.asin(sine)), degrees(Math.atan2(z, y))];
	const tipTo = (up: number) => ((((up - body.up + 180) % 360) + 360) % 360) - 180;
	const tips = [tipTo(near - from), tipTo(180 - near - from)];
	const tip = Math.abs(tips[0]!) <= Math.abs(tips[1]!) ? tips[0]! : tips[1]!;
	const bent = then(head, back(rotationOf({ ...body, up: body.up + tip })));
	// a head upside down on the body is no neck
	return bent[1][1] > 0 ? bendOf(bent) : undefined;
}
