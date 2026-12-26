import { HEAD_MODEL } from '#lib/guides/head/model.ts';
import type { Setting, SettingValues } from '#lib/guides/lesson.ts';

export function stop(message: string): never {
	console.error(message);
	process.exit(1);
}

const { settings } = HEAD_MODEL;
const plain = (name: string) => name.toLowerCase().replace(/[^a-z]/g, '');

export function settingNamed(name: string): Setting {
	const found = settings.find(({ id, label }) =>
		[id, label].some((each) => plain(each) === plain(name))
	);
	if (found) return found;
	const names = settings.map(({ id, label }) => `  ${id} (${label})`).join('\n');
	stop(`no setting "${name}"; the settings are:\n${names}`);
}

const everyAt = (end: 'min' | 'default' | 'max'): SettingValues =>
	Object.fromEntries(settings.map((setting) => [setting.id, setting[end]]));

const WHOLE: Record<string, SettingValues> = {
	low: everyAt('min'),
	neutral: everyAt('default'),
	high: everyAt('max')
};

function settingWithValue(part: string): [string, number] {
	const [name = '', text = ''] = part.split('=');
	if (!part.includes('='))
		stop(
			`no shape "${part}"; use ${Object.keys(WHOLE).join(', ')} or <setting>=<value>, with commas between settings`
		);
	const { id, min, max } = settingNamed(name);
	const value = Number(text);
	if (text.trim() === '' || !(value >= min && value <= max))
		stop(`${id} goes from ${min} to ${max}, not "${text}"`);
	return [id, value];
}

export const shapeNamed = (name: string): SettingValues =>
	WHOLE[name] ?? {
		...WHOLE.neutral,
		...Object.fromEntries(name.split(',').map(settingWithValue))
	};
