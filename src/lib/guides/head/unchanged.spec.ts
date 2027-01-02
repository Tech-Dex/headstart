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
	const early = new Set(
		lessons
			.filter(({ steps }) => steps.some(({ slug }) => slug === 'brows'))
			.flatMap(({ steps }) =>
				steps.slice(
					0,
					steps.findIndex(({ slug }) => slug === 'brows')
				)
			)
			.map(({ form }) => form)
	);
	const centreLine = records.lines.filter(({ id }) => id === 'centre-line');
	return {
		beforeBrows: digest([
			[...early].map((form) => [form, PLACES.map(head.fieldOf(form))]),
			centreLine
		]),
		forms: digest(forms.map((form) => [form, PLACES.map(head.fieldOf(form))])),
		places: digest(head),
		lines: digest([records.lines, records.points, records.numbers, free.show])
	};
}

// Taken from the head as it was before it had a neck, and after the brows from the one with a soft bone over each eye.
// Update them only when the head itself is meant to change.
const BEFORE: Record<string, ReturnType<typeof digestsOf>> = {
	neutral: {
		beforeBrows: '36ae677d09c3399c',
		forms: 'e419d661578505e4',
		places: '1266f6a98d902f97',
		lines: 'a59f045090021bf3'
	},
	man: {
		beforeBrows: '67c8feb44551e437',
		forms: 'a9c51581e64306d9',
		places: '7616c76c073ea54d',
		lines: '3000e0c89ff58380'
	},
	woman: {
		beforeBrows: 'fed707cf3464646a',
		forms: 'b0ec02333eb9aa7f',
		places: 'de808baf62d287c3',
		lines: '88a3a5d16032df99'
	},
	low: {
		beforeBrows: 'adc5a4ad9ef693e4',
		forms: 'cc3fa0cdbeee5264',
		places: 'b88c53ae0126d930',
		lines: '49c6a166f507bfa7'
	},
	high: {
		beforeBrows: 'de88e815eeae62ab',
		forms: '85950c90a91b2643',
		places: '95a0f22e70a746ab',
		lines: '479d68ec317a6ac7'
	}
};

it.each([
	...STARTING_POINTS.map(({ id, shape }) => [id, shape] as const),
	['low', { ...LOW, cheeks: 0 }] as const,
	['high', { ...HIGH, cheeks: 0 }] as const
])('the head is the same as before it had a neck: %s', (name, shape) => {
	expect(digestsOf(shape)).toEqual(BEFORE[name]);
});
