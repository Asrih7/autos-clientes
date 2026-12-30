// jsdom has no canvas; @helvetia-design/core (Lottie) draws on one when it loads.
// Debe importarse antes que cualquier modulo de Helvetia (los imports se evaluan en orden).
HTMLCanvasElement.prototype.getContext = (() =>
	new Proxy(
		{ canvas: document.createElement('canvas') },
		{ get: (target, prop) => (prop in target ? target[prop as keyof typeof target] : () => undefined) }
	)) as never;
