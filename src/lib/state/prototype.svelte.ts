// PROTOTYPE, throwaway: what the switcher bar at the bottom of the page chose

export const VARIANTS = [
	{ key: 'A', name: 'circles only' },
	{ key: 'B', name: 'circles with names' },
	{ key: 'C', name: 'names, stretched part toned' }
] as const;
export const PLACES = [
	{ key: 'pose', name: 'under Lens in the Pose tab' },
	{ key: 'drawer', name: 'in the lens note on the Stage' }
] as const;

const asked = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const prototype = $state({
	variant: VARIANTS.find(({ key }) => key === asked.get('variant'))?.key ?? ('A' as string),
	place: PLACES.find(({ key }) => key === asked.get('place'))?.key ?? ('pose' as string),
	bar: asked.get('bar') !== 'off'
});
