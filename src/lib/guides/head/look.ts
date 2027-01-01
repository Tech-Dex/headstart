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
