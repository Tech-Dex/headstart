// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { ReadyGuide } from '#lib/guides/index.ts';

declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			guide?: ReadyGuide;
			lesson?: string;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
