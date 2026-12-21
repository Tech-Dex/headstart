import { createContext } from 'svelte';
import type { Camera, Pose } from '#lib/guides/head/projection.ts';
import { persisted, type Backend } from './persisted.svelte.ts';

type Values = Pose & { lens: number; zoom: number };

const DEFAULTS: Values = { yaw: 35, up: -12, roll: 0, lens: 28, zoom: 1 };

export class HeadSettings {
	#saved: ReturnType<typeof persisted<Values>>;

	constructor(backend?: Backend) {
		this.#saved = persisted('head', 1, DEFAULTS, backend);
	}

	get pose(): Pose {
		const { yaw, up, roll } = this.#saved.value;
		return { yaw, up, roll };
	}

	// shortcut: always perspective; lens 0 becomes the orthographic camera with the Rail's lens slider (head ticket 09).
	get camera(): Camera {
		return { kind: 'perspective', fov: this.#saved.value.lens };
	}

	get zoom() {
		return this.#saved.value.zoom;
	}

	rotate(yaw: number, up: number) {
		const now = this.#saved.value;
		this.#saved.value = {
			...now,
			yaw: ((((now.yaw + yaw + 180) % 360) + 360) % 360) - 180,
			up: Math.max(-90, Math.min(90, now.up + up))
		};
	}
}

export const [getHeadSettings, setHeadSettings] = createContext<HeadSettings>();
