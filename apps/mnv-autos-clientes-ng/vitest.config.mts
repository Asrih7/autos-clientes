/// <reference types='vitest' />
import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';

export default defineConfig(() => ({
	resolve: {
		tsconfigPaths: true
	},
	root: import.meta.dirname,
	cacheDir: '../../node_modules/.vite/apps/mnv-autos-clientes-ng',
	plugins: [angular()],

	test: {
		name: 'mnv-autos-clientes-ng',
		watch: false,
		globals: true,
		environment: 'jsdom',
		include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
		setupFiles: ['src/test-setup.ts'],
		server: {
			deps: {
				inline: ['@helvetia-design/angular', '@helvetia-design/assets', '@helvetia-design/core', '@stencil/core']
			}
		},
		reporters: ['default'],

		coverage: {
			provider: 'v8',
			reportsDirectory: '../../coverage/apps/mnv-autos-clientes-ng',
			reporter: ['text', 'lcov', 'json'], // text: muestra tabla en terminal, lcov: para Sonar
			lines: 1,
			functions: 1,
			branches: 1
		}
	}
}));
