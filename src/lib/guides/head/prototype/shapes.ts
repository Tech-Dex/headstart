import { NEUTRAL, type Shape } from '#lib/guides/head/field.ts';

export type Name = keyof Shape;
export type Setting = {
	name: Name;
	label: string;
	feature: 'Face' | 'Eyes' | 'Nose' | 'Mouth' | 'Ears';
	most: number;
	man: number;
	woman: number;
	// shown value = value * times, with this unit
	times: number;
	unit: string;
	ends?: readonly [string, string];
	best: 'front' | 'three-quarter' | 'side';
};
const percent = { times: 100, unit: '%' };
// prettier-ignore
export const SETTINGS: readonly Setting[] = [
	{ name: 'chinLength', label: 'Chin length', feature: 'Face', most: 0.1, man: 0.03, woman: -0.03, best: 'front', ...percent },
	{ name: 'chinWidth', label: 'Chin width', feature: 'Face', most: 0.2, man: 0.07, woman: -0.07, best: 'front', ...percent },
	{ name: 'jawWidth', label: 'Jaw width', feature: 'Face', most: 0.1, man: 0.05, woman: -0.05, best: 'front', ...percent },
	{ name: 'cheekbones', label: 'Cheekbones', feature: 'Face', most: 1, man: -0.4, woman: 0.4, best: 'three-quarter', ...percent },
	{ name: 'eyeOpening', label: 'Eye opening', feature: 'Eyes', most: 0.25, man: -0.09, woman: 0.09, best: 'front', ...percent },
	{ name: 'hollowSize', label: 'Hollow size', feature: 'Eyes', most: 0.1, man: 0, woman: 0, best: 'front', ...percent },
	{ name: 'eyeSpacing', label: 'Eye spacing', feature: 'Eyes', most: 0.1, man: 0, woman: 0, best: 'front', ...percent },
	{ name: 'browHeight', label: 'Brow height', feature: 'Eyes', most: 0.5, man: -0.35, woman: 0.35, best: 'front', ...percent },
	{ name: 'browArch', label: 'Brow arch', feature: 'Eyes', most: 1, man: -0.3, woman: 0.3, best: 'front', ...percent },
	{ name: 'browThickness', label: 'Brow thickness', feature: 'Eyes', most: 0.5, man: 0.4, woman: -0.3, best: 'front', ...percent },
	{ name: 'noseWidth', label: 'Nose width', feature: 'Nose', most: 0.15, man: 0.06, woman: -0.06, best: 'front', ...percent },
	{ name: 'noseOut', label: 'Nose stands out', feature: 'Nose', most: 0.15, man: 0, woman: 0, best: 'side', ...percent },
	{ name: 'noseTip', label: 'Nose tip', feature: 'Nose', most: 15, man: -5, woman: 5, best: 'side', times: 1, unit: '°', ends: ['down', 'up'] },
	{ name: 'noseBridge', label: 'Nose bridge', feature: 'Nose', most: 0.04, man: 0, woman: 0, best: 'side', times: 1, unit: ' R', ends: ['dip', 'bump'] },
	{ name: 'mouthWidth', label: 'Mouth width', feature: 'Mouth', most: 0.15, man: 0, woman: 0, best: 'front', ...percent },
	{ name: 'upperLip', label: 'Upper lip', feature: 'Mouth', most: 0.25, man: -0.06, woman: 0.06, best: 'front', ...percent },
	{ name: 'lowerLip', label: 'Lower lip', feature: 'Mouth', most: 0.25, man: -0.06, woman: 0.06, best: 'front', ...percent },
	{ name: 'mouthForward', label: 'Mouth comes forward', feature: 'Mouth', most: 0.25, man: 0, woman: 0, best: 'side', ...percent },
	{ name: 'earLength', label: 'Ear length', feature: 'Ears', most: 0.15, man: 0.03, woman: -0.03, best: 'side', ...percent },
	{ name: 'earsOut', label: 'Ears stand out', feature: 'Ears', most: 0.5, man: 0.12, woman: -0.12, best: 'front', ...percent }
];
const all = (value: (s: Setting) => number) =>
	Object.fromEntries(SETTINGS.map((s) => [s.name, value(s)])) as Shape;
export const STARTS = { Neutral: NEUTRAL, Man: all((s) => s.man), Woman: all((s) => s.woman) };
export const allAt = (side: 1 | -1) => all((s) => side * s.most);
export const shown = ({ times, unit }: Setting, value: number) =>
	`${value > 0 ? '+' : ''}${Number((value * times).toFixed(2))}${unit}`;
// 20 fixed mixed shapes
export const MIXED = Array.from({ length: 20 }, (_, n) =>
	all((s) => {
		const x = Math.sin(1 + n * 78.233 + SETTINGS.indexOf(s) * 12.9898) * 43758.5453;
		return (Math.round((2 * (x - Math.floor(x)) - 1) * 20) / 20) * s.most;
	})
);
