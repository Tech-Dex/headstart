import {
	CustomBlending,
	Mesh,
	PlaneGeometry,
	ShaderMaterial,
	SrcAlphaFactor,
	ZeroFactor
} from 'three';

// Makes all that is on the canvas weaker when its turn comes: the figure, drawn solid before it, fades as one
// surface. The depth stays, so the lines after it are covered as before.
export function figureVeil() {
	const strength = { value: 1 };
	const veil = new Mesh(
		new PlaneGeometry(2, 2),
		new ShaderMaterial({
			uniforms: { strength },
			vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
			fragmentShader:
				'uniform float strength;\nvoid main() { gl_FragColor = vec4( 0.0, 0.0, 0.0, strength ); }',
			blending: CustomBlending,
			blendSrc: ZeroFactor,
			blendDst: SrcAlphaFactor,
			depthTest: false,
			depthWrite: false
		})
	);
	veil.frustumCulled = false;
	// three.js draws solid things first, in this order: after the figure (0), before the dots of the points (3)
	veil.renderOrder = 0.5;
	veil.visible = false;
	return {
		veil,
		set(to: number) {
			strength.value = to;
			veil.visible = to < 1;
		},
		dispose() {
			veil.geometry.dispose();
			veil.material.dispose();
		}
	};
}
