import { isLinedUp, type Bend } from '#lib/guides/head/bend.ts';
import { headOf, type Head } from '#lib/guides/head/field.ts';
import type { Shape } from '#lib/guides/head/shape.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { knobUnder, LIFT, NECK_WIDTH, neckSideUnder } from './ball.ts';
import { clamp, cross, dot, plus, size, surfaceDistance, type Field, unit } from './maths.ts';
import { eased, following, laidStraight, neckPoseOf, type NeckPose } from './neck-bend.ts';
import { NECK_FORMS, type NeckForm } from './neck-forms.ts';
import { grownOn } from './neck-grown.ts';
import { APPLE, appleLevel, collarboneAt, type Side } from './neck-parts.ts';
import { tubeOn } from './neck-tube.ts';
import { between, ringOn, ringRound, roundOf, strandThrough, type Strand } from './strand.ts';
import { torsoNearAt } from './torso-near.ts';

const onSide = ([x, y, z]: Vec3, side: Side): Vec3 => [side * x, y, z];

// how far out to its side an edge runs along a strand, as a share of its thickness
const ASIDE = 0.85;
const OVER = Math.sqrt(1 - ASIDE ** 2);
// steps from a place near the skin to the skin, and how near is on it
const STEPS = 6;
// the skin is less even where a nod folds it
const NOD_STEPS = 20;
const EXACT = 3e-4;

// the soft join with the head lifts the skin of the neck by up to this much
const JOINED_OUT = 0.05;

// a place on the skin and the way out of it
export type SkinPlace = { at: Vec3; out: Vec3 };
// what is worked out for one neck: its lines by name, the same laid out to follow a bend, and the height of the corner
// of the throat
export type SolvedLines = {
	places: Map<string, SkinPlace[]>;
	laid: Map<string, Float64Array>;
	cornerLevel?: number;
};
const unsolved = (): SolvedLines => ({ places: new Map(), laid: new Map() });

const E = 0.004;
// four corners of a tetrahedron, because the skin of a whole neck is slow to ask
function wayOut(skin: Field, [x, y, z]: Vec3): Vec3 {
	const a = skin([x + E, y - E, z - E]);
	const b = skin([x - E, y - E, z + E]);
	const c = skin([x - E, y + E, z - E]);
	const d = skin([x + E, y + E, z + E]);
	return unit([a - b - c + d, c + d - a - b, b + d - a - c]);
}

// A line along the top of a bone runs from the middle of the bone this way out to the skin.
const RISES = Math.atan(0.8);
export const TO_TOP: Vec3 = [0, Math.sin(RISES), Math.cos(RISES)];
const BONE_PIECES = 16;
const PIECES = 18;
// shortcut: in the crease under the jaw the evened line lies up to 0.025 off the skin in the furthest poses, use more pieces there when it shows
const ROUNDS = 6;
// how far along the collarbone the second end of the side muscle reaches, in and out
const COLLAR = [0.62, 1.08] as const;

// how far behind the ear-to-ear axis the muscles leave the skull, at the height of the nose base
const NAPE = -0.5 - (0.5 - 0.165) / 3;
// halfway from there to the middle of the back
const [SPINE, SPINE_OUT] = [-0.73, 0.23];
export const BEHIND = { front: -0.165, back: -0.5, nape: NAPE, ridge: NAPE, spine: SPINE } as const;

// how far in front of the top of the side of the neck its front edge passes the jaw corner
const BEHIND_JAW = 0.06;

// Cross contours: lines straight over a form, which follow its skin. `at` is a place along the collarbone, a height above
// the pit for those over both ends of the side muscle, and a part of the length of the vein and of the Adam's apple.
const CROSSES = {
	'bone-cross-1': { over: 'bone', at: 0.55 },
	'bone-cross-2': { over: 'bone', at: 1.35 },
	'bone-cross-3': { over: 'bone', at: 2.2 },
	'bone-cross-4': { over: 'bone', at: 3.2 },
	'ends-cross-1': { over: 'ends', at: 0.16 },
	'ends-cross-2': { over: 'ends', at: 0.27 },
	'vein-cross-1': { over: 'vein', at: 0.5 },
	'vein-cross-2': { over: 'vein', at: 0.87 },
	'apple-cross-1': { over: 'apple', at: 0.42 }
} as const;
type CrossLine = keyof typeof CROSSES;
type Crossed = (typeof CROSSES)[CrossLine]['over'];
// each kind is only in the Step that shows this form
const CROSSED_ON = {
	bone: 'collarbones',
	ends: 'side-muscle-end',
	vein: 'vein',
	apple: 'throat'
} as const satisfies Record<Crossed, NeckForm>;
const CROSS_LINES = Object.keys(CROSSES) as CrossLine[];
export const isCross = (id: string): id is CrossLine => id in CROSSES;
export const crossLines = (over: Crossed) => CROSS_LINES.filter((id) => CROSSES[id].over === over);
export const crossAt = (line: CrossLine) => CROSSES[line].at;
// how far they reach to each side of the bone and of the vein
const OVER_BONE = 0.2;
const OVER_VEIN = 0.06;
const OVER_APPLE = 0.2;
// the skin is about this far over the middle of the vein, and never this much further
const VEIN_SKIN = 0.03;
const MISSED = 0.2;

// The round forms under the skin that make the cross contours bow, and a ring round them under each contour.
const CROSSED_BY = {
	cord: 'ends-cross',
	band: 'ends-cross',
	'vein-tube': 'vein-cross',
	'apple-ball': 'apple-cross'
} as const;
export type Round = keyof typeof CROSSED_BY;
type RoundRing =
	| 'cord-ring-1'
	| 'cord-ring-2'
	| 'band-ring-1'
	| 'band-ring-2'
	| 'vein-tube-ring-1'
	| 'vein-tube-ring-2'
	| 'apple-ball-ring-1';
type RoundLine = Round | RoundRing | 'cord-middle';
const isRoundForm = (id: string): id is Round => id in CROSSED_BY;
const isRound = (id: string): id is RoundLine =>
	id === 'cord-middle' || isRoundForm(id.replace(/-ring-\d$/, ''));
const crossUnder = (ring: RoundRing) => {
	const round = ring.replace(/-ring-\d$/, '') as Round;
	return `${CROSSED_BY[round]}-${ring.at(-1)}` as CrossLine;
};
export const roundLines = (round: Round): readonly RoundLine[] => [
	round,
	...CROSS_LINES.filter((id) => id.startsWith(CROSSED_BY[round])).map(
		(id) => `${round}-ring-${id.at(-1)}` as RoundRing
	)
];
const roundForm = (round: Round) => CROSSED_ON[CROSSES[`${CROSSED_BY[round]}-1`].over];
// the cord comes out of the sheet from here on, and the band runs from here to the collarbone
const CORD_FROM = 2.3;
const RING_OFF = 0.004;
const BAND = { from: 0.8, wide: 0.115, thick: 0.02 } as const;

// how far round the neck they go over the side muscle, from the front
const ROUND_ENDS = [6, 76] as const;

// the form of the Step that draws each line first
const FIRST_ON = {
	front: 'side-muscle',
	back: 'side-muscle',
	'end-front': 'side-muscle-end',
	'end-back': 'side-muscle-end',
	nape: 'trapezius',
	ridge: 'trapezius',
	spine: 'trapezius',
	throat: 'throat',
	'under-chin': 'throat',
	apple: 'throat',
	vein: 'vein'
} as const satisfies Record<string, NeckForm>;
// this part of a line that starts at the skull lies on the head
const ON_HEAD = 0.18;

type StrandLine = keyof typeof FIRST_ON;
export type SkinLine = StrandLine | CrossLine | RoundLine;
const MIDDLE_LINES = ['throat', 'under-chin', 'apple'] as const;
type MiddleLine = (typeof MIDDLE_LINES)[number];
type PathLine = Exclude<StrandLine, MiddleLine>;
const inMiddle = (line: SkinLine): line is MiddleLine => MIDDLE_LINES.some((id) => id === line);
export const BONE_COVERED = 0.05;

// from this far in front of the ear-to-ear axis the throat is looked for
const IN_THROAT = 0.1;
// the corner under the chin is between these heights over C, also on a turned and leaned head
const CORNER_ABOVE = [-0.03, 0.23] as const;
// A nod moves it, and higher up the rays come out at the front of the chin: from here to here over C, in these steps,
// up to where they come out this much further.
const CORNER_IN_NOD = { from: -0.55, to: 0.35, step: 0.02, jump: 0.08 } as const;

function evened(places: Vec3[]) {
	for (let round = 0; round < ROUNDS; round++)
		places = places.map((at, i) => {
			const [before, after] = [places[i - 1], places[i + 1]];
			return before && after ? between(at, between(before, after, 0.5), 0.5) : at;
		});
	return places;
}
// The lines on the bones and the muscles of a neck, in the frame of the body.
function skinLinesOn(head: Head, pose: NeckPose, solved = unsolved()) {
	const tube = tubeOn(head, pose);
	const { PIT, faceAt, joinedTo } = tube;
	const { grown, muscle, nape, appleOf, veinOf, onShoulders, onTube, outAt } = grownOn(
		tube,
		pose,
		torsoNearAt
	);
	const { toBody } = tube;
	const joined = new Map<NeckForm, Field>();
	const joinedOf = (form: NeckForm) => {
		const skin = joined.get(form) ?? joinedTo(grown[form]);
		joined.set(form, skin);
		return skin;
	};
	const steps = pose.nod === 0 ? STEPS : NOD_STEPS;
	const outTo = (skin: Field, place: Vec3, way: Vec3) => {
		let at = place;
		for (let step = 0; step < steps; step++) {
			const off = skin(at);
			at = plus(at, way, -off);
			if (Math.abs(off) < EXACT) break;
		}
		return at;
	};
	const outOn = (form: NeckForm, place: Vec3, out: Vec3): SkinPlace => {
		const onNeck = outTo(grown[form], place, out);
		// under the jaw it stays on the neck and goes out of sight, and does not climb on the jaw
		if (joinedOf(form)(onNeck) < -2 * JOINED_OUT) return { at: onNeck, out };
		const far = size(...plus(outTo(joinedOf(form), onNeck, out), onNeck, -1));
		return { at: plus(onNeck, out, far * (1 - eased(far / JOINED_OUT - 1))), out };
	};
	const laid = (form: NeckForm, place: Vec3) => outOn(form, place, wayOut(grown[form], place));
	// on the head, or on the join with the neck where that covers it
	const onJoin = ({ at, out }: SkinPlace, form: NeckForm): SkinPlace => {
		const joined = joinedOf(form);
		return { at: outTo((p) => Math.min(joined(p), faceAt(p)), at, out), out };
	};
	const edgeOf = (strand: Strand, last: number, side: Side, edge: 1 | -1) => (along: number) => {
		const at = strand.on(along);
		const on = (t: number) => strand.on(clamp(t, 0, last));
		const out = unit(outAt(at));
		const front = unit(cross(plus(on(along + 0.05), on(along - 0.05), -1), out));
		const radius = strand.radiusAt(along);
		return plus(plus(at, front, side * edge * ASIDE * radius), out, OVER * radius);
	};
	// a mark on the head, on the ring of the nose base level
	const topOf = (side: Side, back: number): SkinPlace => {
		const { nose } = head.LEVELS;
		// the skull faces back there, and not to the side
		const from = back < NAPE ? back / 2 : back;
		const inside = toBody([0, nose, from]);
		const out = unit(plus(toBody([side * (back < NAPE ? SPINE_OUT : 1), nose, back]), inside, -1));
		return { at: plus(inside, out, surfaceDistance(faceAt, inside, out)), out };
	};
	// between two of its places a path can lead through the middle of a bent neck, so it is put on the tube again
	const roundNeck =
		(path: (part: number) => Vec3, until = 2) =>
		(part: number) =>
			part <= ON_HEAD
				? path(part)
				: between(onTube(path(part), 0.02), path(part), eased((part - until) / 0.3));
	const through = (places: readonly Vec3[]) => {
		const { on } = strandThrough(
			places,
			places.map(() => 1)
		);
		return (part: number) => on(part * (places.length - 1));
	};

	// It stays where the Step of the collarbones draws it, also under a muscle that covers it later.
	const boneOn = (side: Side): SkinPlace[] => {
		const middles: readonly Vec3[] = [
			[head.EYE.radius, -0.015, -0.04],
			...Array.from({ length: BONE_PIECES + 1 }, (_, i) => collarboneAt((4 * i) / BONE_PIECES))
		];
		return middles.map((middle) => {
			const from = plus(PIT, onSide(middle, side), 1);
			return { at: outTo(grown.collarbones, plus(from, TO_TOP, 0.07), TO_TOP), out: TO_TOP };
		});
	};
	// where it lies on top of the bone, near the skin
	const onBone = (side: Side, along: number) =>
		plus(plus(PIT, onSide(collarboneAt(along), side), 1), TO_TOP, 0.07);

	// from inside a form out to its first skin
	const firstSkin = (skin: Field, from: Vec3, out: Vec3) => {
		let far = 0;
		for (let step = 0, off = -1; step < 40 && Math.abs(off) > EXACT; step++) {
			off = skin(plus(from, out, far));
			far -= off;
		}
		return { at: plus(from, out, far), out, far };
	};
	// where a cross contour starts inside the form at this part of its way, and which way it looks for the skin
	const crossOf = (
		line: CrossLine,
		side: Side
	): ((part: number) => { from: Vec3; out: Vec3; skin?: number }) => {
		const { over, at } = CROSSES[line];
		if (over === 'ends') {
			const [first, last] = ROUND_ENDS;
			return (part) => {
				const round = ((first + part * (last - first)) * Math.PI) / 180;
				return {
					from: plus(PIT, [0, at, -0.45], 1),
					out: [side * Math.sin(round), 0, Math.cos(round)]
				};
			};
		}
		const strand = over === 'vein' ? veinOf(side) : over === 'apple' ? appleOf() : undefined;
		const middleAt = (place: number): Vec3 =>
			strand ? strand.on(place * strand.last) : plus(PIT, onSide(collarboneAt(place), side), 1);
		const middle = middleAt(at);
		const way = unit(plus(middleAt(at + 0.02), middleAt(at - 0.02), -1));
		const wanted = strand ? wayOut(grown.throat, middle) : TO_TOP;
		const out = unit(plus(wanted, way, -dot(wanted, way)));
		const [reach, deep] = {
			bone: [OVER_BONE, 0.3],
			vein: [OVER_VEIN, 0.05],
			apple: [OVER_APPLE, 0.2]
		}[over] as [number, number];
		const across = cross(out, way);
		const down = across[1] > 0 ? plus([0, 0, 0], across, -1) : across;
		return (part) => ({
			from: plus(plus(middle, down, (2 * part - 1) * reach), out, -deep),
			out,
			skin: over === 'vein' ? deep + VEIN_SKIN : undefined
		});
	};
	const crossLine = (line: CrossLine, side: Side): SkinPlace[] =>
		once(`${line} ${side}`, () => {
			const rayAt = crossOf(line, side);
			return Array.from({ length: PIECES + 1 }, (_, i) => {
				const { from, out, skin = Infinity } = rayAt(i / PIECES);
				const { at, far } = firstSkin(joinedOf(CROSSED_ON[CROSSES[line].over]), from, out);
				// where the jaw lies on the skin there is no way out, so it goes on under the jaw
				return { at: far > skin + MISSED ? plus(from, out, skin) : at, out };
			});
		});

	// the second end as a flat band just under the skin
	const bandRing = (side: Side, along: number, off = 0) => {
		const second = muscle.strandsOf(side)[2];
		const at = second.on(along);
		const out = unit(outAt(at));
		const down = plus(second.on(Math.min(along + 0.05, 3)), second.on(along - 0.05), -1);
		const across = unit(cross(unit(down), out));
		const middle = plus(at, out, second.radiusAt(along) - BAND.thick);
		const none: Vec3 = [0, 0, 0];
		return ringRound(
			middle,
			plus(none, across, BAND.wide * widened + off),
			plus(none, out, BAND.thick + off)
		);
	};
	const widened = pose.width / NECK_WIDTH;
	const atHeight = (strand: Strand, height: number) => {
		let [above, below] = [0, strand.last];
		for (let step = 0; step < 20; step++) {
			const half = (above + below) / 2;
			if (strand.on(half)[1] > PIT[1] + height) above = half;
			else below = half;
		}
		return above;
	};
	const roundPlaces = (line: RoundLine, side: Side): readonly Vec3[] => {
		const [cord, , second] = muscle.strandsOf(side);
		if (line === 'cord') return roundOf(cord, CORD_FROM);
		if (line === 'cord-middle')
			return Array.from({ length: PIECES + 1 }, (_, i) =>
				cord.on(CORD_FROM + ((cord.last - CORD_FROM) * i) / PIECES)
			);
		if (line === 'band')
			return Array.from({ length: 17 }, (_, i) =>
				bandRing(side, BAND.from + ((3 - BAND.from) * i) / 16)
			).flat();
		if (line === 'vein-tube') return roundOf(veinOf(side));
		if (line === 'apple-ball') {
			const at = CROSSES['apple-cross-1'].at * appleOf().last;
			return roundOf(appleOf(), at, at);
		}
		const { over, at } = CROSSES[crossUnder(line)];
		if (over !== 'ends') {
			const strand = over === 'vein' ? veinOf(side) : appleOf();
			return ringOn(strand, at * strand.last, RING_OFF);
		}
		return line.startsWith('band')
			? bandRing(side, atHeight(second, at), RING_OFF)
			: ringOn(cord, atHeight(cord, at), RING_OFF);
	};
	// it does not lie on the skin, so nothing lifts it
	const roundLine = (line: RoundLine, side: Side): SkinPlace[] =>
		once(`${line} ${side}`, () => roundPlaces(line, side).map((at) => ({ at, out: [0, 0, 0] })));

	const { chin } = tube;
	const throatSkin = (p: Vec3) => Math.min(joinedOf('throat')(p), faceAt(p));
	// The front of the throat at this height of the straight neck. It goes there from inside, or it would miss the
	// throat and find the chin.
	const frontOf = (level: number) => {
		const from = tube.bends.bent([0, level, IN_THROAT]);
		const out = unit(plus(tube.bends.bent([0, level, 1]), from, -1));
		return firstSkin(throatSkin, from, out);
	};
	// where the front of the throat and the underside of the jaw are deepest between each other
	const cornerLevel = () => {
		if (solved.cornerLevel === undefined) {
			const deep = (level: number) => frontOf(level).far - level;
			let [low, high] = [chin + CORNER_ABOVE[0], chin + CORNER_ABOVE[1]];
			if (pose.nod !== 0) {
				const { from, to, step, jump } = CORNER_IN_NOD;
				let best = { deep: Infinity, level: chin };
				for (let above = from, before = Infinity; above <= to; above += step) {
					const { far } = frontOf(chin + above);
					if (far > before + jump) break;
					before = far;
					const deep = far - chin - above;
					if (deep < best.deep) best = { deep, level: chin + above };
				}
				[low, high] = [best.level - step, best.level + step];
			}
			for (let step = 0; step < 10; step++) {
				const third = (high - low) / 3;
				if (deep(low + third) < deep(high - third)) high -= third;
				else low += third;
			}
			solved.cornerLevel = (low + high) / 2;
		}
		return solved.cornerLevel;
	};
	const cornerOfThroat = () => once('corner', () => [frontOf(cornerLevel())])[0]!;
	const middleLine = (line: MiddleLine): SkinPlace[] =>
		once(line, () => {
			const parts = Array.from({ length: PIECES + 1 }, (_, i) => i / PIECES);
			if (line === 'under-chin') {
				const wayOf = (way: Vec3) => unit(plus(toBody(way), toBody([0, 0, 0]), -1));
				const down = wayOf([0, -1, 0]);
				// C is where the chin would end without its rounding, so the line starts on the skin inside it
				const chinEnd = toBody([0, head.JAW.chinEnd[1], head.JAW.chinEnd[2]]);
				const from = outTo(throatSkin, chinEnd, wayOf([0, -1, 1]));
				const to = cornerOfThroat().at;
				return parts.map((part) => ({
					at: part % 1 ? outTo(throatSkin, between(from, to, part), down) : part ? to : from,
					out: down
				}));
			}
			const [top, foot] =
				line === 'throat'
					? [cornerLevel(), PIT[1]]
					: APPLE.down.map((down) => appleLevel(chin, pose.nod, down));
			// in a nod down the jaw covers its top
			const highest = pose.nod < 0 ? cornerLevel() : Infinity;
			return parts.map((part) => frontOf(Math.min(highest, top! + part * (foot! - top!))));
		});

	const pathOf = (line: PathLine, side: Side): ((part: number) => Vec3) => {
		if (line === 'spine') {
			const { at } = topOf(side, SPINE);
			const knob = laid('trapezius', knobUnder(head.LEVELS.chin)).at;
			// it runs down beside the middle and only then in to the knob
			const down = (part: number) =>
				plus(between(at, knob, part), [side, 0, 0], (part - part ** 2) * Math.abs(at[0] - knob[0]));
			return roundNeck(through([at, down(1 / 3), down(2 / 3), knob]), 0.7);
		}
		if (line === 'vein') {
			const { on, last } = veinOf(side);
			return (part) => on(part * last);
		}
		const [cord, sheet, second] = muscle.strandsOf(side);
		if (line === 'front') {
			const edge = edgeOf(cord, 5, side, 1);
			// the jaw covers the cord higher up, so the edge comes from behind the jaw corner
			const [x, y, z] = tube.tops.side;
			return roundNeck(
				through([
					topOf(side, BEHIND.front).at,
					toBody([side * x, y, z + BEHIND_JAW]),
					...[3, 4, 5].map(edge)
				])
			);
		}
		const cordBack = edgeOf(cord, 5, side, -1);
		// the sheet at the skull runs into the cord at 2
		const sheetBack = edgeOf(sheet, 2, side, -1);
		const back = (along: number) =>
			between(sheetBack(Math.min(along, 2)), cordBack(along), eased(along - 1));
		if (line === 'back')
			return roundNeck(
				through([topOf(side, BEHIND.back).at, ...[0.9, 1.5, 2.2, 3, 4, 5].map(back)])
			);
		// the second end leaves the back edge as it is drawn
		const onBack = (along: number) => {
			const from = (at: Vec3) => size(...plus(at, back(along), -1));
			return sideLine('back', side).reduce(
				(near, { at }) => (from(at) < from(near) ? at : near),
				topOf(side, BEHIND.back).at
			);
		};
		if (line === 'end-front') {
			const edge = edgeOf(second, 3, side, 1);
			return roundNeck(
				through([onBack(3.6), ...[2.1, 2.5].map(edge), onBone(side, COLLAR[0])]),
				0.3
			);
		}
		if (line === 'end-back') {
			const edge = edgeOf(second, 3, side, -1);
			return roundNeck(
				through([onBack(2), ...[0.9, 1.5, 2.1, 2.6].map(edge), onBone(side, COLLAR[1])]),
				0.5
			);
		}
		// from the skull to the shoulder the front of the trapezius looks to the side and then up, its top edge back and
		// then up
		const strand = nape.strandOf(side);
		const places = [1, 2, 3].map((along) => {
			const at = strand.on(along);
			const down = unit(plus(strand.on(along + 0.05), strand.on(along - 0.05), -1));
			const over = along / 3;
			const wanted: Vec3 =
				line === 'nape'
					? [side * (1 - over) * 0.7, over * 0.6, 1]
					: [side * 0.7, over ** 2 * 3, over - 1];
			const way = unit(plus(wanted, down, -dot(wanted, down)));
			return onShoulders(plus(at, way, strand.radiusAt(along)));
		});
		const bone = boneOn(side);
		const foot = line === 'nape' ? partOf(bone, 2 / 3).place : bone.at(-1)!;
		return through([topOf(side, NAPE).at, ...places, foot.at]);
	};

	const laidOnce = (key: string, places: () => Vec3[]) => {
		const numbers = solved.laid.get(key) ?? laidStraight(places(), PIT[1], pose, faceAt);
		solved.laid.set(key, numbers);
		return numbers;
	};
	const once = (key: string, make: () => SkinPlace[]) => {
		const places = solved.places.get(key) ?? make();
		solved.places.set(key, places);
		return places;
	};
	const onHead = (line: SkinLine, i: number) => line in BEHIND && i / PIECES <= ON_HEAD;
	const sideLine = (line: PathLine, side: Side): SkinPlace[] =>
		once(`${line} ${side}`, () => {
			const form = FIRST_ON[line];
			const path = pathOf(line, side);
			const skull = line in BEHIND ? topOf(side, BEHIND[line as keyof typeof BEHIND]) : undefined;
			// the top edge runs down the back, so it leaves the skull that way and not to the side
			if (skull && line === 'ridge') skull.out = topOf(side, SPINE).out;
			const put = (place: Vec3, i: number) =>
				skull && onHead(line, i) ? onJoin({ at: place, out: skull.out }, form) : laid(form, place);
			const places = Array.from({ length: PIECES + 1 }, (_, i) => put(path(i / PIECES), i).at);
			// the creases of the skin put kinks in it
			const laidOut = evened(places).map(put);
			// it ends on the bone, also where it covers the bone
			return line === 'nape' || line === 'ridge'
				? [...laidOut.slice(0, -1), { ...laidOut.at(-1)!, at: path(1) }]
				: laidOut;
		});
	const on = (line: SkinLine, form: NeckForm, side: Side): SkinPlace[] =>
		once(`${line} ${form} ${side}`, () => {
			// the vein, the only later part, does not reach the middle
			if (inMiddle(line)) return middleLine(line);
			if (isRound(line)) return roundLine(line, side);
			const places = isCross(line) ? crossLine(line, side) : sideLine(line, side);
			// On a later form it only comes out with the skin, so that the crease between two muscles does not draw it
			// aside.
			return form === (isCross(line) ? CROSSED_ON[CROSSES[line].over] : FIRST_ON[line])
				? places
				: places.map((place, i) =>
						onHead(line, i) ? onJoin(place, form) : outOn(form, place.at, place.out)
					);
		});
	// clear of the skin; the line of the Adam's apple lies over that of the throat
	const drawn = (line: SkinLine, form: NeckForm, side: Side): Vec3[] =>
		on(line, form, side).map(({ at, out }) => plus(at, out, line === 'apple' ? 2.5 * LIFT : LIFT));
	const layOut = (line: SkinLine, form: NeckForm, side: Side) =>
		laidOnce(`${line} ${form} ${side}`, () => drawn(line, form, side));
	return {
		PIT,
		on,
		SIDE: neckSideUnder(head.LEVELS.chin, pose.width),
		laid,
		topOf: (side: Side, back: number, form: NeckForm) => onJoin(topOf(side, back), form),
		bone: (side: Side) => once(`bone ${side}`, () => boneOn(side)),
		cornerOfThroat: () => cornerOfThroat().at,
		topOfApple: () =>
			once('apple top', () => [frontOf(appleLevel(chin, pose.nod, APPLE.most))])[0]!.at,
		drawn,
		layOut,
		// where this line of this neck goes when the Stage bends it to another pose
		followed: (line: SkinLine, form: NeckForm, side: Side, to: Bend) =>
			following(layOut(line, form, side), PIT[1], to),
		// the same for one place, kept under this name
		placeFollowed: (name: string, place: () => Vec3, to: Bend) =>
			following(
				laidOnce(name, () => [place()]),
				PIT[1],
				to
			)[0]!
	};
}

// The place at this part of the length of a line, and how many of its places come before it.
export function partOf(places: readonly SkinPlace[], part: number) {
	const lengths = places.slice(1).map(({ at }, i) => size(...plus(at, places[i]!.at, -1)));
	let left = part * lengths.reduce((sum, long) => sum + long, 0);
	let i = 0;
	while (i < lengths.length - 1 && left > lengths[i]!) left -= lengths[i++]!;
	const [from, to] = [places[i]!, places[i + 1]!];
	const at = between(from.at, to.at, left / lengths[i]!);
	return { place: { at, out: from.out }, before: i + 1 };
}

// A drag asks again and again for the neck that is on the Stage, the one of this moment and the straight one.
const KEPT = 4;
const necks: { head: Head; key: string; lines: ReturnType<typeof skinLinesOn> }[] = [];
const keyOf = ({ width, adamsApple, turn, lean, nod }: NeckPose) =>
	`${width} ${adamsApple} ${turn} ${lean} ${nod}`;
const isFor = (head: Head, pose: NeckPose) => (neck: (typeof necks)[number]) =>
	neck.head === head && neck.key === keyOf(pose);
function keep(neck: (typeof necks)[number]) {
	necks.unshift(neck);
	necks.length = Math.min(necks.length, KEPT);
	return neck.lines;
}
export function skinLinesFor(head: Head, pose: NeckPose) {
	const found = necks.findIndex(isFor(head, pose));
	return keep(
		found < 0
			? { head, key: keyOf(pose), lines: skinLinesOn(head, pose) }
			: necks.splice(found, 1)[0]!
	);
}
export function keepSolved(head: Head, pose: NeckPose, solved: SolvedLines) {
	const found = necks.findIndex(isFor(head, pose));
	if (found >= 0) necks.splice(found, 1);
	keep({ head, key: keyOf(pose), lines: skinLinesOn(head, pose, solved) });
}

// All that a drag asks of a built neck of this form. The worker works it out, so that the page does not have to.
export function solvedLines(shape: Shape, bend: Bend, form: NeckForm): SolvedLines {
	const solved = unsolved();
	const lines = skinLinesOn(headOf(shape), neckPoseOf(shape, bend), solved);
	const sidesOf = (line: SkinLine): readonly Side[] =>
		!line.startsWith('apple') ? [1, -1] : shape.adamsApple > 0 ? [1] : [];
	const drawn = NECK_FORMS.slice(0, NECK_FORMS.indexOf(form) + 1);
	for (const [line, first] of Object.entries(FIRST_ON) as [StrandLine, NeckForm][])
		if (drawn.includes(first))
			for (const side of inMiddle(line) ? ([1] as const) : ([1, -1] as const))
				lines.layOut(line, form, side);
	for (const line of CROSS_LINES)
		if (CROSSED_ON[CROSSES[line].over] === form)
			for (const side of sidesOf(line)) lines.layOut(line, form, side);
	for (const round of Object.keys(CROSSED_BY) as Round[])
		if (roundForm(round) === form)
			for (const line of [
				...roundLines(round),
				...(round === 'cord' ? (['cord-middle'] as const) : [])
			])
				for (const side of sidesOf(line)) lines.layOut(line, form, side);
	if (drawn.includes('throat')) lines.topOfApple();
	// the page takes the bone of the straight neck for every pose
	if (isLinedUp(bend)) for (const side of [1, -1] as const) lines.bone(side);
	return solved;
}
