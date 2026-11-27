(function(root, factory) {
	if (typeof define === 'function' && define.amd) {
		// AMD. Register as an anonymous module.
		define(['knockout'], factory);
	} else if (typeof module === 'object' && module.exports) {
		// Node. Does not work with strict CommonJS, but
		// only CommonJS-like environments that support module.exports,
		// like Node.
		module.exports = factory(require('knockout'));
	} else {
		// Browser globals (root is window)
		root.knockoutMdc = root.knockoutMdc || {};
		root.knockoutMdc.mdcTools = factory(root.ko);
	}
}(typeof self !== 'undefined' ? self : this, function(ko) {

	//central registry for mdc components associated with their DOM nodes
	const componentRegistry = new WeakMap();
	//attribute marking registered nodes, so that they can be queried quickly
	const registryAttr = 'data-mdc-component';

	//Writes a value coming from mdc-select to given observable after parsing it.
	//Values that don't parse to a finite number (e.g. '' when nothing is selected) are ignored.
	function writeParsed(observable, value, parse) {
		const parsed = parse(value);
		if (Number.isFinite(parsed))
			observable(parsed);
	}
	const parseIntDec = value => parseInt(value, 10);

	//Contract of the select adaptors below:
	//The string '-1' is reserved as the value of the "none" item (e.g. <material-list-item params="value: '-1'">).
	//Nullable adaptors map null/undefined to '-1' and back, so a real value of -1 (or '-1') cannot be represented
	//and selecting it yields null. Bound ids must therefore be positive, which also excludes Breeze temporary keys
	//of unsaved entities (-1, -2, ...) from appearing in a selector.
	return {
		//Converts integral values to string and back to work nicely with mdc-select.
		//If nullable is true, then null or undefined values are converted to '-1' and back to null.
		//Writes that don't parse to a finite number (e.g. '' when nothing is selected) are ignored.
		'makeMdcSelectAdaptorForInt': function(observable, nullable) {
			if (nullable) {
				return ko.computed({
					'read': function() {
						const actual = observable();
						return actual === undefined || actual === null ? '-1' : (actual + '');
					},
					'write': value => value === '-1' ? observable(null) : writeParsed(observable, value, parseIntDec)
				});
			}
			return ko.computed({
				'read': () => observable() + '',
				'write': value => writeParsed(observable, value, parseIntDec)
			});
		},

		//Converts numeric values to string and back to work nicely with mdc-select.
		//Writes that don't parse to a finite number are ignored.
		'makeMdcSelectAdaptorForNumber': function(observable) {
			return ko.computed({
				'read': () => observable() + '',
				'write': value => writeParsed(observable, value, parseFloat)
			});
		},

		//Converts null values to '-1' and back so that given nullable string observable
		//can be used as the selected value for material-select. A real '-1' string becomes null (see the contract above).
		'makeMdcSelectAdaptorForNullableString': function(observable) {
			return ko.computed({
				'read': function() {
					const actual = observable();
					return actual === undefined || actual === null ? '-1' : actual;
				},
				'write': value => observable(value === '-1' ? null : value)
			});
		},

		'getMdcComponent': function(node) {
			return componentRegistry.get(node);
		},

		'setMdcComponent': function(node, mdcComponent) {
			componentRegistry.set(node, mdcComponent);
			node.setAttribute(registryAttr, '');
		},

		//Calls _init member on given viewModel when given node becomes visible.
		//Should be used for mdc components that depend on client rectangle to calculate their inner layout.
		//The caller is responsible for disconnecting the observer when the component is disposed.
		'initOnVisible': function(node, componentViewModel) {
			const observer = new IntersectionObserver(entries => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						observer.disconnect(); //first, so a throwing _init can't be retried on every reveal
						componentViewModel._init(entry.target);
						return; //the batch may hold more intersecting entries for the same node
					}
				}
			});
			observer.observe(node);
			return observer;
		},

		//Recalculates the layout of the mdc component when its size or surroundings change.
		//This is necessary for dynamic layouts with components that use graphical interactive elements such as mdc-slider.
		//The caller is responsible for disconnecting the observer when the component is disposed.
		'layoutOnResize': function(node) {
			const observer = new window.ResizeObserver(entries => { //window prefix necessary to keep lint happy
				for (const entry of entries) {
					const mdcComponent = componentRegistry.get(entry.target);
					mdcComponent?.foundation.layout();
				}
			});
			observer.observe(node);
			return observer;
		},

		//Recalculates the layout of parentElement's child mdc components.
		//This is useful to call when a dialog finishes opening or the page layout changes,
		//e.g. by a side panel sliding in and moving all content sideways.
		//Only visible components are laid out, hidden ones would compute their layout from zero size anyway.
		'layoutMdcComponents': function(parentElement) {
			const candidates = [...parentElement.querySelectorAll(`[${registryAttr}]`)];
			if (parentElement.hasAttribute(registryAttr))
				candidates.unshift(parentElement);

			//read pass first (visibility), then write pass (layout), so visibility checks don't force a reflow each
			const visible = candidates.filter(el => el.getClientRects().length > 0);
			for (const el of visible) {
				const mdcComponent = componentRegistry.get(el);
				if (typeof mdcComponent?.layout === 'function')
					mdcComponent.layout();
			}
		}
	};
}));
