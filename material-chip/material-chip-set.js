(function(root, factory) {
	const mdcToolsPackageName = '@knockout-mdc/mdc-tools',
		mdcChipsPackageName = '@material/chips';

	if (typeof define === 'function' && define.amd) {
		//AMD. Register as an anonymous module.
		define([mdcToolsPackageName, mdcChipsPackageName], factory);
	}
	else if (typeof module === 'object' && module.exports) {
		//Node. Does not work with strict CommonJS, but only CommonJS-like environments that support module.exports like Node.
		module.exports = factory(require(mdcToolsPackageName), require(mdcChipsPackageName));
	}
	else {
		//Browser globals (root is window)
		root.knockoutMdc = root.knockoutMdc || {};
		root.knockoutMdc['material-chip-set'] = factory(root.knockoutMdc.mdcTools, root.mdc.chips);
	}
}(typeof self !== 'undefined' ? self : this, function(mdcTools, materialChips) {

	const primaryAction = materialChips.MDCChipActionType.PRIMARY;

	//a set of filter chips (material-chip), any number of them can be selected
	const MaterialChipSet = function(params) {
		this.label = params.label;

		//component lifetime
		this.mdcChipSet = null;
		this._chipEls = [];
		this._mutationObserver = null;
	};
	MaterialChipSet.prototype = {
		'koDescendantsComplete': function(node) {
			if (!node.isConnected)
				return;

			const el = node.querySelector('.mdc-evolution-chip-set');
			this._sync(el);

			//the chips come and go with their components, the chip set must be created again for the current chips
			this._mutationObserver = new MutationObserver(() => this._sync(el));
			this._mutationObserver.observe(el, {
				'childList': true,
				'subtree': true,
				'attributes': true,
				'attributeFilter': ['aria-disabled']
			});
		},
		'dispose': function() {
			this._mutationObserver?.disconnect();
			this.mdcChipSet?.destroy();
		},

		'_sync': function(el) {
			const chipEls = Array.from(el.querySelectorAll('.' + materialChips.MDCChipSetCssClasses.CHIP));

			//a chip is registered once its component is complete, wait for the rest
			if (chipEls.some(chipEl => !mdcTools.getMdcComponent(chipEl)))
				return;

			const changed = chipEls.length !== this._chipEls.length || chipEls.some((chipEl, i) => chipEl !== this._chipEls[i]);
			if (changed) {
				//the chip set doesn't destroy the chips, they belong to their components
				this.mdcChipSet?.destroy();
				this.mdcChipSet = new materialChips.MDCChipSet(el, undefined, chipEl => mdcTools.getMdcComponent(chipEl));
				mdcTools.setMdcComponent(el, this.mdcChipSet);
				this._chipEls = chipEls;
			}
			this._ensureFocusableChip();
		},

		//keeps exactly one enabled chip in the tab sequence, the chip set moves it with the arrow keys
		//the tab index is set directly, because MDC leaves the tab index of a disabled chip as it is
		'_ensureFocusableChip': function() {
			const actionEls = this._chipEls.map(chipEl => chipEl.querySelector('.mdc-evolution-chip__action--primary')),
				focusable = this._chipEls.map(chipEl => mdcTools.getMdcComponent(chipEl).isActionFocusable(primaryAction)),
				current = actionEls.findIndex((actionEl, i) => focusable[i] && actionEl.tabIndex === 0),
				tabbable = current >= 0 ? current : focusable.indexOf(true);

			actionEls.forEach((actionEl, i) => actionEl.tabIndex = i === tabbable ? 0 : -1);
		}
	};

	return {
		'viewModel': MaterialChipSet,
		'template':
`<span class="mdc-evolution-chip-set" role="listbox" aria-orientation="horizontal" aria-multiselectable="true" data-bind="attr: {'aria-label': label}">
	<span class="mdc-evolution-chip-set__chips" role="presentation" data-bind="template: {'nodes': $componentTemplateNodes, 'data': $parent}"></span>
</span>`
	};
}));
