// PROTOTYPE, throwaway. Three variants of the lens drawing, switchable via ?variant=, on the existing head page.
// Question: where does the drawing sit (Stage corner, under the lens slider, compare panel) and when does it show?
import { eyeDistance } from '#lib/guides/head/projection.ts';

const LANDSCAPE = { width: 1, height: 1 };

export const distanceOf = (fov: number) => (fov === 0 ? Infinity : eyeDistance(fov, LANDSCAPE));

export const fovAt = (distance: number) => {
	const fov = (2 * Math.asin(Math.min(1, distanceOf(60) / distance / 2)) * 180) / Math.PI;
	return Math.min(60, Math.round(fov));
};

export const nameOf = (fov: number) =>
	({ 0: 'Flat', 28: 'Mild', 50: 'Strong' })[fov] ?? `Lens ${fov}°`;

export const WORDS: Record<string, string> = {
	Flat: 'To learn the construction. Lines that are parallel on the head stay parallel on paper.',
	Mild: 'A head seen from close by, about half a metre away.',
	Strong: 'A close-up, as in a selfie. Near parts look clearly bigger than far parts.'
};

export const wordsFor = (fov: number) =>
	WORDS[nameOf(fov)] ??
	(fov < 28
		? 'Between Flat and Mild.'
		: fov < 50
			? 'Between Mild and Strong.'
			: 'Closer than Strong: an extreme close-up.');
