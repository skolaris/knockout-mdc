# @knockout-mdc/material-chip

KnockoutJS adapters for MDC filter chips:

- **material-chip-set**, a listbox of chips that any number of chips can be selected in,
- **material-chip**, a filter chip with a check mark, bound to a boolean observable.

## Installation

```
npm install @knockout-mdc/material-chip
```

Requires `@material/chips` ^14.0.0, `@knockout-mdc/mdc-tools` ^1.1.0, `@skolaris/knockout-tools` ^1.2.0 and `knockout` ^3.5.2
(peer dependencies).

The modules are UMD:

| Environment | material-chip-set | material-chip |
|---|---|---|
| AMD (RequireJS) | `@knockout-mdc/material-chip/material-chip-set` | `@knockout-mdc/material-chip` |
| CommonJS | `require('@knockout-mdc/material-chip/material-chip-set')` | `require('@knockout-mdc/material-chip')` |
| Browser globals | `window.knockoutMdc['material-chip-set']` | `window.knockoutMdc['material-chip']` |

Register both as components, like the other knockout-mdc components:

```js
ko.components.register('material-chip-set', knockoutMdc['material-chip-set']);
ko.components.register('material-chip', knockoutMdc['material-chip']);
```

The templates use the `id` binding and `{{ }}` text interpolation of the host application, like the other
knockout-mdc components.

### Styles

Include `material-chip.less`. Do not include the dist CSS of `@material/chips`.

The dist CSS of `@material/chips` 14 contains only the deprecated chips (`mdc-chip`), not the chips these components
use (`mdc-evolution-chip`), which MDC ships only as Sass. `material-chip.less` therefore contains the MDC styles of the
chips as well, compiled from `@use "@material/chips/styles";` of `@material/chips` 14.0.0.

## Usage

```html
<material-chip-set params="label: 'Class groups'">
	<!-- ko foreach: classgroups -->
	<material-chip params="selected: active, label: name"></material-chip>
	<!-- /ko -->
</material-chip-set>
```

### material-chip-set

| Parameter | Description |
|---|---|
| `label` | Optional. The accessible name of the chip set (`aria-label`). |

The chip set may contain other elements as well as the chips, e.g. a `foreach` binding. It follows the chips that are
added and removed and keeps one enabled chip in the tab sequence. The arrow keys, `Home` and `End` move the focus
between the chips.

### material-chip

| Parameter | Description |
|---|---|
| `selected` | Required. A writable boolean observable, the chip is selected when it is `true`. |
| `label` | Optional. The text of the chip. Without it the content of the element is used instead. |
| `icon` | Optional. The name of a Material icon shown in front of the text. The check mark replaces it while the chip is selected. |
| `enable` / `disable` | Optional. Enables or disables the chip. |

Clicking the chip, or pressing `Enter` or `Space`, toggles `selected`. Changing `selected` from the code animates the
chip to the new state. The initial state is shown without animation.

A chip must be placed in a `material-chip-set`.

### Theming

The MDC defaults are for a light theme. Set these CSS variables to change the colors:

| Variable | Default |
|---|---|
| `--material-chip-container-color` | `rgb(224, 224, 224)` |
| `--material-chip-text-color` | `rgba(0, 0, 0, 0.87)` |
| `--material-chip-selected-container-color` | `rgb(207, 207, 207)` |
| `--material-chip-selected-text-color` | `--material-chip-text-color` |

A disabled chip is shown with an opacity of 0.38.

### Limitations

- Only filter chips are supported. Action, input and choice chips (single selection) are not.

## Changelog

### 1.0.0
- material-chip-set and material-chip (filter chips).
