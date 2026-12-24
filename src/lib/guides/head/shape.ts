import type { Setting } from '#lib/guides/lesson.ts';

// change from Neutral, as a share; noseTip in degrees, noseBridge in R
export const NEUTRAL = {
	chinLength: 0,
	chinWidth: 0,
	jawWidth: 0,
	cheekbones: 0,
	eyeOpening: 0,
	hollowSize: 0,
	eyeSpacing: 0,
	browHeight: 0,
	browArch: 0,
	browThickness: 0,
	noseWidth: 0,
	noseOut: 0,
	noseTip: 0,
	noseBridge: 0,
	mouthWidth: 0,
	upperLip: 0,
	lowerLip: 0,
	mouthForward: 0,
	earLength: 0,
	earsOut: 0
};
export type Shape = Readonly<typeof NEUTRAL>;

export const SHAPE_PARTS = [
	{ id: 'face', label: 'Face' },
	{ id: 'eyes', label: 'Eyes' },
	{ id: 'ears', label: 'Ears' }
] as const;
export type ShapePart = (typeof SHAPE_PARTS)[number]['id'];

const share = { step: 0.01, default: 0 };
export const SHAPE_SETTINGS: readonly (Setting & { id: keyof Shape; part: ShapePart })[] = [
	{ id: 'chinLength', part: 'face', label: 'Chin length', min: -0.1, max: 0.1, ...share },
	{ id: 'chinWidth', part: 'face', label: 'Chin width', min: -0.2, max: 0.2, ...share },
	{ id: 'jawWidth', part: 'face', label: 'Jaw width', min: -0.1, max: 0.1, ...share },
	{ id: 'cheekbones', part: 'face', label: 'Cheekbones', min: -1, max: 1, ...share },
	{ id: 'eyeOpening', part: 'eyes', label: 'Eye opening', min: -0.25, max: 0.25, ...share },
	{ id: 'hollowSize', part: 'eyes', label: 'Hollow size', min: -0.1, max: 0.1, ...share },
	{ id: 'eyeSpacing', part: 'eyes', label: 'Eye spacing', min: -0.1, max: 0.1, ...share },
	{ id: 'browHeight', part: 'eyes', label: 'Brow height', min: -0.5, max: 0.5, ...share },
	{ id: 'browArch', part: 'eyes', label: 'Brow arch', min: -1, max: 1, ...share },
	{ id: 'browThickness', part: 'eyes', label: 'Brow thickness', min: -0.5, max: 0.5, ...share },
	{ id: 'earLength', part: 'ears', label: 'Ear length', min: -0.15, max: 0.15, ...share },
	{ id: 'earsOut', part: 'ears', label: 'Ears stand out', min: -0.5, max: 0.5, ...share }
];

export const shapeKey = (shape: Shape) => Object.values(shape).join(' ');
