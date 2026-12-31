import { BEND_LIMITS } from '#lib/guides/head/bend.ts';
import { kept, type Vec3 } from '#lib/guides/lesson.ts';
import { NECK_WIDTH, PIT_FORWARD } from './ball.ts';
import { plus, shared, size, soft, type Field } from './maths.ts';
import { shoulderShare, type NeckPose } from './neck-bend.ts';
import type { NeckForm } from './neck-forms.ts';
import {
	adamsAppleOn,
	collarbonesOn,
	sideMuscleOn,
	throatOn,
	trapeziusOn,
	veinOn,
	type Bed,
	type Side
} from './neck-parts.ts';
import { blended, type Tube } from './neck-tube.ts';
import { between, WIDEST_JOIN } from './strand.ts';

// the torso is cut off this far from the pit
export const FLOOR = -1.55;
const GRID_TOP = 0.75;

// Every form of the neck on its tube, each part on the form before it, in the frame of the body. The caller brings the
// torso: all of it for the mesh, or only what lies under the lines.
export function grownOn(
	{ PIT, chin, corner, isStraight, bends, bentField, straight, tube, alone }: Tube,
	{ width, turn, lean, nod, adamsApple = false }: NeckPose,
	torsoAt: Field
) {
	const pitLevel = PIT[1];
	const onStraightTube = (place: Vec3, out: number) => {
		const { at, radius } = straight.nearest(place);
		return between(at, place, (radius + out) / size(...plus(place, at, -1)));
	};

	const torso: Field = ([x, y, z]) => {
		const down = y - pitLevel;
		// its own neck is cut off along the tilted base of ours
		const above = 0.858 * (down - 0.12) + 0.515 * (z - PIT_FORWARD);
		// the grid of distances ends there, and its edge would show as a line across the nape
		const within = blended(down, GRID_TOP, 0.3);
		const cut = shared(torsoAt([x, within, z - PIT_FORWARD]), above, 0.35);
		return shared(cut, FLOOR - down, 0.08);
	};
	const plain: Field = (p) => blended(tube(p), torso(p), WIDEST_JOIN);
	const bed: Bed = {
		PIT,
		chin,
		corner,
		thick: width / NECK_WIDTH,
		turn,
		nod,
		onTube: (place, out) => bends.bent(onStraightTube(bends.straightened(place).place, out)),
		bent: bends.bent
	};
	const straightBed: Bed = { ...bed, onTube: onStraightTube, bent: (place) => place };
	// each part goes on the form before it
	const add =
		(before: Field, part: Field, wide: number): Field =>
		(p) => {
			const own = before(p);
			return soft(own, part(p, own + wide), wide);
		};
	const withPit = collarbonesOn(plain, PIT);
	const muscle = sideMuscleOn(bed);
	const withMuscle = add(withPit, muscle.first, 0.16);
	const withEnd = add(withMuscle, muscle.second, 0.08);
	// over the shoulders it stays still with the torso
	const nape = trapeziusOn(straightBed);
	const bentNape = bentField(nape.field);
	const trapezius: Field = (p, enough) => {
		const out = shoulderShare(p, pitLevel);
		if (isStraight || out === 1) return nape.field(p, enough);
		return out === 0 ? bentNape(p, enough) : (1 - out) * bentNape(p) + out * nape.field(p);
	};
	const withTrapezius = add(withEnd, trapezius, 0.25);
	const throat = kept({
		get column() {
			// a side muscle comes near the throat when the head turns and leans to one side or nods
			const near =
				0.12 +
				(Math.abs(turn * lean) * (1 + Math.abs(nod) / 25)) / 30_000 +
				(Math.abs(turn * nod) * (1 - Math.abs(lean) / BEND_LIMITS.lean)) / 60_000;
			return add(withTrapezius, bentField(throatOn(straightBed)), near);
		},
		get apple() {
			return adamsAppleOn(bed, this.column);
		}
	});
	const vein = kept({
		get made() {
			return veinOn(bed, grown.throat);
		}
	});
	const grown: Record<NeckForm, Field> = kept({
		tube: alone,
		torso: plain,
		collarbones: withPit,
		'side-muscle': withMuscle,
		'side-muscle-end': withEnd,
		trapezius: withTrapezius,
		get throat() {
			return adamsApple ? add(throat.column, throat.apple.field, 0.1) : throat.column;
		},
		get vein() {
			return add(this.throat, vein.made.field, 0.05);
		}
	});

	return {
		grown,
		muscle,
		nape,
		appleOf: () => throat.apple,
		veinOf: (side: Side) => vein.made.strands[side],
		// from the straight neck to where the trapezius has a place
		onShoulders: (place: Vec3) => between(bends.bent(place), place, shoulderShare(place, pitLevel)),
		onTube: bed.onTube,
		// the way out of the neck at this place
		outAt: (place: Vec3) => plus(bed.onTube(place, 1), bed.onTube(place, 0), -1)
	};
}
