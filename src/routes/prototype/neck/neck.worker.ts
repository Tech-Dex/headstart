import type { Shape } from '#lib/guides/head/field.ts';
import { mesh } from '#lib/guides/head/mesher.ts';
import { neckOf, type Neck } from '#lib/guides/head/prototype/neck.ts';

export type NeckJob = {
	shape: Partial<Shape>;
	neck: Neck;
	h: number;
	bent: boolean;
	torso?: boolean;
};
onmessage = ({ data: { shape, neck, h, bent, torso } }: MessageEvent<NeckJob>) => {
	const started = performance.now();
	const made = neckOf(shape, neck);
	const [from, to] = torso ? made.restBox : bent ? made.whole : made.box;
	const built = mesh(torso ? made.rest : made.field, h, from, to, torso || made.symmetric);
	const count = built.positions.length / 3;
	const share = new Float32Array(torso ? 0 : count);
	for (let i = 0; i < share.length; i++)
		share[i] = made.share([
			built.positions[3 * i]!,
			built.positions[3 * i + 1]!,
			built.positions[3 * i + 2]!
		]);
	postMessage(
		{ ms: performance.now() - started, ...built, share },
		{
			transfer: [built.positions.buffer, built.normals.buffer, built.index.buffer, share.buffer]
		}
	);
};
