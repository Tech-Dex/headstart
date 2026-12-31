import { defineConfig, devices } from '@playwright/test';
import { HEADLESS_CARD_ARGS, workingCard } from './scripts/graphics-card.ts';

// Each worker loads this file again: it takes the answer of the first load from the environment.
if (process.env.STAGE_CARD === undefined) {
	process.env.STAGE_CARD = await workingCard();
	console.error(
		`The Stage is drawn by: ${process.env.STAGE_CARD || 'software, no graphics card works'}`
	);
}

export default defineConfig({
	testDir: 'tests',
	forbidOnly: !!process.env.CI,
	fullyParallel: true,
	// More workers starve software WebGL: the Stage then misses its 15 s wait. They also push the unit tests beside them in check:all over their 5 s limit, and do not end it sooner.
	workers: process.env.CI ? 2 : 6,
	webServer: {
		command: 'pnpm preview --port 4174 --strictPort --bypass-lock',
		port: 4174,
		reuseExistingServer: false
	},
	use: {
		baseURL: 'http://localhost:4174',
		launchOptions: { args: process.env.STAGE_CARD ? HEADLESS_CARD_ARGS : [] }
	},
	projects: [
		{
			name: 'wide',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }
		},
		{
			name: 'narrow',
			use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } }
		}
	]
});
