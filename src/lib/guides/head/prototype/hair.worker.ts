import { browHairs, hairOf } from './hair.ts';
import type { Look } from './looks.ts';

onmessage = ({ data }: MessageEvent<{ key: string; look?: Pick<Look, 'style' | 'way'>; brows?: number }>) => {
	const from = performance.now();
	const built = data.look ? hairOf(data.look) : browHairs(data.brows!);
	postMessage({ key: data.key, ms: performance.now() - from, ...built });
};
