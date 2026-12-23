// PROTOTYPE: one renderer paints every head on the page
import {
	AmbientLight,
	BufferAttribute,
	BufferGeometry,
	DirectionalLight,
	Mesh,
	MeshLambertMaterial,
	OrthographicCamera,
	Scene,
	WebGLRenderer
} from 'three';
import type { Shape } from '#lib/guides/head/field.ts';

export const FULL = 0.03;
export const ROUGH = 0.06;
export const formOf = (shape: Partial<Shape>, form = 'ears-inside') =>
	`${form}|${JSON.stringify(shape)}`;

type Built = { geometry: BufferGeometry; ms: number; waited: number };
type Job = { form: string; h: number; done: (built: Built) => void; asked: number };

function hire() {
	const worker = new Worker(new URL('./shape.worker.ts', import.meta.url), { type: 'module' });
	let job: Job | undefined;
	return {
		get free() {
			return !job;
		},
		run(next: Job, idle: () => void) {
			job = next;
			worker.onmessage = ({ data }) => {
				const geometry = new BufferGeometry();
				geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
				geometry.setAttribute('normal', new BufferAttribute(data.normals, 3));
				geometry.setIndex(new BufferAttribute(data.index, 1));
				job = undefined;
				next.done({ geometry, ms: data.ms, waited: performance.now() - next.asked });
				idle();
			};
			worker.postMessage({ id: 0, form: next.form, h: next.h });
		}
	};
}

export function createHeads(workers: number) {
	const crew = Array.from({ length: workers }, hire);
	const queue: Job[] = [];
	const next = () => {
		for (const one of crew) if (one.free && queue.length) one.run(queue.shift()!, next);
	};
	const cache = new Map<string, Promise<Built>>();
	const build = (form: string, h: number) =>
		new Promise<Built>((done) => {
			queue.push({ form, h, done, asked: performance.now() });
			next();
		});
	const renderer = new WebGLRenderer({ antialias: true, alpha: true });
	const scene = new Scene();
	const light = new DirectionalLight(undefined, 2.2);
	light.position.set(-1, 2, 3);
	const form = new Mesh(new BufferGeometry(), new MeshLambertMaterial({ color: '#e4e7ee' }));
	scene.add(new AmbientLight(undefined, 1.4), light, form);
	const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
	camera.position.z = 10;
	const rad = (d: number) => (d * Math.PI) / 180;
	return {
		build,
		kept(form: string) {
			if (!cache.has(form)) cache.set(form, build(form, FULL));
			return cache.get(form)!;
		},
		paint(
			canvas: HTMLCanvasElement,
			geometry: BufferGeometry,
			{ yaw, up }: { yaw: number; up: number },
			strong: boolean,
			zoom = 1
		) {
			const ratio = Math.min(devicePixelRatio, 2);
			const [w, h] = [canvas.clientWidth * ratio, canvas.clientHeight * ratio];
			if (!w || !h) return;
			canvas.width = w;
			canvas.height = h;
			renderer.setSize(w, h, false);
			const tall = 1.5 / zoom;
			// close-ups look at the face, whole heads at the middle of the head
			const middle = zoom > 1 ? -0.45 : -0.2;
			const across = zoom > 1 ? 0.85 * Math.sin(rad(yaw)) : 0;
			Object.assign(camera, {
				top: middle + tall,
				bottom: middle - tall,
				left: across - (tall * w) / h,
				right: across + (tall * w) / h
			});
			camera.updateProjectionMatrix();
			// the Stage light is soft; the strong one shows small changes of form
			if (strong) light.position.set(-3, 3, 1.5);
			else light.position.set(-1, 2, 3);
			(scene.children[0] as AmbientLight).intensity = strong ? 0.7 : 1.4;
			form.geometry = geometry;
			form.rotation.set(rad(-up), rad(yaw), 0, 'XYZ');
			renderer.render(scene, camera);
			canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
		}
	};
}
export type Heads = ReturnType<typeof createHeads>;
