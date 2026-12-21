export function grow(pairs: readonly number[], t: number): number[] {
	const lengths: number[] = [];
	for (let i = 0; i < pairs.length; i += 6)
		lengths.push(
			Math.hypot(
				pairs[i + 3]! - pairs[i]!,
				pairs[i + 4]! - pairs[i + 1]!,
				pairs[i + 5]! - pairs[i + 2]!
			)
		);
	let left = t * lengths.reduce((sum, length) => sum + length, 0);
	const kept: number[] = [];
	for (let s = 0; s < lengths.length && left > 0; s++) {
		const k = Math.min(1, left / lengths[s]!);
		left -= lengths[s]!;
		const a = pairs.slice(s * 6, s * 6 + 3);
		const b = pairs.slice(s * 6 + 3, s * 6 + 6);
		kept.push(...a, ...a.map((value, i) => value + k * (b[i]! - value)));
	}
	return kept;
}
