// PROTOTYPE: everything the Finished look adds to a head Group
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DoubleSide,
	type Group,
	Mesh,
	MeshLambertMaterial,
	ShaderMaterial,
	Vector2,
	Vector3
} from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { headOf } from '../field.ts';
import { EDGE } from './hair.ts';
import { HAIRS, SKINS, type Look } from './looks.ts';

const SKIN_HEAD = /* glsl */ `
	varying vec3 vAt;
	uniform vec3 uSkin, uLip, uHair, uGaze;
	uniform float uCap, uEyes;
	uniform vec2 uEdge[${EDGE.length}];
	float edgeAt(vec3 p) {
		float a = atan(abs(p.x), p.z);
		for (int i = 1; i < ${EDGE.length}; i++)
			if (a <= uEdge[i].x) return mix(uEdge[i-1].y, uEdge[i].y, (a - uEdge[i-1].x) / (uEdge[i].x - uEdge[i-1].x));
		return uEdge[${EDGE.length - 1}].y;
	}`;
const skinColour = ({ EYE, LEVELS, MOUTH, MOUTH_LEVEL }: ReturnType<typeof headOf>) => /* glsl */ `
	vec3 tone = uSkin;
	float ax = abs(vAt.x);
	float half_ = ${MOUTH.half.toFixed(5)}, lip = ${((LEVELS.nose - LEVELS.chin) / 6).toFixed(5)};
	float t = ax / (half_ * 0.25), u = (ax - half_ * 0.25) / (half_ * 0.75);
	float up = t < 1.0 ? lip * mix(0.8, 1.0, smoothstep(0.0, 1.0, t)) : lip * (1.0 - u) * (1.0 + 0.4 * u);
	float low = lip * (1.0 - (ax / half_) * (ax / half_));
	float dy = vAt.y - (${MOUTH_LEVEL.toFixed(5)});
	float inside = min(up - dy, dy + low);
	float mouth = smoothstep(-0.006, 0.008, inside) * step(ax, half_) * step(0.5, vAt.z);
	tone = mix(tone, uLip, mouth);
	tone *= 1.0 - 0.45 * mouth * (1.0 - smoothstep(0.003, 0.012, abs(dy + 0.004)));
	vec3 eye = vec3(ax, vAt.y, vAt.z) - vec3(${EYE.centre.map((v) => v.toFixed(5)).join(',')});
	float r = length(eye) / ${EYE.radius.toFixed(5)};
	float ball = step(r, 1.06) * step(0.0, eye.z) * step(0.5, uEyes);
	vec3 look = normalize(vec3(vAt.x < 0.0 ? -uGaze.x : uGaze.x, uGaze.yz));
	float away = length(eye / (r * ${EYE.radius.toFixed(5)}) - look);
	vec3 white = vec3(0.86, 0.85, 0.83);
	vec3 iris = mix(vec3(0.16, 0.075, 0.03), vec3(0.035, 0.018, 0.01), smoothstep(0.38, 0.5, away));
	iris = mix(vec3(0.004), iris, smoothstep(0.18, 0.21, away));
	white = mix(white, mix(iris, white, smoothstep(0.48, 0.52, away)), step(1.5, uEyes));
	tone = mix(tone, white, ball);
	float cap = uCap * smoothstep(-0.03, 0.05, vAt.y - edgeAt(vAt)) * (1.0 - step(0.79, ax));
	tone = mix(tone, uHair * 0.8, cap);
	diffuseColor.rgb = tone;`;

const HAIR_VERTEX = /* glsl */ `
	attribute vec3 lock;
	attribute vec3 along;
	varying vec3 vN, vT, vLock;
	void main() {
		vN = normalize(mat3(modelMatrix) * normal);
		vT = normalize(mat3(modelMatrix) * along);
		vLock = lock;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}`;
// the light of the Stage, plus a soft band where strands turn to it
const HAIR_FRAGMENT = /* glsl */ `
	uniform vec3 uHair;
	uniform float uShine;
	varying vec3 vN, vT, vLock;
	void main() {
		vec3 n = normalize(vN);
		if (n.z < 0.0) n = -n;
		vec3 l = normalize(vec3(-1.0, 2.0, 3.0));
		float strand = 0.86 + 0.14 * sin(vLock.x * 17.0 + vLock.z * 40.0) * sin(vLock.x * 7.0 + vLock.z * 90.0);
		vec3 c = uHair * vLock.z * strand * mix(0.72, 1.05, smoothstep(0.0, 0.35, vLock.y));
		float lit = (1.4 + 2.2 * max(0.0, dot(n, l))) / 3.14159;
		float th = dot(normalize(vT), normalize(l + vec3(0.0, 0.0, 1.0)));
		float shine = pow(sqrt(max(0.0, 1.0 - th * th)), 40.0) * max(0.0, dot(n, l));
		gl_FragColor = vec4(c * lit + uShine * shine * (0.35 * uHair + 0.05) * strand, 1.0);
		#include <colorspace_fragment>
	}`;

type Data = {
	key: string;
	ms: number;
	positions: Float32Array;
	normals: Float32Array;
	index?: Uint32Array;
	lock?: Float32Array;
	along?: Float32Array;
};

export function finishOf(head: ReturnType<typeof headOf>) {
	const uniforms = {
		uSkin: { value: new Color() },
		uLip: { value: new Color() },
		uHair: { value: new Color() },
		uGaze: { value: new Vector3(0, 0, 1) },
		uCap: { value: 0 },
		uEyes: { value: 2 },
		uShine: { value: 1 },
		uEdge: { value: EDGE.map(([a, y]) => new Vector2(a, y)) }
	};
	const skin = new MeshLambertMaterial({
		polygonOffset: true,
		polygonOffsetFactor: 1,
		polygonOffsetUnits: 1
	});
	skin.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', `#include <common>\n${SKIN_HEAD}`)
			.replace('#include <color_fragment>', skinColour(head));
	};
	const strands = new ShaderMaterial({
		uniforms,
		vertexShader: HAIR_VERTEX,
		fragmentShader: HAIR_FRAGMENT,
		side: DoubleSide
	});
	return { uniforms, skin, strands };
}

export function createFinish(head: Group, onChange: () => void) {
	const worker = new Worker(new URL('./hair.worker.ts', import.meta.url), { type: 'module' });
	const { uniforms, skin, strands } = finishOf(headOf({}));
	const clay = new MeshLambertMaterial();
	const drawn = new LineMaterial({ vertexColors: true, linewidth: 1.3 });
	const built = new Map<string, { data: Data; object: Mesh | LineSegments2 }>();
	const asked = new Set<string>();
	let wanted: string[] = [];
	const times: Record<string, number> = {};

	worker.onerror = (event) => console.error(`hair: ${event.message}`);
	worker.onmessage = ({ data }: MessageEvent<Data>) => {
		let object: Mesh | LineSegments2;
		if (data.key.endsWith('strokes')) {
			const geometry = new LineSegmentsGeometry();
			geometry.setPositions(data.positions);
			geometry.setColors(data.normals);
			object = new LineSegments2(geometry, drawn);
		} else {
			const geometry = new BufferGeometry();
			geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
			geometry.setAttribute('normal', new BufferAttribute(data.normals, 3));
			if (data.lock) geometry.setAttribute('lock', new BufferAttribute(data.lock, 3));
			if (data.along) geometry.setAttribute('along', new BufferAttribute(data.along, 3));
			geometry.setIndex(new BufferAttribute(data.index!, 1));
			object = new Mesh(geometry, data.lock ? strands : clay);
		}
		object.frustumCulled = false;
		head.add(object);
		built.set(data.key, { data, object });
		times[data.key] = data.ms;
		performance.measure(`hair ${data.key}`, {
			start: performance.now() - data.ms,
			end: performance.now()
		});
		show();
		onChange();
	};
	const show = () => {
		for (const [key, { object }] of built) object.visible = wanted.includes(key);
	};
	const ask = (key: string, message: object) => {
		wanted.push(key);
		if (asked.has(key)) return;
		asked.add(key);
		worker.postMessage({ key, ...message });
	};
	return {
		skin,
		times,
		get ready() {
			return wanted.every((key) => built.has(key));
		},
		get triangles() {
			return wanted.reduce((sum, key) => sum + (built.get(key)?.data.index?.length ?? 0) / 3, 0);
		},
		set(look: Look) {
			wanted = [];
			if (look.on) {
				uniforms.uSkin.value.set(SKINS[look.skin]);
				const { r, g, b } = uniforms.uSkin.value;
				uniforms.uLip.value.setRGB(
					r * (1 - 0.25 * look.lips),
					g * (1 - 0.78 * look.lips),
					b * (1 - 0.7 * look.lips)
				);
				uniforms.uHair.value.set(HAIRS[look.hair]);
				uniforms.uEyes.value = { skin: 0, white: 1, iris: 2 }[look.eyes];
				uniforms.uCap.value = look.style === 'None' ? 0 : 1;
				uniforms.uShine.value = look.style === 'Curls' ? 0.3 : 1;
				clay.color.set(HAIRS[look.hair]);
				drawn.color.set(HAIRS[look.hair]);
				if (look.brows) ask(`brows ${look.brows}`, { brows: look.brows });
				if (look.style !== 'None')
					ask(`${look.style} ${look.way}`, { look: { style: look.style, way: look.way } });
			}
			show();
		},
		resize: (width: number, height: number) => drawn.resolution.set(width, height),
		dispose: () => worker.terminate()
	};
}
