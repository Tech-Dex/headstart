import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: 'tests',
	forbidOnly: !!process.env.CI,
	fullyParallel: true,
	// More workers starve software WebGL: the Stage then misses its 15 s wait.
	workers: process.env.CI ? 2 : 8,
	webServer: {
		command: 'pnpm preview --port 4174 --strictPort --bypass-lock',
		port: 4174,
		reuseExistingServer: false
	},
	use: { baseURL: 'http://localhost:4174' },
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
