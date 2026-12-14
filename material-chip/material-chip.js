(function(root, factory) {
	const toolsPackageName = '@skolaris/knockout-tools',
		mdcToolsPackageName = '@knockout-mdc/mdc-tools',
		mdcChipsPackageName = '@material/chips';

	if (typeof define === 'function' && define.amd) {
		//AMD. Register as an anonymous module.
		define([toolsPackageName, mdcToolsPackageName, mdcChipsPackageName], factory);
	}
	else if (typeof module === 'object' && module.exports) {
		//Node. Does not work with strict CommonJS, but only CommonJS-like environments that support module.exports like Node.
		module.exports = factory(require(toolsPackageName), require(mdcToolsPackageName), require(mdcChipsPackageName));
	}
	else {
		//Browser globals (root is window)
		root.knockoutMdc = root.knockoutMdc || {};
		root.knockoutMdc['material-chip'] = factory(root.knockoutTools, root.knockoutMdc.mdcTools, root.mdc.chips);
	}
}(typeof self !== 'undefined' ? self : this, function(tools, mdcTools, materialChips) {

	const primaryAction = materialChips.MDCChipActionType.PRIMARY;

	//a filter chip, it must be placed in a material-chip-set
	const MaterialChip = function(params) {
		this.selected = params.selected;
		this.label = params.label;
		this.icon = params.icon;
		this.enable = tools.isComponentEnabled(params);
		this.id = tools.getGuid();

		//component lifetime
		this.mdcChip = null;
		this.mdcChipActions = [];
		this._selectedSubscription = null;
		this._enableSubscription = null;
	};
	MaterialChip.prototype = {
		'koDescendantsComplete': function(node) {
			if (!node.isConnected)
				return;

			const el = node.querySelector('.mdc-evolution-chip'),
				selected = !!ko.unwrap(this.selected);

			//the initial state is rendered without the selection animation
			el.classList.toggle(materialChips.MDCChipCssClasses.SELECTED, selected);
			el.querySelector('.mdc-evolution-chip__action--primary').setAttribute('aria-selected', String(selected));

			//MDCChip doesn't destroy its actions, so we keep them to destroy them ourselves
			const chip = this.mdcChip = new materialChips.MDCChip(el, undefined, actionEl => {
				const action = new materialChips.MDCChipAction(actionEl);
				this.mdcChipActions.push(action);
				return action;
			});
			mdcTools.setMdcComponent(el, chip);

			chip.setDisabled(!this.enable());
			this._enableSubscription = this.enable.subscribe(newVal => chip.setDisabled(!newVal));
			this._selectedSubscription = this.selected.subscribe(newVal => {
				//the chip set selects the chip as well when it handles the interaction, the second change must not restart the animation
				if (chip.isActionSelected(primaryAction) !== !!newVal)
					chip.setActionSelected(primaryAction, !!newVal);
			});
		},
		'dispose': function() {
			this._selectedSubscription?.dispose();
			this._enableSubscription?.dispose();
			this.mdcChip?.destroy();
			this.mdcChipActions.forEach(action => action.destroy());
		},

		'getCss': function() {
			return {
				'mdc-evolution-chip--with-primary-icon': !!this.icon
			};
		},

		//the chip emits the event before its chip set handles it, so the value is changed first and the chip set's change is ignored
		'onInteraction': function(vm, event) {
			const detail = event.detail;
			if (detail.isSelectable && !detail.shouldRemove)
				this.selected(!detail.isSelected);
		}
	};

	return {
		'viewModel': MaterialChip,
		'template':
`<span class="mdc-evolution-chip mdc-evolution-chip--selectable mdc-evolution-chip--filter mdc-evolution-chip--with-primary-graphic" role="presentation"
	data-bind="id: id, css: getCss(), event: {'MDCChip:interaction': onInteraction}">
	<span class="mdc-evolution-chip__action mdc-evolution-chip__action--primary" role="option" aria-selected="false" tabindex="-1">
		<span class="mdc-evolution-chip__ripple mdc-evolution-chip__ripple--primary"></span>
		<span class="mdc-evolution-chip__graphic">
			<!-- ko if: icon -->
			<span class="mdc-evolution-chip__icon mdc-evolution-chip__icon--primary material-icons">{{icon}}</span>
			<!-- /ko -->
			<span class="mdc-evolution-chip__checkmark">
				<svg class="mdc-evolution-chip__checkmark-svg" viewBox="-2 -3 30 30">
					<path class="mdc-evolution-chip__checkmark-path" fill="none" stroke="black" d="M1.73,12.91 8.1,19.28 22.79,4.59" />
				</svg>
			</span>
		</span>
		<!-- ko if: label -->
		<span class="mdc-evolution-chip__text-label">{{label}}</span>
		<!-- /ko -->
		<!-- ko ifnot: label -->
		<span class="mdc-evolution-chip__text-label" data-bind="template: {'nodes': $componentTemplateNodes, 'data': $parent}"></span>
		<!-- /ko -->
	</span>
</span>`
	};
}));
