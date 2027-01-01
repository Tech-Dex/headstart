import { Color, Matrix4, MeshLambertMaterial, Vector2, Vector3 } from 'three';
import { SLICE_OUT } from '#lib/guides/head/form/ball.ts';
import { HAIRLINE, type paintOf } from './look.ts';

type Paint = ReturnType<typeof paintOf>;
const EYE_COLOURS = {
	eyeWhite: '--eye-white',
	iris: '--eye-iris',
	irisRim: '--eye-iris-rim',
	pupil: '--eye-pupil'
} as const;

const SCALP_HEAD = /* glsl */ `
	varying vec3 vPlace;
	uniform vec2 hairline[${HAIRLINE.length}];
	uniform vec3 hairColour;
	uniform float haired;
	float hairlineAt(vec3 p) {
		float angle = atan(abs(p.x), p.z);
		for (int i = 1; i < ${HAIRLINE.length}; i++)
			if (angle <= hairline[i].x)
				return mix(hairline[i - 1].y, hairline[i].y, (angle - hairline[i - 1].x) / (hairline[i].x - hairline[i - 1].x));
		return hairline[${HAIRLINE.length - 1}].y;
	}`;
// the skin between the locks of hair, a little darker than they are; the ears stand out further than the scalp
const SCALP = /* glsl */ `
	float scalp = haired * smoothstep(-0.03, 0.05, vPlace.y - hairlineAt(vPlace));
	scalp *= 1.0 - step(${(SLICE_OUT + 0.04).toFixed(3)}, abs(vPlace.x));
	diffuseColor.rgb = mix(diffuseColor.rgb, 0.8 * hairColour, scalp);`;

const HEAD = (places: number) => /* glsl */ `
	uniform vec2 mouth, lips[${places}];
	uniform vec3 eye, irises[2], eyeWhite, iris, irisRim, pupil;
	uniform float eyeRadius;`;

// Set by eye, like all colours of the look: how red the lips are, the dark line where they meet, the sizes in the iris
const COLOUR = (places: number) => /* glsl */ `
	float aside = abs(vPlace.x);
	float above = vPlace.y - mouth.y;
	float at = min(aside / mouth.x, 1.0) * ${(places - 1).toFixed(1)};
	int place = min(int(at), ${places - 2});
	vec2 lip = mix(lips[place], lips[place + 1], at - float(place));
	float red = smoothstep(-0.006, 0.008, min(lip.x - above, above + lip.y));
	red *= step(aside, mouth.x) * step(0.0, vPlace.z);
	diffuseColor.rgb *= mix(vec3(1.0), vec3(0.875, 0.61, 0.65), red);
	diffuseColor.rgb *= 1.0 - 0.45 * red * (1.0 - smoothstep(0.003, 0.012, abs(above + 0.004)));

	vec3 middle = vec3(vPlace.x < 0.0 ? -eye.x : eye.x, eye.yz);
	vec3 out_ = vPlace - middle;
	// the lids stand a quarter further out than the eyeball
	float far = length(out_) / eyeRadius;
	float soft = clamp(fwidth(far), 0.001, 0.05);
	float ball = (1.0 - smoothstep(1.06 - soft, 1.06 + soft, far)) * step(0.0, out_.z);
	vec3 aim = (vPlace.x < 0.0 ? irises[1] : irises[0]) - middle;
	float away = distance(normalize(out_), aim / eyeRadius);
	vec3 round_ = mix(iris, irisRim, smoothstep(0.38, 0.5, away));
	round_ = mix(pupil, round_, smoothstep(0.18, 0.21, away));
	diffuseColor.rgb = mix(diffuseColor.rgb, mix(round_, eyeWhite, smoothstep(0.48, 0.52, away)), ball);`;

type Options = ConstructorParameters<typeof MeshLambertMaterial>[0];
type Uniforms = Record<string, { value: unknown }>;

// toHead turns a place of the mesh into one of the head
function skin(options: Options, uniforms: Uniforms, toHead: Matrix4, head: string, colour: string) {
	const material = new MeshLambertMaterial(options);
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms, { toHead: { value: toHead } });
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nuniform mat4 toHead;\nvarying vec3 vPlace;')
			.replace(
				'#include <begin_vertex>',
				'#include <begin_vertex>\nvPlace = (toHead * vec4(position, 1.0)).xyz;'
			);
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', `#include <common>\n${SCALP_HEAD}${head}`)
			.replace('#include <color_fragment>', SCALP + colour);
	};
	// one function makes two different programs
	material.customProgramCacheKey = () => head;
	return material;
}

// The skin of the head with lips and eyes on it, in the places of paintOf(), and that of the body. Both have a
// painted scalp up to the hairline while there is hair.
export function paintedSkin(
	token: (name: string) => string,
	options: Options,
	first: Paint,
	bodyToHead: Matrix4
) {
	const places = first.lips.length;
	const scalp = {
		hairline: { value: HAIRLINE.map((at) => new Vector2(...at)) },
		hairColour: { value: new Color() },
		haired: { value: 0 }
	};
	const uniforms = {
		...scalp,
		mouth: { value: new Vector2() },
		lips: { value: first.lips.map(() => new Vector2()) },
		eye: { value: new Vector3() },
		eyeRadius: { value: 1 },
		irises: { value: [new Vector3(), new Vector3()] },
		...Object.fromEntries(
			Object.entries(EYE_COLOURS).map(([name, colour]) => [
				name,
				{ value: new Color(token(colour)) }
			])
		)
	};
	const head = skin(options, uniforms, new Matrix4(), HEAD(places), COLOUR(places));
	const body = skin(options, scalp, bodyToHead, '', '');
	function paint({ mouth, lips, eye, irises }: Paint) {
		uniforms.mouth.value.set(mouth.half, mouth.level);
		lips.forEach((lip, i) => uniforms.lips.value[i]!.set(...lip));
		uniforms.eye.value.set(...eye.centre);
		uniforms.eyeRadius.value = eye.radius;
		irises.forEach((at, i) => uniforms.irises.value[i]!.set(...at));
	}
	paint(first);
	return {
		head,
		body,
		paint,
		tint(colour: string) {
			head.color.set(colour);
			body.color.set(colour);
		},
		// with no colour there is no hair
		paintScalp(colour: string | undefined) {
			scalp.haired.value = colour ? 1 : 0;
			if (colour) scalp.hairColour.value.set(colour);
		},
		dispose() {
			head.dispose();
			body.dispose();
		}
	};
}
