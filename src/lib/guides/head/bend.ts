import { clamp, plus } from '#lib/guides/head/form/maths.ts';
import { rotated, type Pose } from '#lib/guides/head/projection.ts';
import type { Setting, Vec3 } from '#lib/guides/lesson.ts';

// The head against the body, in degrees. The head nods about its own ear-to-ear axis, below 0 down to the chest, then
// turns, then leans to a shoulder of the body.
export type Bend = { turn: number; lean: number; nod: number };
export const LINED_UP: Bend = { turn: 0, lean: 0, nod: 0 };
export const sameBend = (a: Bend, b: Bend) =>
	a.turn === b.turn && a.lean === b.lean && a.nod === b.nod;
export const isLinedUp = (bend: Bend) => sameBend(bend, LINED_UP);
export const partOfBend = ({ turn, lean, nod }: Bend, part: number): Bend => ({
	turn: part * turn,
	lean: part * lean,
	nod: part * nod
});
export type Figure = { head: Pose; bend: Bend };

// the same angle, from -180 to 180
export const halfTurn = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

export const BEND_LIMITS: Bend = { turn: 60, lean: 30, nod: 45 };

// the model resolves its lines for a turn, a lean and a nod, next to the shape
export const BEND_SETTINGS: readonly Setting[] = (
	[
		['turn', 'Turn'],
		['lean', 'Lean'],
		['nod', 'Nod']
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

// It tips back about a place under and just behind the ear. Down to the chest the whole neck bends, so there it turns
// about a lower place, further forward; about the one under the ear the chin would go into the throat.
const TIP_BACK = plus([0, -0.6, -0.3], PIVOT, -1);
const NOD_DOWN = plus([0, -1, 0.2], PIVOT, -1);
// from PIVOT
export const nodPivot = (nod: number) => (nod < 0 ? NOD_DOWN : TIP_BACK);

// From the frame of the head to that of the body and back, as the poses move. The mesher calls this for every sample,
// so the angles are worked out once.
export function framesOf({ turn, lean, nod }: Bend) {
	const [c, s] = [Math.cos(radians(turn)), Math.sin(radians(turn))];
	const [d, t] = [Math.cos(radians(lean)), Math.sin(radians(lean))];
	const [n, m] = [Math.cos(radians(nod)), Math.sin(radians(nod))];
	const [, nodUp, nodForward] = nodPivot(nod);
	const nodded = (y: number, z: number, down: number) => {
		const [up, forward] = [y - nodUp, z - nodForward];
		return [y + (n - 1) * up + down * forward, z + (n - 1) * forward - down * up] as const;
	};
	return {
		toBody: (p: Vec3): Vec3 => {
			const [x, y0, z0] = plus(p, PIVOT, -1);
			const [y, z] = nodded(y0, z0, m);
			const turned = c * x + s * z;
			return plus([d * turned - t * y, t * turned + d * y, c * z - s * x], PIVOT, 1);
		},
		toHead: (p: Vec3): Vec3 => {
			const [x, y, z] = plus(p, PIVOT, -1);
			const upright = d * x + t * y;
			const [y0, z0] = nodded(d * y - t * x, s * upright + c * z, -m);
			return plus([c * upright - s * z, y0, z0], PIVOT, 1);
		}
	};
}

// A head that is turned and leaned as far as it goes nods this much less, or the chin goes into the neck. Down over
// the shoulder that it faces and leans to it nods less still, because the jaw comes to lie on that shoulder.
const NODS_LESS = 20;
const NODS_LESS_ON_SHOULDER = 35;
export function nodLimits({ turn, lean }: Pick<Bend, 'turn' | 'lean'>) {
	const both = (turn * lean) / (BEND_LIMITS.turn * BEND_LIMITS.lean);
	const onShoulder = both < 0 ? NODS_LESS_ON_SHOULDER : NODS_LESS;
	return {
		down: BEND_LIMITS.nod - onShoulder * Math.abs(both),
		back: BEND_LIMITS.nod - NODS_LESS * Math.abs(both)
	};
}
export function withinLimits(bend: Bend): Bend {
	const turn = clamp(bend.turn, -BEND_LIMITS.turn, BEND_LIMITS.turn);
	const lean = clamp(bend.lean, -BEND_LIMITS.lean, BEND_LIMITS.lean);
	const { down, back } = nodLimits({ turn, lean });
	return { turn, lean, nod: clamp(bend.nod, -down, back) };
}

const rotationOf = (pose: Pose): Rotation => [
	rotated([1, 0, 0], pose),
	rotated([0, 1, 0], pose),
	rotated([0, 0, 1], pose)
];
const after = (first: Rotation, [x, y, z]: Rotation) =>
	first.map(([a, b, c]) =>
		[0, 1, 2].map((i) => a * x[i]! + b * y[i]! + c * z[i]!)
	) as unknown as Rotation;
const bendRotation = ({ turn, lean, nod }: Bend) =>
	after(rotationOf({ yaw: 0, up: nod, roll: 0 }), rotationOf({ yaw: turn, up: 0, roll: lean }));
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

const bodyRotation = ({ head, bend }: Figure) =>
	after(inverse(bendRotation(bend)), rotationOf(head));

const sameRotation = (a: Rotation, b: Rotation) =>
	a.every((axis, i) => axis.every((each, k) => Math.abs(each - b[i]![k]!) < 1e-6));

// Several angles give one rotation when the body looks straight up or down, so the ones that the learner set go first.
export function bodyOf(figure: Figure, asked?: Pose): Pose {
	if (isLinedUp(figure.bend)) return figure.head;
	const body = bodyRotation(figure);
	return asked && sameRotation(rotationOf(asked), body) ? asked : poseOf(body, 0);
}

const headOn = (body: Rotation, bend: Bend, before: Pose) =>
	poseOf(after(bendRotation(bend), body), before.roll);

// how far the part that is pulled along still stands up: 1 is upright, below 0 it hangs head down
const uprightness = (part: Rotation) => part[1][1];
// a nod past the limit pulls the other part along until that lies flat
const pullsOver = (pulled: Rotation, before: Rotation) =>
	uprightness(pulled) < Math.min(-1e-9, uprightness(before));

// past a limit the moved part goes on and pulls the other along, unless that one is locked
export function moveHead(figure: Figure, to: Bend, bodyLocked: boolean): Figure {
	const bend = withinLimits(to);
	const body = bodyRotation(figure);
	if (bodyLocked) return { head: headOn(body, bend, figure.head), bend };
	const moved = { head: headOn(body, to, figure.head), bend };
	return to.nod !== bend.nod && pullsOver(bodyRotation(moved), body)
		? moveHead(figure, { ...to, nod: bend.nod }, bodyLocked)
		: moved;
}

export function moveBody({ head }: Figure, to: Bend, headLocked: boolean): Figure {
	const bend = withinLimits(to);
	if (headLocked || sameBend(bend, to)) return { head, bend };
	const moved = { head: headOn(bodyRotation({ head, bend: to }), bend, head), bend };
	return to.nod !== bend.nod && pullsOver(rotationOf(moved.head), rotationOf(head))
		? moveBody({ head, bend }, { ...to, nod: bend.nod }, headLocked)
		: moved;
}

// head and body as one, about the axes of the body
export const turnFigure = ({ head, bend }: Figure, body: Pose): Figure => ({
	head: isLinedUp(bend) ? body : headOn(rotationOf(body), bend, head),
	bend
});
