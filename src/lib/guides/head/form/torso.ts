import { distancesIn } from './grid.ts';
import { TORSO_DISTANCES, TORSO_GRID } from './torso-grid.ts';

export const torsoAt = distancesIn(TORSO_GRID, TORSO_DISTANCES);
