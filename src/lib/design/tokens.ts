const prefixes = [
	'tint',
	'line',
	'skin',
	'hair',
	'eye',
	'shadow',
	'space',
	'radius',
	'size',
	'font',
	'type'
];

export function groupTokens(css: string): { group: string; tokens: string[] }[] {
	const groups = new Map<string, Set<string>>();
	for (const [, token = ''] of css.matchAll(/--([\w-]+)\s*:/g)) {
		const group = prefixes.find((prefix) => token.startsWith(`${prefix}-`)) ?? 'chrome';
		groups.set(group, (groups.get(group) ?? new Set()).add(token));
	}
	return [...groups].map(([group, tokens]) => ({ group, tokens: [...tokens] }));
}
