import { browHairsOf, lashesOf } from './face-hairs.ts';
import type { Order } from './forms.ts';
import { hairMesh, type HairMesh } from './hair-mesh.ts';
import { hairOf } from './hair.ts';
import type { Hairstyle } from './look.ts';

// 'face' is that of the brow hairs and the lashes
export type HairOrder = Order & { form: Exclude<Hairstyle, 'none'> | 'face' };
// an error belongs to one order, and the other one goes on
export type BuiltHair = { form: HairOrder['form'] } & (
	{ parts: HairMesh[] } | { parts?: undefined; error: string }
);

const TIP = { hair: 0.15, face: 0.05 };

const partsOf = ({ form, shape }: HairOrder) =>
	form === 'face'
		? [browHairsOf(shape), lashesOf(shape)].map((hairs) => hairMesh(hairs, TIP.face))
		: [hairMesh(hairOf(form, shape), TIP.hair)];

onmessage = ({ data }: MessageEvent<HairOrder>) => {
	const { form } = data;
	const send = (built: BuiltHair, transfer: Transferable[] = []) =>
		postMessage(built, { transfer });
	try {
		const parts = partsOf(data);
		send(
			{ form, parts },
			parts.flatMap((part) => Object.values(part).map(({ buffer }) => buffer))
		);
	} catch (error) {
		send({ form, error: String(error) });
	}
};
