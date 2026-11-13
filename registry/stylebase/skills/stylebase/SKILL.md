---
name: stylebase
description: Build UI with the Stylebase design system (shadcn/ui on Base UI). Use when adding or styling components, forms, colors, typography, radius or shadows in a project that installed the Stylebase style.
---

# Stylebase

Stylebase is a shadcn/ui registry on Base UI. Docs: https://stylebase.dev/docs. Each item has a page with examples and props,
such as https://stylebase.dev/docs/components/button.

## Install components

The project registers the namespace in `components.json`:

```json
{ "registries": { "@stylebase": "https://stylebase.dev/r/{name}.json" } }
```

Add items with `pnpm dlx shadcn@latest add @stylebase/<name>` (or npx). Items:
button, checkbox, select, switch, tag-input, text-area, text-field,
otp-input, segmented-control, field, input, combobox, fonts.

Before writing a control by hand, check whether one of these items covers it.
Read the installed file in `components/ui/` before changing it.

## Rules

- Use semantic tokens as Tailwind classes, never raw colors:
  `bg-background`, `bg-surface`, `bg-subtle`, `bg-overlay`, `text-ink`,
  `text-muted`, `text-placeholder`, `bg-primary text-on-primary`.
  `text-muted` is the quiet text color; for a quiet fill use `bg-subtle`.
- Status: text in `text-danger`, `text-warning`, `text-success`, `text-info`,
  on the matching soft fill `bg-danger-soft`, `bg-warning-soft`, `bg-success-soft`, `bg-info-soft`.
- Edges are shadows, not borders: `shadow-card` for cards and fields,
  `shadow-card-hover` on hover, `shadow-card-focus` on focus, `shadow-popover` for floating layers.
  Use `border` (hairline) only for dividers inside a surface.
- Radius: `rounded-lg` (`--sui-radius`, 7px) for controls, `rounded-xl` (`--sui-radius-lg`, 10px) for cards and menus,
  `rounded-sm` (`--sui-radius-sm`, 5px) for chips.
- Text: Inter via `font-sans`, Geist Mono via `font-mono` for code, keys and IDs, 13px body (`text-[13px]`), `text-xs` for hints,
  `font-medium` for labels. Optional fonts from the fonts item: `font-jakarta`, `font-pixel`.
- To change the theme, override `--sui-*` tokens in CSS, never shadcn's variables
  directly. Each `--sui-X` drives the class `X`: `--sui-surface` is `bg-surface`,
  `--sui-primary` is `bg-primary`. Also `--sui-font` and the three radius tokens above.
- Dark mode is the `.dark` class on `<html>`. Tokens switch on their own; do not add `dark:` color overrides.
- Wrap form controls in `Field` with `FieldLabel`, and `FieldDescription` or `FieldError`, so
  labels and errors are linked to the control.
- Keep keyboard focus visible: do not remove `focus-visible` rings from components.
