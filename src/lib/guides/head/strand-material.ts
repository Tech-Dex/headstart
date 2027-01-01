import { Color, DoubleSide, MeshLambertMaterial } from 'three';

const VERTEX = /* glsl */ `
	attribute vec3 strand, along;
	varying vec3 vStrand, vAlong;`;
const PLACED = /* glsl */ `
	vStrand = strand;
	vAlong = normalMatrix * along;`;
const FRAGMENT = /* glsl */ `
	varying vec3 vStrand, vAlong;
	uniform float shine;`;
// Set by eye: the single hairs in a lock of hair, and its darker root
const COLOUR = /* glsl */ `
	float hairs = 0.86 + 0.14 * sin(vStrand.x * 17.0 + vStrand.z * 40.0) * sin(vStrand.x * 7.0 + vStrand.z * 90.0);
	diffuseColor.rgb *= vStrand.z * hairs * mix(0.72, 1.05, smoothstep(0.0, 0.35, vStrand.y));`;
// a strip is seen from both sides, and its sides turn away
const NORMAL = /* glsl */ `
	normal = normalize(vNormal);
	if (normal.z < 0.0) normal = -normal;`;
// a soft band where the hairs turn to the light
const SHINE = /* glsl */ `
	vec3 toLight = directionalLights[0].direction;
	float turned = dot(normalize(vAlong), normalize(toLight + geometryViewDir));
	float band = pow(sqrt(max(0.0, 1.0 - turned * turned)), 40.0) * max(0.0, dot(normal, toLight));
	reflectedLight.directDiffuse += shine * band * (0.35 * diffuse + 0.05) * hairs;`;

// The material of hair, in the light of the Stage.
export function strandMaterial(colour: string, shines: number) {
	const shine = { value: shines };
	const material = new MeshLambertMaterial({ color: new Color(colour), side: DoubleSide });
	material.onBeforeCompile = (shader) => {
		shader.uniforms.shine = shine;
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', `#include <common>\n${VERTEX}`)
			.replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACED}`);
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', `#include <common>\n${FRAGMENT}`)
			.replace('#include <color_fragment>', COLOUR)
			.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n${NORMAL}`)
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${SHINE}`);
	};
	return { material, shine };
}
