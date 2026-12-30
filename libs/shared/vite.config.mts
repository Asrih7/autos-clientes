/// <reference types='vitest' />
import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';
import { join } from 'node:path';

export default defineConfig(() => ({
	resolve: {
		tsconfigPaths: true
	},
	root: import.meta.dirname,
	cacheDir: '../../node_modules/.vite/libs/shared',
	plugins: [angular({ tsconfig: join(import.meta.dirname, 'tsconfig.spec.json') })],
	// Uncomment this if you are using workers.
	// worker: {
	//  plugins: [],
	// },
	test: {
		name: 'shared',
		watch: false,
		globals: true,
		environment: 'jsdom',
		include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
		setupFiles: ['src/test-setup.ts'],
		reporters: ['default'],
		coverage: {
			reportsDirectory: '../../coverage/libs/shared',
			provider: 'v8' as const
		}
	}
}));
