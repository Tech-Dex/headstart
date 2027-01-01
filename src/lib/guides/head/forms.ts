import type { Bend } from './bend.ts';
import { shapeKey, type Shape } from './shape.ts';

// the neck, and hair on it, have the pose of the head too
export type Order = { form: string; shape: Shape; bend?: Bend; rough: boolean };

// two orders with the same key are for the same head or neck
export const orderKey = ({ shape, bend }: Pick<Order, 'shape' | 'bend'>) =>
	bend ? `${shapeKey(shape)} ${bend.turn} ${bend.lean} ${bend.nod}` : shapeKey(shape);

// a full form also does where a rough one is asked for
const goodFor = (made: Order | undefined, wanted: Order | undefined) =>
	!!made &&
	!!wanted &&
	made.form === wanted.form &&
	orderKey(made) === orderKey(wanted) &&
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
	let onStage: Geometry | undefined;

	function run(order: Order) {
		running = order;
		build(order);
	}

	function show(order: Order, geometry: Geometry) {
		shown = order;
		onStage = geometry;
	}

	function runWaiting() {
		if (waiting) run(waiting);
		waiting = undefined;
	}

	return {
		// the full form if it is kept; otherwise it is built, unless the last one does already
		want(order: Order): Geometry | undefined {
			wanted = order;
			waiting = undefined;
			const key = orderKey(order);
			if (key !== fullOf) {
				const old = [...full.values()];
				full.clear();
				fullOf = key;
				if (shown && !shown.rough && orderKey(shown) === key) full.set(shown.form, onStage!);
				old.forEach(drop);
			}
			const made = full.get(order.form);
			if (made) {
				show({ ...order, rough: false }, made);
				return made;
			}
			if (goodFor(shown, order) || goodFor(running, order)) return undefined;
			if (running) waiting = order;
			else run(order);
			return undefined;
		},
		// takes the form that was built, and gives its order back when the Stage should show it
		built(geometry: Geometry): Order | undefined {
			const order = running!;
			running = undefined;
			if (!order.rough && orderKey(order) === fullOf) full.set(order.form, geometry);
			const news = order.form === wanted?.form && (!!waiting || goodFor(order, wanted));
			if (news) show(order, geometry);
			runWaiting();
			return news ? order : undefined;
		},
		// the Stage left out the form that built() gave it
		notTaken() {
			shown = onStage = undefined;
		},
		forget() {
			wanted = waiting = shown = onStage = undefined;
		},
		failed() {
			running = undefined;
			runWaiting();
		},
		clear() {
			for (const geometry of full.values()) drop(geometry);
			full.clear();
		},
		keeps: (geometry: Geometry) => [...full.values()].includes(geometry)
	};
}
