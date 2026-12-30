/// <reference types='vitest' />
import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';
import { join } from 'node:path';

export default defineConfig(() => ({
	resolve: {
		tsconfigPaths: true
	},
	root: import.meta.dirname,
	cacheDir: '../../node_modules/.vite/libs/features',
	plugins: [angular({ tsconfig: join(import.meta.dirname, 'tsconfig.spec.json') })],
	// Uncomment this if you are using workers.
	// worker: {
	//  plugins: [],
	// },
	test: {
		name: 'features',
		watch: false,
		globals: true,
		environment: 'jsdom',
		include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
		setupFiles: ['src/test-setup.ts'],
		// Helvetia ships Stencil ESM that Node cannot load directly (directory imports), so Vite must transform it.
		server: {
			deps: {
				inline: ['@helvetia-design/angular', '@helvetia-design/assets', '@helvetia-design/core', '@stencil/core']
			}
		},
		reporters: ['default'],
		coverage: {
			reportsDirectory: '../../coverage/libs/features',
			provider: 'v8' as const
		}
	}
}));
