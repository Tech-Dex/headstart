import { angleBetween, direction, MAX_PARALLEL_DEGREES } from '#lib/guides/claims.ts';
import { framesOf, type Bend } from '#lib/guides/head/bend.ts';
import type { Family, Vec3 } from '#lib/guides/lesson.ts';

export const UP: Vec3 = [0, 1, 0];
export const OUT: Vec3 = [1, 0, 0];

// On a body that is turned or leaned its lines are no longer parallel to those of the head, but still to each other.
export const BODY_FAMILIES: readonly Family[] = [
	{
		id: 'body-front-back',
		label: 'Front-back lines of the body',
		why: 'Lines that run from the back of the body to its front.',
		reference: 'head-top'
	},
	{
		id: 'body-up-down',
		label: 'Up-down lines of the body',
		why: 'Lines that run up along the body.',
		reference: 'head-height'
	},
	{
		id: 'body-left-right',
		label: 'Left-right lines of the body',
		why: 'Lines that run from one side of the body to the other.',
		reference: 'base-fifths'
	},
	{
		id: 'base-rise',
		label: 'Lines that rise from the pit to the knob',
		why: 'Lines that run up and back along the base of the neck.',
		reference: 'base-middle'
	}
];

// for lines that are placed on a head lined up with the body, and then turn and lean with the body
export function onBody(bend: Bend) {
	const { toBody, toHead } = framesOf(bend);
	const wayOf = (way: Vec3) => direction([toHead([0, 0, 0]), toHead(way)]);
	return {
		toBody,
		toHead,
		wayOf,
		familyOf: (family: string, way: Vec3) =>
			angleBetween(wayOf(way), way) <= MAX_PARALLEL_DEGREES ? family : `body-${family}`
	};
}
