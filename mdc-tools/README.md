# @knockout-mdc/mdc-tools

Shared helpers for the knockout-mdc packages and for applications that use them:

- a **component registry** that maps DOM nodes to their MDC component instances,
- **select adaptors** that convert numeric and nullable observables to the string values `mdc-select` works with,
- **layout helpers** for MDC components that measure themselves (sliders, text fields, selects, lists, etc.).

## Installation

```
npm install @knockout-mdc/mdc-tools
```

Requires `knockout` ^3.5.2 (peer dependency).

The module is UMD:

| Environment | How to get it |
|---|---|
| AMD (RequireJS) | `define(['@knockout-mdc/mdc-tools'], function(mdcTools) { ... })` (`knockout` must resolve as an AMD module) |
| CommonJS | `const mdcTools = require('@knockout-mdc/mdc-tools');` |
| Browser globals | `window.knockoutMdc.mdcTools` (load after `knockout`, which must be available as `window.ko`) |

## Component registry

Every knockout-mdc component registers the MDC instance it creates on its root element. Use the registry to reach
that instance from application code, e.g. to open a dialog or change a value imperatively.

```js
const dialog = mdcTools.getMdcComponent(document.getElementById('error-dialog'));
dialog?.open();
```

| Function | Description |
|---|---|
| `getMdcComponent(node)` | Returns the MDC component registered for `node`, or `undefined`. |
| `setMdcComponent(node, mdcComponent)` | Registers `mdcComponent` for the element `node` and marks it with a `data-mdc-component` attribute. |

The registry is a `WeakMap`, so it never keeps removed nodes alive. If you create MDC components yourself
(e.g. an `MDCDrawer`), register them with `setMdcComponent` so that `getMdcComponent` and `layoutMdcComponents` see them.
`node` must be an element.

## Select adaptors

`mdc-select` (and therefore `material-select`) works with string values only. The adaptors wrap an observable in a
writable computed that converts the value to a string for the select and back when the user picks an item.

```js
function RoomSelector(params) {
	//params.value is e.g. lesson.roomId, a nullable int observable
	this.value = mdcTools.makeMdcSelectAdaptorForInt(params.value, true);
}
RoomSelector.prototype.dispose = function() {
	this.value.dispose();
};
```

```html
<material-select params="value: value, items: rooms, label: 'Room'">
	<material-list-item params="value: '-1'">None</material-list-item>
	<!-- ko foreach: rooms -->
	<material-list-item params="value: id">{{name}}</material-list-item>
	<!-- /ko -->
</material-select>
```

Item values end up in a `data-value` attribute, so they are strings either way. Pass `items` so that the select
re-reads its options and restores the selection when the list changes.

| Function | Observable holds | Select sees |
|---|---|---|
| `makeMdcSelectAdaptorForInt(observable)` | integer | `'42'` |
| `makeMdcSelectAdaptorForInt(observable, true)` | integer or `null` | `'42'`, or `'-1'` for `null`/`undefined` |
| `makeMdcSelectAdaptorForNumber(observable)` | any number | `'2.5'` |
| `makeMdcSelectAdaptorForNullableString(observable)` | string or `null` | the string, or `'-1'` for `null`/`undefined` |

`material-select` creates a number adaptor itself when given `numeric: true`, so you only need these when wrapping
a select in your own component or binding a select directly.

### Rules

- **`'-1'` is reserved for the "none" item** in the nullable adaptors. Selecting `'-1'` writes `null`, so a real
  value of `-1` (or the string `'-1'`) cannot be represented. Bound ids must be positive. Note that Breeze gives
  unsaved entities temporary keys `-1, -2, ...`, so such entities must not appear as options of a nullable selector.
  `makeMdcSelectAdaptorForNumber` has no sentinel, so `-1` is a normal value there.
- **Writes that don't parse to a finite number are ignored** by the int and number adaptors. `mdc-select` reports
  `''` when nothing is selected (e.g. the bound id is not among the options); ignoring it keeps the model value
  instead of turning it into `NaN`.
- **Pass a writable observable.** Plain values are not supported, and writing to a read-only computed throws.
- **Dispose the adaptor** when your component is disposed. The adaptors are regular (not pure) computeds, so they
  stay subscribed to the source observable until disposed.

## Layout helpers

Some MDC components measure their own size or position (slider thumbs, outlined text field notches, select menus).
They need to be laid out again when they become visible or when their size changes.

| Function | Description |
|---|---|
| `initOnVisible(node, viewModel)` | Calls `viewModel._init(node)` once, the first time `node` becomes visible. Returns the `IntersectionObserver`. |
| `layoutOnResize(node)` | Calls `foundation.layout()` of the component registered for `node` whenever its size changes. Returns the `ResizeObserver`. |
| `layoutMdcComponents(parentElement)` | Calls `layout()` on every visible registered component inside `parentElement`, including `parentElement` itself. |

The caller owns the returned observers and must disconnect them on dispose. A typical component, modelled on
`material-slider`:

```js
MaterialSlider.prototype = {
	'koDescendantsComplete': function(node) {
		const el = node.querySelector('.mdc-slider');
		this._intersectionObserver = mdcTools.initOnVisible(el, this); //MDCSlider needs a real size to initialise
		this._resizeObserver = mdcTools.layoutOnResize(el);
	},
	'_init': function(el) {
		this.mdcSlider = new MDCSlider(el);
		mdcTools.setMdcComponent(el, this.mdcSlider);
	},
	'dispose': function() {
		this._resizeObserver?.disconnect();
		this._intersectionObserver?.disconnect();
		this.mdcSlider?.destroy();
	}
};
```

`initOnVisible` disconnects before calling `_init`, so `_init` runs at most once even if it throws.

Call `layoutMdcComponents` after something moves or resizes content without the components noticing, e.g. when a
dialog finishes opening, a side panel slides in or a tab animation completes:

```js
panel.addEventListener('transitionend', () => mdcTools.layoutMdcComponents(document.querySelector('main')));
```

It only looks at registered elements (those carrying `data-mdc-component`) and skips hidden ones, so it is cheap
enough to call on a large container. Every function can be passed around detached from `mdcTools`, e.g.
`nodeList.forEach(mdcTools.layoutMdcComponents)`.

## Changelog

### 1.1.1
- Int and number select adaptors ignore writes that don't parse to a finite number instead of writing `NaN`;
  `parseInt` uses radix 10.
- The number adaptor reads its observable directly, like the other adaptors.
- `initOnVisible` calls `_init` at most once, even if `_init` throws or several visibility entries arrive together.
- `layoutOnResize` and `layoutMdcComponents` no longer depend on `this`.
- `setMdcComponent` marks registered elements with `data-mdc-component`; `layoutMdcComponents` lays out only
  visible registered components (including `parentElement` itself) instead of scanning every `mdc-` element.
