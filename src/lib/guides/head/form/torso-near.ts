import { distancesIn } from './grid.ts';
import { NEAR_DISTANCES, NEAR_GRID } from './torso-near-grid.ts';

// the torso under the lines of the neck, small enough to load with the page
export const torsoNearAt = distancesIn(NEAR_GRID, NEAR_DISTANCES);
