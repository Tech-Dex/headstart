import { browHairsOf, lashesOf } from './face-hairs.ts';
import type { Order } from './forms.ts';
import { hairMesh, type HairMesh } from './hair-mesh.ts';
import { locksOf } from './hair.ts';
import type { Hairstyle } from './look.ts';

// 'face' is that of the brow hairs and the lashes
export type HairOrder = Order & { form: Exclude<Hairstyle, 'none'> | 'face' };
export type BuiltHair = { form: HairOrder['form']; parts: HairMesh[] };

const TIP = { hair: 0.15, face: 0.05 };

onmessage = ({ data: { form, shape } }: MessageEvent<HairOrder>) => {
	const parts =
		form === 'face'
			? [browHairsOf(shape), lashesOf(shape)].map((hairs) => hairMesh(hairs, TIP.face))
			: [hairMesh(locksOf(form, shape), TIP.hair)];
	const built: BuiltHair = { form, parts };
	postMessage(built, {
		transfer: parts.flatMap((part) => Object.values(part).map(({ buffer }) => buffer))
	});
};
