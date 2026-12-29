// one form per Step that adds to the figure, in the order of the Lesson
export const NECK_FORMS = [
	'torso',
	'tube',
	'collarbones',
	'side-muscle',
	'side-muscle-end',
	'trapezius',
	'throat',
	'vein'
] as const;
export type NeckForm = (typeof NECK_FORMS)[number];
export const FINISHED_NECK: NeckForm = 'vein';
