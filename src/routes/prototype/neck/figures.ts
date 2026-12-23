// PROTOTYPE: one renderer paints every figure on the page. The head keeps its own mesh and is never rebuilt.
import {
	AmbientLight,
	BufferAttribute,
	BufferGeometry,
	DirectionalLight,
	DoubleSide,
	Group,
	Line,
	LineBasicMaterial,
	Material,
	Matrix4,
	Mesh,
	MeshLambertMaterial,
	OrthographicCamera,
	Scene,
	Vector3,
	WebGLRenderer
} from 'three';
import type { Vec3 } from '#lib/guides/lesson.ts';
import { headOf, type Shape } from '#lib/guides/head/field.ts';
import { neckOf, PIVOT, toBody, toHead, type Neck } from '#lib/guides/head/prototype/neck.ts';
import HeadWorker from '../shape-sliders/shape.worker.ts?worker';
import { finishOf } from '#lib/guides/head/prototype/finish.ts';
import { HAIRS, SKINS, type STYLES } from '#lib/guides/head/prototype/looks.ts';
import HairWorker from '#lib/guides/head/prototype/hair.worker.ts?worker';
import NeckWorker from './neck.worker.ts?worker';

export const FULL = 0.03;
export const ROUGH = 0.06;
export type Parts = {
	head: BufferGeometry;
	neck: BufferGeometry;
	torso?: BufferGeometry;
	hair?: BufferGeometry;
	brows?: BufferGeometry;
	// the pose the hair was grown in; it follows the head from there
	grown?: Lie;
};
export type Style = (typeof STYLES)[number];
export type View = { yaw: number; up: number };
export type Built = { geometry: BufferGeometry; ms: number; waited: number };
type Job = { message: unknown; done: (built: Built) => void; asked: number };

function crewOf(Kind: new () => Worker, workers: number) {
	const queue: Job[] = [];
	const crew = Array.from({ length: workers }, () => ({ worker: new Kind(), busy: false }));
	const next = () => {
		for (const one of crew) {
			if (one.busy || !queue.length) continue;
			const job = queue.shift()!;
			one.busy = true;
			one.worker.onmessage = ({ data }) => {
				const geometry = new BufferGeometry();
				geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
				geometry.setAttribute('normal', new BufferAttribute(data.normals, 3));
				for (const name of ['lock', 'along'])
					if (data[name]) geometry.setAttribute(name, new BufferAttribute(data[name], 3));
				if (data.share?.length) geometry.setAttribute('share', new BufferAttribute(data.share, 1));
				geometry.setIndex(new BufferAttribute(data.index, 1));
				one.busy = false;
				job.done({ geometry, ms: data.ms, waited: performance.now() - job.asked });
				next();
			};
			one.worker.postMessage(job.message);
		}
	};
	return (message: unknown) =>
		new Promise<Built>((done) => {
			queue.push({ message, done, asked: performance.now() });
			next();
		});
}

type Lie = { turn: number; lean: number };
// a neck built in one pose, moved to another by each point's share of the head's movement
export function bend(rest: BufferGeometry, { turn, lean }: Lie, was: Lie = { turn: 0, lean: 0 }) {
	const from = rest.getAttribute('position').array as Float32Array;
	const share = rest.getAttribute('share').array as Float32Array;
	const to = new Float32Array(from.length);
	for (let i = 0; i < share.length; i++) {
		const p: Vec3 = [from[3 * i]!, from[3 * i + 1]!, from[3 * i + 2]!];
		const s = share[i]!;
		to.set(toBody(toHead(p, s * was.turn, s * was.lean), s * turn, s * lean), 3 * i);
	}
	const made = new BufferGeometry();
	made.setAttribute('position', new BufferAttribute(to, 3));
	made.setIndex(rest.getIndex());
	made.computeVertexNormals();
	return made;
}

export function createFigures(workers: number) {
	const buildHead = crewOf(HeadWorker, workers);
	const buildNeck = crewOf(NeckWorker, workers);
	const buildHair = crewOf(HairWorker, workers);
	const hairs = new Map<string, Promise<Built>>();
	const heads = new Map<string, Promise<Built>>();
	const necks = new Map<string, Promise<Built>>();
	const torsos = new Map<string, Promise<Built>>();
	const kept = (map: Map<string, Promise<Built>>, key: string, make: () => Promise<Built>) => {
		if (!map.has(key)) map.set(key, make());
		return map.get(key)!;
	};
	const renderer = new WebGLRenderer({ antialias: true, alpha: true });
	const scene = new Scene();
	const ambient = new AmbientLight();
	const light = new DirectionalLight(undefined, 2.2);
	const material = new MeshLambertMaterial({ color: '#e4e7ee', side: DoubleSide });
	const make = () => new Mesh<BufferGeometry, Material>(undefined, material);
	const [head, neck, torso, hair, brows] = [make(), make(), make(), make(), make()];
	const plain = new MeshLambertMaterial({ side: DoubleSide });
	const finishes = new Map<string, ReturnType<typeof finishOf>>();
	hair.frustumCulled = brows.frustumCulled = false;
	const figure = new Group();
	const headGroup = new Group();
	headGroup.add(head, brows);
	const hairGroup = new Group();
	hairGroup.add(hair);
	const marks = new Group();
	const headMarks = new Group();
	headGroup.add(headMarks);
	figure.add(headGroup, hairGroup, neck, torso, marks);
	scene.add(ambient, light, figure);
	const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
	camera.position.z = 15;
	const rad = (d: number) => (d * Math.PI) / 180;
	const line = (points: readonly Vec3[], color: string) => {
		const made = new Line(
			new BufferGeometry().setFromPoints(points.map((p) => new Vector3(...p))),
			new LineBasicMaterial({ color, depthTest: false, transparent: true })
		);
		return made;
	};
	const cross = ([x, y, z]: Vec3, color: string) => [
		line(
			[
				[x - 0.07, y, z],
				[x + 0.07, y, z]
			],
			color
		),
		line(
			[
				[x, y - 0.07, z],
				[x, y + 0.07, z]
			],
			color
		),
		line(
			[
				[x, y, z - 0.07],
				[x, y, z + 0.07]
			],
			color
		)
	];

	return {
		hair: (shape: Partial<Shape>, options: Neck, style: Style, keep = true) => {
			const make = () =>
				buildHair({ key: '', look: { style, way: 'locks', shape, neck: options } });
			return keep ? kept(hairs, JSON.stringify([shape, options, style]), make) : make();
		},
		brows: (shape: Partial<Shape>) =>
			kept(hairs, JSON.stringify(shape), () => buildHair({ key: '', brows: 70, shape })),
		head: (shape: Partial<Shape>, h = FULL) =>
			kept(heads, JSON.stringify([shape, h]), () =>
				buildHead({ id: 0, form: `ears-inside|${JSON.stringify(shape)}`, h })
			),
		// never changes with a pose
		torso: (shape: Partial<Shape>, options: Neck) => {
			const neck = { ...options, turn: 0, lean: 0 };
			return kept(torsos, JSON.stringify([shape, neck]), () =>
				buildNeck({ shape, neck, h: FULL, bent: false, torso: true })
			);
		},
		neck: (shape: Partial<Shape>, options: Neck, h: number, bent: boolean) =>
			buildNeck({ shape, neck: bent ? { ...options, turn: 0, lean: 0 } : options, h, bent }),
		keptNeck(shape: Partial<Shape>, options: Neck, bent: boolean) {
			const neck = bent ? { ...options, turn: 0, lean: 0 } : options;
			return kept(necks, JSON.stringify([shape, neck, bent]), () =>
				buildNeck({ shape, neck, h: FULL, bent })
			);
		},
		paint(
			canvas: HTMLCanvasElement,
			parts: Parts,
			shape: Partial<Shape>,
			options: Neck,
			view: View,
			look: { strong: boolean; marks: boolean; close: boolean; style?: Style }
		) {
			const ratio = Math.min(devicePixelRatio, 2);
			const [w, h] = [canvas.clientWidth * ratio, canvas.clientHeight * ratio];
			if (!w || !h) return;
			canvas.width = w;
			canvas.height = h;
			renderer.setSize(w, h, false);
			const tall = look.close ? 1.25 : look.style ? 2.05 : 2.5;
			const middle = look.close ? -1.45 : look.style ? -0.8 : -1.4;
			Object.assign(camera, {
				top: middle + tall,
				bottom: middle - tall,
				left: (-tall * w) / h,
				right: (tall * w) / h
			});
			camera.updateProjectionMatrix();
			if (look.strong) light.position.set(-3, 3, 1.5);
			else light.position.set(-1, 2, 3);
			ambient.intensity = look.strong ? 0.7 : 1.4;
			head.geometry = parts.head;
			neck.geometry = parts.neck;
			torso.visible = !!parts.torso;
			if (parts.torso) torso.geometry = parts.torso;
			hair.visible = !!parts.hair;
			brows.visible = !!parts.brows;
			for (const one of [head, neck, torso]) one.material = material;
			if (look.style) {
				const key = JSON.stringify(shape);
				if (!finishes.has(key)) finishes.set(key, finishOf(headOf(shape)));
				const { uniforms, skin, strands } = finishes.get(key)!;
				uniforms.uSkin.value.set(SKINS.Light);
				const { r, g, b } = uniforms.uSkin.value;
				uniforms.uLip.value.setRGB(r * 0.875, g * 0.61, b * 0.65);
				uniforms.uHair.value.set(HAIRS.Brown);
				uniforms.uCap.value = look.style === 'None' ? 0 : 1;
				uniforms.uShine.value = look.style === 'Curls' ? 0.3 : 1;
				plain.color.set(SKINS.Light);
				head.material = skin;
				neck.material = torso.material = plain;
				hair.material = brows.material = strands;
				if (parts.hair) hair.geometry = parts.hair;
				if (parts.brows) brows.geometry = parts.brows;
				// from the pose it was grown in to the pose of the head now
				const lie = ({ turn, lean }: Lie) =>
					new Matrix4()
						.makeTranslation(...PIVOT)
						.multiply(new Matrix4().makeRotationZ(rad(lean)))
						.multiply(new Matrix4().makeRotationY(rad(turn)))
						.multiply(new Matrix4().makeTranslation(-PIVOT[0], -PIVOT[1], -PIVOT[2]));
				hairGroup.matrixAutoUpdate = false;
				hairGroup.matrix.copy(lie(options)).multiply(lie(parts.grown ?? options).invert());
			}
			headGroup.position.set(...PIVOT);
			head.position.set(-PIVOT[0], -PIVOT[1], -PIVOT[2]);
			brows.position.copy(head.position);
			headMarks.position.copy(head.position);
			headGroup.rotation.set(0, rad(options.turn), rad(options.lean), 'ZXY');
			figure.rotation.set(-rad(view.up), rad(view.yaw), 0, 'ZXY');
			marks.clear();
			headMarks.clear();
			if (look.marks) {
				const made = neckOf(shape, { ...options, vein: 0 });
				const { pit, knob, shoulder } = made.marks;
				const chin = headOf(shape).LEVELS.chin;
				marks.add(
					line(
						[
							[-shoulder[0], pit[1], pit[2]],
							[shoulder[0], pit[1], pit[2]]
						],
						'#c2410c'
					),
					...cross(pit, '#c2410c'),
					...cross(knob, '#7e22ce')
				);
				headMarks.add(
					line(
						[
							[-1.3, 0, 0],
							[1.3, 0, 0]
						],
						'#c2410c'
					),
					line(
						[
							[0, 1, 1],
							[0, chin, 1]
						],
						'#1d4ed8'
					),
					line(
						[
							[0, chin, 1],
							[0, chin - (1 - chin) / 3, 1]
						],
						'#15803d'
					)
				);
			}
			renderer.render(scene, camera);
			canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
		}
	};
}
export type Figures = ReturnType<typeof createFigures>;
