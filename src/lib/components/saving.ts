import type { PageName } from '#lib/ora/page.ts';

// a PNG, or an ORA file with this page
export type SaveAs = 'png' | PageName;

// a save that failed, with the reason in words where it is known
export type FailedSave = { reason?: string };
