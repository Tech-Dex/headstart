import type { Head } from './field.ts';
import { type Bounds, type Neck } from '#lib/guides/head/form/neck.ts';
import { FINISHED_NECK } from '#lib/guides/head/form/neck-forms.ts';
import { BALL_RADIUS, SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { clamp, plus, type Field } from '#lib/guides/head/form/maths.ts';
import { mesh, type Mesh } from './mesher.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

// rough while the learner drags a Shape slider, full for everything else
export const GRID = { rough: 0.06, full: 0.03, torso: 0.05, roughTorso: 0.08 };

export function formMesh({ fieldOf, reachOf, EAR }: Head, form: string, h: number): Mesh {
	// shortcut: the top and the back are those of the ball, take them from reachOf when a part stands out above or behind it
	const edge = BALL_RADIUS + 2 * h;
	const wide = Math.max(edge, reachOf(form, 0, 1) + 2 * h);
	const floor = -reachOf(form, 1, -1) - 2 * h;
	const front = reachOf(form, 2, 1) + 2 * h;
	// the ears are thin from side to side, and so is the gap behind them
	const ears: [number, number] | undefined = form.startsWith('ears')
		? [SLICE_OUT - 0.03, EAR.corner[0] + 0.03]
		: undefined;
	return mesh(fieldOf(form), h, [-wide, floor, -edge], [wide, edge, front], ears);
}

const partMesh = (field: Field, [from, to]: Bounds, h: number, mirrored = true) =>
	mesh(field, h, plus(from, [h, h, h], -2), plus(to, [h, h, h], 2), undefined, mirrored);

export const neckMesh = ({ formsOf, bounds, mirrored }: Neck, h: number, form = FINISHED_NECK) =>
	partMesh(formsOf(form).neck, bounds.neck, h, mirrored);
export const torsoMesh = ({ formsOf, bounds }: Neck, form = FINISHED_NECK, h = GRID.torso) =>
	partMesh(formsOf(form).torso, bounds.torso, h);

// how far the skin stands out from the form before it where its shade begins, and where it is full
const ADDED = { from: 0.008, full: 0.03 };
// A colour for each place of a mesh: white, and as solid as the place stands out from the skin of the form before it.
// Two meshes overlap, and each one is shaded only where it is the skin of the figure.
export function addedTo(
	before: Field,
	onSkin: (p: Vec3) => boolean,
	{ positions }: Mesh
): Uint8Array {
	const colours = new Uint8Array((positions.length / 3) * 4).fill(255);
	for (let i = 0; i < positions.length / 3; i++) {
		const place: Vec3 = [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!];
		const out = onSkin(place) ? before(place) : 0;
		colours[4 * i + 3] = 255 * clamp((out - ADDED.from) / (ADDED.full - ADDED.from), 0, 1);
	}
	return colours;
}

export type Outlined = Mesh & { outlined: number; added?: Uint8Array };
// Puts the triangles on the skin of the figure first and counts their corners. The outline leaves out the rest:
// there the mesh runs on under its neighbour, and its edge would show as a line.
export function outlinedFirst(made: Mesh, onSkin: (p: Vec3) => boolean): Outlined {
	const { positions, index } = made;
	const own = Array.from({ length: positions.length / 3 }, (_, i) =>
		onSkin([positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!])
	);
	const sorted = new Uint32Array(index.length);
	let [outlined, last] = [0, index.length];
	for (let t = 0; t < index.length; t += 3) {
		const corners = index.subarray(t, t + 3);
		if (corners.some((n) => own[n])) {
			sorted.set(corners, outlined);
			outlined += 3;
		} else sorted.set(corners, (last -= 3));
	}
	return { ...made, index: sorted, outlined };
}
