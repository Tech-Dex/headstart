import { shapeKey, type Shape } from './shape.ts';

export type Order = { form: string; shape: Shape; rough: boolean };

// a full form also does where a rough one is asked for
const does = (made: Order | undefined, wanted: Order | undefined) =>
	!!made &&
	!!wanted &&
	made.form === wanted.form &&
	shapeKey(made.shape) === shapeKey(wanted.shape) &&
	(wanted.rough || !made.rough);

// Which form to build next, and which built ones to keep. One build runs and at most one waits: a newer
// order takes the place of the waiting one.
export function formQueue<Geometry>(
	build: (order: Order) => void,
	drop: (geometry: Geometry) => void
) {
	const full = new Map<string, Geometry>();
	let fullOf = '';
	let wanted: Order | undefined;
	let running: Order | undefined;
	let waiting: Order | undefined;
	let shown: Order | undefined;

	function run(order: Order) {
		running = order;
		build(order);
	}

	return {
		// the full form if it is kept; otherwise it is built, unless the last one does already
		want(order: Order): Geometry | undefined {
			wanted = order;
			waiting = undefined;
			const key = shapeKey(order.shape);
			if (key !== fullOf) {
				const old = [...full.values()];
				full.clear();
				fullOf = key;
				old.forEach(drop);
			}
			const made = full.get(order.form);
			if (made) {
				shown = { ...order, rough: false };
				return made;
			}
			if (does(shown, order) || does(running, order)) return undefined;
			if (running) waiting = order;
			else run(order);
			return undefined;
		},
		// takes the form that was built, and gives its order back when the Stage should show it
		built(geometry: Geometry): Order | undefined {
			const order = running!;
			running = undefined;
			if (!order.rough && shapeKey(order.shape) === fullOf) full.set(order.form, geometry);
			const news = order.form === wanted?.form && (!!waiting || does(order, wanted));
			if (news) shown = order;
			if (waiting) run(waiting);
			waiting = undefined;
			return news ? order : undefined;
		},
		// nothing is on the Stage that needs a form
		forget() {
			wanted = waiting = shown = undefined;
		},
		clear() {
			for (const geometry of full.values()) drop(geometry);
			full.clear();
		},
		keeps: (geometry: Geometry) => [...full.values()].includes(geometry)
	};
}
