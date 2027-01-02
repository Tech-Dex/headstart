import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { headOf } from '#lib/guides/head/field.ts';
import { resolveHead } from '#lib/guides/head/model.ts';
import { STARTING_POINTS, type Shape } from '#lib/guides/head/shape.ts';
import { HIGH, LOW } from '#lib/guides/head/spec-helpers.ts';
import type { Vec3 } from '#lib/guides/lesson.ts';

const STEP = 0.2;
const along = (from: number, to: number) =>
	Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => from + i * STEP);
const PLACES = along(-1.2, 1.2).flatMap((x) =>
	along(-1.6, 1.2).flatMap((y) => along(-1.2, 1.4).map((z): Vec3 => [x, y, z]))
);

const digest = (value: unknown) =>
	createHash('sha256')
		.update(
			JSON.stringify(value, (_, each: unknown) =>
				typeof each === 'number' ? Math.round(each * 1e6) / 1e6 || 0 : each
			)
		)
		.digest('hex')
		.slice(0, 16);

function digestsOf(shape: Shape) {
	const head = headOf(shape);
	const { lessons, free, records } = resolveHead(shape);
	const forms = [
		...new Set([free.form, ...lessons.flatMap(({ steps }) => steps.map(({ form }) => form))])
	];
	const early = forms.slice(0, forms.indexOf('brows'));
	const centreLine = records.lines.filter(({ id }) => id === 'centre-line');
	return {
		beforeBrows: digest([early.map((form) => [form, PLACES.map(head.fieldOf(form))]), centreLine]),
		forms: digest(forms.map((form) => [form, PLACES.map(head.fieldOf(form))])),
		places: digest(head),
		lines: digest([records.lines, records.points, records.numbers, free.show])
	};
}

// Taken from the head as it was before it had a neck. Update them only when the head itself is meant to change.
const BEFORE: Record<string, ReturnType<typeof digestsOf>> = {
	neutral: {
		beforeBrows: '73435fdae3416d54',
		forms: 'f781bb4a8df7e778',
		places: '1266f6a98d902f97',
		lines: 'ecbfc4f374aed1de'
	},
	man: {
		beforeBrows: '0a85a593a8669e93',
		forms: 'd33757c73beeccab',
		places: '7616c76c073ea54d',
		lines: '71d5d80fdd6e6983'
	},
	woman: {
		beforeBrows: '2b6bd3aab6d0dbe6',
		forms: 'f24f8761f25a0f5b',
		places: 'de808baf62d287c3',
		lines: '4669598c52855217'
	},
	low: {
		beforeBrows: '66ef749ca7d79d3b',
		forms: '322eeb2185811d50',
		places: 'b88c53ae0126d930',
		lines: 'bc676cb5cb16f068'
	},
	high: {
		beforeBrows: 'c93197b602485897',
		forms: '3b699dac7a38867a',
		places: '95a0f22e70a746ab',
		lines: '868301666ab549c2'
	}
};

it.each([
	...STARTING_POINTS.map(({ id, shape }) => [id, shape] as const),
	['low', { ...LOW, cheeks: 0 }] as const,
	['high', { ...HIGH, cheeks: 0 }] as const
])('the head is the same as before it had a neck: %s', (name, shape) => {
	expect(digestsOf(shape)).toEqual(BEFORE[name]);
});
