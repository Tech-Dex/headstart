import { it } from 'vitest';
import type { Shape } from './shape.ts';
import { expectOnBentNeck } from './spec-dragged.ts';
import { LEARNER_SHAPES } from './spec-helpers.ts';

it.each(LEARNER_SHAPES)(
	'the lines of the throat and the Adam’s apple stay on the neck that the Stage bends while a part is dragged: %s',
	(_, shape) =>
		expectOnBentNeck({ ...(shape as Shape), adamsApple: 1 }, ['throat'], ['adams-apple'])
);
