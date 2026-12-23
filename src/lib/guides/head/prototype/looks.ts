// PROTOTYPE, never merged. Ticket "Finished look".
export const SKINS = {
	Light: '#f3d3bd',
	Fair: '#e6b894',
	Tan: '#cd9669',
	Brown: '#a36b45',
	Deep: '#74452b',
	Dark: '#4a2b1d'
} as const;
export const HAIRS = {
	Black: '#1d1917',
	'Dark brown': '#3f281c',
	Brown: '#6d4529',
	Red: '#97431f',
	Blond: '#c79c58',
	Grey: '#a3a19d'
} as const;
export const STYLES = [
	'None',
	'Cropped',
	'Side part',
	'Chin length',
	'Long',
	'Over the shoulders',
	'Curls',
	'Tied back'
] as const;
export const WAYS = {
	locks: 'Locks (mesh)',
	solid: 'Solid (field)',
	strokes: 'Strokes (lines)'
} as const;
export const LINES = { all: 'All lines', few: 'Few lines', none: 'No lines' } as const;
export const EYES = { iris: 'White and iris', white: 'White', skin: 'Skin' } as const;

export type Look = {
	on: boolean;
	skin: keyof typeof SKINS;
	hair: keyof typeof HAIRS;
	style: (typeof STYLES)[number];
	way: keyof typeof WAYS;
	lines: keyof typeof LINES;
	eyes: keyof typeof EYES;
	lips: number;
	brows: number;
	halo: boolean;
};
export const DEFAULT_LOOK: Look = {
	on: true,
	skin: 'Light',
	hair: 'Brown',
	style: 'Side part',
	way: 'locks',
	lines: 'none',
	eyes: 'iris',
	lips: 0.5,
	brows: 70,
	halo: false
};
