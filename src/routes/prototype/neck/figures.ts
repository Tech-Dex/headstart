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
import NeckWorker from './neck.worker.ts?worker';

export const FULL = 0.03;
export const ROUGH = 0.06;
export type Parts = { head: BufferGeometry; neck: BufferGeometry; torso?: BufferGeometry };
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
	const make = () => new Mesh(undefined, material);
	const [head, neck, torso] = [make(), make(), make()];
	const figure = new Group();
	const headGroup = new Group();
	headGroup.add(head);
	const marks = new Group();
	const headMarks = new Group();
	headGroup.add(headMarks);
	figure.add(headGroup, neck, torso, marks);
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
			look: { strong: boolean; marks: boolean; close: boolean }
		) {
			const ratio = Math.min(devicePixelRatio, 2);
			const [w, h] = [canvas.clientWidth * ratio, canvas.clientHeight * ratio];
			if (!w || !h) return;
			canvas.width = w;
			canvas.height = h;
			renderer.setSize(w, h, false);
			const tall = look.close ? 1.25 : 2.5;
			const middle = look.close ? -1.45 : -1.4;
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
			headGroup.position.set(...PIVOT);
			head.position.set(-PIVOT[0], -PIVOT[1], -PIVOT[2]);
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
