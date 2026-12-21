import {
	AmbientLight,
	BufferAttribute,
	BufferGeometry,
	DirectionalLight,
	DoubleSide,
	Group,
	GreaterDepth,
	Mesh,
	MeshBasicMaterial,
	MeshLambertMaterial,
	OrthographicCamera,
	PerspectiveCamera,
	Scene,
	SphereGeometry,
	Vector3,
	WebGLRenderer
} from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import type { Show, View } from '#lib/guides/lesson.ts';
import { headField, normal } from './field.ts';
import type { Mesh as Built } from './mesher.ts';
import { eyeDistance, flatScale, type Camera, type Pose } from './projection.ts';

const WIDTH: Record<Show, number> = { bold: 3.5, normal: 2, faint: 1.25 };
const OPACITY: Record<Show, number> = { bold: 1, normal: 1, faint: 0.45 };
const PLANE_OPACITY: Record<Show, number> = { bold: 0.25, normal: 0.18, faint: 0.1 };
const HIDDEN = { width: 0.7, opacity: 0.45 };

const rad = (degrees: number) => (degrees * Math.PI) / 180;

export type Stage3D = ReturnType<typeof createStage>;

export function createStage(canvas: HTMLCanvasElement, labels: HTMLElement, onReady: () => void) {
	const token = (name: string) => getComputedStyle(canvas).getPropertyValue(name).trim();
	const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	const scene = new Scene();
	const head = new Group();
	const lines = new Group();
	const light = new DirectionalLight(undefined, 2.2);
	light.position.set(-1, 2, 3);
	scene.add(new AmbientLight(undefined, 1.4), light, head);

	const form = new Mesh(
		new BufferGeometry(),
		new MeshLambertMaterial({
			color: token('--canvas-form'),
			polygonOffset: true,
			polygonOffsetFactor: 1,
			polygonOffsetUnits: 1
		})
	);
	head.add(form, lines);

	const cache = new Map<string, BufferGeometry>();
	const asked = new Set<string>();
	const worker = new Worker(new URL('./mesh.worker.ts', import.meta.url), { type: 'module' });
	worker.onerror = (event) => console.error(`mesher: ${event.message}`);
	worker.onmessage = ({ data }: MessageEvent<Built & { form: string }>) => {
		performance.measure(`mesh ${data.form}`, `mesh ${data.form} start`);
		const geometry = new BufferGeometry();
		geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
		geometry.setAttribute('normal', new BufferAttribute(data.normals, 3));
		geometry.setIndex(new BufferAttribute(data.index, 1));
		cache.set(data.form, geometry);
		if (data.form === wanted) showForm(data.form);
	};

	let wanted = '';
	let ready = false;
	let size = { width: 1, height: 1 };
	let last: Parameters<typeof draw> | undefined;
	const marks: { el: HTMLElement; at: Vector3; normal: Vector3 }[] = [];

	function showForm(name: string) {
		form.geometry = cache.get(name)!;
		render();
		if (!ready) {
			ready = true;
			performance.measure('stage first frame');
			onReady();
		}
	}

	function setForm(name: string) {
		if (name === wanted) return;
		wanted = name;
		if (cache.has(name)) return showForm(name);
		if (asked.has(name)) return;
		asked.add(name);
		performance.mark(`mesh ${name} start`);
		worker.postMessage(name);
	}

	function clearLines() {
		for (const child of [...lines.children]) {
			lines.remove(child);
			const mesh = child as Mesh;
			mesh.geometry.dispose();
			(mesh.material as MeshBasicMaterial).dispose();
		}
		for (const { el } of marks.splice(0)) el.remove();
	}

	// shortcut: every line shows at once; draw a Step's new lines in (docs/design.md, States) with the new head opening.
	// shortcut: paper lines, the chord ticks and M's halo are not drawn; head ticket 07 draws them.
	function setLines(view: View) {
		clearLines();
		for (const line of view.lines) {
			if (line.kind === 'paper') continue;
			const show = view.show[line.id]!;
			const color = token(line.colour);
			if (line.kind === 'plane') {
				const fan = line.points.flatMap((p, i) => {
					const q = line.points[(i + 1) % line.points.length]!;
					return [0, 0, 0, ...p, ...q];
				});
				const geometry = new BufferGeometry();
				geometry.setAttribute('position', new BufferAttribute(new Float32Array(fan), 3));
				const plane = new Mesh(
					geometry,
					new MeshBasicMaterial({
						color,
						side: DoubleSide,
						transparent: true,
						opacity: PLANE_OPACITY[show],
						depthTest: false,
						depthWrite: false
					})
				);
				plane.renderOrder = 1;
				lines.add(plane);
				continue;
			}
			const pairs = line.points.slice(1).flatMap((p, i) => [...line.points[i]!, ...p]);
			for (const hidden of [true, false]) {
				const geometry = new LineSegmentsGeometry().setPositions(pairs);
				const material = new LineMaterial({
					color,
					linewidth: WIDTH[show] * (hidden ? HIDDEN.width : 1),
					transparent: true,
					opacity: OPACITY[show] * (hidden ? HIDDEN.opacity : 1),
					...(hidden && { depthFunc: GreaterDepth, depthWrite: false })
				});
				const segments = new LineSegments2(geometry, material);
				segments.renderOrder = hidden ? 2 : 3;
				lines.add(segments);
			}
		}
		for (const point of view.points) {
			const show = view.show[point.id]!;
			const dot = new Mesh(
				new SphereGeometry(show === 'bold' ? 0.035 : 0.025, 12, 8),
				new MeshBasicMaterial({ color: token('--line-ink') })
			);
			dot.position.set(...point.at);
			dot.renderOrder = 3;
			lines.add(dot);
			const el = document.createElement('span');
			el.textContent = point.label;
			el.className = show === 'bold' ? 'ui-strong' : 'ui';
			labels.append(el);
			marks.push({
				el,
				at: new Vector3(...point.at),
				normal: new Vector3(...normal(headField, point.at))
			});
		}
	}

	function makeCamera(camera: Camera, zoom: number) {
		const aspect = size.width / size.height;
		if (camera.kind === 'orthographic') {
			const scale = flatScale(size, zoom);
			const [x, y] = [size.width / 2 / scale, size.height / 2 / scale];
			const flat = new OrthographicCamera(-x, x, y, -y, 0.1, 20);
			flat.position.set(0, 0, 10);
			return flat;
		}
		const distance = eyeDistance(camera.fov, size, zoom);
		const lens = new PerspectiveCamera(
			camera.fov,
			aspect,
			Math.max(0.01, distance - 3),
			distance + 3
		);
		lens.position.set(0, 0, distance);
		return lens;
	}

	function render() {
		if (!last) return;
		const [, pose, camera, zoom] = last;
		head.rotation.set(-rad(pose.up), rad(pose.yaw), rad(pose.roll), 'ZXY');
		head.updateMatrixWorld();
		const eye = makeCamera(camera, zoom);
		renderer.render(scene, eye);
		for (const { el, at, normal } of marks) {
			const p = at.clone().applyMatrix4(head.matrixWorld);
			const n = normal.clone().transformDirection(head.matrixWorld);
			const toEye =
				eye instanceof OrthographicCamera ? new Vector3(0, 0, 1) : eye.position.clone().sub(p);
			el.hidden = n.dot(toEye) <= 0;
			p.project(eye);
			el.style.left = `${((p.x + 1) / 2) * size.width}px`;
			el.style.top = `${((1 - p.y) / 2) * size.height}px`;
		}
	}

	let drawn: View | undefined;
	function draw(view: View, pose: Pose, camera: Camera, zoom: number) {
		last = [view, pose, camera, zoom];
		if (view !== drawn) {
			drawn = view;
			setLines(view);
			setForm(view.form);
		}
		render();
	}

	return {
		draw,
		resize(width: number, height: number) {
			size = { width: Math.max(1, width), height: Math.max(1, height) };
			renderer.setSize(size.width, size.height, false);
			render();
		},
		dispose() {
			worker.terminate();
			clearLines();
			for (const geometry of cache.values()) geometry.dispose();
			form.material.dispose();
			renderer.dispose();
		}
	};
}
