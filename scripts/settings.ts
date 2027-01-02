import { SHAPE_SETTINGS, STARTING_POINTS } from '#lib/guides/head/shape.ts';
import { defaultValues, type SettingValues } from '#lib/guides/lesson.ts';

export function stop(message: string): never {
	console.error(message);
	process.exit(1);
}

const plain = (name: string) => name.toLowerCase().replace(/[^a-z]/g, '');

const NAMES = `the settings are:\n${SHAPE_SETTINGS.map(({ id, label }) => `  ${id} (${label})`).join('\n')}`;

// shortcut: head-only, take the settings of the Guide when a second guide gets a Stage
export function settingNamed(name: string) {
	const found = SHAPE_SETTINGS.find(({ id, label }) =>
		[id, label].some((each) => plain(each) === plain(name))
	);
	if (found) return found;
	return stop(`no setting "${name}"; ${NAMES}`);
}

const everyAt = (end: 'min' | 'max'): SettingValues =>
	Object.fromEntries(SHAPE_SETTINGS.map((setting) => [setting.id, setting[end]]));

const NAMED_SHAPES: Record<string, SettingValues> = {
	low: everyAt('min'),
	high: everyAt('max'),
	...Object.fromEntries(STARTING_POINTS.map(({ id, shape }) => [id, { ...shape }]))
};

function settingWithValue(text: string): [string, number] {
	const [name = '', number, ...rest] = text.split('=');
	if (number === undefined)
		return stop(
			`no shape "${text}"; use ${Object.keys(NAMED_SHAPES).join(', ')} or <setting>=<value>, with commas between settings; ${NAMES}`
		);
	const { id, min, max, step } = settingNamed(name);
	const value = Number(number);
	const steps = (value - min) / step;
	const onStep = Math.abs(steps - Math.round(steps)) < 1e-6;
	if (rest.length > 0 || number.trim() === '' || !(value >= min && value <= max && onStep))
		stop(
			`${id} goes from ${min} to ${max} in steps of ${step}, not "${[number, ...rest].join('=')}"`
		);
	return [id, value];
}

export const shapeNamed = (name: string): SettingValues =>
	Object.hasOwn(NAMED_SHAPES, name)
		? NAMED_SHAPES[name]!
		: {
				...defaultValues(SHAPE_SETTINGS),
				...Object.fromEntries(
					name
						.split(',')
						.flatMap((each) =>
							Object.entries(NAMED_SHAPES[each] ?? Object.fromEntries([settingWithValue(each)]))
						)
				) // PROTOTYPE: man,browForm=1
			};
