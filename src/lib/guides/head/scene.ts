import {
	AlwaysStencilFunc,
	AmbientLight,
	Box2,
	BufferAttribute,
	BufferGeometry,
	CircleGeometry,
	Color,
	DirectionalLight,
	DoubleSide,
	EqualStencilFunc,
	Group,
	GreaterDepth,
	type InterleavedBufferAttribute,
	type Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshLambertMaterial,
	type Object3D,
	type Material,
	OrthographicCamera,
	PerspectiveCamera,
	ReplaceStencilOp,
	Scene,
	SphereGeometry,
	Vector2,
	Vector3,
	WebGLRenderer
} from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import type { Highlight } from '#lib/guides/highlight.ts';
import type { Frame, Size } from '#lib/ora/page.ts';
import { pngOf } from '#lib/png.ts';
import {
	carrierOf,
	drawnPoints,
	inFrameOf,
	pointAt,
	type Line,
	type LineBase,
	type MovedMark,
	type Point,
	type Show,
	type Vec3,
	type View
} from '#lib/guides/lesson.ts';
import { framesOf, LINED_UP, sameBend, type Bend } from './bend.ts';
import { headIn, headOf, type Head } from './field.ts';
import { SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { normal } from '#lib/guides/head/form/maths.ts';
import { DOT as SMALL_DOT, isPupil, isStraight, pupilsAt, STRAIGHT, type Gaze } from './gaze.ts';
import { CONE_STROKE, type Cone } from './cone.ts';
import { HAIR_COLOURS, paintOf, type Hairstyle, SKIN_TONES, type Look } from './look.ts';
import { paintedSkin } from './painted-skin.ts';
import { strandMaterial } from './strand-material.ts';
import { drawImageUnder, type ImageUnder } from './image-under.ts';
import { pageRenderer } from './page-renderer.ts';
import { figureVeil } from './figure-veil.ts';
import { grow, slid } from './grow.ts';
import { neckPoseOf, rebent, type Straightened } from '#lib/guides/head/form/neck-bend.ts';
import { keepSolved, type SolvedLines } from '#lib/guides/head/form/skin-lines.ts';
import { formQueue, orderKey, type Order } from './forms.ts';
import type { HairMesh } from './hair-mesh.ts';
import type { BuiltHair, HairOrder } from './hair.worker.ts';
import type { Mesh as Built } from './mesher.ts';
import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
import type { BuiltNeck, NeckOrder } from './neck.worker.ts';
import {
	browsAndEyesOnly,
	faceOnly,
	hairOnly,
	hairOnNeck,
	headOnly,
	NEUTRAL,
	shapeKey,
	type Shape
} from './shape.ts';
import {
	carryBars,
	contour,
	END_DOTS,
	ellipseAxes,
	ringAxis,
	rotated,
	ellipsesOf,
	endDots,
	ballsOf,
	ballOutline,
	besideSide,
	extension,
	eyeDistance,
	facingSide,
	flatScale,
	onNearSide,
	paperLines,
	paperPath,
	placed,
	ROOM,
	slideOf,
	type Camera,
	type PaperLines,
	type Pose,
	type Readout,
	type ScreenPoint,
	type Seen,
	type Shift,
	type StageSize
} from './projection.ts';

const WIDTH: Record<Show, number> = { bold: 3.5, normal: 2, faint: 1.25 };
const OPACITY: Record<Show, number> = { bold: 1, normal: 1, faint: 0.45 };
const PLANE_OPACITY: Record<Show, number> = { bold: 0.25, normal: 0.18, faint: 0.1 };
// one weight down, so an ellipse still shows where its helper lines cover it
const HELPER: Record<Show, Show> = { bold: 'normal', normal: 'faint', faint: 'faint' };
const HIDDEN = { width: 0.7, opacity: 0.45 };
// with a highlight on: hidden parts of its lines stay stronger than everything else
const LIT_HIDDEN = 0.75;
const DIM = 0.2;
const DASH = { width: 1.5, on: 8, off: 6 };
const DOT: Record<Show, number> = { bold: 5, normal: 4, faint: 3 };
const ARROW = { size: 0.07, onMember: 0.96, onReference: 0.35 };
const TICK = { half: 0.07, gap: 0.035 };
// from just inside the proportion line to just past the bars
const LEVEL_TICK = [-0.04, 0.09];
const PAPER_TICK = 0.08;
const DRAW_MS = 400;
// a carried length is shown on its source, then travels, then is laid down
const CARRY = { slots: 4, leave: 0.3, land: 0.7, cap: 5, arrow: 8, tag: 20 };
const TUBE = { opacity: 0.9, tint: 0.3 };
const BAND = { opacity: 0.55, tone: 0.35, offset: -3 };
const TAGGED_BARS: Record<string, number> = { 'carry-h': 4, 'carry-ball': 1 };
const SLIDE_SLOTS = 4;
const MOVED = { half: 0.05, slots: 3 };
// on the proportion line: its ticks reach past the bars of the gaps, and its bar stands there
const MOVED_ON_RULER = { end: 0.15, bar: 0.12 };
const FADE_MS = 800;

const TAG_AT: Readonly<Record<string, number | 'top'>> = {
	'brow-major': 0.55,
	'brow-minor': 'top',
	'centre-major': 0.38,
	'centre-minor': 0.5,
	'slice-major': 0.85,
	'slice-minor': 1,
	'soft-major': 0.9,
	'soft-minor': 0,
	'hairline-major': 0.2,
	'hairline-minor': 'top',
	'nose-major': 0.2,
	'nose-minor': 'top',
	'chin-major': 0.2,
	'chin-minor': 'top'
};
const LEFT_ABOVE = 'calc(-100% - var(--space-2)) -100%';
// the same place on the other side of its mark; '' is the place in the stylesheet, on the right
const MIRRORED: Readonly<Record<string, string>> = { '': LEFT_ABOVE, [LEFT_ABOVE]: '' };
const CENTRED_BELOW = '-50% var(--space-1)';
const CENTRED_ABOVE = '-50% calc(-100% - var(--space-1))';
const RIGHT_ABOVE = 'var(--space-2) -100%';
const RIGHT_BELOW = 'var(--space-2) var(--space-2)';
function labelPlace({ labelAt, at }: Point) {
	if (labelAt === 'below') return CENTRED_BELOW;
	if (labelAt === 'above') return CENTRED_ABOVE;
	return labelAt === 'out' && at[0] < 0 ? LEFT_ABOVE : RIGHT_ABOVE;
}
// it is longer than a name: clear of the head, or above the names there, so that it stays off the proportion line
const TO_LEFT = 'calc(-100% - var(--space-2))';
function movedPlace({ labelAt, at, labelClear }: Point) {
	const onLeft = at[0] < 0;
	// a mark in the middle plane has the names of the proportion line on its right
	if (labelAt === 'below')
		return `${at[0] <= 0 ? TO_LEFT : 'var(--space-2)'} var(--space-${labelClear ? 5 : 1})`;
	return `${TO_LEFT} calc(${-100 * (1 + (labelClear ?? 0))}% - ${onLeft ? '0px' : 'var(--space-5)'})`;
}
const AXIS_TAG = {
	major: { text: 'major (long)', translate: RIGHT_ABOVE },
	minor: { text: 'minor (short)', translate: LEFT_ABOVE }
};
type LineLayer = 'Perspective' | 'Construction' | 'Hidden lines';
type FigureLayer = 'Finished look' | 'Model';
export type DrawnLayer = LineLayer | 'Labels' | FigureLayer;
type Paint = (ink: CanvasRenderingContext2D) => void;
// gets the layers from the top one down; a layer must be painted before the next one comes
export type Take = (layer: DrawnLayer, paint: Paint) => void;

const isCarry = (id: string) => id.startsWith('carry-');
const MIN_TAGGED_PX = 8;
// the height of a name on the Stage
const NAME_PX = 18;

function bodyMatrix(matrix: Matrix4, bend: Bend) {
	const { toHead } = framesOf(bend);
	const middle = new Vector3(...toHead([0, 0, 0]));
	const along = (...end: Vec3) => new Vector3(...toHead(end)).sub(middle);
	matrix.makeBasis(along(1, 0, 0), along(0, 1, 0), along(0, 0, 1)).setPosition(middle);
}

type Weight = 'lit' | 'dim' | undefined;
type Place = (paper: PaperLines, seen: Seen) => void;

const UNIT_RING = Array.from({ length: 96 }, (_, i) => {
	const [a, b] = [(i / 96) * 2 * Math.PI, ((i + 1) / 96) * 2 * Math.PI];
	return [Math.cos(a), Math.sin(a), 0, Math.cos(b), Math.sin(b), 0];
}).flat();
const UNIT_SEGMENT = [-1, 0, 0, 1, 0, 0];
const CORNER = 0.1;
const UNIT_SQUARE = [
	...UNIT_SEGMENT,
	...[CORNER, 0, 0, CORNER, CORNER, 0],
	...[CORNER, CORNER, 0, 0, CORNER, 0]
];

// h is short, and the dot at the ear point covers a smaller corner
const H_CORNER = 0.32;
const UNIT_CORNER_AT_START = [
	...[H_CORNER - 1, 0, 0, H_CORNER - 1, H_CORNER, 0],
	...[H_CORNER - 1, H_CORNER, 0, -1, H_CORNER, 0]
];

const unitParts = (parts: number) => [
	...UNIT_SEGMENT,
	...Array.from({ length: parts - 1 }, (_, i) => {
		const x = (2 * (i + 1)) / parts - 1;
		return [x, -PAPER_TICK, 0, x, PAPER_TICK, 0];
	}).flat()
];

function onSegment(object: Object3D, [a, b]: readonly [ScreenPoint, ScreenPoint]) {
	object.position.set((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, 0);
	object.rotation.z = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
	object.scale.setScalar(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
}

// turns the corner mark of a line to the side of this point
function facePoint(object: Object3D, [a, b]: readonly [ScreenPoint, ScreenPoint], to: ScreenPoint) {
	const side = (b[0] - a[0]) * (to[1] - a[1]) - (b[1] - a[1]) * (to[0] - a[0]);
	if (side > 0) object.scale.y *= -1;
}

const pairsOf = (points: readonly Vec3[]) =>
	points.slice(1).flatMap((p, i) => [...points[i]!, ...p]);

const rad = (degrees: number) => (degrees * Math.PI) / 180;

const wholeStage = (size: StageSize): Frame => ({ left: 0, top: 0, ...size });

// shows the drawing this many pixels to the right and down, through a window on the Stage that can be larger than it
function slide(
	camera: OrthographicCamera | PerspectiveCamera,
	size: StageSize,
	[right, down]: ScreenPoint,
	{ left, top, width, height } = wholeStage(size)
) {
	camera.setViewOffset(size.width, size.height, left - right, top - down, width, height);
}

// how far from the middle of the ball the form reaches: the head with its lines, or down to the cut of the torso
const REACH = { head: 3, figure: 5 };

// Tests its depth as if it were this much nearer to the camera, without moving it on the page.
function showThrough(material: Material, deep: number) {
	material.onBeforeCompile = (shader) => {
		const end = shader.vertexShader.lastIndexOf('}');
		const nearer = `
	vec2 nearer = vec2( gl_Position.z, gl_Position.w ) + ${deep.toFixed(4)} * vec2( projectionMatrix[ 2 ][ 2 ], projectionMatrix[ 2 ][ 3 ] );
	gl_Position.z = nearer.x / nearer.y * gl_Position.w;
`;
		shader.vertexShader =
			shader.vertexShader.slice(0, end) + nearer + shader.vertexShader.slice(end);
	};
	material.customProgramCacheKey = () => `nearer ${deep}`;
}

export function makeCamera(
	camera: Camera,
	size: StageSize,
	zoom: number,
	by: ScreenPoint,
	reach = REACH.head,
	window = wholeStage(size)
) {
	if (camera.kind === 'orthographic') {
		const scale = flatScale(size, zoom);
		const [x, y] = [size.width / 2 / scale, size.height / 2 / scale];
		const flat = new OrthographicCamera(-x, x, y, -y, 0.1, 20);
		flat.position.set(0, 0, 10);
		slide(flat, size, by, window);
		return flat;
	}
	const distance = eyeDistance(camera.fov, size);
	const lens = new PerspectiveCamera(
		camera.fov,
		size.width / size.height,
		Math.max(0.01, distance - reach),
		distance + reach
	);
	lens.position.set(0, 0, distance);
	lens.zoom = zoom * ROOM;
	slide(lens, size, by, window);
	return lens;
}

function geometryOf({
	positions,
	normals,
	index,
	outlined,
	added
}: Built & { outlined?: number; added?: Uint8Array }) {
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(positions, 3));
	geometry.setAttribute('normal', new BufferAttribute(normals, 3));
	if (added) geometry.setAttribute('color', new BufferAttribute(added, 4, true));
	geometry.setIndex(new BufferAttribute(index, 1));
	// how much of the index the outline goes round
	geometry.userData.outlined = outlined ?? index.length;
	return geometry;
}

// The neck and the torso. Their worker starts when they are first shown, and the head never waits for it.
function createNeck(material: MeshLambertMaterial, shadeColour: string, onShown: () => void) {
	// a neck comes with a torso when the last one of its form is not for its width: otherwise that one moves with the pit
	type Torso = { geometry: BufferGeometry; width: number; rough: boolean; level: number };
	type Made = {
		geometry: BufferGeometry;
		follows: Straightened;
		lines: SolvedLines;
		shape: Shape;
		form: string;
		rough: boolean;
		// the pose that it is bent to now
		bentTo: Bend;
		pitLevel: number;
		torso?: Torso;
	};
	const group = new Group();
	// the neck and the torso are built in the frame of the body
	group.matrixAutoUpdate = false;
	let shown = false;
	let bend = LINED_UP;
	const [neck, torso] = [new Mesh(new BufferGeometry(), material), new Mesh(undefined, material)];
	// the shade over what this form adds to the one before it, on the same places
	const shade = new MeshBasicMaterial({
		color: shadeColour,
		vertexColors: true,
		transparent: true,
		opacity: 0,
		depthWrite: false
	});
	const shades = [neck, torso].map(({ geometry }) => new Mesh(geometry, shade));
	const shading = new Group().add(...shades);
	group.add(neck, torso, shading);
	function placeShades() {
		for (const [i, part] of [neck, torso].entries()) {
			shades[i]!.geometry = part.geometry;
			shades[i]!.frustumCulled = part.frustumCulled;
			shades[i]!.visible = part.visible && shade.opacity > 0 && part.geometry.hasAttribute('color');
		}
	}
	// a bend moves its places out of the ball that three.js worked out for it
	neck.frustumCulled = false;
	let worker: Worker | undefined;
	let start = 0;
	let onStage: Made | undefined;
	const torsos = new Map<string, Torso>();
	// what the learner needs now; the worker may get a rough one first
	let asked: (Order & { form: NeckForm }) | undefined;
	let ordered: NeckOrder;
	let orderedFor: Torso | undefined;
	const queue = formQueue<Made>(
		(order) => {
			start = performance.now();
			worker ??= startWorker();
			const to = worker;
			// the queue starts the next build before the finished neck and its torso are on the Stage
			queueMicrotask(() => {
				const last = torsos.get(order.form);
				const fits = last?.width === order.shape.neckWidth && (order.rough || !last.rough);
				orderedFor = fits ? last : undefined;
				ordered = {
					...order,
					form: order.form as NeckForm,
					withTorso: !fits && order.form !== 'tube'
				};
				to.postMessage(ordered);
			});
		},
		(made) => made !== onStage && made.geometry.dispose()
	);

	function startWorker() {
		const started = new Worker(new URL('./neck.worker.ts', import.meta.url), { type: 'module' });
		started.onerror = (event) => {
			console.error(`neck: ${event.message}`);
			// nothing comes for this order, so nobody waits for it; a newer one still does
			if (asked && asked.form === ordered.form && orderKey(asked) === orderKey(ordered))
				asked = undefined;
			queue.failed();
			onShown();
		};
		started.onmessage = ({ data }: MessageEvent<BuiltNeck>) => {
			const from = start;
			const { shape, rough } = ordered;
			const made: Made = {
				// a copy, because the bend starts from the neck as it was built
				geometry: geometryOf({
					...data.neck,
					positions: data.neck.positions.slice(),
					normals: data.neck.normals.slice()
				}),
				form: ordered.form,
				rough,
				follows: data.follows,
				lines: data.lines,
				shape,
				bentTo: data.follows.from,
				pitLevel: data.pitLevel,
				torso: data.torso
					? { geometry: geometryOf(data.torso), width: shape.neckWidth, rough, level: 0 }
					: orderedFor
			};
			const order = queue.built(made);
			performance.measure(`neck ${rough ? 'rough' : 'full'}`, { start: from });
			if (data.torso) performance.measure('torso', { start: from });
			// behind a slider an older shape will do, but not as the first neck on the Stage
			if (order && asked && (shown || shapeKey(order.shape) === shapeKey(asked.shape))) {
				show(made);
				// a rough neck may have come first
				queue.want(asked);
			} else {
				if (order) queue.notTaken();
				if (!queue.keeps(made)) made.geometry.dispose();
			}
		};
		return started;
	}

	function follow() {
		if (!onStage) return;
		if (sameBend(onStage.bentTo, bend)) return;
		const start = performance.now();
		const { position, normal } = onStage.geometry.attributes as Record<string, BufferAttribute>;
		rebent(onStage.follows, bend, {
			positions: position!.array as Float32Array,
			normals: normal!.array as Float32Array
		});
		position!.needsUpdate = normal!.needsUpdate = true;
		onStage.bentTo = bend;
		performance.measure('neck bend', { start });
	}

	function show(made: Made) {
		if (onStage && onStage !== made && !queue.keeps(onStage)) onStage.geometry.dispose();
		onStage = made;
		neck.geometry = made.geometry;
		torso.visible = !!made.torso;
		if (made.torso) {
			if (torso.geometry !== made.torso.geometry) {
				torso.geometry.dispose();
				torso.geometry = made.torso.geometry;
			}
			torsos.set(made.form, made.torso);
			if (made.torso.level !== made.pitLevel) {
				torso.geometry.translate(0, made.pitLevel - made.torso.level, 0);
				made.torso.level = made.pitLevel;
			}
		}
		placeShades();
		shown = true;
		onShown();
	}

	return {
		group,
		shading,
		get geometries() {
			return torso.visible ? [neck.geometry, torso.geometry] : [neck.geometry];
		},
		get shown() {
			return shown;
		},
		get form() {
			return asked?.form;
		},
		// the one that was asked for is on the Stage, or none was; where a rough one will do, so does an older one
		get done() {
			if (!asked) return true;
			if (!shown || !onStage || onStage.form !== asked.form) return false;
			const built = { shape: onStage.shape, bend: onStage.follows.from };
			return asked.rough || (!onStage.rough && orderKey(built) === orderKey(asked));
		},
		wear(skin: MeshLambertMaterial) {
			neck.material = torso.material = skin;
		},
		shade(part: number, strength: number) {
			shade.opacity = BAND.tone * part * strength;
			placeShades();
		},
		// the lines on the neck on the Stage, for a view of the same head; the shape of a view has no neck width
		keepLines(shape: Shape) {
			if (!onStage) return;
			const { shape: built, follows, lines } = onStage;
			if (shapeKey(headOnly(faceOnly(shape))) !== shapeKey(headOnly(built))) return;
			keepSolved(headOf(shape), neckPoseOf(built, follows.from), lines);
		},
		// the pose that the neck on the Stage was built for
		get builtFor() {
			return shown ? onStage?.follows.from : undefined;
		},
		want(form: NeckForm, shape: Shape, to: Bend, rough: boolean) {
			bend = to;
			bodyMatrix(group.matrix, bend);
			asked = { form, shape: faceOnly(shape), bend, rough };
			const made = queue.want({ ...asked, rough: rough || !shown });
			if (made) show(made);
		},
		// bends the neck on the Stage to the pose of this moment
		follow,
		hide() {
			queue.forget();
			asked = undefined;
			shown = false;
		},
		dispose() {
			worker?.terminate();
			queue.clear();
			for (const part of [neck, torso]) part.geometry.dispose();
			shade.dispose();
		}
	};
}

// The hair, the brow hairs and the lashes of the Finished look. Their worker starts when the look is first shown.
function createHair(token: (name: string) => string, onShown: () => void) {
	type Made = { order: HairOrder; geometries: BufferGeometry[] };
	const group = new Group();
	group.visible = false;
	const hair = strandMaterial(token('--hair-brown'), 1);
	const brows = strandMaterial(token('--hair-brown'), 1);
	const lashes = strandMaterial(token('--hair-lash'), 0);
	const meshesOf = (...materials: MeshLambertMaterial[]) =>
		materials.map((material) => {
			const mesh = new Mesh(new BufferGeometry(), material);
			mesh.visible = false;
			mesh.frustumCulled = false;
			group.add(mesh);
			return mesh;
		});
	let worker: Worker | undefined;

	const same = (a?: HairOrder, b?: HairOrder) =>
		!!a && !!b && a.form === b.form && orderKey(a) === orderKey(b);

	// what one order of the worker puts on the Stage
	function part(name: string, meshes: Mesh[]) {
		let start = 0;
		let running: HairOrder | undefined;
		let asked: HairOrder | undefined;
		let onStage: Made | undefined;
		const dispose = ({ geometries }: Made) => geometries.forEach((each) => each.dispose());
		const queue = formQueue<Made>(
			(order) => {
				start = performance.now();
				running = order as HairOrder;
				worker ??= startWorker();
				worker.postMessage(order);
			},
			(made) => made !== onStage && dispose(made)
		);
		function show(made: Made) {
			const old = onStage;
			onStage = made;
			if (old && old !== made && !queue.keeps(old)) dispose(old);
			for (const [i, mesh] of meshes.entries()) {
				mesh.geometry = made.geometries[i]!;
				mesh.visible = true;
			}
		}
		return {
			want(order: HairOrder) {
				asked = order;
				const made = queue.want(order);
				if (made) show(made);
			},
			built(parts: readonly HairMesh[]) {
				// the queue may start the next build right away
				const [from, order] = [start, running!];
				const geometries = parts.map((made) => {
					const geometry = geometryOf(made);
					geometry.setAttribute('strand', new BufferAttribute(made.strand, 3));
					geometry.setAttribute('along', new BufferAttribute(made.along, 3));
					return geometry;
				});
				const made: Made = { order, geometries };
				const news = queue.built(made);
				performance.measure(name, { start: from });
				if (news) show(made);
				else if (!queue.keeps(made)) dispose(made);
			},
			failed() {
				// nothing comes for this order, so nobody waits for it; a newer one still does
				if (same(asked, running)) asked = undefined;
				queue.failed();
			},
			hide() {
				asked = undefined;
				queue.forget();
				for (const mesh of meshes) mesh.visible = false;
			},
			get shown() {
				return meshes[0]!.visible ? onStage?.order.form : undefined;
			},
			// it is the one that was asked for, or none was
			get done() {
				return !asked || (!!this.shown && same(asked, onStage?.order));
			},
			dispose() {
				queue.clear();
				if (onStage) dispose(onStage);
			}
		};
	}
	const scalp = part('hair', meshesOf(hair.material));
	const face = part('brow hairs and lashes', meshesOf(brows.material, lashes.material));

	function startWorker() {
		const started = new Worker(new URL('./hair.worker.ts', import.meta.url), { type: 'module' });
		started.onerror = (event) => {
			console.error(`hair: ${event.message}`);
			for (const each of [scalp, face]) each.failed();
			onShown();
		};
		started.onmessage = ({ data }: MessageEvent<BuiltHair>) => {
			const made = data.form === 'face' ? face : scalp;
			if (data.parts) made.built(data.parts);
			else {
				console.error(`hair: ${data.error}`);
				made.failed();
			}
			shine();
			onShown();
		};
		return started;
	}

	// curls scatter the light
	const shine = () => (hair.shine.value = scalp.shown === 'curls' ? 0.3 : 1);

	return {
		group,
		// with the neck on, hair has the bend of the head against the body
		want(style: Hairstyle, shape: Shape, bend?: Bend) {
			face.want({ form: 'face', shape: browsAndEyesOnly(shape), rough: false });
			if (style === 'none') scalp.hide();
			else {
				const followed = bend ? hairOnNeck(shape) : hairOnly(shape);
				scalp.want({ form: style, shape: followed, bend, rough: false });
			}
			shine();
		},
		hide() {
			for (const each of [scalp, face]) each.hide();
		},
		colour(colour: string) {
			for (const { material } of [hair, brows]) material.color.set(colour);
		},
		// there is hair on the scalp
		get onScalp() {
			return !!scalp.shown;
		},
		get done() {
			return scalp.done && face.done;
		},
		dispose() {
			worker?.terminate();
			for (const each of [scalp, face]) each.dispose();
			for (const { material } of [hair, brows, lashes]) material.dispose();
		}
	};
}

type Strokes = readonly (readonly [number[], Show])[];

export type Stage3D = ReturnType<typeof createStage>;

export function createStage(
	canvas: HTMLCanvasElement,
	labels: HTMLElement,
	onReady: () => void,
	onDrawing: (drawing: boolean) => void,
	// a form of another shape is ready: draw the lines of that shape with it
	onShape: (shape: Shape) => void,
	onNeck: (shown: boolean) => void,
	onHair: (shown: boolean) => void
) {
	// the colours read while lines are made: a drag makes many lines in the same few colours
	let colours: Map<string, string> | undefined;
	const token = (name: string) => {
		const colour = colours?.get(name) ?? getComputedStyle(canvas).getPropertyValue(name).trim();
		colours?.set(name, colour);
		return colour;
	};
	const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	const scene = new Scene();
	const head = new Group();
	const lines = new Group();
	const near = new Group();
	const beside = new Group();
	const paper = new Scene();
	const flat = new OrthographicCamera(0, 1, 0, -1, -1, 1);
	renderer.autoClear = false;
	const light = new DirectionalLight(undefined, 2.2);
	light.position.set(-1, 2, 3);
	const { veil, ...figure } = figureVeil();
	scene.add(new AmbientLight(undefined, 1.4), light, head, veil);

	const solid = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
	// of the head, the neck and the torso without the Finished look
	const plain = new MeshLambertMaterial({ ...solid, color: token('--canvas-form') });
	const form = new Mesh(new BufferGeometry(), plain);
	// the skin of the head with the Finished look, made when it is first switched on
	let painted: ReturnType<typeof paintedSkin> | undefined;
	let look: Look | undefined;
	// the look on the form now: it waits for the form of this view, because an earlier one has no mouth or eyes
	let worn: Look | undefined;
	// what the materials were last set for
	let setFor: { look: Look; scalp: boolean } | undefined;
	const hair = createHair(token, () => {
		tellHair();
		render();
	});
	// the head whose form is on the Stage; while a shape is being built it is the one before
	let formHead: Head | undefined;
	// a new neck waits for the next frame, and a drag that draws before that takes it along
	let neckFrame = 0;
	const neck = createNeck(plain, token('--line-neck'), () => {
		if (drawn) neck.keepLines(drawn.values as Shape);
		neckFrame ||= requestAnimationFrame(() => {
			if (takeNeck()) render();
		});
	});
	// whether a new neck was waiting
	function takeNeck() {
		cancelAnimationFrame(neckFrame);
		const news = neckFrame > 0 && neck.shown;
		neckFrame = 0;
		if (news) followNeck();
		tellNeck();
		return news;
	}
	const tellNeck = () => onNeck(!!neckWanted && neck.done);
	head.add(form, hair.group, neck.group, lines, near, beside);
	const homeOf = (line?: Pick<LineBase, 'facing' | 'beside'>) =>
		line?.facing ? near : line?.beside ? beside : lines;

	const worker = new Worker(new URL('./mesh.worker.ts', import.meta.url), { type: 'module' });
	let buildStart = 0;
	const queue = formQueue<BufferGeometry>(
		(order) => {
			buildStart = performance.now();
			worker.postMessage(order);
		},
		(geometry) => geometry !== form.geometry && geometry.dispose()
	);
	worker.onerror = (event) => {
		console.error(`mesher: ${event.message}`);
		queue.failed();
	};
	worker.onmessage = ({ data }: MessageEvent<Built>) => {
		// the queue may start the next build right away
		const start = buildStart;
		const geometry = geometryOf(data);
		const order = queue.built(geometry);
		performance.measure(`${order?.rough ? 'rough' : 'mesh'} ${order?.form ?? 'not shown'}`, {
			start
		});
		if (order) present({ ...order, geometry }, start);
		else if (!queue.keeps(geometry)) geometry.dispose();
	};

	type Made = { form: string; shape: Shape; geometry: BufferGeometry };
	// the learner's shape, once the Rail has set one
	let wished: { shape: Shape; rough: boolean } | undefined;
	let neckWanted: NeckForm | undefined;
	let bend = LINED_UP;
	let next: Made | undefined;
	let shown = '';
	// when this build and the lines for it began, until both are on the Stage
	let reshaping: { build?: number; lines: number } | undefined;
	let ready = false;
	let size = { width: 1, height: 1 };
	let last: Parameters<typeof draw> | undefined;
	let drawn: View | undefined;
	const marks: {
		el: HTMLElement;
		revealed: boolean;
		home: Object3D;
		inside: boolean;
		at: Vector3;
		normal: Vector3;
		// the label sits on the side the face points to
		ahead?: boolean;
		behind?: boolean;
		nearOnly?: boolean;
		outward?: Vec3;
		// while one of these strokes is on the Stage, the label moves in from the sides and the bottom
		// when it does not fit there; with none on the Stage it is hidden
		keepWith?: { strokes: Strokes; holder: Object3D };
		// the name of a tick beside the head, which stands above its tick
		onTick?: boolean;
		translate?: string;
	}[] = [];
	let places: Place[] = [];
	let outline:
		| {
				made: LineSegments2;
				revealed: number;
				placedFor?: string;
				forms?: readonly BufferGeometry[];
		  }
		| undefined;
	// far: drawn only while it is on the side away from the learner
	const turning: { object: Object3D; turn: (pose: Pose, camera: Camera) => void }[] = [];
	const sided: { object: Object3D; at: Vec3; outward?: Vec3; far?: boolean }[] = [];
	const pupils: { id: keyof ReturnType<typeof pupilsAt>; dot: Object3D }[] = [];
	const tags: HTMLElement[] = [];
	const weighs: { id: string; weigh: (weight: Weight) => void }[] = [];
	let highlight: Highlight | undefined;
	const dashes = new LineSegments2(
		new LineSegmentsGeometry(),
		new LineMaterial({
			color: token('--line-perspective'),
			linewidth: DASH.width,
			dashed: true,
			dashSize: DASH.on,
			gapSize: DASH.off,
			depthTest: false
		})
	);
	const vanishing = new Mesh(
		new CircleGeometry(DOT.normal, 16),
		new MeshBasicMaterial({ color: token('--line-perspective'), depthTest: false })
	);
	const overlay = new Scene().add(dashes, vanishing);
	const vanishingTag = document.createElement('span');
	vanishingTag.textContent = 'vanishing point';
	vanishingTag.className = 'small';
	vanishingTag.hidden = true;
	labels.append(vanishingTag);
	const reveals = new Map<string, ((t: number) => void)[]>();
	let playing:
		| {
				items: { reveals: ((t: number) => void)[]; from: number; slots: number }[];
				slots: number;
				fade: boolean;
				start?: number;
				elapsed: number;
		  }
		| undefined;
	let frame = 0;

	function addReveal(id: string, reveal: (t: number) => void) {
		let done = 1;
		const list = reveals.get(id) ?? [];
		reveals.set(id, list);
		list.push((t) => {
			if (t === done) return;
			done = t;
			reveal(t);
		});
	}

	// off while a page is drawn: there a kept line is bold and leaves the others as they are
	let dims = true;
	const weightOf = (id: string): Weight => {
		if (highlight?.lit.includes(id)) return 'lit';
		return highlight && dims ? 'dim' : undefined;
	};

	function addWeigh(id: string, weigh: (weight: Weight) => void) {
		weighs.push({ id, weigh });
		weigh(weightOf(id));
	}

	function setSeeThrough(material: MeshBasicMaterial, opacity: number, always: boolean) {
		const transparent = always || opacity < 1;
		if (material.transparent !== transparent) material.needsUpdate = true;
		material.transparent = transparent;
		material.opacity = opacity;
	}

	// how much of the figure is there while it fades in, and how strong the learner wants it
	let [faded, strength] = [1, 1];
	function fade(t: number) {
		faded = t;
		paintFigure(strength);
	}

	function paintFigure(wanted: number) {
		// a figure that is see-through also fades in as one surface
		const plainOpacity = wanted < 1 ? 1 : faded;
		figure.set(wanted < 1 ? wanted * faded : 1);
		if (plain.transparent !== plainOpacity < 1) plain.needsUpdate = true;
		plain.transparent = plainOpacity < 1;
		plain.opacity = plainOpacity;
	}

	function setStrength(next: number) {
		if (next === strength) return;
		strength = next;
		paintFigure(strength);
		render();
	}

	function stop() {
		cancelAnimationFrame(frame);
		if (!playing) return;
		playing = undefined;
		fade(1);
		onDrawing(false);
	}

	const moves = (id: string) => !!drawn?.moved.some(({ standard }) => standard.points.includes(id));
	const slides = (id: string) => !!drawn?.lines.find((line) => line.id === id)?.slide;

	function slotsOf(ids: readonly string[]) {
		if (ids.some(isCarry)) return CARRY.slots;
		if (ids.some(slides)) return SLIDE_SLOTS;
		return ids.some(moves) ? MOVED.slots : 1;
	}

	function play() {
		stop();
		followNeck();
		if (!drawn) return;
		let total = 0;
		const items = drawn.drawIn.map((item) => {
			const ids = [item].flat();
			const slots = slotsOf(ids);
			total += slots;
			return { reveals: ids.flatMap((id) => reveals.get(id) ?? []), from: total - slots, slots };
		});
		playing = { items, slots: total, fade: drawn.fadeIn, elapsed: 0 };
		revealPlayed();
		onDrawing(true);
		frame = requestAnimationFrame(tick);
	}

	function revealPlayed() {
		if (!playing) return;
		const { items, elapsed } = playing;
		const clamp = (t: number) => Math.min(1, Math.max(0, t));
		for (const item of items)
			for (const reveal of item.reveals)
				reveal(clamp((elapsed / DRAW_MS - item.from) / item.slots));
		if (playing.fade) fade(clamp(elapsed / FADE_MS));
	}

	function tick(now: number) {
		if (!playing) return;
		if (inStep()) {
			playing.start ??= now;
			const elapsed = (playing.elapsed = now - playing.start);
			revealPlayed();
			if (elapsed >= Math.max(playing.slots * DRAW_MS, playing.fade ? FADE_MS : 0)) {
				stop();
				followNeck();
				return render();
			}
		}
		render();
		frame = requestAnimationFrame(tick);
	}

	function markReady() {
		if (ready) return;
		ready = true;
		performance.measure('stage first frame');
		onReady();
	}

	const keyOf = (name: string, shape: Shape) => `${name} ${shapeKey(shape)}`;
	const drawnShape = () => drawn!.values as Shape;
	// the lines are those of the form on the Stage
	const inStep = () => !!drawn && shown === keyOf(drawn.form, drawnShape());

	function placeForm() {
		if (!next || !drawn || keyOf(next.form, next.shape) !== keyOf(drawn.form, drawnShape())) return;
		const old = form.geometry;
		form.geometry = next.geometry;
		form.visible = true;
		shown = keyOf(next.form, next.shape);
		formHead = headIn(drawn);
		next = undefined;
		if (old !== form.geometry && !queue.keeps(old)) old.dispose();
	}

	function present(made: Made, start?: number) {
		if (next && next.geometry !== made.geometry && !queue.keeps(next.geometry))
			next.geometry.dispose();
		next = made;
		const reshaped = shapeKey(made.shape) !== shapeKey(drawnShape());
		if (reshaped) {
			reshaping = { build: start, lines: performance.now() };
			return onShape(made.shape);
		}
		placeForm();
		render();
		markReady();
	}

	function askForm() {
		if (!drawn) return;
		const name = drawn.form;
		const rough = wished?.rough ?? false;
		const shape = wished ? headOnly(wished.shape) : drawnShape();
		if (name === 'none') {
			queue.forget();
			form.visible = false;
			shown = keyOf(name, drawnShape());
			if (shapeKey(shape) !== shapeKey(drawnShape())) return onShape(shape);
			render();
			return markReady();
		}
		const geometry = queue.want({ form: name, shape, rough });
		if (geometry && (geometry !== form.geometry || !inStep()))
			present({ form: name, shape, geometry });
	}

	// Three.js drops a shader program with its last material and compiles it again for the next one, so
	// removed lines go only after the new ones are drawn
	const gone: Object3D[] = [];
	function disposeGone() {
		for (const child of gone.splice(0)) {
			// it is on the Stage again
			if (child.parent) continue;
			child.traverse((part) => {
				const mesh = part as Mesh;
				mesh.geometry?.dispose();
				(mesh.material as MeshBasicMaterial | undefined)?.dispose();
			});
		}
	}

	// While a drag moves a line, its strokes are drawn again with the same material and buffers: to make those is
	// slower than all the rest of the line.
	const spare = new Map<string, Mesh[]>();
	const reused = <Made extends Mesh>(key: string, make: () => Made): Made => {
		const made = (spare.get(key)?.shift() as Made | undefined) ?? make();
		made.removeFromParent();
		made.userData.reuse = key;
		return made;
	};

	const homes = [lines, near, beside, paper];

	// what was added since the last call belongs to this line or point
	function own(id: string) {
		for (const child of homes.flatMap((home) => home.children)) child.userData.of ??= id;
	}

	function removeOf(ids: ReadonlySet<string>) {
		for (const child of homes.flatMap((home) => home.children)) {
			if (!ids.has(child.userData.of as string)) continue;
			child.removeFromParent();
			gone.push(child);
			child.traverse((part) => {
				const key = part.userData.reuse as string | undefined;
				if (key) spare.set(key, [...(spare.get(key) ?? []), part as Mesh]);
			});
		}
		for (const id of ids) reveals.delete(id);
		const keep = <Item>(list: Item[], idOf: (item: Item) => string | undefined) =>
			list.splice(0, list.length, ...list.filter((item) => !ids.has(idOf(item) ?? '')));
		for (const { el } of marks) if (ids.has(el.dataset.mark!)) el.remove();
		keep(marks, ({ el }) => el.dataset.mark);
		keep(weighs, ({ id }) => id);
		keep(sided, ({ object }) => object.userData.of as string);
		keep(turning, ({ object }) => object.userData.of as string);
	}

	// Another pose or another width of the neck makes only its own lines and points again: which ones, when all else is the same.
	function onlyMoved(before: View | undefined, view: View) {
		if (!before || playing || before.values !== view.values) return undefined;
		const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
		const idsOf = (list: readonly { id: string }[]) => list.map(({ id }) => id);
		const sheetOf = ({ show, form, chords, nearOnly, moved, ...rest }: View) => [
			// a mark is drawn again with its points, so its name is enough
			[show, form, chords, nearOnly, moved.map(({ standard }) => standard.id)],
			[rest.lines, rest.points, rest.hiddenReferences].map(idsOf)
		];
		if (!same(sheetOf(before), sheetOf(view))) return undefined;
		const again = (kind: 'lines' | 'points') =>
			(view[kind] as readonly { id: string }[]).filter((each, i) => each !== before[kind][i]);
		const ids = new Set(idsOf([...again('lines'), ...again('points')]));
		return view.lines.some(({ id, kind }) => kind === 'paper' && ids.has(id)) ? undefined : ids;
	}

	function clearLines() {
		stop();
		reveals.clear();
		weighs.length = 0;
		for (const child of homes.flatMap((home) => home.children)) {
			child.removeFromParent();
			gone.push(child);
		}
		for (const { el } of marks.splice(0)) el.remove();
		for (const tag of tags.splice(0)) tag.remove();
		places = [];
		outline = undefined;
		sided.length = 0;
		turning.length = 0;
		pupils.length = 0;
	}

	function setPairs(geometry: LineSegmentsGeometry, positions: number[]) {
		const buffer = (geometry.attributes.instanceStart as InterleavedBufferAttribute | undefined)
			?.data;
		if (buffer?.array.length !== positions.length) {
			// three.js counts the strokes of a geometry only once, until it is disposed of
			geometry.dispose();
			geometry.setPositions(positions);
			return;
		}
		buffer.array.set(positions);
		buffer.needsUpdate = true;
		geometry.computeBoundingBox();
		geometry.computeBoundingSphere();
	}

	type Pass = 'top' | 'hidden' | 'visible';
	const RENDER_ORDER: Record<Pass, number> = { hidden: 2, visible: 3, top: 4 };
	const segments = (
		id: string,
		positions: number[],
		color: string,
		show: Show,
		pass: Pass = 'top',
		{
			places,
			slot,
			keepsWeight,
			coveredBy
		}: {
			places?: readonly number[][];
			// which part of the time of its item it is drawn in, of three
			slot?: number;
			// a highlight does not make it bolder
			keepsWeight?: boolean;
			coveredBy?: number;
		} = {}
	) => {
		const hidden = pass === 'hidden';
		const key = [id, color, pass, coveredBy, positions.length].join(' ');
		const made = reused(key, () => {
			const material = new LineMaterial({
				color,
				side: DoubleSide,
				transparent: true,
				...(hidden && { depthFunc: GreaterDepth, depthWrite: false }),
				...(pass === 'top' && { depthTest: false, depthWrite: false })
			});
			if (coveredBy) showThrough(material, coveredBy);
			return new LineSegments2(new LineSegmentsGeometry(), material);
		});
		const { material } = made;
		setPairs(made.geometry, positions);
		made.visible = true;
		made.renderOrder = RENDER_ORDER[pass];
		addWeigh(id, (weight) => {
			const as = weight === 'lit' && !keepsWeight ? 'bold' : weight === 'dim' ? 'faint' : show;
			const opacity = weight === 'dim' ? DIM : OPACITY[as];
			const behind = weight === 'lit' ? LIT_HIDDEN : HIDDEN.opacity;
			material.linewidth = WIDTH[as] * (hidden ? HIDDEN.width : 1);
			material.opacity = opacity * (hidden ? behind : 1);
		});
		addReveal(id, (whole) => {
			const t = slot === undefined ? whole : Math.min(1, Math.max(0, whole * MOVED.slots - slot));
			made.visible = t > 0;
			if (t > 0) {
				const partly = places ? slid(places, t) : grow(positions, t);
				setPairs(made.geometry, t < 1 ? partly : positions);
			}
		});
		return made;
	};

	function addTag(id: string, text: string, translate: string) {
		const tag = document.createElement('span');
		tag.textContent = text;
		tag.className = 'small';
		tag.dataset.mark = id;
		tag.style.translate = translate;
		labels.append(tag);
		tags.push(tag);
		addWeigh(id, (weight) => (tag.style.opacity = weight === 'dim' ? `${DIM}` : ''));
		let revealed = true;
		addReveal(id, (t) => (revealed = t === 1));
		return (at: ScreenPoint | undefined, side = translate) => {
			tag.hidden = !revealed || !at;
			if (!at) return;
			tag.style.translate = side;
			tag.style.left = `${at[0]}px`;
			tag.style.top = `${at[1]}px`;
		};
	}

	function addCarry(line: Line, color: string, show: Show) {
		const bars = segments(line.id, UNIT_SEGMENT, color, show);
		const path = segments(line.id, UNIT_SEGMENT, color, HELPER[show]);
		Object.assign(path.material, { dashed: true, dashSize: DASH.on, gapSize: DASH.off });
		const holder = new Group().add(path, bars);
		// over the axes they are laid on
		bars.renderOrder = RENDER_ORDER.top + 1;
		paper.add(holder);
		const placeTags = Array.from({ length: TAGGED_BARS[line.id] ?? 2 }, () =>
			addTag(line.id, line.tag ?? '', '-50% -50%')
		);
		let done = 1;
		addReveal(line.id, (t) => (done = t));
		const part = (from: number, to: number) =>
			Math.min(1, Math.max(0, (done - from) / (to - from)));
		const set = (made: LineSegments2, positions: number[]) => {
			made.visible = positions.length > 0;
			if (!made.visible) return;
			made.geometry.dispose();
			made.geometry.setPositions(positions);
		};
		places.push((sheet) => {
			const way = paperPath(line.id, sheet);
			const marked = carryBars(line.id, sheet);
			holder.visible = !!way && !!marked;
			placeTags.forEach((place, i) => {
				const [a, b] = marked?.[i] ?? [];
				if (!a || !b) return place(undefined);
				const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
				// clear of the lines on the other side: a source is tagged on its outer side
				const away =
					line.id === 'carry-ball'
						? sheet.ball!.rule[0]
						: line.id === 'carry-h' && i === 0
							? sheet.circle.centre
							: sheet.h![0];
				const [nx, ny] = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
				const side = (away[0] - a[0]) * nx + (away[1] - a[1]) * ny > 0 ? -1 : 1;
				const off = i >= 2 ? CARRY.tag * Math.sign(ny || 1) : CARRY.tag * side;
				place([(a[0] + b[0]) / 2 + off * nx, (a[1] + b[1]) / 2 + off * ny]);
			});
			if (!way || !marked) return;
			const strokes = marked.flatMap(([a, b], i) => {
				const t = i === 0 ? part(0, CARRY.leave) : part(CARRY.land, 1);
				if (t === 0) return [];
				const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
				const [cx, cy] = [
					(-(b[1] - a[1]) / length) * CARRY.cap,
					((b[0] - a[0]) / length) * CARRY.cap
				];
				const end = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] as const;
				return [a, end].reduce(
					(all, [x, y]) => [...all, x - cx, -(y - cy), 0, x + cx, -(y + cy), 0],
					[a[0], -a[1], 0, end[0], -end[1], 0]
				);
			});
			set(bars, strokes);
			const travel = (points: readonly ScreenPoint[], t: number) =>
				grow(
					points.slice(1).flatMap(([x, y], i) => {
						const [fromX, fromY] = points[i]!;
						return [fromX, -fromY, 0, x, -y, 0];
					}),
					t
				);
			const back = line.id === 'carry-h' ? (sheet.carryBack ?? []) : [];
			const gone = [
				travel(way, part(CARRY.leave, CARRY.land)),
				travel(back, part((CARRY.leave + CARRY.land) / 2, CARRY.land))
			].filter((pairs) => pairs.length > 0);
			set(path, gone.flat());
			if (gone.length === 0) return;
			path.computeLineDistances();
			const wings = gone.flatMap((pairs) => {
				const [x0, y0, , x1, y1] = pairs.slice(-6) as [number, number, number, number, number];
				const heading = Math.atan2(y1 - y0, x1 - x0);
				return [2.6, -2.6].flatMap((turn) => [
					...[x1, y1, 0],
					x1 + CARRY.arrow * Math.cos(heading + turn),
					y1 + CARRY.arrow * Math.sin(heading + turn),
					0
				]);
			});
			set(bars, [...strokes, ...wings]);
		});
	}

	function addOutline({ id, colour }: Line, show: Show) {
		const material = new LineMaterial({ color: token(colour), transparent: true });
		const made = new LineSegments2(new LineSegmentsGeometry(), material);
		made.renderOrder = RENDER_ORDER.visible;
		lines.add(made);
		const own: NonNullable<typeof outline> = { made, revealed: 1 };
		outline = own;
		let strength = 1;
		const paint = () => (material.opacity = strength * own.revealed);
		addReveal(id, (t) => {
			own.revealed = t;
			paint();
		});
		addWeigh(id, (weight) => {
			material.linewidth = WIDTH[weight === 'lit' ? 'bold' : weight === 'dim' ? 'faint' : show];
			strength = weight === 'dim' ? DIM : OPACITY[show];
			paint();
		});
	}

	function placeOutline(...[pose, camera, size]: Seen) {
		if (!outline) return;
		const { made, revealed } = outline;
		made.visible = inStep() && !!form.geometry.attributes.position && revealed > 0;
		const placedFor = JSON.stringify([pose, camera, size, bend]);
		const forms = [form.geometry, ...(neck.group.visible ? neck.geometries : [])];
		const same =
			outline.placedFor === placedFor &&
			forms.length === outline.forms?.length &&
			forms.every((each, i) => each === outline!.forms![i]);
		if (!made.visible || same) return;
		Object.assign(outline, { placedFor, forms });
		made.geometry.dispose();
		const { toBody } = framesOf(bend);
		const pairs = forms.map(({ attributes: { position, normal }, index, userData }, i) => {
			const ofBody = i > 0;
			const pairs = contour(
				{
					positions: position!.array as Float32Array,
					normals: normal!.array as Float32Array,
					index: (index!.array as Uint32Array).subarray(0, userData.outlined as number)
				},
				pose,
				camera,
				size,
				ofBody ? toBody : undefined
			);
			if (ofBody) new BufferAttribute(pairs, 3).applyMatrix4(neck.group.matrix);
			return pairs;
		});
		const all = new Float32Array(pairs.reduce((sum, { length }) => sum + length, 0));
		let from = 0;
		for (const each of pairs) {
			all.set(each, from);
			from += each.length;
		}
		made.geometry = new LineSegmentsGeometry().setPositions(all);
	}

	function addPaper(line: Line, show: Show, shaped: Head) {
		const color = token(line.colour);
		const axis = END_DOTS[line.id];
		if (axis) {
			const dots = [0, 1].map(() => {
				const dot = new Mesh(
					new CircleGeometry(DOT[show], 16),
					new MeshBasicMaterial({ color, transparent: true, depthTest: false })
				);
				dot.renderOrder = RENDER_ORDER.top + 1;
				paper.add(dot);
				addWeigh(line.id, (weight) => (dot.material.opacity = weight === 'dim' ? DIM : 1));
				return dot;
			});
			addReveal(line.id, (t) => dots.forEach((dot) => dot.scale.setScalar(t)));
			places.push((_, seen) => {
				const ends = endDots(axis, ...seen);
				dots.forEach((dot, i) => {
					dot.visible = !!ends;
					if (ends) dot.position.set(ends[i]![0], -ends[i]![1], 0);
				});
			});
			return;
		}
		if (line.id === 'square-line') {
			const made = segments(line.id, UNIT_SQUARE, color, HELPER[show]);
			const holder = new Group().add(made);
			paper.add(holder);
			places.push(({ squareLine }, [pose]) => {
				holder.visible = !!squareLine;
				if (!squareLine) return;
				onSegment(made, squareLine);
				made.scale.y *= facingSide(pose);
			});
			return;
		}
		const ellipse = ellipsesOf(shaped)[line.id];
		if (ellipse) {
			const { text, translate } = AXIS_TAG[ellipse.which];
			const tagAt = TAG_AT[line.id]!;
			const square = line.id === 'slice-major';
			const made = segments(line.id, square ? UNIT_SQUARE : UNIT_SEGMENT, color, HELPER[show]);
			const holder = new Group().add(made);
			paper.add(holder);
			// a faint axis is only there for another line to lie on
			const placeTag = show === 'faint' ? () => {} : addTag(line.id, text, translate);
			places.push(({ circle }, seen) => {
				const ends = ellipseAxes(ellipse.axis, ...seen, ellipse.cut)?.[ellipse.which];
				holder.visible = !!ends;
				if (!ends) return placeTag(undefined);
				onSegment(made, ends);
				if (square) facePoint(made, ends, circle.centre);
				const [a, b] = ends;
				const along = tagAt === 'top' ? Number(b[1] < a[1]) : tagAt;
				const short = Math.hypot(b[0] - a[0], b[1] - a[1]) < MIN_TAGGED_PX;
				placeTag(
					short ? undefined : [a[0] + along * (b[0] - a[0]), a[1] + along * (b[1] - a[1])],
					// a tag at the end of its axis points away from it
					(tagAt === 1 && b[0] > a[0]) || (tagAt === 0 && a[0] > b[0]) ? RIGHT_ABOVE : translate
				);
			});
			return;
		}
		if (line.parts) {
			const strokes = [...unitParts(line.parts), ...(line.id === 'h' ? UNIT_CORNER_AT_START : [])];
			const made = segments(line.id, strokes, color, HELPER[show]);
			const holder = new Group().add(made);
			paper.add(holder);
			const placeTag = addTag(line.id, line.tag ?? '', LEFT_ABOVE);
			places.push((sheet) => {
				const [from, to] = paperPath(line.id, sheet) ?? [];
				holder.visible = !!from;
				placeTag(to);
				if (!from || !to) return;
				onSegment(made, [from, to]);
				facePoint(made, [from, to], sheet.circle.centre);
			});
			return;
		}
		if (isCarry(line.id)) return addCarry(line, color, show);
		const ball = ballsOf(shaped)[line.id];
		if (ball) {
			const made = segments(line.id, UNIT_RING, color, line.helper ? HELPER[show] : show);
			paper.add(made);
			places.push((_, seen) => {
				const { centre, radial, across, angle } = ballOutline(ball, ...seen);
				made.position.set(centre[0], -centre[1], 0);
				made.rotation.z = -angle;
				made.scale.set(radial, across, 1);
			});
			return;
		}
		const ring = line.id === 'circle';
		const made = segments(line.id, ring ? UNIT_RING : UNIT_SEGMENT, color, show);
		paper.add(made);
		places.push(({ circle, upright, level }) => {
			if (!ring) return onSegment(made, line.id === 'cross-upright' ? upright : level);
			made.position.set(circle.centre[0], -circle.centre[1], 0);
			made.scale.setScalar(circle.radius);
		});
	}

	const midpoint = ([a, b]: readonly Vec3[]) =>
		new Vector3(...a!).lerp(new Vector3(...b!), 0.5).toArray();

	function halfTicks([a, b]: readonly Vec3[], outward: Vec3, middle = outward): number[] {
		const along = new Vector3(...b!).sub(new Vector3(...a!));
		const across = along
			.clone()
			.cross(new Vector3(...outward))
			.normalize();
		if (across.lengthSq() === 0) across.set(0, 1, 0);
		across.multiplyScalar(TICK.half);
		const unit = along.clone().normalize();
		return [-1, 1].flatMap((half) =>
			[-1, 1].flatMap((k) => {
				const at = new Vector3(...middle)
					.addScaledVector(along, half / 4)
					.addScaledVector(unit, k * TICK.gap);
				return [...at.clone().sub(across).toArray(), ...at.clone().add(across).toArray()];
			})
		);
	}

	function partTicks({ points, parts = 1, ends, markSize = 1, beside, across }: Line): number[] {
		const [a, b] = points!;
		const tick = TICK.half * markSize;
		const upright = a![0] === b![0] && a![2] === b![2];
		return Array.from({ length: ends ? parts + 1 : parts - 1 }, (_, i) => {
			const at = new Vector3(...a!).lerp(new Vector3(...b!), (ends ? i : i + 1) / parts);
			if (across)
				return across.flatMap((way) => {
					const aside = new Vector3(...way).setLength(tick);
					return [...at.clone().sub(aside).toArray(), ...at.clone().add(aside).toArray()];
				});
			const [x, y, z] = at.toArray();
			return upright
				? // along the flat side, across the face in front of it and across the proportion line
					beside || Math.abs(a![0]) < SLICE_OUT
					? [x - tick, y, z, x + tick, y, z]
					: [x, y, z - tick, x, y, z + tick]
				: [x, y - tick, z, x, y + tick, z];
		}).flat();
	}

	function addMark(
		id: string,
		text: string,
		className: string,
		place: Pick<
			(typeof marks)[number],
			| 'home'
			| 'inside'
			| 'at'
			| 'normal'
			| 'ahead'
			| 'behind'
			| 'nearOnly'
			| 'outward'
			| 'keepWith'
			| 'onTick'
			| 'translate'
		>
	) {
		const el = document.createElement('span');
		el.textContent = text;
		el.className = className;
		el.dataset.mark = id;
		labels.append(el);
		el.style.translate = place.translate ?? '';
		const mark = { el, revealed: true, ...place };
		marks.push(mark);
		addReveal(id, (t) => (mark.revealed = t === 1));
		addWeigh(id, (weight) => (el.style.opacity = weight === 'dim' ? `${DIM}` : ''));
	}

	function addParallelMarks(member: Line, view: View) {
		const family = view.families.find(({ id }) => id === member.family);
		const reference = view.lines.find(({ id }) => id === family?.reference);
		if (!member.points || !reference?.points || reference === member) return;
		const first = view.lines.find(
			(line) =>
				line.markParallel &&
				line.family === member.family &&
				line !== reference &&
				view.show[line.id] !== 'faint'
		);
		const ends = ({ points }: { points: readonly Vec3[] }) =>
			[new Vector3(...points[0]!), new Vector3(...points.at(-1)!)] as const;
		const [from, to] = ends({ points: member.points });
		const [start, end] = ends({ points: reference.points });
		const unit = end.clone().sub(start).normalize();
		const across = from.clone().sub(start).cross(unit).setLength(ARROW.size);
		const arrows = [
			{
				at: from.lerp(to, member.parallelAt ?? ARROW.onMember),
				home: homeOf(member),
				behind: member.parallelBehind
			},
			// once, for all the lines that share it
			...(first === member
				? [{ at: start.lerp(end, ARROW.onReference), home: homeOf(reference), behind: undefined }]
				: [])
		];
		for (const { at, home, behind } of arrows) {
			const tail = at.clone().addScaledVector(unit, -ARROW.size);
			const sides = [tail.clone().add(across), tail.clone().sub(across)];
			const strokes = sides.flatMap((side) => [...side.toArray(), ...at.toArray()]);
			home.add(segments(member.id, strokes, token(member.colour), view.show[member.id]!));
			addMark(member.id, 'parallel', 'small', {
				home,
				inside: true,
				at,
				normal: unit,
				ahead: true,
				behind
			});
		}
	}

	function addBand(line: Line, home: Object3D) {
		// the points of a line on the skin are slow to work out, and a drag does not need them
		if (!line.band) return;
		const { points, band } = line;
		if (!points) return;
		const quadsOf = (points: readonly Vec3[], band: readonly Vec3[]) =>
			points.slice(1).flatMap((b, i) => {
				const [a, c, d] = [points[i]!, band[i]!, band[i + 1]!];
				return [...a, ...b, ...d, ...a, ...d, ...c];
			});
		const quads = quadsOf(points, band);
		const places = line.slide?.map((place) => quadsOf(place.points, place.band!));
		const geometry = new BufferGeometry();
		const corners = new BufferAttribute(new Float32Array(quads), 3);
		geometry.setAttribute('position', corners);
		const strip = new Mesh(
			geometry,
			new MeshBasicMaterial({
				color: token(line.colour),
				side: DoubleSide,
				transparent: true,
				depthWrite: false,
				// over the rounded edge that the mesher leaves here
				polygonOffset: true,
				polygonOffsetFactor: BAND.offset,
				polygonOffsetUnits: BAND.offset
			})
		);
		strip.renderOrder = 1;
		home.add(strip);
		let drawnPart = 1;
		let strength = 1;
		const paint = () =>
			(strip.material.opacity = (line.tone ? BAND.tone : BAND.opacity) * drawnPart * strength);
		addReveal(line.id, (t) => {
			drawnPart = places && t > 0 ? 1 : t;
			if (places) {
				corners.copyArray(t < 1 ? slid(places, t) : quads);
				corners.needsUpdate = true;
			}
			paint();
		});
		addWeigh(line.id, (weight) => {
			strength = weight === 'dim' ? DIM : 1;
			paint();
		});
		paint();
	}

	let tubesOut = 0;
	function addTube(
		{ id, colour, ring, coveredBy }: Extract<Line, { kind: 'tube' }>,
		points: readonly Vec3[]
	) {
		// the last place of a ring is its first one again
		const round = ring - 1;
		const corners = points.filter((_, i) => i % ring < round);
		const tube = reused([id, coveredBy, points.length].join(' '), () => {
			const faces = Array.from({ length: points.length / ring - 1 }, (_, i) =>
				Array.from({ length: round }, (_, k) => {
					const [a, b] = [i * round + k, i * round + ((k + 1) % round)];
					return [a, a + round, b, b, a + round, b + round];
				}).flat()
			).flat();
			const geometry = new BufferGeometry();
			geometry.setAttribute(
				'position',
				new BufferAttribute(new Float32Array(3 * corners.length), 3)
			);
			geometry.setIndex(faces);
			// it writes its depth, so the far half of a ring round it shows pale
			const material = new MeshLambertMaterial({
				color: new Color(token('--canvas-form')).lerp(new Color(token(colour)), TUBE.tint),
				side: DoubleSide,
				transparent: true
			});
			if (coveredBy) showThrough(material, coveredBy);
			return new Mesh(geometry, material);
		});
		const { geometry, material } = tube;
		const { position } = geometry.attributes as Record<string, BufferAttribute>;
		for (const [i, corner] of corners.entries()) position!.setXYZ(i, ...corner);
		position!.needsUpdate = true;
		geometry.computeVertexNormals();
		geometry.boundingSphere = null;
		geometry.setDrawRange(0, Infinity);
		tube.renderOrder = 1;
		lines.add(tube);
		// it grows along its middle, ring after ring
		const stretches = points.length / ring - 1;
		addReveal(id, (t) => geometry.setDrawRange(0, Math.round(t * stretches) * round * 6));
		addWeigh(id, (weight) => (material.opacity = TUBE.opacity * (weight === 'dim' ? DIM : 1)));
	}

	function addSpaceLine(points: readonly Vec3[], line: Line, show: Show) {
		const { id, colour } = line;
		const holder = new Group();
		homeOf(line).add(holder);
		// a pencil tone has no outline of its own, and its strips would show
		if (line.tone) return holder;
		const places = line.slide?.map((place) => pairsOf(place.points));
		// a tube stands out of the skin that covers it, and a line on that skin still lies over it
		const coveredBy =
			line.kind === 'paper'
				? undefined
				: Math.max(line.coveredBy ?? 0, line.onBody || line.coveredBy ? tubesOut : 0);
		for (const pass of ['hidden', 'visible'] as const)
			holder.add(segments(id, pairsOf(points), token(colour), show, pass, { places, coveredBy }));
		return holder;
	}

	function addRingAxis(ring: readonly Vec3[], line: Exclude<Line, { kind: 'paper' }>, show: Show) {
		const holder = addSpaceLine(
			[
				[0, 0, 0],
				[1, 0, 0]
			],
			line,
			show
		);
		const tagAt = new Vector3();
		if (line.tag)
			addMark(line.id, line.tag, 'small', {
				home: homeOf(line),
				inside: false,
				at: tagAt,
				// from behind, the body covers the ring
				normal: new Vector3(...line.outward!),
				translate: line.ringAxis === 'major' ? LEFT_ABOVE : RIGHT_BELOW
			});
		turning.push({
			object: holder,
			turn: (pose, camera) => {
				const [from, to] = ringAxis(ring, line.ringAxis!, pose, camera, size).map(
					(at) => new Vector3(...at)
				) as [Vector3, Vector3];
				// the long one is written over its upper end and the short one under its lower end
				const fromIsUpper = rotated(from.toArray(), pose)[1] > rotated(to.toArray(), pose)[1];
				tagAt.copy(fromIsUpper === (line.ringAxis === 'major') ? from : to);
				const way = to.sub(from);
				const long = way.length();
				holder.position.copy(from);
				holder.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), way.divideScalar(long));
				holder.scale.setScalar(long);
			}
		});
	}

	function addLineTag(line: Line, nearOnly: boolean) {
		if (!line.tag || !line.points) return;
		addMark(line.id, line.tag, 'small', {
			home: homeOf(line),
			inside: true,
			at: new Vector3(...line.points[0]!).lerp(
				new Vector3(...line.points.at(-1)!),
				line.tagAt ?? 0.5
			),
			normal: new Vector3(),
			nearOnly,
			outward: line.outward,
			// a level bar has the names of points at its ends
			translate: line.tagLeft
				? LEFT_ABOVE
				: line.tagBelow || (line.facing && line.family === 'left-right')
					? CENTRED_BELOW
					: ''
		});
	}

	function addStrokes(home: Object3D, id: string, strokes: Strokes, pass?: Pass) {
		const ink = token('--line-ink');
		for (const [slot, [positions, show]] of strokes.entries())
			home.add(segments(id, positions, ink, show, pass, { slot, keepsWeight: show === 'faint' }));
	}

	const levelTick = ({ at: [x, , z], tickFrom }: Point, y: number, end: number) => [
		tickFrom ?? x + LEVEL_TICK[0]!,
		y,
		z,
		end,
		y,
		z
	];

	function addMovedTick(point: Point, { standard, real, tag }: MovedMark, view: View) {
		const [x, y, z] = real;
		const from = standard.at[1];
		const home = homeOf(view.lines.find((line) => line.id === point.tickOn));
		const end = x + MOVED_ON_RULER.end;
		const bar = x + MOVED_ON_RULER.bar;
		const strokes: Strokes = [
			[levelTick(point, from, end), 'faint'],
			[[bar, from, z, bar, y, z], 'normal'],
			[levelTick(point, y, end), 'bold']
		];
		addStrokes(home, point.id, strokes);
		const below = point.labelAt === 'below';
		addMark(point.id, tag, 'ui-strong', {
			home,
			inside: true,
			// under both ticks, or beside the bold one
			at: below ? new Vector3(x + LEVEL_TICK[0]!, Math.min(y, from), z) : new Vector3(end, y, z),
			normal: new Vector3(),
			keepWith: { strokes, holder: home },
			translate: below ? CENTRED_BELOW : ''
		});
	}

	function inBodyFrame(object: Object3D) {
		const holder = new Group().add(object);
		holder.matrixAutoUpdate = false;
		bodyMatrix(holder.matrix, bend);
		return holder;
	}

	function addMoved(mark: MovedMark, view: View) {
		const { standard, real, bars, tag } = mark;
		const tick = (at: Vec3, [from, to]: readonly [Vec3, Vec3]) => {
			const way = from[1] === to[1] ? [0, 1, 0] : standard.level;
			return [-MOVED.half, MOVED.half].flatMap((by) => at.map((value, i) => value + by * way[i]!));
		};
		const strokes: Strokes = [
			[tick(bars[0]![0], bars[0]!), 'faint'],
			[bars.flat(2), 'normal'],
			[tick(real, bars.at(-1)!), 'bold']
		];
		for (const [side, id] of standard.points.entries()) {
			const point = view.points.find((each) => each.id === id)!;
			if (point.tickOn) {
				addMovedTick(point, mark, view);
				continue;
			}
			const at = pointAt(point, view.chords);
			// a mark in the middle plane has no far side
			const place = inFrameOf(standard, at);
			const inMiddle = place[0] === 0;
			let holder: Object3D = lines;
			// the ear covers the near one from some sides, so that one lies on top
			for (const far of inMiddle ? [false] : [false, true]) {
				holder = new Group();
				holder.scale.x = side === 0 ? 1 : -1;
				// from the chord forward to its wrap
				holder.position.z = at[2] - point.at[2];
				for (const pass of far ? (['hidden', 'visible'] as const) : (['top'] as const))
					addStrokes(holder, id, strokes, pass);
				const object = standard.toBody ? inBodyFrame(holder) : holder;
				lines.add(object);
				if (!inMiddle) sided.push({ object, at: point.at, outward: point.outward, far });
			}
			addMark(id, tag, 'ui-strong', {
				home: lines,
				inside: true,
				at: new Vector3(...at),
				normal: new Vector3(),
				nearOnly: !inMiddle,
				outward: point.outward,
				keepWith: { strokes, holder },
				// out to its own side, clear of the lines of the base
				translate:
					standard.toBody && place[0] > 0 ? RIGHT_ABOVE : movedPlace({ ...point, at: place })
			});
		}
	}

	// While a part is dragged the neck on the Stage is an older one, bent to the pose of this moment: its muscles do
	// not work or rest yet, and their lines wait with them.
	// shortcut: the lines of the muscles do not start to work before the next neck comes, bend them with the muscle when the rough neck comes too late
	let linesFor: Bend | undefined;
	const isStill = (built: Bend | undefined) => !built || sameBend(built, bend);
	function placesOf(line: Exclude<Line, { kind: 'paper' }>, view: View) {
		const built = neck.builtFor;
		if (!line.followed || !built || isStill(built)) return drawnPoints(line, view.chords);
		return line.followed(built);
	}
	const placeOf = (point: Point, view: View) => {
		const built = neck.builtFor;
		return !point.followed || !built || isStill(built)
			? pointAt(point, view.chords)
			: point.followed(built);
	};
	function followNeck() {
		const built = neck.builtFor;
		const fits =
			(isStill(built) && isStill(linesFor)) || (!!built && !!linesFor && sameBend(built, linesFor));
		if (fits || playing || !drawn) return;
		const ids = [...drawn.lines, ...drawn.points]
			.filter((each) => 'followed' in each)
			.map(({ id }) => id);
		if (ids.length > 0) setLines(drawn, new Set(ids));
	}

	function addShade(id: string) {
		let [part, strength] = [1, 1];
		addReveal(id, (t) => neck.shade((part = t), strength));
		addWeigh(id, (weight) => {
			strength = weight === 'dim' ? DIM : 1;
			neck.shade(part, strength);
		});
	}

	function setLines(view: View, only?: ReadonlySet<string>) {
		colours = new Map();
		if (only) removeOf(only);
		else {
			clearLines();
			neck.shade(0, 1);
		}
		const { shadedWith } = view;
		if (shadedWith && (!only || only.has(shadedWith))) addShade(shadedWith);
		linesFor = neck.builtFor;
		tubesOut = Math.max(
			0,
			...view.lines.map((line) => (line.kind === 'tube' ? (line.coveredBy ?? 0) : 0))
		);
		const shaped = headIn(view);
		const addLine = (line: Line) => {
			const show = view.show[line.id]!;
			if (line.id === 'outline') {
				addOutline(line, show);
				return;
			}
			if (line.kind === 'paper') {
				addPaper(line, show, shaped);
				return;
			}
			if (line.markParallel && show !== 'faint') addParallelMarks(line, view);
			const color = token(line.colour);
			const weight = line.helper || line.light || (line.facing && line.parts) ? HELPER[show] : show;
			if (line.facing) {
				near.add(segments(line.id, pairsOf(line.points), color, weight));
				if (line.parts) near.add(segments(line.id, partTicks(line), color, weight));
				if (line.halves && show === 'bold')
					near.add(
						segments(line.id, halfTicks(line.points, [0, 0, 1], midpoint(line.points)), color, show)
					);
				addLineTag(line, view.nearOnly.includes(line.id));
				return;
			}
			if (line.kind === 'plane') {
				const fan = line.points.flatMap((p, i) => {
					const q = line.points[(i + 1) % line.points.length]!;
					return [...line.points[0]!, ...p, ...q];
				});
				const geometry = new BufferGeometry();
				geometry.setAttribute('position', new BufferAttribute(new Float32Array(fan), 3));
				const plane = new Mesh(
					geometry,
					new MeshBasicMaterial({
						color,
						side: DoubleSide,
						transparent: true,
						depthTest: false,
						depthWrite: false
					})
				);
				plane.renderOrder = 1;
				lines.add(plane);
				let drawnPart = 1;
				let strength = 1;
				const paint = () => (plane.material.opacity = PLANE_OPACITY[show] * drawnPart * strength);
				addReveal(line.id, (t) => {
					drawnPart = t;
					paint();
				});
				addWeigh(line.id, (weight) => {
					strength = weight === 'dim' ? DIM : 1;
					paint();
				});
				return;
			}
			if (line.kind === 'tube') {
				addTube(line, placesOf(line, view));
				return;
			}
			if (line.ringAxis) {
				addRingAxis(placesOf(line, view), line, weight);
				return;
			}
			const holder = addSpaceLine(placesOf(line, view), line, weight);
			addBand(line, holder);
			if (line.parts) holder.add(segments(line.id, partTicks(line), color, HELPER[show]));
			if (line.halves && show === 'bold')
				holder.add(
					segments(line.id, halfTicks(line.points, [0, 0, 1], midpoint(line.points)), color, show)
				);
			if (view.nearOnly.includes(line.id))
				sided.push({ object: holder, at: line.points[0]!, outward: line.outward });
			addLineTag(line, view.nearOnly.includes(line.id));
		};
		for (const line of view.lines) {
			if (only && !only.has(line.id)) continue;
			addLine(line);
			own(line.id);
		}
		for (const line of only ? [] : view.hiddenReferences) {
			if (line.kind === 'paper') continue;
			const holder = addSpaceLine(line.points, line, 'normal');
			addWeigh(line.id, (weight) => (holder.visible = weight === 'lit'));
			own(line.id);
		}
		for (const mark of view.moved) {
			if (only && !mark.standard.points.some((id) => only.has(id))) continue;
			addMoved(mark, view);
			own(mark.standard.id);
		}
		const field = shaped.fieldOf(view.form);
		const addPoint = (point: Point) => {
			if (moves(point.id)) return;
			const show = view.show[point.id]!;
			const carrier = view.lines.find((line) => line.id === carrierOf(point));
			const home = homeOf(carrier);
			if (point.tickOn) {
				const [x, y, z] = point.at;
				const stroke = levelTick(point, y, x + LEVEL_TICK[1]!);
				home.add(segments(point.id, stroke, token('--line-ink'), show));
				addMark(point.id, point.label, show === 'bold' ? 'ui-strong' : 'ui', {
					home,
					inside: true,
					at: new Vector3(x + LEVEL_TICK[1]!, y, z),
					normal: new Vector3(),
					onTick: true
				});
				return;
			}
			const at = placeOf(point, view);
			const nearOnly = view.nearOnly.includes(point.id);
			const inside = field(at) < -0.01;
			const radius = show === 'bold' ? 0.035 : SMALL_DOT;
			const coveredBy = Math.max(point.coveredBy ?? 0, point.outward ? tubesOut : 0);
			const key = [point.id, radius, inside, coveredBy].join(' ');
			const dot = reused(`${key} dot`, () => {
				const material = new MeshBasicMaterial({
					color: token('--line-ink'),
					depthTest: !inside,
					transparent: inside
				});
				if (coveredBy) showThrough(material, coveredBy);
				return new Mesh(new SphereGeometry(radius, 12, 8), material);
			});
			dot.position.set(...at);
			dot.renderOrder = inside ? 6 : 3;
			addReveal(point.id, (t) => dot.scale.setScalar(t));
			addWeigh(point.id, (weight) =>
				setSeeThrough(dot.material, weight === 'dim' ? DIM : 1, inside)
			);
			home.add(dot);
			if (inside) {
				const halo = reused(
					`${key} halo`,
					() =>
						new Mesh(
							new SphereGeometry(radius * 1.8, 12, 8),
							new MeshBasicMaterial({
								color: token('--canvas-paper'),
								depthTest: false,
								transparent: true
							})
						)
				);
				halo.renderOrder = 5;
				dot.add(halo);
				addWeigh(point.id, (weight) => (halo.visible = weight !== 'dim'));
			} else {
				const behind = reused(`${key} behind`, () => {
					const material = new MeshBasicMaterial({
						color: token('--line-ink'),
						transparent: true,
						opacity: HIDDEN.opacity,
						depthFunc: GreaterDepth,
						depthWrite: false
					});
					if (point.coveredBy) showThrough(material, point.coveredBy);
					return new Mesh(dot.geometry, material);
				});
				behind.renderOrder = 2;
				dot.add(behind);
				addWeigh(
					point.id,
					(weight) => (behind.material.opacity = HIDDEN.opacity * (weight === 'dim' ? DIM : 1))
				);
			}
			if (carrier && carrier.kind !== 'paper')
				home.add(
					segments(point.id, halfTicks(carrier.points, point.at), token(carrier.colour), show)
				);
			if (show !== 'faint' && !point.unwritten)
				addMark(point.id, point.label, show === 'bold' ? 'ui-strong' : 'ui', {
					home,
					inside: inside || !!point.labelThrough,
					at: new Vector3(...at),
					normal: new Vector3(...(point.faces ?? normal(field, at))),
					nearOnly: nearOnly || point.labelNear,
					outward: point.outward,
					translate: labelPlace(point)
				});
			if (nearOnly) sided.push({ object: dot, at, outward: point.outward });
			if (isPupil(point.id)) pupils.push({ id: point.id, dot });
		};
		for (const point of view.points) {
			if (only && !only.has(point.id)) continue;
			addPoint(point);
			own(point.id);
		}
		spare.clear();
		colours = undefined;
	}

	function placeExtensions(seen: Seen, readout: Readout | undefined) {
		const at = readout?.kind === 'vanishing' ? readout.at : undefined;
		overlay.visible = !!at;
		vanishingTag.hidden = !at;
		if (!at) return;
		const pairs = (highlight?.members ?? []).flatMap((line) => {
			const drawnAt = line.points.map((p) => placed(p, line, seen[0]));
			const [from, to] = extension(drawnAt, at, ...seen);
			return [from[0], -from[1], 0, to[0], -to[1], 0];
		});
		dashes.geometry.dispose();
		dashes.geometry = new LineSegmentsGeometry().setPositions(pairs);
		dashes.computeLineDistances();
		vanishing.position.set(at[0], -at[1], 0);
		vanishingTag.style.left = `${at[0]}px`;
		vanishingTag.style.top = `${at[1]}px`;
	}

	function setHighlight(next: Highlight | undefined) {
		highlight = next;
		for (const { id, weigh } of weighs) weigh(weightOf(id));
	}

	function render() {
		if (!last) return;
		const [view, pose, camera, zoom, shift, , readout, gaze = STRAIGHT] = last;
		head.rotation.set(-rad(pose.up), rad(pose.yaw), rad(pose.roll), 'ZXY');
		near.scale.x = facingSide(pose);
		beside.rotation.y = -rad(pose.yaw);
		beside.scale.x = besideSide(pose);
		for (const { object, at, outward, far = false } of sided)
			object.visible = onNearSide(at, pose, outward) !== far;
		const looking = pupilsAt(headIn(view), gaze);
		for (const { id, dot } of pupils) {
			dot.position.set(...looking[id]);
			// its pale copy for hidden marks would look like a pupil on the lid
			for (const pale of dot.children) pale.visible = isStraight(gaze);
		}
		for (const { turn } of turning) turn(pose, camera);
		wear();
		if (worn) painted!.paint(paintOf(formHead!, gaze));
		head.updateMatrixWorld();
		const seen: Seen = [pose, camera, size, zoom];
		if (neck.shown) neck.follow();
		// never without the head that it carries
		const withNeck = neck.shown && form.visible && !!form.geometry.attributes.position;
		if (withNeck && !neck.group.visible) performance.mark('neck on the Stage');
		neck.group.visible = withNeck;
		placeOutline(...seen);
		const by = slideOf(shift, camera, size, zoom);
		const eye = makeCamera(camera, size, zoom, by, neck.group.visible ? REACH.figure : REACH.head);
		slide(flat, size, by);
		labels.style.translate = `${by[0]}px ${by[1]}px`;
		renderer.clear();
		renderer.render(scene, eye);
		const sheet = paperLines(...seen, headIn(view));
		for (const place of places) place(sheet, seen);
		renderer.render(paper, flat);
		placeExtensions(seen, readout);
		if (overlay.visible) renderer.render(overlay, flat);
		// the labels move with the element that holds them
		eye.clearViewOffset();
		const onSheet = (at: Vector3) => {
			const { x, y } = at.project(eye);
			return new Vector2(((x + 1) / 2) * size.width, ((1 - y) / 2) * size.height);
		};
		const corner = new Vector2(-by[0], -by[1]);
		const frame = new Box2(corner, corner.clone().add(new Vector2(size.width, size.height)));
		// shortcut: tests the box around a stroke, so a slanted one just past a corner counts as on the Stage; clip the stroke itself when strokes get long
		const isOnStage = ({ strokes, holder }: { strokes: Strokes; holder: Object3D }) =>
			strokes.some(([positions]) => {
				const ends = Array.from({ length: positions.length / 3 }, (_, i) =>
					onSheet(new Vector3().fromArray(positions, i * 3).applyMatrix4(holder.matrixWorld))
				);
				return ends.some(
					(end, i) =>
						i % 2 === 1 && new Box2().setFromPoints([ends[i - 1]!, end]).intersectsBox(frame)
				);
			});
		for (const mark of marks) {
			const { el, revealed, home, inside, at, normal, ahead, behind, nearOnly, keepWith, onTick } =
				mark;
			const p = at.clone().applyMatrix4(home.matrixWorld);
			const n = normal.clone().transformDirection(home.matrixWorld);
			const toEye =
				eye instanceof OrthographicCamera ? new Vector3(0, 0, 1) : eye.position.clone().sub(p);
			el.hidden =
				!revealed ||
				(!inside && n.dot(toEye) <= 0) ||
				(!!nearOnly && !onNearSide(at.toArray(), pose, mark.outward)) ||
				(!!keepWith && !isOnStage(keepWith));
			if (ahead) el.style.translate = (facingSide(pose) === 1) !== !!behind ? LEFT_ABOVE : '';
			else if (home === beside) {
				const { translate = '' } = mark;
				el.style.translate =
					besideSide(pose) === 1 ? translate : (MIRRORED[translate] ?? translate);
			}
			const place = onSheet(p);
			el.style.left = `${place.x}px`;
			el.style.top = `${place.y}px`;
			// zoomed in or moved, the upper edge of the Stage would cut the name in half
			if (onTick && neck.group.visible && place.y + by[1] < NAME_PX) el.hidden = true;
			if (keepWith) {
				el.style.margin = '';
				const [stage, label] = [canvas.getBoundingClientRect(), el.getBoundingClientRect()];
				const out = Math.max(0, stage.left - label.left) - Math.max(0, label.right - stage.right);
				if (!el.hidden && out !== 0) el.style.marginLeft = `${out}px`;
				const below = label.bottom - stage.bottom;
				if (!el.hidden && below > 0) el.style.marginTop = `${-below}px`;
			}
		}
	}

	function draw(
		view: View,
		pose: Pose,
		camera: Camera,
		zoom: number,
		shift: Shift,
		next?: Highlight,
		readout?: Readout,
		gaze?: Gaze,
		against = LINED_UP
	) {
		last = [view, pose, camera, zoom, shift, next, readout, gaze];
		const bent = against !== bend;
		if (bent) {
			bend = against;
			askNeck();
			if (neckWanted) askHair();
		}
		if (next !== highlight) setHighlight(next);
		if (view !== drawn) {
			// a new shape or a turn of the body can arrive before the draw-in of this Step has begun
			const again =
				!!playing &&
				playing.start === undefined &&
				(bent || shapeKey(view.values as Shape) !== shapeKey(drawnShape()));
			const moved = onlyMoved(drawn, view);
			drawn = view;
			const start = performance.now();
			setLines(view, moved);
			// another pose of the body draws only the lines of the body again
			if (bent) performance.measure('neck lines', { start });
			placeForm();
			if (again) play();
			askForm();
		}
		takeNeck();
		render();
		disposeGone();
		if (reshaping && inStep()) {
			performance.measure('lines', { start: reshaping.lines });
			if (reshaping.build !== undefined)
				performance.measure('shape on the Stage', { start: reshaping.build });
			reshaping = undefined;
			markReady();
		}
	}

	// the Finished look, or the grey form with its lines
	function dress(next: Look | undefined) {
		if (
			next?.skin === look?.skin &&
			next?.hairstyle === look?.hairstyle &&
			next?.hairColour === look?.hairColour
		)
			return;
		look = next;
		askHair();
		render();
	}

	function wear() {
		worn = worn || (formHead && inStep()) ? look : undefined;
		hair.group.visible = !!worn;
		const scalp = hair.onScalp;
		if (worn === setFor?.look && (!worn || scalp === setFor?.scalp)) return;
		setFor = worn && { look: worn, scalp };
		if (!worn) {
			form.material = plain;
			neck.wear(plain);
			return;
		}
		painted ??= paintedSkin(token, solid, paintOf(formHead!, STRAIGHT), neck.group.matrix);
		painted.tint(token(SKIN_TONES.find(({ id }) => id === worn!.skin)!.colour));
		const colour = token(HAIR_COLOURS.find(({ id }) => id === worn!.hairColour)!.colour);
		hair.colour(colour);
		painted.paintScalp(scalp ? colour : undefined);
		form.material = painted.head;
		neck.wear(painted.body);
	}

	function askHair() {
		if (look && wished) hair.want(look.hairstyle, wished.shape, neckWanted && bend);
		else hair.hide();
		tellHair();
	}

	// behind a slider or a drag the hair of an older shape will do
	const tellHair = () => onHair(!!look && (hair.done || !!wished?.rough));

	function reshape(shape: Shape, rough: boolean) {
		wished = { shape, rough };
		askForm();
		askNeck();
		askHair();
	}

	function askNeck() {
		if (!neckWanted) return;
		neck.want(neckWanted, wished?.shape ?? NEUTRAL, bend, wished?.rough ?? false);
		tellNeck();
	}

	function showNeck(form: NeckForm | undefined) {
		const changed = !form !== !neckWanted;
		neckWanted = form;
		if (changed) askHair();
		if (form) {
			askNeck();
			// one that is kept shows at once
			if (takeNeck()) render();
			return;
		}
		neck.hide();
		onNeck(false);
		render();
	}

	const pages = pageRenderer();
	// The layers of a page, through a window on the Stage. All are drawn at once, so they show the same moment. False when the graphics card cannot draw the page.
	function drawPage(page: Size, window: Frame, take: Take, cone?: Cone) {
		if (!last) return false;
		if (takeNeck()) render();
		// shortcut: a save just after a change of Step, before its form is there, has no Finished look, as the Stage has none; wait for the form when that happens to a learner
		return (
			drawLines(page, window, take, cone) &&
			(!worn || drawFigure('Finished look', page, window, take)) &&
			drawFigure('Model', page, window, take)
		);
	}

	function pageEye(window: Frame) {
		const [, , camera, zoom, shift] = last!;
		const by = slideOf(shift, camera, size, zoom);
		const reach = neck.group.visible ? REACH.figure : REACH.head;
		return { by, eye: makeCamera(camera, size, zoom, by, reach, window) };
	}

	// the figure alone and solid, as it is dressed or grey
	function drawFigure(layer: FigureLayer, page: Size, window: Frame, take: Take) {
		const grey = layer === 'Model';
		const others = [lines, near, beside, neck.shading, ...(grey ? [hair.group] : [])].filter(
			({ visible }) => visible
		);
		const [skin, wasFaded] = [form.material, faded];
		try {
			for (const other of others) other.visible = false;
			if (grey) {
				form.material = plain;
				neck.wear(plain);
			}
			faded = 1;
			paintFigure(1);
			return pages.draw([[scene, pageEye(window).eye]], page, window, (drawing) =>
				take(layer, (ink) => ink.drawImage(drawing, 0, 0))
			);
		} finally {
			for (const other of others) other.visible = true;
			form.material = skin;
			if (worn) neck.wear(painted!.body);
			faded = wasFaded;
			paintFigure(strength);
		}
	}

	// paints in pixels of the Stage
	const throughWindow =
		(page: Size, window: Frame, paint: Paint): Paint =>
		(ink) => {
			const scale = page.width / window.width;
			ink.save();
			ink.scale(scale, scale);
			ink.translate(-window.left, -window.top);
			paint(ink);
			ink.restore();
		};

	// Drawn in main memory first: on a canvas of this size the dashes crashed the graphics process of Chromium on
	// an Arc A380, and every canvas of the page was empty.
	function layCone(ink: CanvasRenderingContext2D, cone: Cone, page: Size, window: Frame) {
		const sheet = Object.assign(document.createElement('canvas'), page);
		throughWindow(page, window, (own) => drawCone(own, cone))(
			sheet.getContext('2d', { willReadFrequently: true })!
		);
		ink.drawImage(sheet, 0, 0);
		sheet.width = sheet.height = 0;
	}

	// All lines and names of the Stage, complete and none of them dimmed. The figure only covers them.
	// shortcut: a save just after a change of Step or pose can have the lines on the form or neck before it, wait for both when that happens to a learner
	// shortcut: planes and bands lie over the pale lines here and under them on the Stage, give them a layer of their own when it shows
	// shortcut: the names and the degrees of the cone stand where they do on the Stage, so the edge of a narrow page can cut them off; give them a place of their own on the page when a learner misses them
	function drawLines(page: Size, window: Frame, take: Take, cone?: Cone) {
		const paintCone = cone && ((ink: CanvasRenderingContext2D) => layCone(ink, cone, page, window));
		if (!drawn || drawn.lines.length + drawn.points.length === 0) {
			if (paintCone) take('Perspective', paintCone);
			return true;
		}
		// An offset of 1 keeps a line clear of the skin for one pixel. On a page, half of the widest line sinks in less
		// than that, and its edge would show teeth.
		const halfWidest = ((WIDTH.bold / 2) * page.width) / window.width;
		const boxEdges = new Set(
			drawn.lines.filter(({ box, bodyBox }) => box ?? bodyBox).map(({ id }) => id)
		);
		const materials = new Map<Material, Partial<Material>>();
		try {
			dims = false;
			setHighlight(highlight);
			for (const reveal of [...reveals.values()].flat()) reveal(1);
			fade(1);
			render();
			paintFigure(1);
			const boxMaterials = new Set<Material>();
			for (const child of [lines, near, beside].flatMap(({ children }) => children))
				if (boxEdges.has(child.userData.of as string))
					child.traverse((part) => {
						const { material } = part as Mesh;
						if (material) boxMaterials.add(material as Material);
					});
			scene.traverse((part) => {
				const material = (part as Mesh).material as Material | undefined;
				if (!material || materials.has(material)) return;
				const { colorWrite, depthWrite, polygonOffsetFactor } = material;
				const { stencilWrite, stencilFunc, stencilRef, stencilZPass } = material;
				materials.set(material, {
					...{ colorWrite, depthWrite, polygonOffsetFactor },
					...{ stencilWrite, stencilFunc, stencilRef, stencilZPass }
				});
				material.polygonOffsetFactor *= halfWidest;
				// a tube: of the shaded things only the figure is not one
				if (material instanceof MeshLambertMaterial && material !== plain)
					Object.assign(material, {
						stencilWrite: true,
						stencilRef: 1,
						stencilZPass: ReplaceStencilOp
					});
				if (material.depthFunc === GreaterDepth) material.stencilWrite = true;
			});
			const { by, eye } = pageEye(window);
			slide(flat, size, by, window);
			const draw = (
				layer: LineLayer,
				over: readonly (readonly [Scene, OrthographicCamera])[],
				then?: Paint
			) => {
				const inPerspective = layer === 'Perspective';
				const behind = layer === 'Hidden lines';
				for (const [material, { depthWrite }] of materials) {
					const isPale = material.depthFunc === GreaterDepth;
					const isHere = boxMaterials.has(material) === inPerspective;
					if (isPale) {
						material.stencilFunc = inPerspective ? AlwaysStencilFunc : EqualStencilFunc;
						// what shows pale through a tube stays with it, because the tube would cover the layer below
						material.stencilRef = behind ? 0 : 1;
					}
					material.colorWrite = isHere && (isPale || (!behind && material !== plain));
					material.depthWrite =
						!!depthWrite && (material instanceof MeshLambertMaterial || (isHere && !behind));
				}
				return pages.draw([[scene, eye], ...over], page, window, (drawing) =>
					take(layer, (ink) => {
						ink.drawImage(drawing, 0, 0);
						then?.(ink);
					})
				);
			};
			const painterOf = (names: readonly HTMLElement[]) =>
				throughWindow(page, window, (ink) => writeNames(ink, names));
			const dashed = overlay.visible;
			if (boxMaterials.size > 0 || dashed) {
				const fits = draw('Perspective', dashed ? [[overlay, flat]] : [], (ink) => {
					paintCone?.(ink);
					painterOf([vanishingTag])(ink);
				});
				if (!fits) return false;
			} else if (paintCone) take('Perspective', paintCone);
			const names = [...marks.map(({ el }) => el), ...tags];
			if (names.some(({ hidden }) => !hidden)) take('Labels', painterOf(names));
			return draw('Construction', [[paper, flat]]) && draw('Hidden lines', []);
		} finally {
			for (const [material, was] of materials) Object.assign(material, was);
			dims = true;
			setHighlight(highlight);
			revealPlayed();
			paintFigure(strength);
			render();
		}
	}

	function png(cone?: Cone, image?: ImageUnder) {
		takeNeck();
		const sheet = document.createElement('canvas');
		sheet.width = canvas.width;
		sheet.height = canvas.height;
		const ink = sheet.getContext('2d')!;
		ink.fillStyle = token('--canvas-paper');
		ink.fillRect(0, 0, sheet.width, sheet.height);
		const toStage = [sheet.width / size.width, sheet.height / size.height] as const;
		if (image) {
			ink.save();
			ink.scale(...toStage);
			drawImageUnder(ink, image);
			ink.restore();
		}
		// without the image the figure is solid, as on a page that has none
		const madeSolid = !image && strength < 1;
		if (madeSolid) paintFigure(1);
		try {
			render();
			ink.drawImage(canvas, 0, 0);
		} finally {
			if (madeSolid) {
				paintFigure(strength);
				render();
			}
		}
		const { width, height } = sheet;
		if (cone) layCone(ink, cone, { width, height }, { left: 0, top: 0, ...size });
		ink.scale(...toStage);
		writeNames(ink, [...marks.map(({ el }) => el), ...tags, vanishingTag]);
		return pngOf(sheet);
	}

	// where the Stage shows them now
	function writeNames(ink: CanvasRenderingContext2D, names: readonly HTMLElement[]) {
		const origin = canvas.getBoundingClientRect();
		ink.textBaseline = 'middle';
		for (const el of names) {
			if (el.hidden) continue;
			const box = el.getBoundingClientRect();
			const style = getComputedStyle(el);
			ink.font = style.font;
			ink.fillStyle = style.color;
			ink.globalAlpha = Number(style.opacity);
			ink.fillText(el.textContent, box.left - origin.left, box.top - origin.top + box.height / 2);
		}
	}

	function drawCone(ink: CanvasRenderingContext2D, { middle, circles }: Cone) {
		ink.save();
		ink.strokeStyle = ink.fillStyle = token('--line-perspective');
		ink.lineWidth = CONE_STROKE;
		for (const { radius, dash } of circles) {
			ink.setLineDash([...dash]);
			ink.beginPath();
			ink.arc(...middle, radius, 0, 2 * Math.PI);
			ink.stroke();
		}
		ink.setLineDash([]);
		ink.strokeStyle = token('--canvas-paper');
		ink.lineWidth = parseFloat(token('--space-2'));
		ink.font = token('--type-label');
		ink.textAlign = 'center';
		ink.textBaseline = 'middle';
		for (const { angle, name } of circles) {
			if (!name) continue;
			ink.strokeText(`${angle}°`, ...name);
			ink.fillText(`${angle}°`, ...name);
		}
		ink.restore();
	}

	return {
		draw,
		dress,
		reshape,
		showNeck,
		setStrength,
		play,
		png,
		drawPage,
		get lost() {
			const gl = renderer.getContext();
			// it asks the card, so a loss shows here before its event comes
			gl.getError();
			return gl.isContextLost();
		},
		resize(width: number, height: number) {
			size = { width: Math.max(1, width), height: Math.max(1, height) };
			renderer.setSize(size.width, size.height, false);
			flat.right = size.width;
			flat.bottom = -size.height;
			flat.updateProjectionMatrix();
			render();
		},
		dispose() {
			cancelAnimationFrame(frame);
			cancelAnimationFrame(neckFrame);
			worker.terminate();
			neck.dispose();
			clearLines();
			disposeGone();
			form.geometry.dispose();
			next?.geometry.dispose();
			queue.clear();
			plain.dispose();
			figure.dispose();
			pages.dispose();
			painted?.dispose();
			hair.dispose();
			for (const part of [dashes, vanishing]) {
				part.geometry.dispose();
				part.material.dispose();
			}
			vanishingTag.remove();
			renderer.dispose();
		}
	};
}
