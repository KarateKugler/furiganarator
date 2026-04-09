# Furigana Injector - Style Guide

This file is the design source of truth. If CSS disagrees with this guide, CSS is wrong.

## Purpose

The extension exists for one moment: the gap between recognizing a kanji and knowing how to read it.
The UI must do two opposite jobs well:

- Be nearly invisible while reading.
- Be immediate and unmistakable when help is needed.

There is no soft middle state. Ruby blends into the page. The tooltip arrives as a hard, deliberate object.

## Core Rules

### 1. High contrast or nothing

- Use black, white, and one accent only.
- No gray-on-gray hierarchy except micro-copy under 11px.
- If something feels too loud, it is probably in the wrong place.

### 2. Strokes, not soft shadows

- Structure comes from borders and offset shadows, not blur.
- Use graphic, print-like layers.
- Avoid diffuse `box-shadow` values that simulate floating paper.

### 3. One accent, one meaning

- Lime is the only accent color.
- Do not add blue, red, amber, or category colors.
- If you need distinction, use shape, stroke, layout, or labeling.

## Tokens

### Color

| Token | Value | Use |
| --- | --- | --- |
| `--lime` | `#d4ff00` | Active state, highlight, header emphasis |
| `--lime-dark` | `#b3cc00` | Hover on lime surfaces |
| `--ink` | `#000000` | Borders, headings, core text |
| `--ink-soft` | `#1a1a1a` | Secondary text inside dense tooltip content |
| `--paper` | `#ffffff` | Surfaces |
| `--rule` | `#4b5563` | Micro-copy under 11px only |

There is no second accent token.

### Stroke

| Token | Value | Use |
| --- | --- | --- |
| `--stroke-thin` | `2px` | Buttons, chips, switches |
| `--stroke` | `3px` | Cards, tooltip frame, structure |

Use 2px or 3px only. Do not improvise 1.5px, 2.5px, or 4px in regular CSS.

### Radius

| Token | Value | Use |
| --- | --- | --- |
| `--r-sm` | `4px` | Controls, chips, inputs |
| `--r-md` | `6px` | Cards, tooltip, popup shell |

No pills. No large soft radii. Circles are only valid inside the pitch diagram.

### Spacing

| Token | Value |
| --- | --- |
| `--s-1` | `4px` |
| `--s-2` | `8px` |
| `--s-3` | `12px` |
| `--s-4` | `16px` |
| `--s-5` | `20px` |
| `--s-6` | `24px` |

Base scale is 8px. Do not introduce values above 24px in extension chrome.

### Elevation

| Token | Value | Use |
| --- | --- | --- |
| `--lift-sm` | `2px` | Button rest state |
| `--lift-md` | `3px` | Button hover, row rest |
| `--lift-lg` | `6px` | Tooltip and popup shell |

Large-card recipe:

```css
box-shadow:
  var(--lift-lg) var(--lift-lg) 0 0 var(--lime),
  var(--lift-lg) var(--lift-lg) 0 var(--stroke) var(--ink);
```

Interactive recipe:

```css
box-shadow: var(--lift-sm) var(--lift-sm) 0 0 var(--ink);
```

Hover: lift to `--lift-md` and translate `-1px, -1px`.
Active: translate `1px, 1px` and collapse the shadow.

### Type

| Token | Value |
| --- | --- |
| `--font-sans` | `"Inter", "SF Pro Display", "Segoe UI", system-ui, sans-serif` |
| `--font-jp` | `"Hiragino Kaku Gothic Pro", "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif` |
| `--font-jp-display` | `"Noto Sans JP", "Yu Gothic", serif` |

Use `font-feature-settings: "ss01"` everywhere.
Use `font-feature-settings: "tnum"` anywhere numbers align vertically.

## Typography

Two weights only:

- `300`: display, body, glosses
- `400`: interactive labels, readings, chips, numbers

Scale:

| Role | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- |
| Display H1 | 32px | 300 | 1.10 | -0.64px |
| Tooltip word | 26px | 300 | 1.10 | -0.26px |
| Body | 14px | 300 | 1.40 | 0 |
| Gloss | 13px | 300 | 1.45 | 0 |
| Reading | 13px | 400 | 1.40 | 0 |
| Micro-label | 10px | 400 | 1.10 | 0.4px |
| Tag | 9px | 400 | 1.40 | 0.4px |
| Number | 16px | 400 | 1.10 | -0.16px |

Rules:

- Above 20px: use negative tracking.
- Below 14px: tracking is 0 except uppercase tags and micro-labels.
- No italics in extension chrome.
- Underlines only on real links on hover.

## Components

### Tooltip shell

- `--paper` background
- `--stroke` border in `--ink`
- `--r-md` radius
- `--lift-lg` offset-shadow recipe
- `overflow: hidden`

Sections use `padding: --s-3 --s-4` and thick black dividers. No tinted section backgrounds.

### Header bar

- Lime background with thick black bottom border
- Contents: word, reading, optional action button
- Reading brackets `【】` are presentational and should come from CSS where possible

The header must answer “how do I read this?” immediately.

### Interactive buttons

- 32x32 box
- `--r-sm`, `--stroke-thin`, `--paper` background
- Ink SVG icon, not icon font
- Rest / hover / press states follow the shared lift model
- Click feedback may flash lime briefly

All clickable chips, buttons, and toggle rows use the same motion vocabulary.

### Tags and chips

- Lime background
- Black 2px border
- 9px uppercase text, weight 400, tracked out
- Same component style reused for section tags and gloss numbers

### Gloss rows

- Flex row
- Left: numbered chip
- Right: 13px gloss text in `--ink-soft`
- No bullets, no extra dividers

### Pitch accent diagram

This is the most sensitive component. Keep it crisp and technical.

- Hard black zigzag path
- No blurred edges
- High mora: lime-filled circle
- Low mora: paper-filled circle
- Mora text lives inside the SVG
- Heiban gets the extra trailing hollow marker after the final mora

Geometry should stay fixed unless there is a strong reason to change it.
Do not decorate the SVG with extra UI chrome.

### Popup

Popup shell matches tooltip shell.

- Lime header bar
- White toggle rows with 2px borders and lift behavior
- Square switches, not iOS-style rounded pills
- Bottom stats strip may use thin internal separators because it is a self-contained subcomponent

## Motion

Four transitions only:

| Transition | Duration | Easing | Use |
| --- | --- | --- | --- |
| Fade + slight transform | 120ms | `ease` | Tooltip show/hide |
| Lift | 100ms | `ease` | Hover/press on controls |
| Color swap | 120ms | `ease` | Background and border changes |
| Speak flash | 480ms | `ease-out` | Post-click confirmation |

No bounce, spring physics, stagger, scroll animation, or decorative motion.

## Ruby behavior

Ruby is the one component that must disappear into the host page.

- Inherit page color where possible
- Avoid extension-branded styling in inline reading text
- Help the user read without making the page feel overwritten

If the tooltip is the loud object, ruby is the quiet one.
