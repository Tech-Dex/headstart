// PROTOTYPE: in memory only
import { DEFAULT_LOOK, type Look } from './looks.ts';
export const look = $state<Look>({ ...DEFAULT_LOOK });
export const stats = $state({ text: '', ready: false });
