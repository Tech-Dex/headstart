// Each one is the form before it with one part more, in the order of the Lesson. The tube stands alone; no Step shows
// it with the torso and without the collarbones.
export const NECK_FORMS = [
	'tube',
	'torso',
	'collarbones',
	'side-muscle',
	'side-muscle-end',
	'trapezius',
	'throat',
	'vein'
] as const;
export type NeckForm = (typeof NECK_FORMS)[number];
// the Stage can shade what these add to the form before them
export const SHADED_FORMS: readonly NeckForm[] = ['trapezius', 'throat'];
export const FINISHED_NECK: NeckForm = 'vein';
