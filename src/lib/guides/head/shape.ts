import type { Setting } from '#lib/guides/lesson.ts';

// change from Neutral, as a share; noseTip in degrees, noseBridge, chinForward and cheeks in R; adamsApple is 1 or 0 and
// has no slider
export const NEUTRAL = {
	chinLength: 0,
	chinWidth: 0,
	chinForward: 0,
	jawWidth: 0,
	cheekbones: 0,
	cheeks: 0,
	eyeOpening: 0,
	hollowSize: 0,
	eyeSpacing: 0,
	browHeight: 0,
	browArch: 0,
	browThickness: 0,
	// PROTOTYPE: 0 today, 1 A, 2 B, 3 C
	browForm: 0,
	noseWidth: 0,
	noseOut: 0,
	noseTip: 0,
	noseBridge: 0,
	mouthWidth: 0,
	upperLip: 0,
	lowerLip: 0,
	mouthForward: 0,
	earLength: 0,
	earsOut: 0,
	neckWidth: 0,
	adamsApple: 0
};
export type Shape = Readonly<typeof NEUTRAL>;

const MAN: Shape = {
	...NEUTRAL,
	chinLength: 0.03,
	chinWidth: 0.07,
	jawWidth: 0.05,
	cheekbones: -0.4,
	eyeOpening: -0.09,
	browHeight: -0.35,
	browArch: -0.3,
	browThickness: 0.4,
	noseWidth: 0.06,
	noseTip: -5,
	upperLip: -0.06,
	lowerLip: -0.06,
	earLength: 0.03,
	earsOut: 0.12,
	neckWidth: 0.06,
	adamsApple: 1
};
const WOMAN: Shape = {
	...NEUTRAL,
	chinLength: -0.03,
	chinWidth: -0.07,
	jawWidth: -0.05,
	cheekbones: 0.4,
	eyeOpening: 0.09,
	browHeight: 0.35,
	browArch: 0.3,
	browThickness: -0.3,
	noseWidth: -0.06,
	noseTip: 5,
	upperLip: 0.06,
	lowerLip: 0.06,
	earLength: -0.03,
	earsOut: -0.12,
	neckWidth: -0.07
};

export const STARTING_POINTS = [
	{ id: 'neutral', label: 'Neutral', shape: NEUTRAL },
	{ id: 'man', label: 'Man', shape: MAN },
	{ id: 'woman', label: 'Woman', shape: WOMAN }
] as const satisfies readonly { id: string; label: string; shape: Shape }[];
export type StartingPoint = (typeof STARTING_POINTS)[number];

export const SHAPE_PARTS = [
	{ id: 'face', label: 'Face' },
	{ id: 'eyes', label: 'Eyes' },
	{ id: 'nose', label: 'Nose' },
	{ id: 'ears', label: 'Ears' },
	{ id: 'mouth', label: 'Mouth' }
] as const;
export type ShapePart = (typeof SHAPE_PARTS)[number]['id'];

const share = { step: 0.01, default: 0 };
type ShapeSetting = Setting & {
	id: keyof Shape;
	part: ShapePart;
	// a share unless given
	unit?: '°' | 'R';
	// the words at its low and its high end
	ends?: readonly [string, string];
};
export const SHAPE_SETTINGS: readonly ShapeSetting[] = [
	{ id: 'chinLength', part: 'face', label: 'Chin length', min: -0.1, max: 0.1, ...share },
	{ id: 'chinWidth', part: 'face', label: 'Chin width', min: -0.2, max: 0.2, ...share },
	{
		id: 'chinForward',
		part: 'face',
		label: 'Chin comes forward',
		min: -0.1,
		max: 0.1,
		...share,
		unit: 'R',
		ends: ['back', 'forward']
	},
	{ id: 'jawWidth', part: 'face', label: 'Jaw width', min: -0.1, max: 0.1, ...share },
	{ id: 'cheekbones', part: 'face', label: 'Cheekbones', min: -1, max: 1, ...share },
	{ id: 'eyeOpening', part: 'eyes', label: 'Eye opening', min: -0.25, max: 0.25, ...share },
	{ id: 'hollowSize', part: 'eyes', label: 'Hollow size', min: -0.1, max: 0.1, ...share },
	{ id: 'eyeSpacing', part: 'eyes', label: 'Eye spacing', min: -0.1, max: 0.1, ...share },
	{ id: 'browHeight', part: 'eyes', label: 'Brow height', min: -0.5, max: 0.5, ...share },
	{ id: 'browArch', part: 'eyes', label: 'Brow arch', min: -1, max: 1, ...share },
	{ id: 'browThickness', part: 'eyes', label: 'Brow thickness', min: -0.5, max: 0.5, ...share },
	{
		id: 'browForm',
		part: 'eyes',
		label: 'PROTOTYPE brow form',
		min: 0,
		max: 3,
		step: 1,
		default: 0
	},
	{ id: 'noseWidth', part: 'nose', label: 'Nose width', min: -0.15, max: 0.15, ...share },
	{ id: 'noseOut', part: 'nose', label: 'Nose stands out', min: -0.15, max: 0.15, ...share },
	{
		id: 'noseTip',
		part: 'nose',
		label: 'Nose tip',
		min: -15,
		max: 15,
		step: 1,
		default: 0,
		unit: '°',
		ends: ['down', 'up']
	},
	{
		id: 'noseBridge',
		part: 'nose',
		label: 'Nose bridge',
		min: -0.04,
		max: 0.04,
		step: 0.005,
		default: 0,
		unit: 'R',
		ends: ['dip', 'bump']
	},
	{ id: 'mouthWidth', part: 'mouth', label: 'Mouth width', min: -0.15, max: 0.15, ...share },
	{ id: 'upperLip', part: 'mouth', label: 'Upper lip', min: -0.25, max: 0.25, ...share },
	{ id: 'lowerLip', part: 'mouth', label: 'Lower lip', min: -0.25, max: 0.25, ...share },
	{
		id: 'mouthForward',
		part: 'mouth',
		label: 'Mouth comes forward',
		min: -0.25,
		max: 0.25,
		...share
	},
	{ id: 'earLength', part: 'ears', label: 'Ear length', min: -0.15, max: 0.15, ...share },
	{ id: 'earsOut', part: 'ears', label: 'Ears stand out', min: -0.5, max: 0.5, ...share },
	{
		id: 'cheeks',
		part: 'face',
		label: 'Cheeks',
		min: -0.14,
		max: 0.18,
		...share,
		unit: 'R',
		ends: ['hollow', 'full']
	},
	{ id: 'neckWidth', part: 'face', label: 'Neck width', min: -0.15, max: 0.15, ...share }
];

export function fromNeutral(value: number, unit: ShapeSetting['unit']) {
	const sign = value > 0 ? '+' : '';
	if (unit === 'R') return `${sign}${Number(value.toFixed(3))} R`;
	if (unit === '°') return `${sign}${Math.round(value)}°`;
	return `${sign}${Math.round(value * 100)}%`;
}

const partsOnly = (shape: Shape, parts: readonly ShapePart[]): Shape => ({
	...NEUTRAL,
	...Object.fromEntries(
		SHAPE_SETTINGS.filter(({ part }) => parts.includes(part)).map(({ id }) => [id, shape[id]])
	)
});

// the settings that the neck follows: two shapes that differ elsewhere only have the same neck
export const faceOnly = (shape: Shape): Shape => ({
	...partsOnly(shape, ['face']),
	adamsApple: shape.adamsApple
});

// two shapes that differ in the neck only have the same head
export const headOnly = (shape: Shape): Shape => ({ ...shape, neckWidth: 0, adamsApple: 0 });

// the settings that the hair follows, and those that the brow hairs and the lashes follow
export const hairOnly = (shape: Shape): Shape => headOnly(partsOnly(shape, ['face', 'ears']));
// with the neck on, hair lies on that too
export const hairOnNeck = (shape: Shape): Shape => ({
	...hairOnly(shape),
	neckWidth: shape.neckWidth,
	adamsApple: shape.adamsApple
});
export const browsAndEyesOnly = (shape: Shape): Shape =>
	headOnly(partsOnly(shape, ['face', 'eyes', 'nose']));

export const shapeKey = (shape: Shape) => Object.values(shape).join(' ');

// what the neck takes from the learner's shape
export type NeckShape = Pick<Shape, 'neckWidth' | 'adamsApple'>;
