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

// the settings of the Shape tab, in its order
export const SHAPE_SETTINGS: readonly (Setting & { id: keyof Shape })[] = [
	{ id: 'earLength', label: 'Ear length', min: -0.15, max: 0.15, step: 0.01, default: 0 }
];

export const shapeKey = (shape: Shape) => Object.values(shape).join(' ');
