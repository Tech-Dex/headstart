// Cuts the part of the torso grid that lies under the lines of the neck, so the page does not load all of it.
// node scripts/torso-near.ts
import { writeFileSync } from 'node:fs';
import { TORSO_DISTANCES, TORSO_GRID } from '#lib/guides/head/form/torso-grid.ts';

const OUT = 'src/lib/guides/head/form/torso-near-grid.ts';
// the first and the last cell along each axis
const CUT = [
	[0, 23],
	[14, 32],
	[8, 29]
] as const;

const { step, from, count, unit } = TORSO_GRID;
const all = new Int16Array(new Uint8Array(Buffer.from(TORSO_DISTANCES, 'base64')).buffer);
const [xs, ys, zs] = CUT.map(([first, last]) =>
	Array.from({ length: last - first + 1 }, (_, i) => first + i)
) as [number[], number[], number[]];
const kept = Int16Array.from(
	xs.flatMap((i) => ys.flatMap((j) => zs.map((k) => all[(i * count[1] + j) * count[2] + k]!)))
);
const start = CUT.map(([first], axis) => Number((from[axis]! + first * step).toFixed(6)));
writeFileSync(
	OUT,
	`// Made by scripts/torso-near.ts from torso-grid.ts. Do not edit.
export const NEAR_GRID = {
	step: ${step},
	from: [${start.join(', ')}],
	count: [${[xs, ys, zs].map((cells) => cells.length).join(', ')}],
	unit: ${unit}
} as const;
export const NEAR_DISTANCES =
	'${Buffer.from(kept.buffer).toString('base64')}';
`
);
console.log(OUT);
