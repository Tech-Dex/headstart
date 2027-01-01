import { view, type Records, type Vec3, type View } from '#lib/guides/lesson.ts';
import type { Head } from './field.ts';
import { pupilsAt, type Gaze } from './gaze.ts';

export const SKIN_TONES = [
	{ id: 'light', label: 'Light', colour: '--skin-light' },
	{ id: 'fair', label: 'Fair', colour: '--skin-fair' },
	{ id: 'tan', label: 'Tan', colour: '--skin-tan' },
	{ id: 'brown', label: 'Brown', colour: '--skin-brown' },
	{ id: 'deep', label: 'Deep', colour: '--skin-deep' },
	{ id: 'dark', label: 'Dark', colour: '--skin-dark' }
] as const;
export type SkinTone = (typeof SKIN_TONES)[number]['id'];
export const LIGHT: SkinTone = 'light';

export const HAIRSTYLES = [
	{ id: 'none', label: 'None' },
	{ id: 'cropped', label: 'Cropped' },
	{ id: 'side-part', label: 'Side part' },
	{ id: 'chin-length', label: 'Chin length' },
	{ id: 'long', label: 'Long' },
	{ id: 'curls', label: 'Curls' },
	{ id: 'tied-back', label: 'Tied back' }
] as const;
export type Hairstyle = (typeof HAIRSTYLES)[number]['id'];
export const NO_HAIR: Hairstyle = 'none';

export const HAIR_COLOURS = [
	{ id: 'black', label: 'Black', colour: '--hair-black' },
	{ id: 'dark-brown', label: 'Dark brown', colour: '--hair-dark-brown' },
	{ id: 'brown', label: 'Brown', colour: '--hair-brown' },
	{ id: 'red', label: 'Red', colour: '--hair-red' },
	{ id: 'blond', label: 'Blond', colour: '--hair-blond' },
	{ id: 'grey', label: 'Grey', colour: '--hair-grey' }
] as const;
export type HairColour = (typeof HAIR_COLOURS)[number]['id'];
export const BROWN_HAIR: HairColour = 'brown';

export type Look = { skin: SkinTone; hairstyle: Hairstyle; hairColour: HairColour };

// Where the hair begins: how far round the head from the front, as an angle, and how high. Set by eye.
export const HAIRLINE: readonly (readonly [number, number])[] = [
	[0, 0.68],
	[0.35, 0.7],
	[0.62, 0.68],
	[0.85, 0.5],
	[1.05, 0.24],
	[1.2, 0.06],
	[1.33, -0.2],
	[1.5, -0.24],
	[1.58, 0.03],
	[1.98, 0.03],
	[2.12, -0.42],
	[2.4, -0.7],
	[Math.PI, -0.76]
];
export function hairlineAt([x, , z]: Vec3) {
	const angle = Math.atan2(Math.abs(x), z);
	const next = Math.max(
		1,
		HAIRLINE.findIndex(([at]) => at >= angle)
	);
	const [[from, low], [to, high]] = [HAIRLINE[next - 1]!, HAIRLINE[next]!];
	return low + ((high - low) * (angle - from)) / (to - from);
}

// the Finished look hides every line, so only a Step that needs none of them can show it
export const showsLook = (step: { slug: string } | undefined) => !step || step.slug === 'outline';

// what the Stage draws under the look: the form, without a line, a mark or a shade
export const bareView = ({ form, body }: View, records: Records) => view({}, form, records, body);

const LIP_PLACES = 32;

// where the colours of the face go on this head
export function paintOf(head: Head, gaze: Gaze) {
	const { EYE, MOUTH, MOUTH_LEVEL, lipEdges } = head;
	const { pupil, 'far-pupil': far } = pupilsAt(head, gaze);
	return {
		mouth: { half: MOUTH.half, level: MOUTH_LEVEL },
		// how high the upper and how low the lower lip reaches, at even steps from the middle out to the corner
		lips: Array.from({ length: LIP_PLACES + 1 }, (_, i): [number, number] => {
			const { upper, lower } = lipEdges((i / LIP_PLACES) * MOUTH.half);
			return [upper, lower];
		}),
		eye: EYE,
		irises: [pupil, far] as readonly [Vec3, Vec3]
	};
}
