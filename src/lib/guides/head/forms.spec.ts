import { describe, expect, it } from 'vitest';
import { formQueue, type Order } from './forms.ts';
import { NEUTRAL } from './shape.ts';

const order = (earLength: number, rough = false, form = 'ears'): Order => ({
	form,
	shape: { ...NEUTRAL, earLength },
	rough
});

// a worker that finishes only when told to
function bench() {
	const sent: Order[] = [];
	const dropped: string[] = [];
	const queue = formQueue<string>(
		(next) => sent.push(next),
		(geometry) => dropped.push(geometry)
	);
	return { queue, sent, dropped };
}

describe('the queue of forms', () => {
	it('runs one build, keeps at most one waiting, and the newest shape takes its place', () => {
		const { queue, sent } = bench();
		for (const ear of [0.01, 0.02, 0.03, 0.04]) queue.want(order(ear, true));
		expect(sent).toEqual([order(0.01, true)]);
		// shown while the newer one is built, so the head follows the slider
		expect(queue.built('a')).toEqual(order(0.01, true));
		expect(sent).toEqual([order(0.01, true), order(0.04, true)]);
		expect(queue.built('b')).toEqual(order(0.04, true));
		expect(sent).toHaveLength(2);
	});

	it('builds the full form after the rough one of the same shape', () => {
		const { queue, sent } = bench();
		queue.want(order(0.1, true));
		queue.built('rough');
		queue.want(order(0.1, true));
		expect(sent).toHaveLength(1);
		queue.want(order(0.1));
		expect(sent.at(-1)).toEqual(order(0.1));
		expect(queue.built('full')).toEqual(order(0.1));
		expect(queue.want(order(0.1, true))).toBe('full');
	});

	it('keeps the full forms of this shape only, and no rough one', () => {
		const { queue, sent, dropped } = bench();
		queue.want(order(0, false, 'nose'));
		queue.built('nose');
		queue.want(order(0));
		queue.built('ears');
		expect(queue.want(order(0, false, 'nose'))).toBe('nose');
		expect(sent).toHaveLength(2);
		expect(queue.keeps('ears')).toBe(true);

		queue.want(order(0.1, true));
		expect(dropped).toEqual(['nose', 'ears']);
		queue.built('rough');
		expect(queue.keeps('rough')).toBe(false);
		expect(queue.want(order(0, false, 'nose'))).toBeUndefined();
	});

	it('does not show a form that the learner has walked away from', () => {
		const { queue, sent } = bench();
		queue.want(order(0, false, 'nose'));
		queue.want(order(0));
		expect(queue.built('nose')).toBeUndefined();
		expect(sent.at(-1)).toEqual(order(0));
		// it is still there for Back
		expect(queue.want(order(0, false, 'nose'))).toBe('nose');
		expect(queue.built('ears')).toBeUndefined();
	});

	it('still keeps the full form on the Stage when the slider goes back before a new form is there', () => {
		const { queue, sent } = bench();
		queue.want(order(0));
		queue.built('ears');
		queue.want(order(0.1, true));
		queue.want(order(0, true));
		expect(queue.keeps('ears')).toBe(true);
		queue.built('rough');
		queue.want(order(0, false, 'nose'));
		queue.built('nose');
		expect(queue.want(order(0))).toBe('ears');
		expect(sent).toHaveLength(3);
	});

	it('goes on with the waiting form when a build fails, and tries the failed one again', () => {
		const { queue, sent } = bench();
		queue.want(order(0, false, 'nose'));
		queue.want(order(0));
		queue.failed();
		expect(sent.at(-1)).toEqual(order(0));
		expect(queue.built('ears')).toEqual(order(0));
		queue.want(order(0, false, 'nose'));
		expect(sent.at(-1)).toEqual(order(0, false, 'nose'));
	});

	it('counts another turn or lean as another form, and keeps those of the newest only', () => {
		const { queue, sent } = bench();
		const neck = (turn: number, lean = 0, nod = 0): Order => ({
			...order(0),
			bend: { turn, lean, nod }
		});
		queue.want(neck(0));
		queue.built('straight');
		queue.want(neck(20));
		queue.want(neck(40));
		queue.want(neck(40, 10));
		expect(sent).toEqual([neck(0), neck(20)]);
		expect(queue.built('older')).toEqual(neck(20));
		expect(sent.at(-1)).toEqual(neck(40, 10));
		queue.built('newest');
		expect(queue.want(neck(40, 10))).toBe('newest');
		expect(queue.want(neck(0))).toBeUndefined();
	});

	it('builds a form again that the Stage did not take', () => {
		const { queue, sent } = bench();
		queue.want(order(0.1, true));
		queue.want(order(0, true));
		expect(queue.built('older')).toEqual(order(0.1, true));
		queue.notTaken();
		queue.want(order(0.1, true));
		expect(queue.built('newer')).toEqual(order(0, true));
		expect(sent).toEqual([order(0.1, true), order(0, true), order(0.1, true)]);
		expect(queue.built('again')).toEqual(order(0.1, true));
	});

	it('forgets a waiting form that is no longer wanted', () => {
		const { queue, sent } = bench();
		queue.want(order(0));
		queue.built('ears');
		queue.want(order(0, false, 'nose'));
		queue.want(order(0, false, 'mouth'));
		queue.forget();
		expect(queue.built('nose')).toBeUndefined();
		expect(sent).toHaveLength(2);
	});
});
