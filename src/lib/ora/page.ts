export type Size = { width: number; height: number };
export type Frame = Size & { left: number; top: number };

export const PPI = 300;
const A4 = [210, 297] as const;
const MM_PER_INCH = 25.4;
const [short, long] = A4.map((mm) => Math.round((mm / MM_PER_INCH) * PPI)) as [number, number];

export const PAGES = {
	upright: { width: short, height: long },
	wide: { width: long, height: short }
} satisfies Record<string, Size>;
export type PageName = keyof typeof PAGES;

// The page as a window on the picture of the Stage, in pixels of the Stage, and how many pixels of the page one of
// them gets. The shorter sides match and the middles lie on each other, so the window can reach past the Stage.
export function onPage(stage: Size, page: Size): { scale: number; window: Frame } {
	const scale = Math.min(page.width, page.height) / Math.min(stage.width, stage.height);
	const [width, height] = [page.width / scale, page.height / scale];
	const [left, top] = [(stage.width - width) / 2, (stage.height - height) / 2];
	return { scale, window: { left, top, width, height } };
}
