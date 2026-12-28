import '@angular/compiler';
import '@analogjs/vitest-angular/setup-snapshots';
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';

setupTestBed();


// jsdom has no canvas; @helvetia-design/core (Lottie) draws on one when it loads.
HTMLCanvasElement.prototype.getContext = (() =>
	new Proxy({ canvas: document.createElement('canvas') }, { get: (target, prop) => (prop in target ? target[prop as keyof typeof target] : () => undefined) })) as never;
