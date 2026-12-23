import type { Shape } from '../field.ts';
import { browHairs, hairOf, type HairJob } from './hair.ts';

onmessage = ({
	data
}: MessageEvent<{ key: string; look?: HairJob; brows?: number; shape?: Partial<Shape> }>) => {
	const from = performance.now();
	const built = data.look ? hairOf(data.look) : browHairs(data.brows!, data.shape);
	postMessage({ key: data.key, ms: performance.now() - from, ...built });
};
